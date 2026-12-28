import { DEFAULT_KEY_BINDINGS, mergeKeyBindings } from './controls';
import { DEFAULT_LOADOUT, mergeDifficulty, mergeLoadout } from './loadout';
import { GameSettings, MissionRecord, SaveData } from './types';

const STORAGE_KEY = 'team_hirusa_campaign_v1';
const IDB_NAME = 'black_vector_db';
const IDB_STORE = 'campaign';
const IDB_KEY = 'main';
const IDB_VERSION = 1;

export const DEFAULT_SETTINGS: GameSettings = {
  quality: 'HIGH',
  resolutionScale: 1.0,
  mouseSensitivity: 1.0,
  mobileTouchSensitivity: 1.0,
  mobileButtonScale: 1.0,
  mobileControlLayout: 'standard',
  invertMouse: false,
  mouseAimEnabled: true,
  mouseWheelSwitch: true,
  showControlHints: true,
  autoQualityApplied: false,
  keyBindings: { ...DEFAULT_KEY_BINDINGS },
  masterVolume: 0.8,
  musicVolume: 0.45,
  musicEnabled: true,
  musicUrl: '',
  sfxVolume: 0.85,
  ambienceVolume: 0.55,
};

export function createDefaultSave(): SaveData {
  return {
    unlockedMission: 1,
    lastMission: 1,
    tutorialCompleted: false,
    totalXP: 0,
    totalKills: 0,
    totalHeadshots: 0,
    totalShotsFired: 0,
    totalShotsHit: 0,
    totalPlayTime: 0,
    missionsCompleted: {},
    watchedInsertions: [],
    difficulty: 'operator',
    loadout: { ...DEFAULT_LOADOUT },
    settings: { ...DEFAULT_SETTINGS, keyBindings: { ...DEFAULT_KEY_BINDINGS } },
  };
}

function normalizeSaveData(parsed: Partial<SaveData> | null | undefined): SaveData {
  const defaults = createDefaultSave();
  if (!parsed || typeof parsed !== 'object') return defaults;
  return {
    unlockedMission: Math.min(10, Math.max(1, Number(parsed.unlockedMission) || 1)),
    lastMission: Math.min(10, Math.max(1, Number(parsed.lastMission) || 1)),
    tutorialCompleted: Boolean(parsed.tutorialCompleted),
    totalXP: Number(parsed.totalXP) || 0,
    totalKills: Number(parsed.totalKills) || 0,
    totalHeadshots: Number(parsed.totalHeadshots) || 0,
    totalShotsFired: Number(parsed.totalShotsFired) || 0,
    totalShotsHit: Number(parsed.totalShotsHit) || 0,
    totalPlayTime: Number(parsed.totalPlayTime) || 0,
    missionsCompleted:
      parsed.missionsCompleted && typeof parsed.missionsCompleted === 'object'
        ? parsed.missionsCompleted
        : {},
    watchedInsertions: Array.isArray(parsed.watchedInsertions)
      ? parsed.watchedInsertions.filter((n) => typeof n === 'number' && n >= 1 && n <= 10)
      : [],
    campaignCompleted: Boolean(parsed.campaignCompleted),
    lastMission10Recap:
      parsed.lastMission10Recap && typeof parsed.lastMission10Recap === 'object'
        ? parsed.lastMission10Recap
        : undefined,
    difficulty: mergeDifficulty(parsed.difficulty),
    loadout: mergeLoadout(parsed.loadout),
    settings: {
      ...defaults.settings,
      ...(parsed.settings || {}),
      mouseAimEnabled: parsed.settings?.mouseAimEnabled !== false,
      mouseWheelSwitch: parsed.settings?.mouseWheelSwitch !== false,
      showControlHints: parsed.settings?.showControlHints !== false,
      mobileTouchSensitivity:
        typeof parsed.settings?.mobileTouchSensitivity === 'number'
          ? Math.max(0.4, Math.min(2.4, parsed.settings.mobileTouchSensitivity))
          : 1.0,
      mobileButtonScale:
        typeof parsed.settings?.mobileButtonScale === 'number'
          ? Math.max(0.75, Math.min(1.35, parsed.settings.mobileButtonScale))
          : 1.0,
      mobileControlLayout:
        parsed.settings?.mobileControlLayout === 'compact' ||
        parsed.settings?.mobileControlLayout === 'elevated'
          ? parsed.settings.mobileControlLayout
          : 'standard',
      autoQualityApplied: Boolean(parsed.settings?.autoQualityApplied),
      musicEnabled: parsed.settings?.musicEnabled !== false,
      musicUrl: typeof parsed.settings?.musicUrl === 'string' ? parsed.settings.musicUrl : '',
      keyBindings: mergeKeyBindings(parsed.settings?.keyBindings),
    },
  };
}

function openSaveDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(IDB_NAME, IDB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function writeIndexedDb(data: SaveData): Promise<void> {
  const db = await openSaveDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(data, IDB_KEY);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

async function readIndexedDb(): Promise<Partial<SaveData> | null> {
  const db = await openSaveDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(IDB_KEY);
      req.onsuccess = () => {
        db.close();
        resolve((req.result as Partial<SaveData>) ?? null);
      };
      req.onerror = () => {
        db.close();
        resolve(null);
      };
    } catch {
      db.close();
      resolve(null);
    }
  });
}

