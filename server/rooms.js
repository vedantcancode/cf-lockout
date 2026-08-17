// In-memory store for rooms
const rooms = new Map();

/**
 * Generates a random 4-character uppercase room ID.
 */
export function generateRoomId() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let id = '';
  for (let i = 0; i < 4; i++) {
    id += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  // Ensure uniqueness
  if (rooms.has(id)) {
    return generateRoomId();
  }
  return id;
}

/**
 * Creates a new room and stores it in memory.
 */
export function createRoom(roomId, settings, problems) {
  const room = {
    id: roomId,
    isSolo: Boolean(settings.isSolo),
    settings: {
      ratingRange: settings.ratingRange || '800-1200',
      problemCount: parseInt(settings.problemCount, 10) || 5,
      duration: parseInt(settings.duration, 10) || 15 // in minutes
    },
    state: 'LOBBY', // LOBBY, COUNTDOWN, IN_PROGRESS, FINISHED
    players: {
      creator: { handle: settings.creatorHandle, ready: false, score: 0, socketId: null },
      opponent: null
    },
    problems: problems,
    startTime: null,
    endTime: null,
    timeLeft: (parseInt(settings.duration, 10) || 15) * 60, // in seconds
    countdown: 10, // countdown to match start
    feed: [],
    rematchRequests: [] // Array of handles that requested rematch
  };
  rooms.set(roomId, room);
  return room;
}

/**
 * Retrieves a room by its ID.
 */
export function getRoom(roomId) {
  return rooms.get(roomId?.toUpperCase());
}

/**
 * Deletes a room.
 */
export function deleteRoom(roomId) {
  return rooms.delete(roomId?.toUpperCase());
}

/**
 * Adds an opponent player to a room.
 */
export function joinRoom(roomId, handle, socketId) {
  const room = getRoom(roomId);
  if (!room) {
    throw new Error('Room not found');
  }
  if (room.state !== 'LOBBY') {
    throw new Error('Game already started');
  }
  if (room.players.creator.handle.toLowerCase() === handle.toLowerCase()) {
    throw new Error('Cannot join your own room with the same handle');
  }
  if (room.players.opponent) {
    if (room.players.opponent.handle.toLowerCase() === handle.toLowerCase()) {
      room.players.opponent.socketId = socketId;
      return room;
    }
    throw new Error('Room is full');
  }

  room.players.opponent = {
    handle: handle,
    ready: false,
    score: 0,
    socketId: socketId
  };
  return room;
}

/**
 * Sets a player's ready status.
 */
export function setPlayerReady(roomId, handle, ready) {
  const room = getRoom(roomId);
  if (!room) return null;

  if (room.players.creator.handle.toLowerCase() === handle.toLowerCase()) {
    room.players.creator.ready = ready;
  } else if (room.players.opponent && room.players.opponent.handle.toLowerCase() === handle.toLowerCase()) {
    room.players.opponent.ready = ready;
  }

  // Check if ready to transition to COUNTDOWN
  if (room.isSolo && room.players.creator.ready) {
    room.state = 'COUNTDOWN';
    room.countdown = 10;
  } else if (room.players.creator.ready && room.players.opponent && room.players.opponent.ready) {
    room.state = 'COUNTDOWN';
    room.countdown = 10; // Reset countdown to 10 seconds
  }

  return room;
}

/**
 * Updates a player's socket ID (useful on reconnect).
 */
export function updateSocketId(roomId, handle, socketId) {
  const room = getRoom(roomId);
  if (!room) return null;

  if (room.players.creator.handle.toLowerCase() === handle.toLowerCase()) {
    room.players.creator.socketId = socketId;
  } else if (room.players.opponent && room.players.opponent.handle.toLowerCase() === handle.toLowerCase()) {
    room.players.opponent.socketId = socketId;
  }
  return room;
}

/**
 * Handle disconnects. Toggles player active status or cleans up room if empty.
 */
export function handlePlayerDisconnect(socketId) {
  for (const [roomId, room] of rooms.entries()) {
    let affected = false;
    if (room.players.creator.socketId === socketId) {
      room.players.creator.socketId = null;
      affected = true;
    }
    if (room.players.opponent && room.players.opponent.socketId === socketId) {
      room.players.opponent.socketId = null;
      affected = true;
    }

    if (affected) {
      // If both players disconnected, clean up the room after some time (handled at server level, or immediately if state is LOBBY)
      if (!room.players.creator.socketId && (!room.players.opponent || !room.players.opponent.socketId)) {
        // deleteRoom(roomId); // Can delete room or keep it temporarily
      }
      return { roomId, room };
    }
  }
  return null;
}

