import React, { useState } from 'react';
import { BellOff, Power, Siren, X } from 'lucide-react';
import { ActiveAlarmSession } from '../systems/specOps';

const BREAKERS = [
  { id: 'pwr', label: 'Primary Bus PWR-A' },
  { id: 'siren', label: 'Acoustic Siren Array' },
  { id: 'strobe', label: 'Rotating Warning Beacons' },
];

export function AlarmShutdownModal({
  session,
  onFlipBreaker,
  onComplete,
  onAbort,
}: {
  session: ActiveAlarmSession;
  onFlipBreaker: () => void;
  onComplete: () => void;
  onAbort: () => void;
}) {
  const [disabled, setDisabled] = useState<Record<string, boolean>>({});
  const allOff = BREAKERS.every((b) => disabled[b.id]);

  const toggle = (id: string) => {
    if (disabled[id]) return;
    onFlipBreaker();
    const next = { ...disabled, [id]: true };
    setDisabled(next);
    if (BREAKERS.every((b) => next[b.id])) {
      window.setTimeout(() => onComplete(), 450);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(4,7,9,0.82)] pointer-events-auto select-none">
      <div className="w-[390px] max-w-[92vw] bg-[#130f0f] border border-[rgba(230,74,59,0.52)] rounded-sm shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 bg-[#1c1313] border-b border-[rgba(230,74,59,0.28)]">
          <div className="flex items-center gap-2">
            {allOff ? (
              <BellOff size={16} className="text-[#6ee08d]" />
            ) : (
              <Siren size={16} className="text-[#ff6b5e]" />
            )}
            <div>
              <div
                className={`text-[10px] font-mono-num tracking-[0.22em] uppercase ${
                  allOff ? 'text-[#6ee08d]' : 'text-[#ff6b5e]'
                }`}
              >
                {allOff ? 'Alarm Disabled' : 'Security Alarm Active'}
              </div>
              <div className="font-display text-sm font-bold tracking-[0.1em] text-[#eef2ed] uppercase">
                {session.label}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onAbort}
            aria-label="Close alarm panel"
            className="p-1 text-[#9ca4a2] hover:text-[#eef2ed] cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <div className="px-5 py-4 space-y-2.5">
          <p className="text-xs text-[#c7cfc9] mb-3">
            Shut down all three security relays to silence sirens and deactivate warning lights.
          </p>
          {BREAKERS.map((br) => {
            const isOff = Boolean(disabled[br.id]);
            return (
              <button
                key={br.id}
                type="button"
                disabled={isOff}
                onClick={() => toggle(br.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-sm border font-mono-num text-xs tracking-[0.08em] uppercase transition-colors cursor-pointer disabled:cursor-default ${
                  isOff
                    ? 'bg-[#142a1b] border-[#6ee08d] text-[#9bf5b2]'
                    : 'bg-[#221616] border-[rgba(230,74,59,0.42)] text-[#f2d4d1] hover:border-[#ff867a] hover:bg-[#2c1a1a]'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Power size={14} className={isOff ? 'text-[#6ee08d]' : 'text-[#ff6b5e]'} />
                  {br.label}
                </span>
                <span className={isOff ? 'text-[#6ee08d] font-bold' : 'text-[#ff867a] font-bold'}>
                  {isOff ? 'OFF' : 'CUT'}
                </span>
              </button>
            );
          })}
        </div>

        <div className="px-4 py-2.5 bg-[#0c0a0a] border-t border-[rgba(154,168,152,0.16)] flex justify-end">
          <button
            type="button"
            onClick={onAbort}
            className="px-3 py-1.5 text-[11px] font-mono-num tracking-[0.12em] uppercase border border-[rgba(154,168,152,0.34)] text-[#c8d0cb] rounded-sm cursor-pointer hover:border-[#e7ebe6]"
          >
            Close [ESC]
          </button>
        </div>
      </div>
    </div>
  );
}
