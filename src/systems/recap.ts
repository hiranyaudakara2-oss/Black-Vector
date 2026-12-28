export type RecapEventKind =
  | 'insertion'
  | 'movement'
  | 'kill'
  | 'headshot'
  | 'boss_kill'
  | 'grenade'
  | 'hack'
  | 'alarm_disable'
  | 'objective'
  | 'traversal'
  | 'extract';

export interface RecapEvent {
  kind: RecapEventKind;
  time: number; // mission elapsed seconds
  pos: [number, number, number];
  playerPos: [number, number, number];
  yaw: number;
  label: string;
  detail?: string;
}

export interface Mission10RecapStats {
  missionTime: number;
  kills: number;
  headshots: number;
  grenadesThrown: number;
  hacksCompleted: number;
  alarmsDisabled: number;
  objectivesCompleted: number;
  accuracy: number;
  score: number;
  rating: 'C' | 'B' | 'A' | 'S';
  stars: number;
  intelCollected: number;
  intelTotal: number;
}

export interface Mission10RecapData {
  events: RecapEvent[];
  stats: Mission10RecapStats;
}

export interface RecapBeat {
  kind: RecapEventKind;
  title: string;
  subtitle: string;
  timestamp: number;
  duration: number;
  slowMo: boolean;
  focusPos: [number, number, number];
  avatarPos: [number, number, number];
  yaw: number;
  showHeli?: 'insert' | 'extract';
  fxBurst?: 'muzzle' | 'explosion' | 'spark' | 'hack';
}

export interface RecapHudSnapshot {
  active: boolean;
  beatIndex: number;
  totalBeats: number;
  title: string;
  subtitle: string;
  timestampSec: number;
  slowMo: boolean;
  progress: number; // 0..1 across entire recap
  fade: number; // 0..1 black transition fade
}

export class Mission10Recorder {
  private events: RecapEvent[] = [];
  private grenadesThrown = 0;
  private hacksCompleted = 0;
  private alarmsDisabled = 0;
  private objectivesCompleted = 0;
  private lastMoveSampleTime = -10;
  private active = false;

  public reset(enabled: boolean): void {
    this.events = [];
    this.grenadesThrown = 0;
    this.hacksCompleted = 0;
    this.alarmsDisabled = 0;
    this.objectivesCompleted = 0;
    this.lastMoveSampleTime = -10;
    this.active = enabled;
  }

  public isActive(): boolean {
    return this.active;
  }

  public record(
    kind: RecapEventKind,
    time: number,
    pos: { x: number; y: number; z: number },
    playerPos: { x: number; y: number; z: number },
    yaw: number,
    label: string,
    detail?: string
  ): void {
    if (!this.active) return;
    if (kind === 'grenade') this.grenadesThrown++;
    if (kind === 'hack') this.hacksCompleted++;
    if (kind === 'alarm_disable') this.alarmsDisabled++;
    if (kind === 'objective') this.objectivesCompleted++;

    if (kind === 'movement') {
      if (time - this.lastMoveSampleTime < 4.0) return;
      const moveCount = this.events.filter((e) => e.kind === 'movement').length;
      if (moveCount >= 18) return;
      this.lastMoveSampleTime = time;
    } else if (this.events.length >= 64) {
      // Preserve key beats by evicting an older movement breadcrumb
      const idx = this.events.findIndex((e) => e.kind === 'movement');
      if (idx >= 0) this.events.splice(idx, 1);
      else if (kind !== 'boss_kill' && kind !== 'extract') return;
    }

    this.events.push({
      kind,
      time,
      pos: [pos.x, pos.y, pos.z],
      playerPos: [playerPos.x, playerPos.y, playerPos.z],
      yaw,
      label,
      detail,
    });
  }

  public buildRecapData(base: {
    missionTime: number;
    kills: number;
    headshots: number;
    shotsFired: number;
    shotsHit: number;
    score: number;
    rating: 'C' | 'B' | 'A' | 'S';
    stars: number;
    intelCollected: number;
    intelTotal: number;
  }): Mission10RecapData {
    const accuracy =
      base.shotsFired > 0 ? Math.min(100, Math.round((base.shotsHit / base.shotsFired) * 100)) : 100;
    return {
      events: [...this.events],
      stats: {
        missionTime: base.missionTime,
        kills: base.kills,
        headshots: base.headshots,
        grenadesThrown: this.grenadesThrown,
        hacksCompleted: this.hacksCompleted,
        alarmsDisabled: this.alarmsDisabled,
        objectivesCompleted: this.objectivesCompleted,
        accuracy,
        score: base.score,
        rating: base.rating,
        stars: base.stars,
        intelCollected: base.intelCollected,
        intelTotal: base.intelTotal,
      },
    };
  }
}

/**
 * Curates a tight ~26-34 second in-engine highlight reel strictly from the
 * player's actual recorded Mission 10 events.
 */