export function loadSaveData(): SaveData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultSave();
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    return normalizeSaveData(parsed);
  } catch {
    return createDefaultSave();
  }
}

export async function hydrateSaveFromIndexedDB(): Promise<SaveData> {
  const local = loadSaveData();
  const idbRaw = await readIndexedDb();
  if (!idbRaw) {
    // Seed IndexedDB from existing localStorage save without resetting any progress
    void writeIndexedDb(local);
    return local;
  }
  const fromIdb = normalizeSaveData(idbRaw);
  // Prefer whichever save has further campaign progress or higher XP
  const localScore = local.totalXP + local.unlockedMission * 1000 + Object.keys(local.missionsCompleted).length * 500;
  const idbScore = fromIdb.totalXP + fromIdb.unlockedMission * 1000 + Object.keys(fromIdb.missionsCompleted).length * 500;
  const chosen = idbScore >= localScore ? fromIdb : local;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(chosen));
  } catch {
    // ignore
  }
  void writeIndexedDb(chosen);
  return chosen;
}

export function persistSaveData(data: SaveData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
  void writeIndexedDb(data);
}

export function getSaveStorageInfo(): { engine: string; mode: string } {
  const hasIdb = typeof window !== 'undefined' && 'indexedDB' in window;
  return {
    engine: hasIdb ? 'IndexedDB + Browser Fallback' : 'Browser Local Storage',
    mode: 'Guest Local Save',
  };
}

export function recordMissionCompletion(
  save: SaveData,
  missionId: number,
  time: number,
  parTime: number,
  kills: number,
  headshots: number,
  shotsFired: number,
  shotsHit: number,
  score: number,
  xpReward: number,
  intelFound = 0
): { updated: SaveData; stars: number; rating: 'C' | 'B' | 'A' | 'S'; unlockedNext: boolean } {
  const accuracy = shotsFired > 0 ? Math.min(100, Math.round((shotsHit / shotsFired) * 100)) : 100;
  let stars = 1;
  if (time <= parTime * 1.35 || accuracy >= 40) stars = 2;
  if (time <= parTime && accuracy >= 35) stars = 3;

  const rating: 'C' | 'B' | 'A' | 'S' =
    stars === 3 && accuracy >= 55 ? 'S' : stars === 3 ? 'A' : stars === 2 ? 'B' : 'C';

  const prev: MissionRecord | undefined = save.missionsCompleted[missionId];
  const nextUnlocked = Math.min(10, Math.max(save.unlockedMission, missionId + 1));
  const unlockedNext = nextUnlocked > save.unlockedMission && missionId < 10;

  const updated: SaveData = {
    ...save,
    unlockedMission: nextUnlocked,
    lastMission: Math.min(10, missionId < 10 ? missionId + 1 : 10),
    campaignCompleted: Boolean(save.campaignCompleted || missionId === 10),
    totalXP: save.totalXP + xpReward + intelFound * 150,
    totalKills: save.totalKills + kills,
    totalHeadshots: save.totalHeadshots + headshots,
    totalShotsFired: save.totalShotsFired + shotsFired,
    totalShotsHit: save.totalShotsHit + shotsHit,
    totalPlayTime: save.totalPlayTime + time,
    missionsCompleted: {
      ...save.missionsCompleted,
      [missionId]: {
        completed: true,
        stars: Math.max(prev?.stars ?? 0, stars),
        bestTime: prev ? Math.min(prev.bestTime, time) : time,
        kills: Math.max(prev?.kills ?? 0, kills),
        headshots: Math.max(prev?.headshots ?? 0, headshots),
        accuracy: Math.max(prev?.accuracy ?? 0, accuracy),
        score: Math.max(prev?.score ?? 0, score),
        rating: prev && prev.rating === 'S' ? 'S' : rating,
        intelCollected: Math.max(prev?.intelCollected ?? 0, intelFound),
      },
    },
  };

  persistSaveData(updated);
  return { updated, stars, rating, unlockedNext };
}

export function getCampaignProgressPct(save: SaveData): number {
  let count = 0;
  for (let i = 1; i <= 10; i++) {
    if (save.missionsCompleted[i]?.completed) count++;
  }
  return Math.round((count / 10) * 100);
}

export function getTotalStars(save: SaveData): number {
  let sum = 0;
  for (let i = 1; i <= 10; i++) {
    sum += save.missionsCompleted[i]?.stars ?? 0;
  }
  return sum;
}

export function getCompletedMissionsCount(save: SaveData): number {
  let count = 0;
  for (let i = 1; i <= 10; i++) {
    if (save.missionsCompleted[i]?.completed) count++;
  }
  return count;
}

export function getTotalCollectibles(save: SaveData): number {
  let sum = 0;
  for (let i = 1; i <= 10; i++) {
    sum += save.missionsCompleted[i]?.intelCollected ?? 0;
  }
  return sum;
}

export function markInsertionWatched(save: SaveData, missionId: number): SaveData {
  const existing = save.watchedInsertions ?? [];
  if (existing.includes(missionId)) return save;
  const updated: SaveData = {
    ...save,
    watchedInsertions: [...existing, missionId],
  };
  persistSaveData(updated);
  return updated;
}

export function resetCampaignSave(): SaveData {
  const fresh = loadSaveData();
  const cleared: SaveData = {
    ...createDefaultSave(),
    settings: fresh.settings,
  };
  persistSaveData(cleared);
  return cleared;
}
