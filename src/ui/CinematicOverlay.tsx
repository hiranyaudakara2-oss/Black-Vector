import React from 'react';
import { SkipForward } from 'lucide-react';
import { CinematicSnapshot } from '../systems/types';

export function CinematicOverlay({
  cinematic,
  onSkip,
}: {
  cinematic: CinematicSnapshot;
  onSkip: () => void;
}) {
  const pct = Math.round(cinematic.progress * 100);

  return (
    <div className="fixed inset-0 z-40 pointer-events-none overflow-hidden select-none">
      {/* Top cinematic letterbox bar */}
      <div className="fixed top-0 inset-x-0 h-[11vh] min-h-[64px] max-h-[104px] bg-[#040506] flex items-end justify-between px-6 sm:px-10 pb-3.5 border-b border-[rgba(154,168,152,0.12)]">
        <div className="flex flex-col">
          <span className="text-[10px] font-mono-num tracking-[0.26em] text-[#8dc46a] uppercase">
            {cinematic.missionCode && cinematic.missionTitle
              ? `${cinematic.missionCode} · ${cinematic.missionTitle}`
              : 'Black Vector · Team Hirusa'}
          </span>
          <span className="font-display text-lg sm:text-xl font-bold tracking-[0.14em] text-[#eef2ed] uppercase leading-tight">
            {cinematic.callsign} · {cinematic.methodLabel}
          </span>
        </div>

        {cinematic.canSkip && (
          <button
            type="button"
            onClick={onSkip}
            className="pointer-events-auto flex items-center gap-1.5 px-3.5 py-1.5 text-[11px] font-mono-num tracking-[0.14em] uppercase text-[#e7ebe6] hover:text-[#090c0a] hover:bg-[#8dc46a] border border-[rgba(154,168,152,0.34)] hover:border-[#8dc46a] bg-[rgba(14,18,17,0.9)] rounded-sm transition-colors cursor-pointer whitespace-nowrap"
          >
            <SkipForward size={13} />
            <span>Skip Cinematic</span>
          </button>
        )}
      </div>

      {/* Bottom cinematic letterbox bar with live phase label, radio subtitle & progress line */}
      <div className="fixed bottom-0 inset-x-0 h-[13vh] min-h-[82px] max-h-[124px] bg-[#040506] flex flex-col justify-center items-center px-6 sm:px-12 border-t border-[rgba(154,168,152,0.12)]">
        <div className="text-[10px] font-mono-num tracking-[0.28em] text-[#e2a442] uppercase">
          {cinematic.kind === 'insertion' ? 'Airborne Insertion' : 'Airborne Extraction'} · {cinematic.phaseLabel}
        </div>
        {cinematic.subtitle && (
          <p className="mt-1.5 text-xs sm:text-sm text-[#dce3db] text-center max-w-2xl leading-snug">
            “{cinematic.subtitle}”
          </p>
        )}

        {/* Thin timeline progress hairline along bottom edge */}
        <div className="fixed bottom-0 inset-x-0 h-[3px] bg-[rgba(154,168,152,0.16)]">
          <div
            className="h-full bg-[#8dc46a] transition-all duration-100"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* Smooth black fade curtain for opening & closing transitions */}
      {cinematic.fadeToBlack > 0.01 && (
        <div
          aria-hidden="true"
          className="fixed inset-0 bg-[#000000] pointer-events-none"
          style={{ opacity: Math.min(1, Math.max(0, cinematic.fadeToBlack)) }}
        />
      )}
    </div>
  );
}
