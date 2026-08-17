import React, { useState } from 'react';
import { Play, UserPlus, Copy, Check, Users, ShieldAlert, Award } from 'lucide-react';

export default function Lobby({ 
  room, 
  error, 
  connected, 
  createRoom, 
  joinRoom, 
  toggleReady, 
  leaveRoom,
  clearError,
  initialRoomId
}) {
  const [handle, setHandle] = useState('');
  const [roomIdInput, setRoomIdInput] = useState(initialRoomId || '');
  const [ratingRange, setRatingRange] = useState('800-1200');
  const [problemCount, setProblemCount] = useState(5);
  const [duration, setDuration] = useState(15);
  const [isSolo, setIsSolo] = useState(false);
  
  const [copied, setCopied] = useState(false);
  const [isCreating, setIsCreating] = useState(!initialRoomId); // Default to Join if Room ID is prefilled

  React.useEffect(() => {
    if (initialRoomId) {
      setRoomIdInput(initialRoomId);
      setIsCreating(false);
    }
  }, [initialRoomId]);

  const currentHandle = sessionStorage.getItem('cf_handle') || '';

  const handleCreate = (e) => {
    e.preventDefault();
    if (!handle.trim()) return;
    clearError();
    createRoom(handle.trim(), ratingRange, problemCount, duration, isSolo);
  };

  const handleJoin = (e) => {
    e.preventDefault();
    if (!handle.trim() || !roomIdInput.trim()) return;
    clearError();
    joinRoom(handle.trim(), roomIdInput.trim());
  };

  const copyInviteLink = () => {
    if (!room) return;
    const inviteUrl = `${window.location.origin}/?room=${room.id}`;
    navigator.clipboard.writeText(inviteUrl).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  // If already in a room and in LOBBY state
  if (room) {
    const isCreator = room.players.creator.handle.toLowerCase() === currentHandle.toLowerCase();
    const myReadyState = isCreator ? room.players.creator.ready : room.players.opponent?.ready || false;

    return (
      <div className="max-w-2xl mx-auto mt-10">
        <div className="bg-[#121824] border border-gray-800 rounded-2xl p-8 shadow-2xl relative overflow-hidden">
          
          {/* Neon background blur */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/5 rounded-full blur-3xl -z-10" />
          
          {/* Header */}
          <div className="text-center mb-8 border-b border-gray-800 pb-6">
            <h2 className="text-3xl font-extrabold tracking-tight text-white mb-2">MATCH LOBBY</h2>
            <p className="text-gray-400 text-sm">
              Rating Bracket: <span className="text-orange-400 font-semibold">{room.settings.ratingRange}</span> | 
              Problems: <span className="text-blue-400 font-semibold">{room.settings.problemCount}</span> | 
              Duration: <span className="text-emerald-400 font-semibold">{room.settings.duration}m</span>
              {room.isSolo && <span className="text-pink-500 font-semibold"> | Solo Mode</span>}
            </p>
          </div>

          {/* Room ID Sharing */}
          {room.isSolo ? (
            <div className="bg-[#090d16] border border-gray-900 rounded-xl p-4 mb-8 text-center">
              <span className="text-xs text-gray-500 font-bold tracking-widest block uppercase mb-1">Solo Room ID</span>
              <span className="text-2xl font-black text-blue-500 tracking-widest font-mono">{room.id}</span>
              <span className="text-[10px] text-gray-400 block mt-1">This is a private practice room. Opponents cannot join.</span>
            </div>
          ) : (
            <div className="bg-[#090d16] border border-gray-900 rounded-xl p-4 mb-8 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <span className="text-xs text-gray-500 font-bold tracking-widest block uppercase mb-1">Invite Player 2</span>
                <div className="flex items-center gap-2">
                  <span className="text-2xl font-black text-white tracking-widest font-mono">{room.id}</span>
                </div>
              </div>
              <button
                onClick={copyInviteLink}
                className="w-full sm:w-auto flex items-center justify-center gap-2 bg-[#1a2336] hover:bg-[#23304a] text-gray-200 hover:text-white px-4 py-2.5 rounded-lg border border-gray-800 transition-colors text-sm font-semibold"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-400" />
                    <span className="text-emerald-400">Copied Invite!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>Copy Invite Link</span>
                  </>
                )}
              </button>
            </div>
          )}

          {/* Players List */}
          <div className="space-y-4 mb-8">
            <h3 className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-3 flex items-center gap-1.5">
              <Users className="w-4 h-4" /> Players in Room
            </h3>
            
            {/* Player 1 (Creator) */}
            <div className="flex items-center justify-between bg-[#171f30] border border-gray-800 rounded-xl p-4">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-blue-500/10 flex items-center justify-center text-blue-400 font-black">1</div>
                <div>
                  <span className="text-white font-bold block">{room.players.creator.handle}</span>
                  <span className="text-[10px] text-blue-400 font-semibold uppercase tracking-wider">Host</span>
                </div>
              </div>
              <div>
                <span className={`px-3 py-1 rounded-full text-xs font-bold border ${
                  room.players.creator.ready 
                    ? 'bg-emerald-950/60 text-emerald-400 border-emerald-800/40' 
                    : 'bg-amber-950/60 text-amber-500 border-amber-900/40'
                }`}>
                  {room.players.creator.ready ? 'Ready' : 'Not Ready'}
                </span>
              </div>
            </div>

            {/* Player 2 (Opponent) */}
            {!room.isSolo && (
              room.players.opponent ? (
                <div className="flex items-center justify-between bg-[#171f30] border border-gray-800 rounded-xl p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-orange-500/10 flex items-center justify-center text-orange-400 font-black">2</div>
                    <div>
                      <span className="text-white font-bold block">{room.players.opponent.handle}</span>
                      <span className="text-[10px] text-orange-400 font-semibold uppercase tracking-wider">Challenger</span>
                    </div>
                  </div>
                  <div>
                    <span className={`px-3 py-1 rounded-full text-xs font-bold border ${
                      room.players.opponent.ready 
                        ? 'bg-emerald-950/60 text-emerald-400 border-emerald-800/40' 
                        : 'bg-amber-950/60 text-amber-500 border-amber-900/40'
                    }`}>
                      {room.players.opponent.ready ? 'Ready' : 'Not Ready'}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between bg-[#171f30]/40 border border-gray-900 border-dashed rounded-xl p-4">
                  <div className="flex items-center gap-3 text-gray-500">
                    <div className="w-8 h-8 rounded-full bg-gray-950 flex items-center justify-center font-bold">?</div>
                    <span className="text-xs italic">Waiting for opponent to connect...</span>
                  </div>
                </div>
              )
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-gray-800">
            <button
              onClick={() => toggleReady(currentHandle, room.id, !myReadyState)}
              disabled={!room.isSolo && !room.players.opponent}
              className={`flex-1 flex items-center justify-center gap-2 py-3 px-6 rounded-xl font-bold transition-all ${
                (!room.isSolo && !room.players.opponent)
                  ? 'bg-gray-800 text-gray-500 cursor-not-allowed border border-gray-950'
                  : myReadyState
                    ? 'bg-amber-600 hover:bg-amber-700 text-white shadow-lg shadow-amber-900/20'
                    : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-900/20'
              }`}
            >
              <Play className="w-5 h-5 fill-current" />
              <span>{myReadyState ? 'Cancel Ready' : 'Set Ready'}</span>
            </button>
            
            <button
              onClick={leaveRoom}
              className="py-3 px-6 rounded-xl font-semibold bg-[#1a2336] hover:bg-rose-950/40 hover:text-rose-400 hover:border-rose-900/30 text-gray-300 border border-gray-800 transition-colors"
            >
              Leave Room
            </button>
          </div>

          {!room.isSolo && !room.players.opponent && (
            <div className="mt-4 text-center">
              <span className="text-[10px] text-amber-500 font-semibold animate-pulse-slow">
                📌 Match starts automatically as soon as both players mark "Ready".
              </span>
            </div>
          )}

          {room.isSolo && (
            <div className="mt-4 text-center">
              <span className="text-[10px] text-blue-400 font-semibold animate-pulse-slow">
                📌 Click "Set Ready" to start your practice match.
              </span>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Not in a room: Show Join or Create form
  return (
    <div className="max-w-md mx-auto mt-8">
      {/* Platform Welcome Card */}
      <div className="bg-[#121824] border border-gray-800 rounded-2xl p-6 shadow-2xl mb-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/5 rounded-full blur-2xl" />
        <h2 className="text-xl font-extrabold text-white flex items-center gap-2 mb-3">
          <Award className="w-5 h-5 text-blue-500" /> Lockout Rules
        </h2>
        <ul className="text-xs text-gray-400 space-y-2 list-disc list-inside">
          <li>Problems are drawn from the chosen Codeforces difficulty.</li>
          <li>Points are locked to the <strong className="text-white">first player</strong> who solves the problem.</li>
          <li>Once a player solves a problem, it becomes <strong className="text-rose-400">locked</strong> for the opponent.</li>
          <li>Highest points at the end of the duration wins.</li>
        </ul>
      </div>

      <div className="bg-[#121824] border border-gray-800 rounded-2xl p-6 shadow-2xl">
        {/* Connection warning */}
        {!connected && (
          <div className="bg-rose-950/50 border border-rose-900/40 rounded-xl p-3 mb-5 flex items-center gap-2 text-rose-400 text-xs">
            <ShieldAlert className="w-4 h-4 flex-shrink-0" />
            <span>Server is offline or connecting. Please check express status.</span>
          </div>
        )}

        {/* Display backend errors */}
        {error && (
          <div className="bg-rose-950/50 border border-rose-900/40 rounded-xl p-3 mb-5 flex items-center gap-2 text-rose-400 text-xs">
            <ShieldAlert className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Form Tabs */}
        <div className="flex border-b border-gray-800 mb-6">
          <button
            onClick={() => { setIsCreating(true); clearError(); }}
            className={`flex-1 pb-3 text-sm font-bold border-b-2 transition-colors ${
              isCreating 
                ? 'border-blue-500 text-white font-extrabold' 
                : 'border-transparent text-gray-400 hover:text-gray-200'
            }`}
          >
            Create Match
          </button>
          <button
            onClick={() => { setIsCreating(false); clearError(); }}
            className={`flex-1 pb-3 text-sm font-bold border-b-2 transition-colors ${
              !isCreating 
                ? 'border-blue-500 text-white font-extrabold' 
                : 'border-transparent text-gray-400 hover:text-gray-200'
            }`}
          >
            Join Match
          </button>
        </div>

        {isCreating ? (
          /* CREATE ROOM FORM */
          <form onSubmit={handleCreate} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">
                Your Codeforces Handle
              </label>
              <input
                type="text"
                required
                placeholder="e.g. tourist"
                value={handle}
                onChange={(e) => setHandle(e.target.value)}
                className="w-full bg-[#090d16] border border-gray-800 focus:border-blue-500 focus:outline-none rounded-xl px-4 py-3 text-white placeholder-gray-600 transition-colors text-sm font-medium"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">
                Rating Range
              </label>
              <select
                value={ratingRange}
                onChange={(e) => setRatingRange(e.target.value)}
                className="w-full bg-[#090d16] border border-gray-800 focus:border-blue-500 focus:outline-none rounded-xl px-4 py-3 text-white transition-colors text-sm font-medium"
              >
                <option value="800-1200">800 - 1200 (Newbie & Pupil)</option>
                <option value="1200-1600">1200 - 1600 (Specialist)</option>
                <option value="1600-2000">1600 - 2000 (Expert)</option>
                <option value="2000+">2000+ (Master / Grandmaster)</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">
                  Problems
                </label>
                <select
                  value={problemCount}
                  onChange={(e) => setProblemCount(Number(e.target.value))}
                  className="w-full bg-[#090d16] border border-gray-800 focus:border-blue-500 focus:outline-none rounded-xl px-4 py-3 text-white transition-colors text-sm font-medium"
                >
                  <option value={3}>3 Problems</option>
                  <option value={5}>5 Problems</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">
                  Duration
                </label>
                <select
                  value={duration}
                  onChange={(e) => setDuration(Number(e.target.value))}
                  className="w-full bg-[#090d16] border border-gray-800 focus:border-blue-500 focus:outline-none rounded-xl px-4 py-3 text-white transition-colors text-sm font-medium"
                >
                  <option value={15}>15 Minutes</option>
                  <option value={30}>30 Minutes</option>
                  <option value={60}>60 Minutes</option>
                </select>
              </div>
            </div>

            {/* Solo Practice Mode */}
            <div className="flex items-center gap-2.5 bg-[#090d16]/80 border border-gray-800 rounded-xl px-4 py-3">
              <input
                type="checkbox"
                id="isSolo"
                checked={isSolo}
                onChange={(e) => setIsSolo(e.target.checked)}
                className="w-4 h-4 rounded border-gray-700 bg-gray-900 text-blue-600 focus:ring-blue-500 focus:ring-offset-gray-900 cursor-pointer"
              />
              <label htmlFor="isSolo" className="text-xs font-bold text-gray-300 select-none cursor-pointer">
                Solo Practice Mode (against the clock)
              </label>
            </div>

            <button
              type="submit"
              disabled={!connected}
              className={`w-full flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl text-sm font-extrabold transition-all shadow-lg text-white ${
                connected 
                  ? 'bg-blue-600 hover:bg-blue-700 shadow-blue-900/20' 
                  : 'bg-gray-800 text-gray-500 cursor-not-allowed border border-gray-950'
              }`}
            >
              {isSolo ? <Play className="w-4 h-4 fill-current animate-pulse" /> : <UserPlus className="w-4 h-4" />}
              <span>{isSolo ? 'Start Solo Practice' : 'Create Match Room'}</span>
            </button>
          </form>
        ) : (
          /* JOIN ROOM FORM */
          <form onSubmit={handleJoin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">
                Your Codeforces Handle
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Radewoosh"
                value={handle}
                onChange={(e) => setHandle(e.target.value)}
                className="w-full bg-[#090d16] border border-gray-800 focus:border-blue-500 focus:outline-none rounded-xl px-4 py-3 text-white placeholder-gray-600 transition-colors text-sm font-medium"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">
                Room ID
              </label>
              <input
                type="text"
                required
                placeholder="Enter 4-character Room ID"
                value={roomIdInput}
                onChange={(e) => setRoomIdInput(e.target.value)}
                className="w-full bg-[#090d16] border border-gray-800 focus:border-blue-500 focus:outline-none rounded-xl px-4 py-3 text-white placeholder-gray-600 transition-colors text-sm font-medium font-mono uppercase tracking-widest text-center"
                maxLength={4}
              />
            </div>

            <button
              type="submit"
              disabled={!connected}
              className={`w-full flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl text-sm font-extrabold transition-all shadow-lg text-white ${
                connected 
                  ? 'bg-blue-600 hover:bg-blue-700 shadow-blue-900/20' 
                  : 'bg-gray-800 text-gray-500 cursor-not-allowed border border-gray-950'
              }`}
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Join Arena</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
