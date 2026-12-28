import React, { useEffect, useMemo, useState } from 'react';
import { Lock, ShieldAlert, Terminal, Unlock, X } from 'lucide-react';
import { ActiveHackSession } from '../systems/specOps';

function buildSequence(length: number, seed: number): number[] {
  const pool = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  let s = Math.max(1, seed);
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, length);
}

const NODE_LABELS = ['A1', 'A2', 'A3', 'B1', 'B2', 'B3', 'C1', 'C2', 'C3'];

export function HackingModal({
  session,
  onPlayKey,
  onSuccess,
  onFail,
  onAbort,
}: {
  session: ActiveHackSession;
  onPlayKey: (pitch?: number) => void;
  onSuccess: () => void;
  onFail: () => void;
  onAbort: () => void;
}) {
  const seqLen = session.difficulty === 3 ? 5 : session.difficulty === 2 ? 4 : 3;
  const maxTime = session.difficulty === 3 ? 16 : session.difficulty === 2 ? 18 : 20;

  const [roundSeed, setRoundSeed] = useState(() => Date.now() % 100000);
  const sequence = useMemo(() => buildSequence(seqLen, roundSeed), [seqLen, roundSeed]);

  const [phase, setPhase] = useState<'preview' | 'input' | 'success' | 'fail'>('preview');
  const [previewIdx, setPreviewIdx] = useState(0);
  const [inputIdx, setInputIdx] = useState(0);
  const [timeLeft, setTimeLeft] = useState(maxTime);
  const [clickedWrong, setClickedWrong] = useState<number | null>(null);

  // Flash encrypted sequence pattern sequentially during preview phase
  useEffect(() => {
    if (phase !== 'preview') return;
    setPreviewIdx(0);
    let step = 0;
    const id = window.setInterval(() => {
      step++;
      if (step <= sequence.length) {
        setPreviewIdx(step);
        onPlayKey(0.85 + step * 0.08);
      } else {
        window.clearInterval(id);
        setPhase('input');
      }
    }, 520);
    return () => window.clearInterval(id);
  }, [phase, sequence, onPlayKey]);

  // Countdown timer during player input
  useEffect(() => {
    if (phase !== 'input') return;
    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 0.1) {
          window.clearInterval(id);
          setPhase('fail');
          onFail();
          return 0;
        }
        return Math.max(0, prev - 0.1);
      });
    }, 100);
    return () => window.clearInterval(id);
  }, [phase, onFail]);

  const handleNodeClick = (node: number) => {
    if (phase !== 'input') return;
    if (sequence[inputIdx] === node) {
      onPlayKey(1.0 + inputIdx * 0.12);
      const next = inputIdx + 1;
      setInputIdx(next);
      if (next >= sequence.length) {
        setPhase('success');
        window.setTimeout(() => onSuccess(), 620);
      }
    } else {
      setClickedWrong(node);
      onPlayKey(0.42);
      setPhase('fail');
      onFail();
    }
  };

  const handleRetry = () => {
    setClickedWrong(null);
    setInputIdx(0);
    setTimeLeft(maxTime);
    setRoundSeed((prev) => (prev + 137) % 100000);
    setPhase('preview');
  };

  const activePreviewNode =
    phase === 'preview' && previewIdx > 0 && previewIdx <= sequence.length
      ? sequence[previewIdx - 1]
      : null;

  const progressPct = Math.round((inputIdx / sequence.length) * 100);
  const timePct = Math.max(0, Math.min(100, (timeLeft / maxTime) * 100));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(4,7,9,0.82)] pointer-events-auto select-none">
      <div className="w-[410px] max-w-[92vw] bg-[#0c1214] border border-[rgba(69,196,249,0.45)] rounded-sm shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 bg-[#11191d] border-b border-[rgba(69,196,249,0.22)]">
          <div className="flex items-center gap-2">
            <Terminal size={16} className="text-[#45c4f9]" />
            <div>
              <div className="text-[10px] font-mono-num tracking-[0.22em] text-[#45c4f9] uppercase">
                Security Override · Lv.{session.difficulty}
              </div>
              <div className="font-display text-sm font-bold tracking-[0.1em] text-[#eef2ed] uppercase">
                {session.label}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onAbort}
            aria-label="Abort hacking"
            className="p-1 text-[#8b989a] hover:text-[#eef2ed] cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {/* Status & timer bar */}
        <div className="px-4 pt-3 pb-2">
          <div className="flex items-center justify-between text-[11px] font-mono-num mb-1.5">
            <span
              className={
                phase === 'success'
                  ? 'text-[#6ee08d]'
                  : phase === 'fail'
                    ? 'text-[#ff6b5e]'
                    : 'text-[#e2a442]'
              }
            >
              {phase === 'preview'
                ? 'MEMORIZE ACCESS PATTERN'
                : phase === 'input'
                  ? `ENTER NODE ${inputIdx + 1} OF ${sequence.length}`
                  : phase === 'success'
                    ? 'ACCESS GRANTED'
                    : 'SECURITY BREACH — ALERT RAISED'}
            </span>
            <span className="text-[#cfd6d1]">{timeLeft.toFixed(1)}s</span>
          </div>
          <div className="h-1.5 w-full bg-[#1a2428] overflow-hidden">
            <div
              className="h-full transition-all duration-100"
              style={{
                width: `${phase === 'success' ? 100 : timePct}%`,
                backgroundColor:
                  phase === 'success' ? '#6ee08d' : phase === 'fail' ? '#e64a3b' : '#45c4f9',
              }}
            />
          </div>
        </div>

        {/* 3x3 Interactive Node Matrix */}
        <div className="grid grid-cols-3 gap-2.5 px-6 py-4">
          {NODE_LABELS.map((lbl, idx) => {
            const isPreview = activePreviewNode === idx;
            const matchedOrder = sequence.slice(0, inputIdx).indexOf(idx);
            const isMatched = matchedOrder >= 0;
            const isWrong = clickedWrong === idx && phase === 'fail';

            return (
              <button
                key={lbl}
                type="button"
                disabled={phase !== 'input'}
                onClick={() => handleNodeClick(idx)}
                className={`h-16 rounded-sm font-mono-num text-sm font-bold tracking-[0.14em] border transition-colors cursor-pointer disabled:cursor-default flex flex-col items-center justify-center gap-0.5 ${
                  isWrong
                    ? 'bg-[#5c1c18] border-[#ff5b4f] text-[#ffd4d0]'
                    : isMatched
                      ? 'bg-[#193b25] border-[#6ee08d] text-[#9bf5b2]'
                      : isPreview
                        ? 'bg-[#17485c] border-[#45c4f9] text-[#ffffff]'
                        : 'bg-[#141d21] border-[rgba(154,168,152,0.28)] text-[#b8c4c2] hover:border-[#45c4f9] hover:bg-[#19282e]'
                }`}
              >
                <span>{lbl}</span>
                {isMatched && (
                  <span className="text-[10px] text-[#6ee08d]">#{matchedOrder + 1}</span>
                )}
              </button>
            );
          })}
        </div>

        {/* Progress & Footer Controls */}
        <div className="px-4 py-3 bg-[#090e10] border-t border-[rgba(154,168,152,0.16)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-[11px] font-mono-num text-[#9ca8a4]">
            {phase === 'success' ? (
              <Unlock size={14} className="text-[#6ee08d]" />
            ) : phase === 'fail' ? (
              <ShieldAlert size={14} className="text-[#ff6b5e]" />
            ) : (
              <Lock size={14} className="text-[#45c4f9]" />
            )}
            <span>{progressPct}% DECRYPTED</span>
          </div>

          <div className="flex items-center gap-2">
            {phase === 'fail' && (
              <button
                type="button"
                onClick={handleRetry}
                className="px-3 py-1.5 text-[11px] font-mono-num tracking-[0.12em] uppercase bg-[#e2a442] text-[#090b0c] font-bold rounded-sm cursor-pointer hover:bg-[#f0be65]"
              >
                Retry
              </button>
            )}
            <button
              type="button"
              onClick={onAbort}
              className="px-3 py-1.5 text-[11px] font-mono-num tracking-[0.12em] uppercase border border-[rgba(154,168,152,0.34)] text-[#c8d0cb] rounded-sm cursor-pointer hover:border-[#e7ebe6]"
            >
              Exit [ESC]
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
