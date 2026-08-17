import React, { useState, useEffect } from 'react';
import ProblemCard from './ProblemCard';
import Scoreboard from './Scoreboard';
import { RefreshCw, LogOut, Award, HelpCircle, Trophy } from 'lucide-react';

export default function DuelArena({ room, syncSubmissions, requestRematch, leaveRoom }) {
  const { problems, state, id: roomId, players } = room;
  const currentHandle = sessionStorage.getItem('cf_handle') || '';
  const p1 = players.creator;
  const p2 = players.opponent;

  // Preloader State (Deep White style)
  const [progress, setProgress] = useState(0);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const duration = 1200; // 1.2s loading
    const interval = 12; // 12ms step
    const step = 100 / (duration / interval);

    const timer = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(timer);
          setTimeout(() => setIsLoaded(true), 250); // fade out preloader
          return 100;
        }
        return prev + step;
      });
    }, interval);

    return () => clearInterval(timer);
  }, []);

  const handleSync = () => {
    syncSubmissions(currentHandle, roomId);
  };

  const handleRematch = () => {
    requestRematch(currentHandle, roomId);
  };

  // Determine the winner
  const getWinnerInfo = () => {
    const p1Score = p1.score || 0;
    const p2Score = p2?.score || 0;

    if (p1Score > p2Score) {
      return { winner: p1.handle, isMe: p1.handle.toLowerCase() === currentHandle.toLowerCase(), score: p1Score, tie: false };
    } else if (p2Score > p1Score) {
      return { winner: p2.handle, isMe: p2.handle.toLowerCase() === currentHandle.toLowerCase(), score: p2Score, tie: false };
    }
    return { winner: 'Tie', isMe: false, score: p1Score, tie: true };
  };

  const winnerInfo = state === 'FINISHED' ? getWinnerInfo() : null;

  // Check rematch button text and readiness
  const hasRequestedRematch = room.rematchRequests?.includes(currentHandle);
  const opponentHandle = p1.handle.toLowerCase() === currentHandle.toLowerCase() ? p2?.handle : p1.handle;
  const opponentRequestedRematch = room.rematchRequests?.includes(opponentHandle);

  if (!isLoaded) {
    return (
      <div className="fixed inset-0 bg-[#080B11] z-50 flex flex-col items-center justify-center transition-opacity duration-300">
        <div className="w-64 text-left space-y-4">
          <div className="flex justify-between items-end">
            <span className="text-[10px] text-gray-500 font-bold tracking-widest uppercase">Initializing Arena</span>
            <span className="text-3xl font-black text-white font-mono">{Math.floor(progress)}%</span>
          </div>
          <div className="w-full h-[1px] bg-gray-900 overflow-hidden relative">
            <div 
              className="h-[1px] bg-blue-500 absolute left-0 top-0 transition-all duration-75"
              style={{ width: `${progress}%` }}
            />
          </div>
          <span className="text-[8px] text-gray-600 font-semibold tracking-wider block uppercase">
            {room.isSolo ? 'Building private practice sandbox' : 'Syncing duel sockets & problem sets'}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto mt-6 px-4 animate-fade-in-up">
      {/* Top Header Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-center bg-[#121824] border border-gray-800 rounded-xl p-4 mb-6 gap-4">
        <div>
          <span className="text-[10px] text-gray-500 font-bold tracking-widest uppercase block mb-0.5">ROOM #{roomId}</span>
          <h2 className="text-xl font-black text-white flex items-center gap-2">
            CF-LOCKOUT ARENA
          </h2>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          {state === 'IN_PROGRESS' && (
            <button
              onClick={handleSync}
              className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 px-5 rounded-lg text-sm transition-colors shadow-lg shadow-emerald-950/20"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Sync Submissions</span>
            </button>
          )}

          <button
            onClick={leaveRoom}
            className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-[#1a2336] hover:bg-rose-950/40 hover:text-rose-400 hover:border-rose-900/30 text-gray-300 border border-gray-800 py-2.5 px-4 rounded-lg text-sm font-semibold transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Leave Arena</span>
          </button>
        </div>
      </div>

      {/* Main Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left 2 Columns: Problem Grid */}
        <div className="lg:col-span-2">
          {state === 'COUNTDOWN' ? (
            /* COUNTDOWN STATE WATERMARK */
            <div className="bg-[#121824] border border-gray-800 rounded-xl p-16 text-center shadow-xl flex flex-col items-center justify-center min-h-[450px]">
              <div className="w-20 h-20 rounded-full bg-amber-500/10 flex items-center justify-center border border-amber-500/20 mb-6 animate-bounce">
                <HelpCircle className="w-10 h-10 text-amber-500" />
              </div>
              <h3 className="text-2xl font-black text-white mb-2">PREPARING ARENA</h3>
              <p className="text-gray-400 max-w-sm mx-auto text-sm leading-relaxed mb-6">
                Analyzing problems, verifying ratings, and locking targets. Get ready to solve!
              </p>
              <div className="text-5xl font-black text-amber-500 font-mono tracking-widest animate-pulse">
                {room.countdown}
              </div>
            </div>
          ) : (
            /* ACTIVE DUEL PROBLEM LIST */
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {problems.map((prob, index) => (
                <ProblemCard 
                  key={`${prob.contestId}-${prob.index}`}
                  problem={prob}
                  currentPlayerHandle={currentHandle}
                />
              ))}
            </div>
          )}
        </div>

        {/* Right 1 Column: Scoreboard */}
        <div className="lg:sticky lg:top-6">
          <Scoreboard 
            room={room} 
            currentPlayerHandle={currentHandle}
          />
        </div>
      </div>

      {/* 🏆 Game Over Modal */}
      {state === 'FINISHED' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-[#121824] border border-gray-800 rounded-2xl p-8 max-w-md w-full shadow-2xl relative text-center">
            
            {/* Background Light Accent */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 bg-blue-500/5 rounded-full blur-3xl -z-10" />

            <div className="w-16 h-16 rounded-full bg-blue-500/10 border border-blue-500/30 flex items-center justify-center mx-auto mb-4">
              <Trophy className="w-8 h-8 text-blue-500" />
            </div>

            <span className="text-[10px] tracking-widest font-bold text-gray-500 uppercase block mb-1">
              {room.isSolo ? 'Solo Practice Completed' : 'Duel Finished'}
            </span>
            
            <h3 className="text-3xl font-black text-white mb-2">
              {room.isSolo 
                ? 'PRACTICE COMPLETED! 🏆' 
                : winnerInfo.tie 
                  ? 'IT\'S A TIE!' 
                  : winnerInfo.isMe 
                    ? 'YOU WON! 🎉' 
                    : `${winnerInfo.winner} WINS!`}
            </h3>

            {/* Score Details */}
            {room.isSolo ? (
              <div className="bg-[#090d16] border border-gray-900 rounded-xl p-4 my-6 space-y-2">
                <div className="flex justify-between items-center text-sm">
                  <span className="text-gray-400 font-medium">Your Final Score</span>
                  <span className="text-white font-bold">{p1.score} pts</span>
                </div>
                <div className="border-t border-gray-800/40 my-1" />
                <div className="flex justify-between items-center text-sm">
                  <span className="text-gray-400 font-medium">Problems Solved</span>
                  <span className="text-blue-400 font-bold">
                    {problems.filter(p => p.solvedBy).length} / {problems.length}
                  </span>
                </div>
              </div>
            ) : (
              <div className="bg-[#090d16] border border-gray-900 rounded-xl p-4 my-6 space-y-2">
                <div className="flex justify-between items-center text-sm">
                  <span className="text-gray-400 font-medium">{p1.handle}</span>
                  <span className="text-white font-bold">{p1.score} pts</span>
                </div>
                <div className="border-t border-gray-800/40 my-1" />
                <div className="flex justify-between items-center text-sm">
                  <span className="text-gray-400 font-medium">{p2?.handle || 'Opponent'}</span>
                  <span className="text-white font-bold">{p2?.score || 0} pts</span>
                </div>
              </div>
            )}

            {/* Rematch Requests Banner */}
            {!room.isSolo && opponentRequestedRematch && !hasRequestedRematch && (
              <p className="text-xs text-amber-500 font-semibold mb-4 animate-pulse-slow">
                ⚡ {opponentHandle} requested a rematch! Click below to accept.
              </p>
            )}

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={handleRematch}
                disabled={!room.isSolo && hasRequestedRematch}
                className={`flex-1 py-3 px-4 rounded-xl text-sm font-extrabold transition-all border ${
                  (!room.isSolo && hasRequestedRematch)
                    ? 'bg-gray-800 text-gray-500 cursor-not-allowed border-gray-950'
                    : 'bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-900/20 border-transparent'
                }`}
              >
                {room.isSolo 
                  ? 'Play Again' 
                  : hasRequestedRematch 
                    ? 'Waiting for opponent...' 
                    : 'Rematch'}
              </button>

              <button
                onClick={leaveRoom}
                className="flex-1 py-3 px-4 rounded-xl text-sm font-semibold bg-[#1a2336] hover:bg-rose-950/40 hover:text-rose-400 hover:border-rose-900/30 text-gray-300 border border-gray-800 transition-colors"
              >
                Leave Room
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
