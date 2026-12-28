import React from 'react';
import { Mic, Radio } from 'lucide-react';
import { KeyBindings, formatKeyLabel } from '../systems/controls';
import { RadioMessageSnapshot } from '../systems/types';

export function RadioHud({
  activeRadio,
  pttTransmitting,
  bindings,
}: {
  activeRadio: RadioMessageSnapshot | null;
  pttTransmitting: boolean;
  bindings: KeyBindings;
}) {
  const radioKey = formatKeyLabel(bindings.radio);

  if (!activeRadio && !pttTransmitting) {
    return (
      <div className="fixed bottom-[174px] left-4 flex items-center gap-1.5 px-2.5 py-1 bg-[rgba(10,14,14,0.72)] border border-[rgba(154,168,152,0.18)] rounded-sm text-[10px] font-mono-num text-[#9aa39b]">
        <Radio size={11} className="text-[#8dc46a]" />
        <span>[{radioKey}] RADIO PTT</span>
      </div>
    );
  }

  const isEnemy = activeRadio?.speaker === 'ENEMY';
  const accentBorder = pttTransmitting
    ? 'border-[#45c4f9]'
    : isEnemy
      ? 'border-[#de564b]'
      : 'border-[#8dc46a]';
  const accentText = pttTransmitting
    ? 'text-[#7fd9ff]'
    : isEnemy
      ? 'text-[#f29b93]'
      : 'text-[#a9e087]';

  return (
    <div
      className={`fixed bottom-[174px] left-4 w-[310px] max-w-[82vw] bg-[rgba(9,13,14,0.92)] border ${accentBorder} px-3 py-2.5 rounded-sm`}
    >
      {pttTransmitting ? (
        <div>
          <div className="flex items-center justify-between text-[10px] font-mono-num tracking-[0.16em] text-[#7fd9ff] uppercase">
            <span className="flex items-center gap-1.5">
              <Mic size={12} /> TRANSMITTING · VIPER-1
            </span>
            <span>RELEASE [{radioKey}]</span>
          </div>
          <div className="mt-1.5 grid grid-cols-3 gap-1.5 text-[10px] font-mono-num text-[#d5e8f2]">
            <span className="px-1.5 py-0.5 bg-[rgba(69,196,249,0.12)] border border-[rgba(69,196,249,0.3)] rounded-sm text-center">
              [1] Sitrep
            </span>
            <span className="px-1.5 py-0.5 bg-[rgba(69,196,249,0.12)] border border-[rgba(69,196,249,0.3)] rounded-sm text-center">
              [2] Ping
            </span>
            <span className="px-1.5 py-0.5 bg-[rgba(69,196,249,0.12)] border border-[rgba(69,196,249,0.3)] rounded-sm text-center">
              [3] Extract
            </span>
          </div>
        </div>
      ) : (
        activeRadio && (
          <div>
            <div className={`flex items-center justify-between text-[10px] font-mono-num tracking-[0.16em] uppercase ${accentText}`}>
              <span className="flex items-center gap-1.5">
                <Radio size={12} />
                <span>{activeRadio.callsign}</span>
              </span>
              <span className="flex items-end gap-[2px] h-2.5" aria-hidden="true">
                <span className="w-[2px] h-1.5 bg-current" />
                <span className="w-[2px] h-2.5 bg-current" />
                <span className="w-[2px] h-2 bg-current" />
                <span className="w-[2px] h-1 bg-current" />
              </span>
            </div>
            <p className="mt-1 text-xs text-[#e7ebe6] leading-snug">
              “{activeRadio.text}”
            </p>
          </div>
        )
      )}
    </div>
  );
}