export function buildRecapBeats(
  recap: Mission10RecapData,
  fallbackSpawn: [number, number, number],
  fallbackExtract: [number, number, number]
): RecapBeat[] {
  const ev = recap.events;
  const beats: RecapBeat[] = [];

  // 1. Insertion
  const insertion = ev.find((e) => e.kind === 'insertion');
  const insertPos = insertion ? insertion.pos : fallbackSpawn;
  beats.push({
    kind: 'insertion',
    title: 'VALKYRIE-1 INSERTION',
    subtitle: 'Blackrock Fortress Perimeter',
    timestamp: insertion?.time ?? 0,
    duration: 3.8,
    slowMo: false,
    focusPos: insertPos,
    avatarPos: insertion?.playerPos ?? insertPos,
    yaw: insertion?.yaw ?? 0,
    showHeli: 'insert',
  });

  // 2. Movement / infiltration moment
  const move = ev.find((e) => e.kind === 'movement');
  if (move) {
    beats.push({
      kind: 'movement',
      title: 'FORTRESS BREACH',
      subtitle: move.label || 'Advancing Under Fire',
      timestamp: move.time,
      duration: 3.2,
      slowMo: false,
      focusPos: move.playerPos,
      avatarPos: move.playerPos,
      yaw: move.yaw,
    });
  }

  // 3. First combat encounter / best headshot or kill
  const headshot = ev.find((e) => e.kind === 'headshot');
  const firstKill = ev.find((e) => e.kind === 'kill');
  const combatBeat = headshot ?? firstKill;
  if (combatBeat) {
    beats.push({
      kind: combatBeat.kind,
      title: combatBeat.kind === 'headshot' ? 'PRECISION ELIMINATION' : 'HOSTILE ENGAGEMENT',
      subtitle: combatBeat.detail || combatBeat.label,
      timestamp: combatBeat.time,
      duration: 3.6,
      slowMo: true,
      focusPos: combatBeat.pos,
      avatarPos: combatBeat.playerPos,
      yaw: combatBeat.yaw,
      fxBurst: 'muzzle',
    });
  }

  // 4. Hacking or alarm disable sequence (if actually performed)
  const hackOrAlarm =
    ev.find((e) => e.kind === 'hack') ?? ev.find((e) => e.kind === 'alarm_disable');
  if (hackOrAlarm) {
    beats.push({
      kind: hackOrAlarm.kind,
      title: hackOrAlarm.kind === 'hack' ? 'SECURITY OVERRIDE' : 'SIRENS SILENCED',
      subtitle: hackOrAlarm.label,
      timestamp: hackOrAlarm.time,
      duration: 3.3,
      slowMo: false,
      focusPos: hackOrAlarm.pos,
      avatarPos: hackOrAlarm.playerPos,
      yaw: hackOrAlarm.yaw,
      fxBurst: 'hack',
    });
  }

  // 5. Grenade throw (if actually performed)
  const nade = ev.find((e) => e.kind === 'grenade');
  if (nade) {
    beats.push({
      kind: 'grenade',
      title: 'ORDNANCE DEPLOYED',
      subtitle: nade.label || 'Frag Grenade Detonation',
      timestamp: nade.time,
      duration: 3.6,
      slowMo: true,
      focusPos: nade.pos,
      avatarPos: nade.playerPos,
      yaw: nade.yaw,
      fxBurst: 'explosion',
    });
  }

  // 6. Rope / Zipline traversal (if actually performed)
  const trav = ev.find((e) => e.kind === 'traversal');
  if (trav) {
    beats.push({
      kind: 'traversal',
      title: 'TACTICAL TRAVERSAL',
      subtitle: trav.label,
      timestamp: trav.time,
      duration: 3.0,
      slowMo: false,
      focusPos: trav.pos,
      avatarPos: trav.playerPos,
      yaw: trav.yaw,
    });
  }

  // 7. Non-boss objective completion
  const obj = ev.find((e) => e.kind === 'objective' && !/boss|vex/i.test(e.label));
  if (obj) {
    beats.push({
      kind: 'objective',
      title: 'OBJECTIVE SECURED',
      subtitle: obj.label,
      timestamp: obj.time,
      duration: 3.2,
      slowMo: false,
      focusPos: obj.pos,
      avatarPos: obj.playerPos,
      yaw: obj.yaw,
      fxBurst: 'spark',
    });
  }

  // 8. Final boss elimination (Commander Vex)
  const boss = ev.find((e) => e.kind === 'boss_kill');
  if (boss) {
    beats.push({
      kind: 'boss_kill',
      title: 'COMMANDER VEX ELIMINATED',
      subtitle: 'Final Target Neutralized',
      timestamp: boss.time,
      duration: 4.3,
      slowMo: true,
      focusPos: boss.pos,
      avatarPos: boss.playerPos,
      yaw: boss.yaw,
      fxBurst: 'explosion',
    });
  }

  // 9. Extraction & final departure
  const extract = [...ev].reverse().find((e) => e.kind === 'extract');
  const extractPos = extract ? extract.pos : fallbackExtract;
  beats.push({
    kind: 'extract',
    title: 'FINAL EXTRACTION',
    subtitle: 'Valkyrie-1 Airborne · Operation Complete',
    timestamp: extract?.time ?? recap.stats.missionTime,
    duration: 4.6,
    slowMo: false,
    focusPos: extractPos,
    avatarPos: extract?.playerPos ?? extractPos,
    yaw: extract?.yaw ?? 0,
    showHeli: 'extract',
  });

  // Cap smoothly at 9 beats for a crisp 26–34s montage
  return beats.slice(0, 9);
}
