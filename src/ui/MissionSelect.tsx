import React, { useState } from 'react';
import { Lock, ArrowLeft, Play } from 'lucide-react';
import { MISSIONS } from '../systems/missions';
import { SaveData } from '../systems/types';
import { StarRating, TacticalButton, formatTime } from './components';

export function MissionSelect({
  save,
  onSelect,
  onBack,
}: {
  save: SaveData;
  onSelect: (missionId: number) => void;
  onBack: () => void;
}) {
  const [focusedId, setFocusedId] = useState(Math.min(save.lastMission, save.unlockedMission));
  const focused = MISSIONS.find((m) => m.id === focusedId) ?? MISSIONS[0];
  const unlocked = focused.id <= save.unlockedMission;
  const record = save.missionsCompleted[focused.id];

  return (
    <div className="fixed inset-0 z-30 flex flex-col bg-[rgba(9,11,12,0.92)] p-6 md:p-10 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between pb-5 border-b border-[rgba(154,168,152,0.18)]">
        <div className="flex items-center gap-4">
          <TacticalButton variant="ghost" onClick={onBack} className="px-3 py-1.5 flex items-center gap-2">
            <ArrowLeft size={16} /> Back
          </TacticalButton>
          <div>
            <div className="text-[11px] font-mono-num tracking-[0.2em] text-[#8dc46a] uppercase">
              Campaign Dossier
            </div>
            <h2 className="font-display text-3xl font-bold tracking-[0.06em] text-[#eef2ed]">
              Mission Select
            </h2>
          </div>
        </div>
        <div className="text-xs font-mono-num text-[#9aa39b]">
          Unlocked {save.unlockedMission} / 10
        </div>
      </div>

      {/* 2-Column split */}
      <div className="flex-1 min-h-0 mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Scrollable 10-mission list */}
        <div className="lg:col-span-5 overflow-y-auto th-scroll pr-2 flex flex-col gap-2">
          {MISSIONS.map((m) => {
            const isUnlocked = m.id <= save.unlockedMission;
            const rec = save.missionsCompleted[m.id];
            const isSelected = m.id === focusedId;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setFocusedId(m.id)}
                className={`w-full text-left p-3.5 border transition-colors cursor-pointer rounded-sm ${
                  isSelected
                    ? 'bg-[rgba(34,44,35,0.95)] border-[#8dc46a]'
                    : 'bg-[rgba(18,22,23,0.88)] border-[rgba(154,168,152,0.16)] hover:border-[rgba(141,196,106,0.5)]'
                } ${!isUnlocked ? 'opacity-55' : ''}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-num text-[11px] text-[#8dc46a] tracking-[0.14em]">
                    {m.code} · {m.difficulty}
                  </span>
                  {isUnlocked ? (
                    <StarRating stars={rec?.stars ?? 0} size={12} />
                  ) : (
                    <Lock size={13} className="text-[#7a827b]" />
                  )}
                </div>
                <div className="font-display text-xl tracking-[0.04em] text-[#eef2ed] mt-0.5">
                  {m.title}
                </div>
                <div className="text-[11px] text-[#9aa39b] truncate">{m.location}</div>
              </button>
            );
          })}
        </div>

        {/* Briefing preview panel */}
        <div className="lg:col-span-7 flex flex-col justify-between bg-[rgba(16,20,21,0.94)] border border-[rgba(154,168,152,0.2)] p-6 md:p-8 rounded-sm overflow-y-auto th-scroll">
          <div>
            <div className="text-xs font-mono-num tracking-[0.2em] text-[#e2a442] uppercase">
              {focused.operation}
            </div>
            <h3 className="font-display text-4xl md:text-5xl font-bold text-[#eef2ed] mt-1">
              {focused.title}
            </h3>
            <div className="mt-2 text-xs text-[#9aa39b] flex flex-wrap gap-2">
              <span>{focused.location}</span>
              <span>·</span>
              <span>{focused.timeOfDay}</span>
              <span>·</span>
              <span>Par {formatTime(focused.parTime)}</span>
            </div>

            <p className="mt-5 text-sm text-[#c4ccc3] leading-relaxed">{focused.briefing}</p>

            <div className="mt-6 pt-5 border-t border-[rgba(154,168,152,0.16)]">
              <div className="text-xs tracking-[0.16em] text-[#8dc46a] uppercase font-display mb-2.5">
                Primary Objectives
              </div>
              <ul className="flex flex-col gap-2 text-sm text-[#d4dcd3]">
                {focused.objectives.map((o, idx) => (
                  <li key={o.id} className="flex gap-3">
                    <span className="font-mono-num text-[#8dc46a]">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <div>
                      <div className="font-medium">{o.label}</div>
                      <div className="text-xs text-[#9aa39b]">{o.detail}</div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            {record?.completed && (
              <div className="mt-6 pt-4 border-t border-[rgba(154,168,152,0.16)] flex flex-wrap gap-6 text-xs font-mono-num text-[#b2bab2]">
                <span>BEST {formatTime(record.bestTime)}</span>
                <span>RATING {record.rating}</span>
                <span>ACCURACY {record.accuracy}%</span>
                <span>KILLS {record.kills}</span>
              </div>
            )}
          </div>

          <div className="mt-8 flex items-center justify-between gap-4">
            <div className="text-xs text-[#9aa39b]">
              Reward: <span className="font-mono-num text-[#e2a442]">{focused.rewardXP} XP</span>
            </div>
            <TacticalButton
              variant="primary"
              disabled={!unlocked}
              onClick={() => onSelect(focused.id)}
              className="flex items-center gap-2"
            >
              {unlocked ? (
                <>
                  <Play size={14} /> Deploy Mission
                </>
              ) : (
                <>
                  <Lock size={14} /> Complete Previous Mission
                </>
              )}
            </TacticalButton>
          </div>
        </div>
      </div>
    </div>
  );
}
