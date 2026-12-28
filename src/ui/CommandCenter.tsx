import React, { useEffect, useState } from 'react';
import {
  Crosshair,
  MapPin,
  Play,
  Radio,
  Shield,
  Users,
  Volume2,
  CloudSun,
  Plane,
  Truck,
  Footprints,
  Anchor,
  ArrowLeft,
  FastForward,
} from 'lucide-react';
import { KeyBindings, formatKeyLabel } from '../systems/controls';
import {
  DIFFICULTY_CONFIGS,
  DIFFICULTY_ORDER,
  DifficultyId,
  GADGET_CONFIGS,
  LoadoutConfig,
  OPTIC_CONFIGS,
  OpticId,
  PRIMARY_WEAPON_CHOICES,
  TacticalGadgetId,
} from '../systems/loadout';
import { getMissionOperation } from '../systems/operations';
import { MissionDef } from '../systems/types';
import { WEAPONS } from '../systems/weapons';
import { TacticalButton } from './components';

export function CommandCenter({
  mission,
  bindings,
  difficulty,
  loadout,
  onDifficultyChange,
  onLoadoutChange,
  onPlayVoice,
  onStopVoice,
  onDeploy,
  onBack,
}: {
  mission: MissionDef;
  bindings: KeyBindings;
  difficulty: DifficultyId;
  loadout: LoadoutConfig;
  onDifficultyChange: (next: DifficultyId) => void;
  onLoadoutChange: (next: LoadoutConfig) => void;
  onPlayVoice: (text: string, role: 'COMMAND' | 'SQUAD' | 'ENEMY' | 'PLAYER') => void;
  onStopVoice: () => void;
  onDeploy: () => void;
  onBack: () => void;
}) {
  const op = getMissionOperation(mission.id);
  const diffCfg = DIFFICULTY_CONFIGS[difficulty];
  const [stage, setStage] = useState<'overview' | 'radio'>('overview');
  const [lineIdx, setLineIdx] = useState(0);
  const [radioActive, setRadioActive] = useState(false);

  const k = (a: keyof KeyBindings) => formatKeyLabel(bindings[a]);
  const currentLine = op.briefingLines[lineIdx];

  useEffect(() => {
    return () => {
      onStopVoice();
    };
  }, [onStopVoice]);

  useEffect(() => {
    if (stage !== 'radio' || !currentLine) return;
    setRadioActive(true);
    onPlayVoice(currentLine.text, currentLine.speaker);
    const estMs = Math.max(3600, currentLine.text.length * 64);
    const t = window.setTimeout(() => {
      if (lineIdx < op.briefingLines.length - 1) {
        setLineIdx((prev) => prev + 1);
      } else {
        setRadioActive(false);
      }
    }, estMs);
    return () => window.clearTimeout(t);
  }, [stage, lineIdx, currentLine, op.briefingLines.length, onPlayVoice]);

  const startRadioBriefing = () => {
    setLineIdx(0);
    setStage('radio');
  };

  const skipBriefing = () => {
    onStopVoice();
    setRadioActive(false);
    setLineIdx(op.briefingLines.length - 1);
  };

  const DeployIcon =
    op.deploymentMethod === 'helicopter'
      ? Plane
      : op.deploymentMethod === 'vehicle'
        ? Truck
        : op.deploymentMethod === 'transport_dock'
          ? Anchor
          : Footprints;

  // Map real mission bounds onto SVG 320×260 tactical board
  const mapW = 360;
  const mapH = 290;
  const pad = 22;
  const toSvg = (wx: number, wz: number): [number, number] => {
    const b = mission.bounds;
    const x = pad + ((wx + b) / (b * 2)) * (mapW - pad * 2);
    const y = pad + ((wz + b) / (b * 2)) * (mapH - pad * 2);
    return [x, y];
  };

  const [sx, sy] = toSvg(mission.playerSpawn[0], mission.playerSpawn[2]);

  return (
    <div
      className="fixed inset-0 z-30 flex flex-col justify-between p-5 md:p-8 overflow-y-auto th-scroll"
      style={{
        background:
          'linear-gradient(180deg, rgba(7,10,11,0.96) 0%, rgba(9,13,13,0.94) 55%, rgba(6,8,9,0.97) 100%)',
      }}
    >
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[rgba(154,168,152,0.18)] pb-3">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-mono-num tracking-[0.22em] text-[#e2a442] uppercase">
            <span>TEAM HIRUSA</span>
            <span className="text-[#4a524d]">·</span>
            <span>MILITARY COMMAND CENTER</span>
            <span className="text-[#4a524d]">·</span>
            <span>{mission.code}</span>
          </div>
          <h2 className="font-display text-4xl md:text-5xl font-bold text-[#eef2ed] leading-none mt-1">
            {mission.operation}
          </h2>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-3 py-1.5 bg-[rgba(16,22,20,0.92)] border border-[rgba(141,196,106,0.35)] text-xs font-mono-num text-[#a9e087] rounded-sm">
            STAGE {stage === 'overview' ? '1 / 2 · INTEL REVIEW' : '2 / 2 · RADIO BRIEFING'}
          </div>
          <TacticalButton variant="ghost" onClick={onBack} className="px-3 py-1.5 text-xs flex items-center gap-1.5">
            <ArrowLeft size={14} /> Cancel
          </TacticalButton>
        </div>
      </div>

      {/* Main Tactical Grid */}
      <div className="my-4 grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch flex-1 min-h-0">
        {/* Left: Large Tactical Operation Map */}
        <div className="lg:col-span-6 bg-[rgba(10,14,15,0.94)] border border-[rgba(154,168,152,0.24)] rounded-sm p-4 flex flex-col">
          <div className="flex items-center justify-between text-[11px] font-mono-num tracking-[0.16em] text-[#8dc46a] uppercase mb-2.5">
            <span className="flex items-center gap-1.5">
              <MapPin size={13} /> Tactical Sector Map — {mission.location}
            </span>
            <span className="text-[#9aa39b]">{mission.bounds * 2}m × {mission.bounds * 2}m</span>
          </div>

          <div className="flex-1 flex items-center justify-center bg-[#090d0e] border border-[rgba(141,196,106,0.16)] rounded-sm p-2 min-h-[260px]">
            <svg viewBox={`0 0 ${mapW} ${mapH}`} className="w-full h-full max-h-[340px]">
              {/* Tactical grid */}
              {[0.2, 0.4, 0.6, 0.8].map((f) => (
                <g key={f} stroke="rgba(141,196,106,0.08)" strokeWidth="1">
                  <line x1={pad + f * (mapW - pad * 2)} y1={pad} x2={pad + f * (mapW - pad * 2)} y2={mapH - pad} />
                  <line x1={pad} y1={pad + f * (mapH - pad * 2)} x2={mapW - pad} y2={pad + f * (mapH - pad * 2)} />
                </g>
              ))}
              {/* Sector border */}
              <rect
                x={pad}
                y={pad}
                width={mapW - pad * 2}
                height={mapH - pad * 2}
                fill="none"
                stroke="rgba(226,164,66,0.35)"
                strokeDasharray="6 4"
              />

              {/* Roads */}
              {(mission.roads ?? []).map((rd, idx) => {
                const [rx, ry] = toSvg(rd.pos[0], rd.pos[2]);
                const w = (rd.width / (mission.bounds * 2)) * (mapW - pad * 2);
                const l = (rd.length / (mission.bounds * 2)) * (mapH - pad * 2);
                return (
                  <rect
                    key={idx}
                    x={rx - w / 2}
                    y={ry - l / 2}
                    width={Math.max(2, w)}
                    height={Math.max(4, l)}
                    transform={`rotate(${-((rd.rotY ?? 0) * 180) / Math.PI} ${rx} ${ry})`}
                    fill={rd.kind === 'dirt' ? 'rgba(130,108,76,0.42)' : 'rgba(92,102,108,0.52)'}
                  />
                );
              })}

              {/* Buildings & enterable structures */}
              {(mission.enterableBuildings ?? []).map((b) => {
                const [bx, by] = toSvg(b.pos[0], b.pos[2]);
                const bw = Math.max(8, (b.size[0] / (mission.bounds * 2)) * (mapW - pad * 2));
                const bh = Math.max(8, (b.size[2] / (mission.bounds * 2)) * (mapH - pad * 2));
                return (
                  <rect
                    key={b.id}
                    x={bx - bw / 2}
                    y={by - bh / 2}
                    width={bw}
                    height={bh}
                    fill="rgba(118,158,128,0.35)"
                    stroke="#8dc46a"
                    strokeWidth="1"
                  />
                );
              })}
              {mission.props
                .filter((p) => p.type === 'building' || p.type === 'bunker' || p.type === 'tower')
                .map((p, idx) => {
                  const [px, py] = toSvg(p.pos[0], p.pos[2]);
                  const [pwRaw, , pdRaw] = p.size ?? [8, 4, 8];
                  const pw = Math.max(6, (pwRaw / (mission.bounds * 2)) * (mapW - pad * 2));
                  const pd = Math.max(6, (pdRaw / (mission.bounds * 2)) * (mapH - pad * 2));
                  return (
                    <rect
                      key={idx}
                      x={px - pw / 2}
                      y={py - pd / 2}
                      width={pw}
                      height={pd}
                      fill="rgba(105,114,118,0.52)"
                    />
                  );
                })}

              {/* Estimated hostile patrol zones (general threat areas, not live positions) */}
              {mission.enemies.map((e, idx) => {
                const [ex, ey] = toSvg(e.pos[0], e.pos[2]);
                return (
                  <circle
                    key={idx}
                    cx={ex}
                    cy={ey}
                    r={e.archetype === 'boss' ? 11 : 6.5}
                    fill={e.archetype === 'boss' ? 'rgba(222,86,75,0.45)' : 'rgba(222,86,75,0.22)'}
                    stroke="#de564b"
                    strokeWidth={e.archetype === 'boss' ? '1.6' : '0.8'}
                  />
                );
              })}

              {/* Objectives & Extraction */}
              {mission.objectives.map((o, idx) => {
                const [ox, oy] = toSvg(o.pos[0], o.pos[2]);
                const isExtract = o.type === 'extract';
                return (
                  <g key={o.id}>
                    <circle
                      cx={ox}
                      cy={oy}
                      r={isExtract ? 9 : 7}
                      fill={isExtract ? 'rgba(141,196,106,0.25)' : 'rgba(226,164,66,0.25)'}
                      stroke={isExtract ? '#8dc46a' : '#e2a442'}
                      strokeWidth="1.6"
                    />
                    <text
                      x={ox}
                      y={oy + 3}
                      textAnchor="middle"
                      fill="#eef2ed"
                      fontSize="8"
                      fontFamily="monospace"
                      fontWeight="700"
                    >
                      {isExtract ? 'EX' : idx + 1}
                    </text>
                  </g>
                );
              })}

              {/* Deployment marker */}
              <g>
                <circle cx={sx} cy={sy} r="8" fill="rgba(69,196,249,0.28)" stroke="#45c4f9" strokeWidth="1.8" />
                <text x={sx} y={sy + 18} textAnchor="middle" fill="#45c4f9" fontSize="8" fontFamily="monospace" fontWeight="700">
                  DEPLOY
                </text>
              </g>
            </svg>
          </div>

          {/* Map Legend */}
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono-num text-[#9aa39b]">
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#45c4f9]" /> Deployment</span>
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#e2a442]" /> Objective</span>
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#de564b]" /> Hostile Intel</span>
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#8dc46a]" /> Extraction LZ</span>
          </div>
        </div>

        {/* Right: Mission Intel, Squad, Deployment & Objectives */}
        <div className="lg:col-span-6 flex flex-col gap-3">
          {/* Quick Meta Badges */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            <div className="p-2.5 bg-[rgba(14,18,19,0.92)] border border-[rgba(154,168,152,0.18)] rounded-sm">
              <div className="text-[10px] font-mono-num text-[#7c857e] uppercase">Difficulty</div>
              <div
                className="font-display text-base tracking-[0.06em]"
                style={{ color: diffCfg.accentHex }}
              >
                {diffCfg.label}
              </div>
            </div>
            <div className="p-2.5 bg-[rgba(14,18,19,0.92)] border border-[rgba(154,168,152,0.18)] rounded-sm">
              <div className="text-[10px] font-mono-num text-[#7c857e] uppercase flex items-center gap-1">
                <CloudSun size={11} /> Weather
              </div>
              <div className="font-display text-base text-[#eef2ed] uppercase">{mission.weather}</div>
            </div>
            <div className="p-2.5 bg-[rgba(14,18,19,0.92)] border border-[rgba(154,168,152,0.18)] rounded-sm">
              <div className="text-[10px] font-mono-num text-[#7c857e] uppercase">Hostiles</div>
              <div className="font-mono-num text-sm text-[#de564b] font-semibold">~{mission.enemies.length}+ Est.</div>
            </div>
            <div className="p-2.5 bg-[rgba(14,18,19,0.92)] border border-[rgba(154,168,152,0.18)] rounded-sm">
              <div className="text-[10px] font-mono-num text-[#7c857e] uppercase">Time</div>
              <div className="font-mono-num text-xs text-[#dce3db] truncate">{mission.timeOfDay.split('·')[0]}</div>
            </div>
          </div>

          {/* Enemy Intelligence & Deployment */}
          <div className="p-3.5 bg-[rgba(14,18,19,0.92)] border border-[rgba(154,168,152,0.2)] rounded-sm text-xs space-y-2.5">
            <div>
              <div className="flex items-center gap-1.5 text-[10px] font-mono-num tracking-[0.16em] text-[#de564b] uppercase mb-1">
                <Crosshair size={12} /> Enemy Intelligence
              </div>
              <p className="text-[#c7cfc6] leading-snug">{op.enemyIntel}</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5 text-[10px] font-mono-num text-[#f2a29b]">
                {op.enemyRoles.map((r) => (
                  <span key={r} className="px-2 py-0.5 bg-[rgba(222,86,75,0.12)] border border-[rgba(222,86,75,0.3)] rounded-sm">
                    {r}
                  </span>
                ))}
              </div>
            </div>

            <div className="pt-2 border-t border-[rgba(154,168,152,0.12)] grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <div className="flex items-center gap-1.5 text-[10px] font-mono-num tracking-[0.14em] text-[#45c4f9] uppercase mb-0.5">
                  <DeployIcon size={12} /> Insertion Method
                </div>
                <div className="text-[#dce3db]">{op.deploymentLabel}</div>
              </div>
              <div>
                <div className="flex items-center gap-1.5 text-[10px] font-mono-num tracking-[0.14em] text-[#8dc46a] uppercase mb-0.5">
                  <Shield size={12} /> Extraction Plan
                </div>
                <div className="text-[#dce3db]">{op.extractionLabel}</div>
              </div>
            </div>
          </div>

          {/* Pre-Mission Difficulty Selector */}
          <div className="p-3 bg-[rgba(14,18,19,0.94)] border border-[rgba(154,168,152,0.22)] rounded-sm text-xs">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-[10px] font-mono-num tracking-[0.16em] text-[#e2a442] uppercase">
                Operation Difficulty
              </span>
              <span className="text-[10px] font-mono-num text-[#9aa39b]">
                XP {diffCfg.xpMult.toFixed(2)}× · {diffCfg.tagline}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {DIFFICULTY_ORDER.map((id) => {
                const cfg = DIFFICULTY_CONFIGS[id];
                const active = id === difficulty;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onDifficultyChange(id)}
                    className={`px-2 py-1.5 text-[11px] font-display tracking-[0.1em] border rounded-sm cursor-pointer transition-colors ${
                      active
                        ? 'bg-[rgba(24,32,28,0.96)] text-[#eef2ed]'
                        : 'bg-[rgba(10,13,14,0.8)] border-[rgba(154,168,152,0.18)] text-[#8c968e] hover:text-[#dce3db] hover:border-[rgba(154,168,152,0.4)]'
                    }`}
                    style={active ? { borderColor: cfg.accentHex, color: cfg.accentHex } : undefined}
                  >
                    {cfg.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Assigned Squad + Interactive Pre-Mission Loadout */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-3 text-xs">
            <div className="xl:col-span-4 p-3 bg-[rgba(14,18,19,0.92)] border border-[rgba(154,168,152,0.2)] rounded-sm">
              <div className="flex items-center gap-1.5 text-[10px] font-mono-num tracking-[0.16em] text-[#8dc46a] uppercase mb-2">
                <Users size={12} /> Assigned Squad
              </div>
              <div className="flex flex-col gap-1.5">
                {op.assignedSquad.map((m) => (
                  <div key={m.callsign} className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-mono-num text-[#eef2ed]">{m.callsign}</span>
                    <span className="text-[#9aa39b] truncate">{m.role}</span>
                  </div>
                ))}
              </div>
              <div className="mt-2.5 pt-2 border-t border-[rgba(154,168,152,0.12)] text-[10px] font-mono-num text-[#8dc46a] space-y-0.5">
                <div>[{k('radio')}] Walkie-Talkie PTT</div>
                <div>[{k('nvg')}] Night Vision Goggles</div>
              </div>
            </div>

            <div className="xl:col-span-8 p-3 bg-[rgba(14,18,19,0.94)] border border-[rgba(154,168,152,0.22)] rounded-sm space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-mono-num tracking-[0.16em] text-[#e2a442] uppercase">
                  Tactical Loadout
                </span>
                <span className="text-[10px] font-mono-num text-[#9aa39b]">
                  Armor {diffCfg.startingArmor + (loadout.gadget === 'ballistic_plate' ? 35 : 0)} · Frags{' '}
                  {diffCfg.startingGrenades + (loadout.gadget === 'extra_frags' ? 2 : 0)}
                </span>
              </div>

              {/* Primary weapon */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-mono-num text-[#7c857e] w-14 shrink-0">PRIMARY</span>
                {PRIMARY_WEAPON_CHOICES.map((wid) => {
                  const w = WEAPONS[wid];
                  const active = loadout.primary === wid;
                  return (
                    <button
                      key={wid}
                      type="button"
                      onClick={() => onLoadoutChange({ ...loadout, primary: wid })}
                      className={`px-2 py-1 text-[10px] font-mono-num border rounded-sm cursor-pointer transition-colors ${
                        active
                          ? 'border-[#8dc46a] bg-[rgba(141,196,106,0.18)] text-[#e7ebe6]'
                          : 'border-[rgba(154,168,152,0.2)] bg-[rgba(9,12,13,0.85)] text-[#9aa39b] hover:text-[#e7ebe6]'
                      }`}
                    >
                      {w.name.split(' ')[0]}
                    </button>
                  );
                })}
              </div>

              {/* Muzzle + Optic */}
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-mono-num text-[#7c857e] w-14 shrink-0">MUZZLE</span>
                  <button
                    type="button"
                    onClick={() => onLoadoutChange({ ...loadout, suppressor: false })}
                    className={`px-2 py-1 text-[10px] font-mono-num border rounded-sm cursor-pointer ${
                      !loadout.suppressor
                        ? 'border-[#e2a442] bg-[rgba(226,164,66,0.16)] text-[#eef2ed]'
                        : 'border-[rgba(154,168,152,0.2)] bg-[rgba(9,12,13,0.85)] text-[#9aa39b]'
                    }`}
                  >
                    Standard
                  </button>
                  <button
                    type="button"
                    onClick={() => onLoadoutChange({ ...loadout, suppressor: true })}
                    className={`px-2 py-1 text-[10px] font-mono-num border rounded-sm cursor-pointer ${
                      loadout.suppressor
                        ? 'border-[#6ee08d] bg-[rgba(110,224,141,0.16)] text-[#a9f0bc]'
                        : 'border-[rgba(154,168,152,0.2)] bg-[rgba(9,12,13,0.85)] text-[#9aa39b]'
                    }`}
                  >
                    Suppressed
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-1">
                  <span className="text-[10px] font-mono-num text-[#7c857e] mr-1">OPTIC</span>
                  {(Object.keys(OPTIC_CONFIGS) as OpticId[]).map((oid) => (
                    <button
                      key={oid}
                      type="button"
                      onClick={() => onLoadoutChange({ ...loadout, optic: oid })}
                      title={OPTIC_CONFIGS[oid].desc}
                      className={`px-2 py-1 text-[10px] font-mono-num border rounded-sm cursor-pointer ${
                        loadout.optic === oid
                          ? 'border-[#45c4f9] bg-[rgba(69,196,249,0.16)] text-[#d8f3ff]'
                          : 'border-[rgba(154,168,152,0.2)] bg-[rgba(9,12,13,0.85)] text-[#9aa39b]'
                      }`}
                    >
                      {OPTIC_CONFIGS[oid].label.split(' ')[0]}
                    </button>
                  ))}
                </div>
              </div>

              {/* Tactical Gadget */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-mono-num text-[#7c857e] w-14 shrink-0">GADGET</span>
                {(Object.keys(GADGET_CONFIGS) as TacticalGadgetId[]).map((gid) => (
                  <button
                    key={gid}
                    type="button"
                    onClick={() => onLoadoutChange({ ...loadout, gadget: gid })}
                    title={GADGET_CONFIGS[gid].shortDesc}
                    className={`px-2 py-1 text-[10px] font-mono-num border rounded-sm cursor-pointer ${
                      loadout.gadget === gid
                        ? 'border-[#8dc46a] bg-[rgba(141,196,106,0.18)] text-[#eef2ed]'
                        : 'border-[rgba(154,168,152,0.2)] bg-[rgba(9,12,13,0.85)] text-[#9aa39b]'
                    }`}
                  >
                    {GADGET_CONFIGS[gid].label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Objectives List */}
          <div className="p-3 bg-[rgba(14,18,19,0.92)] border border-[rgba(154,168,152,0.2)] rounded-sm text-xs flex-1">
            <div className="text-[10px] font-mono-num tracking-[0.16em] text-[#e2a442] uppercase mb-1.5">
              Authorized Objectives
            </div>
            <div className="flex flex-col gap-1 text-[11px] text-[#d5ddd4]">
              <div className="flex items-center gap-2">
                <span className="font-mono-num text-[#45c4f9]">01</span>
                <span>Reach the marked deployment zone to activate the operation</span>
              </div>
              {mission.objectives.map((o, i) => (
                <div key={o.id} className="flex items-center gap-2">
                  <span className="font-mono-num text-[#8dc46a]">0{i + 2}</span>
                  <span>{o.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom: Stage 2 Commander Radio Briefing Strip & Deploy Button */}
      <div className="border-t border-[rgba(154,168,152,0.2)] pt-3.5 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        {stage === 'overview' ? (
          <>
            <div className="text-xs text-[#9aa39b] max-w-xl">
              {mission.briefing}
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <TacticalButton variant="secondary" onClick={startRadioBriefing} className="flex items-center gap-2">
                <Radio size={15} /> Connect Radio Briefing
              </TacticalButton>
              <TacticalButton variant="primary" onClick={() => { onStopVoice(); onDeploy(); }} className="flex items-center gap-2">
                <Play size={15} /> Deploy Directly
              </TacticalButton>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 p-3.5 bg-[rgba(11,16,15,0.98)] border border-[#8dc46a] rounded-sm">
            <div className="flex items-start gap-3 flex-1 min-w-0">
              <div className="p-2 bg-[rgba(141,196,106,0.16)] border border-[#8dc46a] rounded-sm shrink-0">
                <Volume2 size={18} className="text-[#8dc46a]" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 text-[10px] font-mono-num tracking-[0.18em] text-[#8dc46a] uppercase">
                  <span>{currentLine?.callsign ?? 'COMMAND'}</span>
                  <span className="text-[#4c564f]">·</span>
                  <span>
                    LINE {lineIdx + 1}/{op.briefingLines.length}
                  </span>
                  {radioActive && <span className="text-[#e2a442]">· RECEIVING</span>}
                </div>
                <p className="text-sm text-[#eef2ed] mt-0.5 leading-snug">
                  “{currentLine?.text}”
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <TacticalButton variant="ghost" onClick={skipBriefing} className="py-2 px-3 text-xs flex items-center gap-1">
                <FastForward size={13} /> Skip Audio
              </TacticalButton>
              <TacticalButton variant="secondary" onClick={startRadioBriefing} className="py-2 px-3 text-xs">
                Replay
              </TacticalButton>
              <TacticalButton
                variant="primary"
                onClick={() => {
                  onStopVoice();
                  onDeploy();
                }}
                className="py-2 px-4 text-xs flex items-center gap-1.5"
              >
                <Play size={14} /> Deploy to Zone
              </TacticalButton>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
