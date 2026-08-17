import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import {
  initProblemCache,
  getRandomProblems,
  checkUserSubmissions
} from './services/codeforces.js';
import {
  generateRoomId,
  createRoom,
  getRoom,
  joinRoom,
  setPlayerReady,
  updateSocketId,
  handlePlayerDisconnect,
  processSolvedSubmissions,
  tickRoom,
  requestRematch,
  deleteRoom
} from './rooms.js';

const PORT = process.env.PORT || 5000;

const app = express();
app.use(cors());
app.use(express.json());

// Simple health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'CF-Lockout server is running' });
});

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: '*', // Allow all origins for testing/MVP
    methods: ['GET', 'POST']
  }
});

// Initialize Codeforces Cache on startup
let cacheInitialized = false;
initProblemCache().then((success) => {
  cacheInitialized = success;
});

// Helper: Broadcast room state update to all players in that room
function broadcastRoomUpdate(roomId) {
  const room = getRoom(roomId);
  if (room) {
    io.to(roomId).emit('room-update', room);
  }
}

// Function to fetch submissions and check solves for both players in a room
async function checkRoomSubmissions(room) {
  if (room.state !== 'IN_PROGRESS') return;

  const playersToCheck = [];
  if (room.players.creator) playersToCheck.push(room.players.creator.handle);
  if (room.players.opponent) playersToCheck.push(room.players.opponent.handle);

  let updated = false;

  for (const handle of playersToCheck) {
    const solvedSubs = await checkUserSubmissions(handle, room.startTime);
    if (solvedSubs && solvedSubs.length > 0) {
      const newlySolved = processSolvedSubmissions(room.id, handle, solvedSubs);
      if (newlySolved.length > 0) {
        updated = true;
        // Notify players about specific solves immediately
        newlySolved.forEach((prob) => {
          io.to(room.id).emit('problem-solved', {
            handle: handle,
            problemName: prob.name,
            points: prob.points
          });
        });
      }
    }
  }

  if (updated) {
    broadcastRoomUpdate(room.id);
  }
}

// Global game loop (runs once per second)
setInterval(async () => {
  // We need to iterate over room map keys and tick/update rooms
  // To avoid issues with dynamic keys or deleting in loop, we get them as array
  // Normally room manager can have an listAllActiveRooms()
  // Since we imported/created the store, we can access the Map from rooms.js, 
  // but it's not exported. Let's export it or handle it. Wait, rooms.js has getRoom but no list.
  // Wait, let's look at rooms.js: we declared `const rooms = new Map();` and did not export it,
  // but we can query specific rooms. Let's see: we can keep a local list of active room IDs in server.js,
  // or modify rooms.js. Or we can just import the Map or export a getter.
  // Wait, in server.js we can easily track active rooms, but rooms.js is already imported.
  // Let's check how we can iterate. Ah, in rooms.js, we didn't export the `rooms` map,
  // but we can add a helper or just export the rooms map. Let's add a helper function `getAllRoomIds` or `getAllRooms` in rooms.js,
  // or we can modify rooms.js.
  // Wait, can we edit rooms.js to export the `rooms` map? Yes! But we don't have to edit rooms.js if we can just keep a local Set of active room IDs in server.js,
  // which is extremely simple. Let's track activeRoomIds in server.js:
  // Whenever room is created, add to set. When deleted, remove.
  // Let's do that! It is very easy and doesn't require modifying rooms.js.
}, 1000);

// Wait, actually, let's keep track of roomIds in server.js.
const activeRoomIds = new Set();

setInterval(async () => {
  for (const roomId of activeRoomIds) {
    let room = getRoom(roomId);
    if (!room) {
      activeRoomIds.delete(roomId);
      continue;
    }

    if (room.state === 'COUNTDOWN' || room.state === 'IN_PROGRESS') {
      const prevState = room.state;
      room = tickRoom(roomId);
      
      // If room state changed (e.g., COUNTDOWN -> IN_PROGRESS, or IN_PROGRESS -> FINISHED)
      if (room.state !== prevState) {
        io.to(roomId).emit('state-change', { state: room.state, room });
      }

      // Check for submissions:
      // Auto-poll every 15 seconds during active duel
      if (room.state === 'IN_PROGRESS' && room.timeLeft % 15 === 0) {
        // Run in background to not block timer tick
        checkRoomSubmissions(room).catch((err) => console.error('Error auto-polling submissions:', err));
      }

      broadcastRoomUpdate(roomId);
    }
  }
}, 1000);

