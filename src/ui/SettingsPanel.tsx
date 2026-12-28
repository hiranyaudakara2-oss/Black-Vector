import React, { useEffect, useState } from 'react';
import { ArrowLeft, Keyboard, Maximize2, RotateCcw } from 'lucide-react';
import {
  CONTROL_META,
  CONTROL_ORDER,
  ControlAction,
  DEFAULT_KEY_BINDINGS,
  formatKeyLabel,
  rebindKey,
} from '../systems/controls';
import { APPROVED_BG_MUSIC_URL, ApprovedMusicStatus } from '../game/audio';
import { GameSettings, GraphicsQuality } from '../systems/types';
import { getSaveStorageInfo } from '../systems/save';
import { TacticalButton } from './components';

const QUALITIES: GraphicsQuality[] = ['LOW', 'MEDIUM', 'HIGH', 'ULTRA'];

export function SettingsPanel({
  settings,
  onChange,
  onBack,
  onResetCampaign,
  compact = false,
  musicStatus = 'idle',
}: {
  settings: GameSettings;
  onChange: (next: GameSettings) => void;
  onBack: () => void;
  onResetCampaign?: () => void;
  compact?: boolean;
  musicStatus?: ApprovedMusicStatus;
}) {
  const [confirmReset, setConfirmReset] = useState(false);
  const [listeningAction, setListeningAction] = useState<ControlAction | null>(null);
  const [rebindNotice, setRebindNotice] = useState<string | null>(null);

  const update = <K extends keyof GameSettings>(key: K, val: GameSettings[K]) => {
    onChange({ ...settings, [key]: val });
  };

  useEffect(() => {
    if (!listeningAction) return;
    const onKey = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.code === 'Escape') {
        setListeningAction(null);
        setRebindNotice('Key rebinding cancelled.');
        return;
      }
      const res = rebindKey(settings.keyBindings, listeningAction, e.code);
      if (res.rejectedReason) {
        setRebindNotice(res.rejectedReason);
        return;
      }
      onChange({ ...settings, keyBindings: res.bindings });
      if (res.swappedWith) {
        setRebindNotice(
          `Bound ${CONTROL_META[listeningAction].label} to ${formatKeyLabel(e.code)} (swapped with ${CONTROL_META[res.swappedWith].label}).`
        );
      } else {
        setRebindNotice(`Bound ${CONTROL_META[listeningAction].label} to ${formatKeyLabel(e.code)}.`);
      }
      setListeningAction(null);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [listeningAction, onChange, settings]);

  const restoreDefaultControls = () => {
    setListeningAction(null);
    onChange({
      ...settings,
      mouseAimEnabled: true,
      mouseWheelSwitch: true,
      showControlHints: true,
      invertMouse: false,
      keyBindings: { ...DEFAULT_KEY_BINDINGS },
    });
    setRebindNotice('Default keyboard and mouse controls restored.');
  };

  const toggleFullscreen = () => {
    try {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen?.().catch(() => {});
      } else {
        document.exitFullscreen?.().catch(() => {});
      }
    } catch {
      // ignore
    }
  };

  return (
    <div
      className={`fixed inset-0 z-40 flex items-center justify-center p-6 ${
        compact ? 'bg-[rgba(7,9,10,0.88)]' : 'bg-[rgba(9,11,12,0.94)]'
      }`}
    >
      <div className="w-full max-w-3xl bg-[rgba(16,20,21,0.98)] border border-[rgba(154,168,152,0.24)] p-6 md:p-8 rounded-sm animate-fade-in max-h-[90vh] overflow-y-auto th-scroll">
        <div className="flex items-center justify-between pb-4 border-b border-[rgba(154,168,152,0.16)]">
          <div>
            <div className="text-[11px] font-mono-num tracking-[0.2em] text-[#8dc46a] uppercase">
              System Configuration
            </div>
            <h2 className="font-display text-3xl font-bold text-[#eef2ed]">Settings & Controls</h2>
          </div>
          <TacticalButton variant="ghost" onClick={onBack} className="px-3 py-1.5 flex items-center gap-2">
            <ArrowLeft size={15} /> Back
          </TacticalButton>
        </div>

        <div className="mt-6 flex flex-col gap-6 text-sm">
          {/* Graphics Quality */}
          <div>
            <div className="flex justify-between mb-2">
              <span className="text-[#c4ccc3]">Graphics Quality</span>
              <span className="font-mono-num text-[#8dc46a] text-xs">
                {settings.quality}
                {settings.autoQualityApplied ? ' · AUTO' : ''}
              </span>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {QUALITIES.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => update('quality', q)}
                  className={`py-2 text-xs font-mono-num border cursor-pointer rounded-sm transition-colors ${
                    settings.quality === q
                      ? 'bg-[#8dc46a] text-[#0a0c0b] border-[#8dc46a] font-semibold'
                      : 'bg-[rgba(26,31,30,0.85)] text-[#b2bab2] border-[rgba(154,168,152,0.2)] hover:border-[#8dc46a]'
                  }`}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          {/* Resolution Scale & Mouse Sensitivity */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <div className="flex justify-between mb-2">
                <span className="text-[#c4ccc3]">Resolution Scale</span>
                <span className="font-mono-num text-[#e7ebe6]">
                  {Math.round(settings.resolutionScale * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.5}
                max={1}
                step={0.05}
                value={settings.resolutionScale}
                onChange={(e) => update('resolutionScale', parseFloat(e.target.value))}
                className="th-slider"
              />
            </div>

            <div>
              <div className="flex justify-between mb-2">
                <span className="text-[#c4ccc3]">Mouse Sensitivity</span>
                <span className="font-mono-num text-[#e7ebe6]">
                  {settings.mouseSensitivity.toFixed(1)}×
                </span>
              </div>
              <input
                type="range"
                min={0.2}
                max={2.6}
                step={0.1}
                value={settings.mouseSensitivity}
                onChange={(e) => update('mouseSensitivity', parseFloat(e.target.value))}
                className="th-slider"
              />
            </div>

            <div>
              <div className="flex justify-between mb-2">
                <span className="text-[#c4ccc3]">Mobile Touch Sensitivity</span>
                <span className="font-mono-num text-[#e7ebe6]">
                  {(settings.mobileTouchSensitivity ?? 1.0).toFixed(1)}×
                </span>
              </div>
              <input
                type="range"
                min={0.4}
                max={2.4}
                step={0.1}
                value={settings.mobileTouchSensitivity ?? 1.0}
                onChange={(e) => update('mobileTouchSensitivity', parseFloat(e.target.value))}
                className="th-slider"
              />
            </div>

            <div>
              <div className="flex justify-between mb-2">
                <span className="text-[#c4ccc3]">Mobile Button Size</span>
                <span className="font-mono-num text-[#e7ebe6]">
                  {Math.round((settings.mobileButtonScale ?? 1.0) * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.75}
                max={1.35}
                step={0.05}
                value={settings.mobileButtonScale ?? 1.0}
                onChange={(e) => update('mobileButtonScale', parseFloat(e.target.value))}
                className="th-slider"
              />
            </div>

            <div className="md:col-span-2">
              <div className="flex justify-between mb-2">
                <span className="text-[#c4ccc3]">Mobile Control Position</span>
                <span className="font-mono-num text-[#8dc46a] text-xs uppercase">
                  {settings.mobileControlLayout ?? 'standard'}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    ['compact', 'Compact Edge'],
                    ['standard', 'Standard'],
                    ['elevated', 'Elevated Thumb'],
                  ] as const
                ).map(([layoutId, label]) => (
                  <button
                    key={layoutId}
                    type="button"
                    onClick={() => update('mobileControlLayout', layoutId)}
                    className={`py-2 text-xs font-mono-num border cursor-pointer rounded-sm transition-colors ${
                      (settings.mobileControlLayout ?? 'standard') === layoutId
                        ? 'bg-[#8dc46a] text-[#0a0c0b] border-[#8dc46a] font-semibold'
                        : 'bg-[rgba(26,31,30,0.85)] text-[#b2bab2] border-[rgba(154,168,152,0.2)] hover:border-[#8dc46a]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Control Toggles + Fullscreen */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 py-3 border-y border-[rgba(154,168,152,0.14)] text-xs">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.mouseAimEnabled}
                onChange={(e) => update('mouseAimEnabled', e.target.checked)}
                className="w-4 h-4 accent-[#8dc46a]"
              />
              <span className="text-[#c4ccc3]">Enable Mouse Look Controls</span>
            </label>

            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.invertMouse}
                onChange={(e) => update('invertMouse', e.target.checked)}
                className="w-4 h-4 accent-[#8dc46a]"
              />
              <span className="text-[#c4ccc3]">Invert Mouse Vertical Axis</span>
            </label>

            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.mouseWheelSwitch}
                onChange={(e) => update('mouseWheelSwitch', e.target.checked)}
                className="w-4 h-4 accent-[#8dc46a]"
              />
              <span className="text-[#c4ccc3]">Mouse Wheel Weapon Switch</span>
            </label>

            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.showControlHints}
                onChange={(e) => update('showControlHints', e.target.checked)}
                className="w-4 h-4 accent-[#8dc46a]"
              />
              <span className="text-[#c4ccc3]">Show Automatic Control Hints</span>
            </label>
          </div>

          {/* Interactive Key Bindings Editor */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2 text-[#eef2ed] font-display text-lg tracking-[0.06em]">
                <Keyboard size={16} className="text-[#8dc46a]" />
                <span>Keyboard Bindings</span>
              </div>
              <div className="flex items-center gap-2">
                <TacticalButton
                  variant="secondary"
                  onClick={restoreDefaultControls}
                  className="py-1.5 px-3 text-xs flex items-center gap-1.5"
                >
                  <RotateCcw size={12} /> Restore Defaults
                </TacticalButton>
                <TacticalButton
                  variant="secondary"
                  onClick={toggleFullscreen}
                  className="py-1.5 px-3 text-xs flex items-center gap-1.5"
                >
                  <Maximize2 size={12} /> Fullscreen
                </TacticalButton>
              </div>
            </div>

            {rebindNotice && (
              <div className="mb-3 px-3 py-1.5 bg-[rgba(141,196,106,0.1)] border border-[rgba(141,196,106,0.35)] text-[11px] font-mono-num text-[#c5e8ae] rounded-sm">
                {rebindNotice}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {CONTROL_ORDER.map((action) => {
                const meta = CONTROL_META[action];
                const isListening = listeningAction === action;
                const keyLabel = formatKeyLabel(settings.keyBindings[action]);
                return (
                  <div
                    key={action}
                    className="flex items-center justify-between gap-2 px-3 py-2 bg-[rgba(12,15,16,0.85)] border border-[rgba(154,168,152,0.16)] rounded-sm"
                  >
                    <div className="min-w-0">
                      <div className="text-xs text-[#e7ebe6] truncate">{meta.label}</div>
                      <div className="text-[10px] text-[#7c857e] truncate">{meta.group}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setListeningAction(isListening ? null : action);
                        setRebindNotice(isListening ? null : `Press a new key for ${meta.label} (ESC to cancel).`);
                      }}
                      className={`min-w-[74px] px-2.5 py-1 text-[11px] font-mono-num font-semibold rounded-[3px] border cursor-pointer transition-colors ${
                        isListening
                          ? 'bg-[#e2a442] text-[#090b0c] border-[#f0be65]'
                          : 'bg-[#1a2120] text-[#a9e087] border-[rgba(141,196,106,0.45)] hover:border-[#8dc46a]'
                      }`}
                    >
                      {isListening ? 'PRESS...' : keyLabel}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Audio Sliders */}
          <div className="pt-4 border-t border-[rgba(154,168,152,0.14)] grid grid-cols-1 md:grid-cols-2 gap-5">
            {(
              [
                ['masterVolume', 'Master Volume'],
                ['musicVolume', 'Music Volume'],
                ['sfxVolume', 'Sound Effects Volume'],
                ['ambienceVolume', 'Ambience Volume'],
              ] as const
            ).map(([key, label]) => (
              <div key={key}>
                <div className="flex justify-between mb-1.5">
                  <span className="text-[#c4ccc3] text-xs">{label}</span>
                  <span className="font-mono-num text-xs text-[#e7ebe6]">
                    {Math.round(settings[key] * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings[key]}
                  onChange={(e) => update(key, parseFloat(e.target.value))}
                  className="th-slider"
                />
              </div>
            ))}
          </div>

          {/* Approved Soundtrack Configuration */}
          <div className="pt-4 border-t border-[rgba(154,168,152,0.14)] flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs text-[#eef2ed] font-semibold">Approved Soundtrack</div>
                <div className="text-[11px] font-mono-num text-[#8f9b92]">
                  {musicStatus === 'missing'
                    ? 'Asset missing — import approved audio file path below'
                    : musicStatus === 'blocked'
                      ? 'Waiting for user gesture to start playback'
                      : musicStatus === 'playing'
                        ? 'Playing approved soundtrack (looped)'
                        : settings.musicEnabled === false
                          ? 'Soundtrack disabled'
                          : 'Ready'}
                </div>
              </div>
              <label className="flex items-center gap-2 cursor-pointer text-xs text-[#c4ccc3]">
                <input
                  type="checkbox"
                  checked={settings.musicEnabled !== false}
                  onChange={(e) => update('musicEnabled', e.target.checked)}
                  className="w-4 h-4 accent-[#8dc46a]"
                />
                <span>Enable Music</span>
              </label>
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={settings.musicUrl ?? ''}
                onChange={(e) => update('musicUrl', e.target.value)}
                placeholder={APPROVED_BG_MUSIC_URL}
                aria-label="Approved soundtrack file path"
                className="flex-1 px-3 py-1.5 text-xs font-mono-num bg-[rgba(10,13,14,0.9)] border border-[rgba(154,168,152,0.24)] focus:border-[#8dc46a] outline-none text-[#e7ebe6] rounded-sm"
              />
              {settings.musicUrl && (
                <button
                  type="button"
                  onClick={() => update('musicUrl', '')}
                  className="px-3 py-1.5 text-[11px] font-mono-num uppercase border border-[rgba(154,168,152,0.28)] hover:border-[#8dc46a] text-[#c4ccc3] rounded-sm cursor-pointer whitespace-nowrap"
                >
                  Use Default
                </button>
              )}
            </div>
            {musicStatus === 'missing' && (
              <div className="px-3 py-2 text-[11px] text-[#f3c16c] bg-[rgba(28,20,10,0.9)] border border-[rgba(226,164,66,0.4)] rounded-sm">
                Could not load the approved soundtrack file. BLACK VECTOR will not substitute unrelated music. Place the approved MP3 at{' '}
                <span className="font-mono-num">{APPROVED_BG_MUSIC_URL}</span> or enter its path above.
              </div>
            )}
          </div>

          {/* Save Storage Status */}
          <div className="pt-3 border-t border-[rgba(154,168,152,0.14)] flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-num text-[#8f9b92]">
            <span>{getSaveStorageInfo().mode}</span>
            <span className="text-[#8dc46a]">{getSaveStorageInfo().engine}</span>
          </div>

          {/* Reset progress (only on main menu settings) */}
          {onResetCampaign && (
            <div className="pt-4 border-t border-[rgba(154,168,152,0.14)] flex items-center justify-between gap-4">
              <span className="text-xs text-[#9aa39b]">Reset unlocked missions and statistics</span>
              {!confirmReset ? (
                <TacticalButton
                  variant="danger"
                  onClick={() => setConfirmReset(true)}
                  className="py-1.5 px-3 text-xs flex items-center gap-1.5"
                >
                  <RotateCcw size={13} /> Reset Campaign
                </TacticalButton>
              ) : (
                <div className="flex items-center gap-2">
                  <TacticalButton
                    variant="ghost"
                    onClick={() => setConfirmReset(false)}
                    className="py-1.5 px-3 text-xs"
                  >
                    Cancel
                  </TacticalButton>
                  <TacticalButton
                    variant="danger"
                    onClick={() => {
                      onResetCampaign();
                      setConfirmReset(false);
                    }}
                    className="py-1.5 px-3 text-xs"
                  >
                    Confirm Reset
                  </TacticalButton>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
