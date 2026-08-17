import React from 'react';
import { ExternalLink, Lock, CheckCircle2, AlertCircle } from 'lucide-react';

export default function ProblemCard({ problem, currentPlayerHandle }) {
  const { contestId, index, name, rating, tags, points, solvedBy } = problem;
  
  const isSolvedByMe = solvedBy && solvedBy.toLowerCase() === currentPlayerHandle?.toLowerCase();
  const isSolvedByOpponent = solvedBy && !isSolvedByMe;

  // Track cursor position inside card for spotlight animation
  const handleMouseMove = (e) => {
    const { currentTarget, clientX, clientY } = e;
    const { left, top } = currentTarget.getBoundingClientRect();
    const x = clientX - left;
    const y = clientY - top;
    currentTarget.style.setProperty('--mouse-x', `${x}px`);
    currentTarget.style.setProperty('--mouse-y', `${y}px`);
  };

  // Determine styling based on solved status
  let cardClass = 'bg-[#121824] border-gray-800 hover:bg-[#171f30] hover:border-gray-700/80';
  let badgeText = 'Unsolved';
  let badgeColor = 'bg-gray-800 text-gray-400 border-gray-700';
  let pointsColor = 'text-blue-400';
  let StatusIcon = null;

  if (isSolvedByMe) {
    cardClass = 'bg-[#102a1e] border-emerald-800/60 shadow-[0_0_15px_rgba(16,185,129,0.05)]';
    badgeText = 'Solved';
    badgeColor = 'bg-emerald-950/80 text-emerald-400 border-emerald-800/40';
    pointsColor = 'text-emerald-400';
    StatusIcon = <CheckCircle2 className="w-4 h-4 text-emerald-400" />;
  } else if (isSolvedByOpponent) {
    cardClass = 'bg-[#2a1313] border-rose-900/60 opacity-80 shadow-[0_0_15px_rgba(239,68,68,0.05)]';
    badgeText = 'Locked';
    badgeColor = 'bg-rose-950/80 text-rose-400 border-rose-900/40';
    pointsColor = 'text-rose-400 line-through';
    StatusIcon = <Lock className="w-4 h-4 text-rose-400" />;
  }

  const problemUrl = `https://codeforces.com/problemset/problem/${contestId}/${index}`;

  return (
    <div 
      onMouseMove={handleMouseMove}
      className={`border rounded-xl p-5 transition-premium spotlight-card flex flex-col justify-between ${cardClass}`}
    >
      <div>
        {/* Header: Points & Status */}
        <div className="flex justify-between items-start mb-3">
          <div className="flex items-center gap-2">
            <span className={`text-2xl font-bold tracking-tight ${pointsColor}`}>
              {points} <span className="text-sm font-medium text-gray-500">pts</span>
            </span>
          </div>
          
          <div className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-full border ${badgeColor}`}>
            {StatusIcon}
            <span>{badgeText}</span>
          </div>
        </div>

        {/* Title */}
        <h3 className="text-lg font-bold text-white mb-2 leading-snug">
          {index}. {name}
        </h3>

        {/* Rating */}
        <div className="flex items-center gap-2 mb-3">
          <span className="text-xs font-medium text-gray-400 uppercase tracking-wider">Rating:</span>
          <span className="text-sm font-semibold text-orange-400">{rating}</span>
        </div>

        {/* Tags */}
        <div className="flex flex-wrap gap-1.5 mb-4">
          {tags.map((tag) => (
            <span 
              key={tag} 
              className="text-[10px] bg-[#1a2336] text-gray-300 px-2 py-0.5 rounded border border-gray-800"
            >
              {tag}
            </span>
          ))}
        </div>
      </div>

      {/* Action Footer */}
      <div className="pt-3 border-t border-gray-800/40 mt-auto flex justify-between items-center">
        {isSolvedByOpponent ? (
          <span className="text-xs text-rose-400 font-medium flex items-center gap-1">
            <AlertCircle className="w-3.5 h-3.5" /> Solved by {solvedBy}
          </span>
        ) : isSolvedByMe ? (
          <span className="text-xs text-emerald-400 font-medium flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" /> Solved by you!
          </span>
        ) : (
          <span className="text-xs text-gray-500">Open to solve</span>
        )}

        <a 
          href={problemUrl} 
          target="_blank" 
          rel="noopener noreferrer" 
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors duration-200 ${
            isSolvedByOpponent 
              ? 'bg-gray-800/50 text-gray-500 cursor-not-allowed border border-gray-800' 
              : isSolvedByMe 
                ? 'bg-emerald-950/40 text-emerald-400 border border-emerald-800/30 hover:bg-emerald-950/80'
                : 'bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-900/10'
          }`}
          onClick={(e) => isSolvedByOpponent && e.preventDefault()}
        >
          <span>Solve</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>
    </div>
  );
}
