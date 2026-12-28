import { EnemyArchetype, EnemyPersonality, EnemySquadRole, WeatherType } from './types';

export interface TacticalAIConfig {
  /** Base visual detection range in meters (standard infantry: 30–40m) */
  baseVisualRange: number;
  /** Base hearing range for gunshots in meters (50–80m depending on conditions) */
  baseHearingRange: number;
  /** Full horizontal field of view in degrees (~120 deg) */
  fieldOfViewDeg: number;
  /** Maximum footstep hearing radius while sprinting */
  sprintFootstepRadius: number;
  /** Maximum footstep hearing radius while walking */
  walkFootstepRadius: number;
  /** How fast suspicion fills per second at mid-range when standing in view */
  baseSuspicionRate: number;
  /** Delay after visual identification before raising weapon & first shot (seconds) */
  firstShotReactionDelay: number;
  /** Seconds without LOS before switching from COMBAT to SEARCH */
  lostSightSearchDelay: number;
  /** How long an enemy searches last known position before returning to patrol */
  baseSearchDuration: number;
  /** Radio alert range for standard units */
  squadRadioRadius: number;
  /** Radio coordination range for commanders */
  commanderRadioRadius: number;
  /** Cooldown before an enemy can broadcast another radio call */
  radioCooldown: number;
  /** Explosion sound radius multiplier over base hearing */
  explosionHearingMult: number;
}

export const TACTICAL_AI_CONFIG: TacticalAIConfig = {
  baseVisualRange: 35,
  baseHearingRange: 64,
  fieldOfViewDeg: 120,
  sprintFootstepRadius: 12,
  walkFootstepRadius: 4.5,
  baseSuspicionRate: 0.95,
  firstShotReactionDelay: 0.55,
  lostSightSearchDelay: 4.0,
  baseSearchDuration: 9.0,
  squadRadioRadius: 19,
  commanderRadioRadius: 36,
  radioCooldown: 12,
  explosionHearingMult: 1.25,
};

export interface EnemyTacticalProfile {
  personality: EnemyPersonality;
  squadRole: EnemySquadRole;
  visualRange: number;
  hearingRange: number;
  engageRange: number;
  fovCos: number;
  radioRadius: number;
  searchDuration: number;
  suspicionRate: number;
  usesCoverAggressively: boolean;
  canChaseFar: boolean;
}

export function getWeatherVisualMult(weather: WeatherType, indoor?: boolean): number {
  if (indoor) return 0.95;
  switch (weather) {
    case 'snow':
      return 0.84;
    case 'sand':
      return 0.82;
    case 'rain':
      return 0.88;
    case 'mist':
      return 0.92;
    default:
      return 1.0;
  }
}

export function getWeatherHearingMult(weather: WeatherType, indoor?: boolean): number {
  if (indoor) return 1.15; // enclosed acoustics carry gunshots further
  switch (weather) {
    case 'rain':
      return 0.8; // rain masks distant sound
    case 'sand':
      return 0.82; // wind dampens footsteps & gunfire
    case 'snow':
      return 0.88;
    case 'mist':
      return 0.95;
    default:
      return 1.0;
  }
}

export function derivePersonality(archetype: EnemyArchetype, hasPatrol: boolean): EnemyPersonality {
  if (archetype === 'boss') return 'commander';
  if (archetype === 'sniper') return 'sniper';
  if (archetype === 'heavy') return 'heavy';
  return hasPatrol ? 'patrol' : 'guard';
}

export function deriveSquadRole(
  archetype: EnemyArchetype,
  hasPatrol: boolean,
  spawnIndex = 0
): EnemySquadRole {
  if (archetype === 'boss') return 'commander';
  if (archetype === 'sniper') return 'sniper';
  if (archetype === 'heavy') return 'heavy';
  if (archetype === 'scout') return spawnIndex % 3 === 0 ? 'recon' : 'patrol';
  // Promote select riflemen to squad leaders or assault soldiers for coordinated squads
  if (spawnIndex > 0 && spawnIndex % 6 === 0) return 'squad_leader';
  if (hasPatrol) return spawnIndex % 2 === 0 ? 'patrol' : 'assault';
  return spawnIndex % 2 === 0 ? 'guard' : 'assault';
}

export function getEnemyTacticalProfile(
  archetype: EnemyArchetype,
  hasPatrol: boolean,
  weather: WeatherType,
  indoor?: boolean,
  config: TacticalAIConfig = TACTICAL_AI_CONFIG,
  spawnIndex = 0
): EnemyTacticalProfile {
  const personality = derivePersonality(archetype, hasPatrol);
  const squadRole = deriveSquadRole(archetype, hasPatrol, spawnIndex);
  const visMult = getWeatherVisualMult(weather, indoor);
  const hearMult = getWeatherHearingMult(weather, indoor);

  const halfFovRad = ((squadRole === 'sniper' ? 95 : squadRole === 'recon' ? 132 : config.fieldOfViewDeg) * 0.5 * Math.PI) / 180;
  const fovCos = Math.cos(halfFovRad);

  let visualRange = config.baseVisualRange;
  let hearingRange = config.baseHearingRange;
  let engageRange = 30;
  let radioRadius = config.squadRadioRadius;
  let searchDuration = config.baseSearchDuration;
  let suspicionRate = config.baseSuspicionRate;
  let usesCoverAggressively = false;
  let canChaseFar = true;

  switch (squadRole) {
    case 'guard':
      visualRange = 34;
      hearingRange = 58;
      engageRange = 29;
      searchDuration = 6.5;
      canChaseFar = false;
      break;
    case 'patrol':
      visualRange = 35;
      hearingRange = 64;
      engageRange = 31;
      searchDuration = 9.0;
      suspicionRate = 0.95;
      break;
    case 'assault':
      visualRange = 35;
      hearingRange = 62;
      engageRange = 29;
      searchDuration = 9.5;
      suspicionRate = 1.02;
      usesCoverAggressively = true;
      break;
    case 'recon':
      visualRange = 39;
      hearingRange = 70;
      engageRange = 25;
      radioRadius = config.squadRadioRadius + 7;
      searchDuration = 10.5;
      suspicionRate = 1.2;
      break;
    case 'sniper':
      visualRange = 62;
      hearingRange = 54;
      engageRange = 58;
      searchDuration = 5.0;
      suspicionRate = 1.25;
      canChaseFar = false;
      break;
    case 'heavy':
      visualRange = 32;
      hearingRange = 60;
      engageRange = 28;
      searchDuration = 7.5;
      suspicionRate = 0.85;
      usesCoverAggressively = true;
      break;
    case 'squad_leader':
      visualRange = 38;
      hearingRange = 72;
      engageRange = 33;
      radioRadius = config.commanderRadioRadius - 6;
      searchDuration = 11.0;
      suspicionRate = 1.08;
      usesCoverAggressively = true;
      break;
    case 'commander':
      visualRange = 40;
      hearingRange = 76;
      engageRange = 36;
      radioRadius = config.commanderRadioRadius;
      searchDuration = 12.0;
      suspicionRate = 1.1;
      usesCoverAggressively = true;
      break;
  }

  return {
    personality,
    squadRole,
    visualRange: Math.round(visualRange * visMult * 10) / 10,
    hearingRange: Math.round(THREE_CLAMP(hearingRange * hearMult, 48, 82)),
    engageRange: Math.round(engageRange * visMult * 10) / 10,
    fovCos,
    radioRadius,
    searchDuration,
    suspicionRate,
    usesCoverAggressively,
    canChaseFar,
  };
}

function THREE_CLAMP(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}
