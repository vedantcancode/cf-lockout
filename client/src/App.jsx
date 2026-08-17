import React, { useState, useEffect } from 'react';
import { useSocket } from './hooks/useSocket';
import Lobby from './components/Lobby';
import DuelArena from './components/DuelArena';
import { Shield, Sparkles } from 'lucide-react';

function App() {
  const {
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
  } = useSocket();

  const [initialRoomId, setInitialRoomId] = useState('');

  // Extract room query parameter on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const roomParam = params.get('room');
    if (roomParam) {
      setInitialRoomId(roomParam.trim().toUpperCase());
      // Clean query parameter from URL bar to prevent auto-joining if user reloads
      const newUrl = window.location.pathname;
      window.history.replaceState({}, document.title, newUrl);
    }
  }, []);

  return (
    <div className="min-h-screen flex flex-col justify-between select-none relative overflow-hidden">
      {/* Ambient background glows */}
      <div className="absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] rounded-full bg-blue-950/20 blur-[120px] pointer-events-none -z-10" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[60vw] h-[60vw] rounded-full bg-emerald-950/10 blur-[150px] pointer-events-none -z-10" />
      <div className="absolute top-[30%] left-[60%] w-[35vw] h-[35vw] rounded-full bg-blue-950/10 blur-[100px] pointer-events-none -z-10" />
      {/* Navbar */}
      <header className="border-b border-gray-900/60 bg-[#080B11]/80 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-blue-600/10 border border-blue-500/25 flex items-center justify-center">
              <Shield className="w-5 h-5 text-blue-500" />
            </div>
            <div>
              <h1 className="text-md font-black tracking-wider text-white">
                CF-LOCKOUT
              </h1>
              <span className="text-[9px] text-gray-500 font-bold uppercase tracking-widest block -mt-1">
                Real-time 1v1 Arena
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 px-3 py-1 bg-gray-950/60 border border-gray-900 rounded-full">
              <span className={`w-2 h-2 rounded-full ${connected ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]' : 'bg-rose-500 animate-pulse'}`} />
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                {connected ? 'Server Live' : 'Connecting'}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-grow py-8 px-4">
        {(!room || room.state === 'LOBBY') ? (
          <Lobby
            room={room}
            error={error}
            connected={connected}
            createRoom={createRoom}
            joinRoom={joinRoom}
            toggleReady={toggleReady}
            leaveRoom={leaveRoom}
            clearError={clearError}
            initialRoomId={initialRoomId}
          />
        ) : (
          <DuelArena
            room={room}
            syncSubmissions={syncSubmissions}
            requestRematch={requestRematch}
            leaveRoom={leaveRoom}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-gray-900/60 bg-[#080B11]/50 py-4 text-center mt-12">
        <p className="text-[10px] text-gray-600 font-medium tracking-wider uppercase flex items-center justify-center gap-1">
          Powered by the official Codeforces API <Sparkles className="w-3 h-3 text-blue-500" />
        </p>
      </footer>

      {/* Toast Notifications Stack */}
      <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2.5 max-w-sm w-full">
        {notifications.map((notif) => (
          <div 
            key={notif.id} 
            className={`p-4 rounded-xl shadow-2xl border text-xs font-bold flex items-center justify-between gap-3 animate-fade-in ${
              notif.type === 'success' 
                ? 'bg-[#0f1f18] text-emerald-400 border-emerald-900/40 shadow-emerald-950/20' 
                : notif.type === 'error'
                  ? 'bg-[#291313] text-rose-400 border-rose-900/40 shadow-rose-950/20'
                  : 'bg-[#121c2c] text-blue-400 border-blue-900/40 shadow-blue-950/20'
            }`}
          >
            <span>{notif.message}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default App;
