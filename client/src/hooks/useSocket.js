import { useEffect, useRef, useState, useCallback } from 'react';
import { io } from 'socket.io-client';

const SERVER_URL = import.meta.env.VITE_SERVER_URL || 'http://localhost:5000';

export function useSocket() {
  const socketRef = useRef(null);
  const [connected, setConnected] = useState(false);
  const [room, setRoom] = useState(null);
  const [error, setError] = useState(null);
  const [notifications, setNotifications] = useState([]);

  // Clear error utility
  const clearError = useCallback(() => setError(null), []);

  // Add toast notification
  const addNotification = useCallback((message, type = 'info') => {
    const id = Math.random().toString(36).substring(2, 9);
    setNotifications((prev) => [...prev, { id, message, type }]);
    
    // Auto-remove after 4 seconds
    setTimeout(() => {
      setNotifications((prev) => prev.filter((n) => n.id !== id));
    }, 4000);
  }, []);

  // Connect socket
  useEffect(() => {
    const socket = io(SERVER_URL, {
      transports: ['websocket'],
      autoConnect: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      setConnected(true);
      setError(null);
      console.log('Socket connected:', socket.id);
      
      // If we already have a room and user handle, try to re-bind the socket mapping on server
      const savedHandle = sessionStorage.getItem('cf_handle');
      const savedRoomId = sessionStorage.getItem('cf_room_id');
      if (savedHandle && savedRoomId) {
        socket.emit('reconnect-player', { handle: savedHandle, roomId: savedRoomId }, (response) => {
          if (response.success) {
            setRoom(response.room);
            addNotification('Reconnected to room successfully', 'success');
          } else {
            sessionStorage.removeItem('cf_handle');
            sessionStorage.removeItem('cf_room_id');
            setRoom(null);
          }
        });
      }
    });

    socket.on('disconnect', () => {
      setConnected(false);
      console.log('Socket disconnected');
    });

    socket.on('room-update', (updatedRoom) => {
      setRoom(updatedRoom);
    });

    socket.on('state-change', ({ state, room: updatedRoom }) => {
      setRoom(updatedRoom);
      addNotification(`Match state updated: ${state}`, 'info');
    });

    socket.on('problem-solved', ({ handle, problemName, points }) => {
      addNotification(`${handle} solved "${problemName}" for ${points} points! 🏆`, 'success');
    });

    socket.on('connect_error', () => {
      setError('Unable to connect to game server. Is the server running?');
      setConnected(false);
    });

    return () => {
      socket.disconnect();
    };
  }, [addNotification]);

  // Create Room
  const createRoom = useCallback((handle, ratingRange, problemCount, duration, isSolo) => {
    if (!socketRef.current || !connected) {
      setError('Server not connected. Please wait.');
      return;
    }

    socketRef.current.emit(
      'create-room',
      { handle, ratingRange, problemCount, duration, isSolo },
      (response) => {
        if (response.success) {
          setRoom(response.room);
          sessionStorage.setItem('cf_handle', handle);
          sessionStorage.setItem('cf_room_id', response.roomId);
          setError(null);
          addNotification(isSolo ? 'Solo practice room ready!' : 'Room created successfully!', 'success');
        } else {
          setError(response.error);
        }
      }
    );
  }, [connected, addNotification]);

  // Join Room
  const joinRoom = useCallback((handle, roomId) => {
    if (!socketRef.current || !connected) {
      setError('Server not connected. Please wait.');
      return;
    }

    socketRef.current.emit(
      'join-room',
      { handle, roomId },
      (response) => {
        if (response.success) {
          setRoom(response.room);
          sessionStorage.setItem('cf_handle', handle);
          sessionStorage.setItem('cf_room_id', roomId.toUpperCase());
          setError(null);
          addNotification(`Joined room ${roomId.toUpperCase()}`, 'success');
        } else {
          setError(response.error);
        }
      }
    );
  }, [connected, addNotification]);

  // Toggle Ready
  const toggleReady = useCallback((handle, roomId, ready) => {
    if (!socketRef.current) return;
    socketRef.current.emit('toggle-ready', { handle, roomId, ready });
  }, []);

  // Sync Submissions
  const syncSubmissions = useCallback((handle, roomId) => {
    if (!socketRef.current) return;
    addNotification('Checking Codeforces for new submissions...', 'info');
    socketRef.current.emit('sync-submissions', { handle, roomId }, (response) => {
      if (response && !response.success) {
        setError(response.error);
        addNotification(response.error, 'error');
      } else {
        addNotification('Submission sync complete!', 'success');
      }
    });
  }, [addNotification]);

  // Request Rematch
  const requestRematch = useCallback((handle, roomId) => {
    if (!socketRef.current) return;
    addNotification('Requested rematch. Waiting for opponent...', 'info');
    socketRef.current.emit('request-rematch', { handle, roomId });
  }, [addNotification]);

  // Leave Room
  const leaveRoom = useCallback(() => {
    sessionStorage.removeItem('cf_handle');
    sessionStorage.removeItem('cf_room_id');
    setRoom(null);
    setError(null);
    if (socketRef.current) {
      // Disconnect and reconnect to clean up channels
      socketRef.current.disconnect();
      socketRef.current.connect();
    }
    addNotification('Left the room', 'info');
  }, [addNotification]);

  return {
    connected,
    room,
    error,
    notifications,
    createRoom,
    joinRoom,
    toggleReady,
    syncSubmissions,
    requestRematch,
    leaveRoom,
    clearError
  };
}