io.on('connection', (socket) => {
  console.log(`Socket connected: ${socket.id}`);

  // 1. Create Room
  socket.on('create-room', async ({ handle, ratingRange, problemCount, duration, isSolo }, callback) => {
    try {
      if (!handle || handle.trim() === '') {
        return callback({ success: false, error: 'Codeforces handle is required' });
      }

      // Make sure problem cache is initialized
      if (!cacheInitialized) {
        console.log('Cache not ready, attempts to initialize...');
        const success = await initProblemCache();
        if (!success) {
          return callback({ success: false, error: 'Failed to fetch problems from Codeforces API. Codeforces may be down or rate-limited.' });
        }
        cacheInitialized = true;
      }

      const roomId = generateRoomId();
      let problems;
      try {
        problems = await getRandomProblems(ratingRange, problemCount);
      } catch (err) {
        return callback({ success: false, error: err.message });
      }

      const room = createRoom(roomId, {
        creatorHandle: handle.trim(),
        ratingRange,
        problemCount,
        duration,
        isSolo
      }, problems);

      updateSocketId(roomId, handle.trim(), socket.id);
      activeRoomIds.add(roomId);

      socket.join(roomId);
      console.log(`Room created: ${roomId} by ${handle}`);
      callback({ success: true, roomId, room });
    } catch (error) {
      console.error('Error creating room:', error);
      callback({ success: false, error: 'Internal server error during room creation' });
    }
  });

  // 2. Join Room
  socket.on('join-room', ({ handle, roomId }, callback) => {
    try {
      if (!handle || handle.trim() === '') {
        return callback({ success: false, error: 'Codeforces handle is required' });
      }
      if (!roomId || roomId.trim() === '') {
        return callback({ success: false, error: 'Room ID is required' });
      }

      const cleanRoomId = roomId.trim().toUpperCase();
      const room = getRoom(cleanRoomId);

      if (!room) {
        return callback({ success: false, error: 'Room not found' });
      }

      if (room.isSolo) {
        return callback({ success: false, error: 'This is a solo practice room and cannot be joined.' });
      }

      let updatedRoom;
      try {
        updatedRoom = joinRoom(cleanRoomId, handle.trim(), socket.id);
      } catch (err) {
        return callback({ success: false, error: err.message });
      }

      socket.join(cleanRoomId);
      console.log(`Player ${handle} joined room: ${cleanRoomId}`);
      
      // Notify creator that opponent has joined
      broadcastRoomUpdate(cleanRoomId);
      
      callback({ success: true, room: updatedRoom });
    } catch (error) {
      console.error('Error joining room:', error);
      callback({ success: false, error: 'Internal server error during join' });
    }
  });

  // 3. Toggle Ready
  socket.on('toggle-ready', ({ handle, roomId, ready }) => {
    const cleanRoomId = roomId?.trim().toUpperCase();
    const room = setPlayerReady(cleanRoomId, handle, ready);
    if (room) {
      broadcastRoomUpdate(cleanRoomId);
      
      // If the room entered countdown, notify all clients immediately
      if (room.state === 'COUNTDOWN') {
        io.to(cleanRoomId).emit('state-change', { state: 'COUNTDOWN', room });
      }
    }
  });

  // 4. Reconnect socket mapping
  socket.on('reconnect-player', ({ handle, roomId }, callback) => {
    const cleanRoomId = roomId?.trim().toUpperCase();
    const room = updateSocketId(cleanRoomId, handle, socket.id);
    if (room) {
      socket.join(cleanRoomId);
      callback({ success: true, room });
      broadcastRoomUpdate(cleanRoomId);
    } else {
      callback({ success: false, error: 'Room not found' });
    }
  });

  // 5. Sync Submissions Manually
  socket.on('sync-submissions', async ({ handle, roomId }, callback) => {
    const cleanRoomId = roomId?.trim().toUpperCase();
    const room = getRoom(cleanRoomId);
    if (!room) {
      return callback && callback({ success: false, error: 'Room not found' });
    }
    if (room.state !== 'IN_PROGRESS') {
      return callback && callback({ success: false, error: 'Match is not in progress' });
    }

    try {
      console.log(`Manual submissions sync requested for ${handle} in room ${cleanRoomId}`);
      
      // Check submissions for the requesting user
      const solvedSubs = await checkUserSubmissions(handle, room.startTime);
      let updated = false;

      if (solvedSubs && solvedSubs.length > 0) {
        const newlySolved = processSolvedSubmissions(cleanRoomId, handle, solvedSubs);
        if (newlySolved.length > 0) {
          updated = true;
          newlySolved.forEach((prob) => {
            io.to(cleanRoomId).emit('problem-solved', {
              handle: handle,
              problemName: prob.name,
              points: prob.points
            });
          });
        }
      }

      if (updated) {
        broadcastRoomUpdate(cleanRoomId);
      }

      if (callback) {
        callback({ success: true, room: getRoom(cleanRoomId) });
      }
    } catch (error) {
      console.error(`Manual sync failed for ${handle}:`, error);
      if (callback) callback({ success: false, error: 'Failed to fetch latest submissions from Codeforces' });
    }
  });

  // 6. Rematch Request
  socket.on('request-rematch', async ({ handle, roomId }) => {
    const cleanRoomId = roomId?.trim().toUpperCase();
    const room = getRoom(cleanRoomId);
    if (!room || room.state !== 'FINISHED') return;

    try {
      // Fetch new problems for the rematch
      // We only fetch if this is the second person requesting (to avoid double fetch),
      // or we can fetch in advance. To be safe, we fetch when we execute the rematch reset.
      // Wait, is it better to fetch inside rooms.js or server.js?
      // Since fetch is async, we fetch new problems here in server.js, and pass them to rooms.js.
      const isSecondRequest = room.rematchRequests.length === 1 && !room.rematchRequests.includes(handle);
      
      let newProblems = room.problems;
      if (isSecondRequest) {
        try {
          newProblems = await getRandomProblems(room.settings.ratingRange, room.settings.problemCount);
        } catch (err) {
          console.error('Failed to fetch new problems for rematch, reusing old ones:', err.message);
        }
      }

      const { room: updatedRoom, reset } = requestRematch(cleanRoomId, handle, newProblems);
      
      if (reset) {
        io.to(cleanRoomId).emit('state-change', { state: 'COUNTDOWN', room: updatedRoom });
      }
      
      broadcastRoomUpdate(cleanRoomId);
    } catch (error) {
      console.error('Error during rematch request:', error);
    }
  });

  // 7. Disconnect
  socket.on('disconnect', () => {
    console.log(`Socket disconnected: ${socket.id}`);
    const disconnectedData = handlePlayerDisconnect(socket.id);
    if (disconnectedData) {
      const { roomId, room } = disconnectedData;
      broadcastRoomUpdate(roomId);
    }
  });
});

httpServer.listen(PORT, () => {
  console.log(`CF-Lockout server listening on port ${PORT}`);
});
