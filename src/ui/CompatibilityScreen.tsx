import React from 'react';
import { AlertTriangle, CheckCircle2, RefreshCw, ShieldAlert, XCircle } from 'lucide-react';
import { BrowserCapabilities } from '../systems/device';

export function CompatibilityScreen({
  capabilities,
  onRetry,
}: {
  capabilities: BrowserCapabilities;
  onRetry: () => void;
}) {
  const checks = [
    {
      label: '3D Graphics (WebGL2 / WebGL1)',
      ok: capabilities.webgl,
      detail: capabilities.webgl2
        ? 'WebGL 2 Ready'
        : capabilities.webgl1
          ? 'WebGL 1 Fallback'
          : 'Unavailable',
    },
    {
      label: 'Web Audio Engine',
      ok: capabilities.audio,
      detail: capabilities.audio ? 'Supported' : 'Restricted',
    },
    {
      label: 'Campaign Save Storage',
      ok: capabilities.indexedDB || capabilities.localStorage,
      detail: capabilities.indexedDB
        ? 'IndexedDB + Local Storage'
        : capabilities.localStorage
          ? 'Local Storage'
          : 'Session Only',
    },
    {
      label: capabilities.touch ? 'Touch Controls' : 'Pointer Lock FPS Input',
      ok: capabilities.touch || capabilities.pointerLock,
      detail: capabilities.touch
        ? 'Touch Detected'
        : capabilities.pointerLock
          ? 'Pointer Lock Ready'
          : 'Drag-Look Fallback',
    },
  ];

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      className="fixed inset-0 z-[100] bg-[#07090a] text-[#eef2ed] flex items-center justify-center p-5 overflow-y-auto th-scroll"
    >
      <div className="w-full max-w-xl bg-[rgba(14,18,19,0.98)] border border-[rgba(222,86,75,0.45)] p-6 md:p-8 rounded-sm">
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-[rgba(154,168,152,0.16)]">
          <div>
            <div className="text-[11px] font-mono-num tracking-[0.24em] text-[#e2a442] uppercase">
              TEAM HIRUSA · BLACK VECTOR
            </div>
            <h1 className="mt-1 font-display text-2xl md:text-3xl font-bold uppercase tracking-[0.06em] flex items-center gap-2.5">
              <ShieldAlert size={24} className="text-[#de564b] shrink-0" />
              <span>Browser Compatibility Required</span>
            </h1>
          </div>
          <div className="text-right text-[11px] font-mono-num text-[#9aa898] shrink-0">
            <div>{capabilities.browserName}</div>
            <div>{capabilities.platformName}</div>
          </div>
        </div>

        <p className="mt-4 text-sm text-[#c4ccc3] leading-relaxed">
          BLACK VECTOR requires hardware-accelerated WebGL 3D graphics to render its tactical campaign environments.
        </p>

        {capabilities.blockingReasons.length > 0 && (
          <div className="mt-4 p-3.5 bg-[rgba(62,20,18,0.45)] border border-[rgba(222,86,75,0.45)] rounded-sm">
            <div className="flex items-center gap-2 text-xs font-mono-num text-[#ff9f96] uppercase tracking-[0.12em]">
              <AlertTriangle size={14} />
              <span>Detected Issue</span>
            </div>
            <ul className="mt-1.5 space-y-1 text-xs text-[#f5d0cc]">
              {capabilities.blockingReasons.map((reason) => (
                <li key={reason}>{reason}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {checks.map((item) => (
            <div
              key={item.label}
              className="px-3 py-2.5 bg-[rgba(10,13,14,0.85)] border border-[rgba(154,168,152,0.18)] rounded-sm flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="text-xs text-[#eef2ed] truncate">{item.label}</div>
                <div className="text-[10px] font-mono-num text-[#8f9b92]">{item.detail}</div>
              </div>
              {item.ok ? (
                <CheckCircle2 size={16} className="text-[#8dc46a] shrink-0" />
              ) : (
                <XCircle size={16} className="text-[#de564b] shrink-0" />
              )}
            </div>
          ))}
        </div>

        <div className="mt-5 p-3.5 bg-[rgba(18,24,22,0.75)] border border-[rgba(141,196,106,0.22)] rounded-sm text-xs text-[#b9c2b9] space-y-1.5">
          <div className="font-mono-num text-[10px] uppercase tracking-[0.18em] text-[#8dc46a]">
            How To Enable 3D Gameplay
          </div>
          <p>1. Enable Hardware Acceleration / Graphics Acceleration in your browser settings.</p>
          <p>2. Close unused heavy tabs or switch to Google Chrome, Microsoft Edge, Firefox, or Safari.</p>
          <p>3. On mobile devices, disable strict battery-saver WebGL blocking if active.</p>
        </div>

        <div className="mt-6 flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            onClick={onRetry}
            className="flex-1 py-2.5 px-4 bg-[#8dc46a] hover:bg-[#9fd67c] text-[#090c0a] font-display text-sm font-bold tracking-[0.14em] uppercase rounded-sm cursor-pointer flex items-center justify-center gap-2"
          >
            <RefreshCw size={15} />
            <span>Retry Capability Check</span>
          </button>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="py-2.5 px-4 bg-[rgba(24,30,29,0.9)] border border-[rgba(154,168,152,0.3)] hover:border-[#8dc46a] text-[#eef2ed] font-display text-sm tracking-[0.14em] uppercase rounded-sm cursor-pointer"
          >
            Reload Page
          </button>
        </div>
      </div>
    </div>
  );
}
