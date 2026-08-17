import React from 'react';
import { Trophy, Clock, Zap, MessageSquareCode } from 'lucide-react';

export default function Scoreboard({ room, currentPlayerHandle }) {
  const { players, feed, timeLeft, state } = room;
  const p1 = players.creator;
  const p2 = players.opponent;

  // Format time remaining (e.g., "14:59")
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Calculate scores
  const p1Score = p1.score || 0;
  const p2Score = p2?.score || 0;
  const totalPoints = room.problems.reduce((sum, p) => sum + p.points, 0);

  // Score bars calculation
  const p1Percent = totalPoints > 0 ? (p1Score / totalPoints) * 100 : 0;
  const p2Percent = totalPoints > 0 ? (p2Score / totalPoints) * 100 : 0;

  // Determine game status text
  let timerLabel = 'TIME REMAINING';
  let timerColor = 'text-blue-400';
  if (state === 'COUNTDOWN') {
    timerLabel = 'MATCH STARTING IN';
    timerColor = 'text-amber-500 animate-pulse';
  } else if (state === 'FINISHED') {
    timerLabel = 'MATCH FINISHED';
    timerColor = 'text-rose-500';
  }

  // Format relative solve time
  const formatRelativeTime = (timestamp) => {
    const diff = Date.now() - timestamp;
    const secs = Math.floor(diff / 1000);
    if (secs < 60) return 'just now';
    const mins = Math.floor(secs / 60);
    return `${mins}m ago`;
  };

  return (
    <div className="bg-[#121824] border border-gray-800 rounded-xl p-5 flex flex-col h-full justify-between">
      {/* Top Section: Timer */}
      <div className="text-center pb-5 border-b border-gray-800/60 mb-5">
        <span className="text-[10px] tracking-widest text-gray-500 font-bold uppercase block mb-1">
          {timerLabel}
        </span>
        <div className={`flex items-center justify-center gap-2 text-4xl font-extrabold tracking-mono ${timerColor}`}>
          <Clock className="w-8 h-8" />
          <span>{state === 'COUNTDOWN' ? room.countdown : formatTime(timeLeft)}</span>
        </div>
      </div>

      {/* Middle Section: Player Head-to-Head */}
      <div className="space-y-4 mb-6">
        {room.isSolo ? (
          <div className="space-y-4">
            <div className="bg-[#090d16] border border-gray-900 rounded-xl p-4 flex justify-between items-center gap-4">
              <div>
                <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider block mb-1">Your Total Score</span>
                <span className="text-3xl font-black text-white">{p1Score}</span>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider block mb-1">Problems Solved</span>
                <span className="text-lg font-black text-blue-400">
                  {room.problems.filter(p => p.solvedBy).length} <span className="text-xs font-semibold text-gray-500">/ {room.problems.length}</span>
                </span>
              </div>
            </div>

            {/* Score progress bar */}
            <div className="space-y-1.5 mt-3">
              <div className="flex justify-between text-[9px] text-gray-500 font-bold uppercase tracking-wider">
                <span>Progress</span>
                <span>{Math.round(p1Percent)}%</span>
              </div>
              <div className="w-full h-2 bg-gray-900 rounded-full overflow-hidden">
                <div 
                  className="bg-blue-600 h-full rounded-full transition-all duration-500 ease-out shadow-[0_0_8px_rgba(59,130,246,0.5)]" 
                  style={{ width: `${p1Percent}%` }} 
                />
              </div>
            </div>
          </div>
        ) : (
          <>
            <div className="flex justify-between items-center">
              {/* P1 Creator */}
              <div className="flex-1 text-left">
                <div className="flex items-center gap-1.5 mb-1">
                  <span className={`w-2.5 h-2.5 rounded-full ${p1.socketId ? 'bg-emerald-500' : 'bg-gray-600'}`} />
                  <span className="text-sm font-bold text-white max-w-[140px] truncate block" title={p1.handle}>
                    {p1.handle}
                  </span>
                  {p1.handle.toLowerCase() === currentPlayerHandle?.toLowerCase() && (
                    <span className="text-[9px] bg-blue-950/60 border border-blue-900/30 text-blue-400 px-1 py-0.2 rounded font-medium">YOU</span>
                  )}
                </div>
                <span className="text-3xl font-extrabold text-white">{p1Score}</span>
              </div>

              {/* VS Divider */}
              <div className="px-4 text-xs font-black text-gray-600 italic">VS</div>

              {/* P2 Opponent */}
              <div className="flex-1 text-right">
                {p2 ? (
                  <>
                    <div className="flex items-center justify-end gap-1.5 mb-1">
                      {p2.handle.toLowerCase() === currentPlayerHandle?.toLowerCase() && (
                        <span className="text-[9px] bg-blue-950/60 border border-blue-900/30 text-blue-400 px-1 py-0.2 rounded font-medium">YOU</span>
                      )}
                      <span className="text-sm font-bold text-white max-w-[140px] truncate block" title={p2.handle}>
                        {p2.handle}
                      </span>
                      <span className={`w-2.5 h-2.5 rounded-full ${p2.socketId ? 'bg-emerald-500' : 'bg-gray-600'}`} />
                    </div>
                    <span className="text-3xl font-extrabold text-white">{p2Score}</span>
                  </>
                ) : (
                  <div className="text-gray-500 text-xs italic">Waiting for opponent...</div>
                )}
              </div>
            </div>

            {/* Score comparison bar */}
            {p2 && (
              <div className="w-full h-2.5 bg-gray-900 rounded-full overflow-hidden flex">
                <div 
                  className="bg-blue-500 transition-all duration-500 ease-out" 
                  style={{ width: `${p1Percent}%` }} 
                />
                <div 
                  className="bg-gray-800 transition-all duration-500" 
                  style={{ width: `${100 - p1Percent - p2Percent}%` }} 
                />
                <div 
                  className="bg-orange-500 transition-all duration-500 ease-out ml-auto" 
                  style={{ width: `${p2Percent}%` }} 
                />
              </div>
            )}
          </>
        )}
      </div>

      {/* Bottom Section: Activity Feed */}
      <div className="flex-1 flex flex-col min-h-[220px]">
        <div className="flex items-center gap-1.5 mb-3">
          <MessageSquareCode className="w-4 h-4 text-gray-400" />
          <span className="text-xs font-bold text-gray-400 tracking-wider uppercase">Duel Activity Feed</span>
        </div>

        <div className="flex-1 bg-[#090d16] border border-gray-900 rounded-lg p-3 overflow-y-auto max-h-[260px] space-y-2">
          {feed.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-4">
              <Zap className="w-8 h-8 text-gray-700 mb-1" />
              <p className="text-xs text-gray-500">No submissions verified yet.</p>
              <p className="text-[10px] text-gray-600">Solve code on Codeforces and hit Sync Submissions.</p>
            </div>
          ) : (
            feed.map((item, index) => {
              const isP1 = item.handle.toLowerCase() === p1.handle.toLowerCase();
              return (
                <div 
                  key={index}
                  className="text-xs border-b border-gray-900/60 pb-2 last:border-0 last:pb-0"
                >
                  <div className="flex justify-between items-start mb-0.5">
                    <span className={`font-bold ${isP1 ? 'text-blue-400' : 'text-orange-400'}`}>
                      {item.handle}
                    </span>
                    <span className="text-[10px] text-gray-500 font-mono">
                      {formatRelativeTime(item.timestamp)}
                    </span>
                  </div>
                  <div className="text-gray-300">
                    Solved <span className="font-semibold text-white">"{item.problemName}"</span>
                    <span className="text-emerald-400 font-bold ml-1 font-mono">+{item.points} pts</span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