/**
 * Checks solved submissions against room problems, updates solves, score, and feed.
 * @returns {Array} List of newly solved problem objects
 */
export function processSolvedSubmissions(roomId, handle, solvedSubmissions) {
  const room = getRoom(roomId);
  if (!room || room.state !== 'IN_PROGRESS') return [];

  const newlySolved = [];
  const playerKey = room.players.creator.handle.toLowerCase() === handle.toLowerCase() ? 'creator' : 'opponent';
  const player = room.players[playerKey];

  if (!player) return [];

  for (const sub of solvedSubmissions) {
    // Find the matching problem
    const problem = room.problems.find(
      (p) => p.contestId === sub.contestId && p.index === sub.index
    );

    // Lockout Rule: Solve is valid if problem is currently unsolved
    if (problem && !problem.solvedBy) {
      problem.solvedBy = player.handle;
      problem.solvedTime = sub.creationTimeSeconds * 1000;
      player.score += problem.points;

      const feedItem = {
        handle: player.handle,
        problemName: problem.name,
        points: problem.points,
        timestamp: Date.now()
      };
      room.feed.unshift(feedItem); // Newest solves first

      newlySolved.push({
        ...problem,
        solvedBy: player.handle,
        feedItem
      });
    }
  }

  // Check if all problems are solved
  const allSolved = room.problems.every((p) => p.solvedBy !== null);
  if (allSolved) {
    room.state = 'FINISHED';
  }

  return newlySolved;
}

/**
 * Ticks timer by 1 second.
 * Handles transitions: COUNTDOWN -> IN_PROGRESS, IN_PROGRESS -> FINISHED
 */
export function tickRoom(roomId) {
  const room = getRoom(roomId);
  if (!room) return null;

  if (room.state === 'COUNTDOWN') {
    room.countdown--;
    if (room.countdown <= 0) {
      room.state = 'IN_PROGRESS';
      room.startTime = Date.now();
      room.endTime = room.startTime + room.settings.duration * 60 * 1000;
      room.timeLeft = room.settings.duration * 60;
    }
  } else if (room.state === 'IN_PROGRESS') {
    room.timeLeft--;
    if (room.timeLeft <= 0) {
      room.timeLeft = 0;
      room.state = 'FINISHED';
    }
  }

  return room;
}

/**
 * Handle rematch request
 */
export function requestRematch(roomId, handle, newProblems) {
  const room = getRoom(roomId);
  if (!room || room.state !== 'FINISHED') return { room, reset: false };

  // If solo mode, reset room immediately
  if (room.isSolo) {
    room.state = 'COUNTDOWN';
    room.countdown = 10;
    room.timeLeft = room.settings.duration * 60;
    room.startTime = null;
    room.endTime = null;
    room.problems = newProblems;
    room.feed = [];
    room.rematchRequests = [];
    
    room.players.creator.score = 0;
    room.players.creator.ready = true;
    
    return { room, reset: true };
  }

  // Add handle to rematch request list if not already present
  if (!room.rematchRequests.includes(handle)) {
    room.rematchRequests.push(handle);
  }

  // If both players requested a rematch, reset the game state
  const hasCreator = room.rematchRequests.includes(room.players.creator.handle);
  const hasOpponent = room.players.opponent && room.rematchRequests.includes(room.players.opponent.handle);

  if (hasCreator && hasOpponent) {
    // Reset room state for rematch
    room.state = 'COUNTDOWN';
    room.countdown = 10;
    room.timeLeft = room.settings.duration * 60;
    room.startTime = null;
    room.endTime = null;
    room.problems = newProblems;
    room.feed = [];
    room.rematchRequests = [];
    
    // Reset players scores & ready status
    room.players.creator.score = 0;
    room.players.creator.ready = true; // Automatically ready
    if (room.players.opponent) {
      room.players.opponent.score = 0;
      room.players.opponent.ready = true; // Automatically ready
    }
    
    return { room, reset: true };
  }

  return { room, reset: false };
}
