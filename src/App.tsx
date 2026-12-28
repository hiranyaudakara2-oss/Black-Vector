import React, { useCallback, useEffect, useRef, useState } from 'react';
import { TeamHirusaEngine } from './game/engine';
import { getMissionById } from './systems/missions';
import {
  hydrateSaveFromIndexedDB,
  loadSaveData,
  markInsertionWatched,
  persistSaveData,
  recordMissionCompletion,
  resetCampaignSave,
} from './systems/save';
import {
  BrowserCapabilities,
  detectBrowserCapabilities,
  detectDeviceProfile,
  useDeviceProfile,
} from './systems/device';
import { TRAINING_MISSION } from './systems/training';
import { FIRING_RANGE_MISSION } from './systems/firingRange';
import {
  DEFAULT_LOADOUT,
  DIFFICULTY_CONFIGS,
  DifficultyId,
  LoadoutConfig,
} from './systems/loadout';
import {
  AppScreen,
  GameSettings,
  HudSnapshot,
  MissionResultSummary,
  SaveData,
} from './systems/types';
import { CommandCenter } from './ui/CommandCenter';
import { HowToPlayModal } from './ui/HowToPlayModal';
import { Hud } from './ui/Hud';
import { MainMenu } from './ui/MainMenu';
import { MissionSelect } from './ui/MissionSelect';
import { CreditsSequence } from './ui/CreditsSequence';
import {
  CampaignCompleteScreen,
  PartTwoTeaser,
  RecapOverlay,
} from './ui/CampaignFinale';
import { Mission10RecapData, RecapHudSnapshot } from './systems/recap';
import {
  BriefingOverlay,
  ExitOverlay,
  GameOverOverlay,
  MissionCompleteOverlay,
  PauseMenu,
} from './ui/Overlays';
import { MissionLoadingScreen, StartupLoadingScreen } from './ui/LoadingExperience';
import { LoadingErrorInfo } from './systems/loading';
import { SettingsPanel } from './ui/SettingsPanel';
import { SplashScreen } from './ui/SplashScreen';
import { MobileControls } from './ui/MobileControls';
import { OfflineIndicator } from './ui/PWAInstallButton';
import { ErrorBoundary } from './ui/ErrorBoundary';
import { CompatibilityScreen } from './ui/CompatibilityScreen';
import { ApprovedMusicStatus } from './game/audio';

type InitialRouteTarget =
  | { kind: 'screen'; screen: 'menu' | 'missionSelect' | 'settings' | 'howToPlay' | 'credits' }
  | { kind: 'mission'; missionId: number }
  | { kind: 'firingRange' };

const IS_RELATIVE_BASE = import.meta.env.BASE_URL === './';
const APP_BASE = IS_RELATIVE_BASE ? '' : (import.meta.env.BASE_URL || '/').replace(/\/+$/, '');

function stripAppBase(pathname: string): string {
  if (APP_BASE && pathname.startsWith(APP_BASE)) {
    const rest = pathname.slice(APP_BASE.length);
    return rest.startsWith('/') ? rest : `/${rest}`;
  }
  return pathname;
}

function parseAppRoute(pathname: string): InitialRouteTarget {
  if (IS_RELATIVE_BASE) return { kind: 'screen', screen: 'menu' };
  const clean = stripAppBase(pathname).replace(/\/+$/, '') || '/';
  if (clean === '/missions') return { kind: 'screen', screen: 'missionSelect' };
  if (clean === '/settings') return { kind: 'screen', screen: 'settings' };
  if (clean === '/how-to-play') return { kind: 'screen', screen: 'howToPlay' };
  if (clean === '/credits') return { kind: 'screen', screen: 'credits' };
  if (clean === '/firing-range') return { kind: 'firingRange' };
  const mMatch = clean.match(/^\/mission\/(\d+)$/);
  if (mMatch) {
    const id = Math.max(1, Math.min(10, parseInt(mMatch[1], 10) || 1));
    return { kind: 'mission', missionId: id };
  }
  return { kind: 'screen', screen: 'menu' };
}

function getRoutePathForScreen(scr: AppScreen, missionId: number): string | null {
  switch (scr) {
    case 'menu':
      return '/';
    case 'missionSelect':
      return '/missions';
    case 'settings':
      return '/settings';
    case 'howToPlay':
      return '/how-to-play';
    case 'credits':
      return '/credits';
    case 'briefing':
    case 'playing':
      if (missionId === -1) return '/firing-range';
      if (missionId >= 1 && missionId <= 10) return `/mission/${missionId}`;
      return '/';
    default:
      return null;
  }
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<TeamHirusaEngine | null>(null);

  const device = useDeviceProfile();
  const [capabilities, setCapabilities] = useState<BrowserCapabilities>(() =>
    detectBrowserCapabilities()
  );
  const initialRouteRef = useRef<InitialRouteTarget>(
    typeof window !== 'undefined' ? parseAppRoute(window.location.pathname) : { kind: 'screen', screen: 'menu' }
  );
  const routeAppliedRef = useRef(false);

  const [save, setSave] = useState<SaveData>(() => loadSaveData());
  const saveRef = useRef<SaveData>(save);
  saveRef.current = save;

  const [screen, setScreen] = useState<AppScreen>('splash');
  const splashDoneRef = useRef(false);
  const engineReadyRef = useRef(false);
  const [returnScreenFromSettings, setReturnScreenFromSettings] = useState<AppScreen>('menu');
  const [returnScreenFromHelp, setReturnScreenFromHelp] = useState<AppScreen>('menu');
  const [loadPct, setLoadPct] = useState(0);
  const [loadStage, setLoadStage] = useState(1);
  const [loadTotalStages, setLoadTotalStages] = useState(14);
  const [loadMsg, setLoadMsg] = useState('Initializing Game Engine');
  const [loadStatus, setLoadStatus] = useState('Checking WebGL graphics capabilities...');
  const [loadWarnings, setLoadWarnings] = useState<string[]>([]);
  const [loadError, setLoadError] = useState<LoadingErrorInfo | null>(null);
  const [menuSceneReady, setMenuSceneReady] = useState(false);

  const [missionLoadPct, setMissionLoadPct] = useState(0);
  const [missionLoadStage, setMissionLoadStage] = useState(1);
  const [missionLoadTotal, setMissionLoadTotal] = useState(8);
  const [missionLoadLabel, setMissionLoadLabel] = useState('Preparing Sector');
  const [missionLoadStatus, setMissionLoadStatus] = useState('Initializing mission load...');
  const [missionLoadError, setMissionLoadError] = useState<LoadingErrorInfo | null>(null);
  const [pendingMissionTarget, setPendingMissionTarget] = useState<'briefing' | 'playing'>('briefing');
  const [bootAttempt, setBootAttempt] = useState(0);

  const [webglLost, setWebglLost] = useState(false);
  const [activeMissionId, setActiveMissionId] = useState<number>(() => loadSaveData().lastMission || 1);
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [lastResult, setLastResult] = useState<MissionResultSummary | null>(null);
  const [mission10RecapData, setMission10RecapData] = useState<Mission10RecapData | null>(
    () => loadSaveData().lastMission10Recap ?? null
  );
  const [recapHud, setRecapHud] = useState<RecapHudSnapshot | null>(null);
  const [muted, setMuted] = useState(false);
  const [musicStatus, setMusicStatus] = useState<ApprovedMusicStatus>('idle');
  const [creditsVolume, setCreditsVolume] = useState(0.72);
  const [transitioningOut, setTransitioningOut] = useState(false);
  const transitionTimerRef = useRef<number | null>(null);
  const openMissionRef = useRef<((missionId: number, targetMode: 'briefing' | 'playing') => Promise<void>) | null>(null);

  const clearTransitionTimer = useCallback(() => {
    if (transitionTimerRef.current !== null) {
      window.clearTimeout(transitionTimerRef.current);
      transitionTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearTransitionTimer, [clearTransitionTimer]);

  const scheduleScreen = useCallback(
    (next: AppScreen, delayMs = 280) => {
      clearTransitionTimer();
      setTransitioningOut(true);
      transitionTimerRef.current = window.setTimeout(() => {
        transitionTimerRef.current = null;
        setScreen(next);
        setTransitioningOut(false);
      }, delayMs);
    },
    [clearTransitionTimer]
  );

  const enterMenuSmoothly = useCallback(() => {
    engineRef.current?.setLoadingBackdrop(false);
    engineRef.current?.audio.setMusicMode('menu');

    if (!routeAppliedRef.current) {
      routeAppliedRef.current = true;
      const target = initialRouteRef.current;
      if (target.kind === 'firingRange') {
        void openMissionRef.current?.(-1, 'playing');
        return;
      }
      if (target.kind === 'mission') {
        if (target.missionId <= saveRef.current.unlockedMission) {
          void openMissionRef.current?.(target.missionId, 'briefing');
        } else {
          scheduleScreen('missionSelect', 260);
        }
        return;
      }
      if (target.screen !== 'menu') {
        scheduleScreen(target.screen, 260);
        return;
      }
    }

    scheduleScreen('menu', 300);
  }, [scheduleScreen]);

  const handleSplashComplete = useCallback(() => {
    splashDoneRef.current = true;
    if (engineReadyRef.current) {
      enterMenuSmoothly();
    } else {
      setScreen('loading');
    }
  }, [enterMenuSmoothly]);

  useEffect(() => {
    let active = true;
    hydrateSaveFromIndexedDB().then((hydrated) => {
      if (!active) return;
      const profile = detectDeviceProfile();
      const caps = detectBrowserCapabilities();
      let nextSave = hydrated;
      if (!hydrated.settings.autoQualityApplied) {
        nextSave = {
          ...hydrated,
          settings: {
            ...hydrated.settings,
            quality: caps.isSoftwareGl ? 'LOW' : profile.recommendedQuality,
            resolutionScale: caps.isSoftwareGl ? 0.7 : profile.recommendedScale,
            autoQualityApplied: true,
          },
        };
        persistSaveData(nextSave);
        engineRef.current?.applySettings(nextSave.settings);
      }
      saveRef.current = nextSave;
      setSave(nextSave);
      setActiveMissionId(nextSave.lastMission || 1);
      if (nextSave.lastMission10Recap) {
        setMission10RecapData(nextSave.lastMission10Recap);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!capabilities.supported) return;
    const container = mountRef.current;
    if (!container) return;

    setLoadError(null);
    setLoadWarnings([]);
    setMenuSceneReady(false);
    engineReadyRef.current = false;

    const engine = new TeamHirusaEngine(container, saveRef.current.settings, {
      onLoadProgress: (pct, message, stageIndex) => {
        setLoadPct(pct);
        setLoadMsg(message);
        if (typeof stageIndex === 'number') setLoadStage(stageIndex);
      },
      onLoadEvent: (ev) => {
        setLoadPct(ev.progress);
        setLoadStage(ev.stageIndex);
        setLoadTotalStages(ev.totalStages);
        setLoadMsg(ev.stageLabel);
        setLoadStatus(ev.statusText);
        if (ev.warning) {
          setLoadWarnings((prev) =>
            prev.includes(ev.warning!) ? prev : [...prev, ev.warning!]
          );
        }
      },
      onLoadError: (err) => {
        setLoadError(err);
      },
      onMenuSceneReady: () => {
        setMenuSceneReady(true);
      },
      onContextLost: () => {
        setWebglLost(true);
      },
      onContextRestored: () => {
        setWebglLost(false);
      },
      onHudUpdate: (snap) => {
        setHud(snap);
      },
      onMissionComplete: (stats) => {
        const mission = getMissionById(stats.missionId);
        const accuracy =
          stats.shotsFired > 0
            ? Math.min(100, Math.round((stats.shotsHit / stats.shotsFired) * 100))
            : 100;
        const activeDiff: DifficultyId = saveRef.current.difficulty ?? 'operator';
        const scaledXp = Math.round(mission.rewardXP * DIFFICULTY_CONFIGS[activeDiff].xpMult);
        const { updated, stars, rating, unlockedNext } = recordMissionCompletion(
          saveRef.current,
          stats.missionId,
          stats.time,
          mission.parTime,
          stats.kills,
          stats.headshots,
          stats.shotsFired,
          stats.shotsHit,
          stats.score,
          scaledXp,
          stats.intelCollected
        );
        const finalSave: SaveData =
          mission.id === 10 && stats.recapData
            ? { ...updated, campaignCompleted: true, lastMission10Recap: stats.recapData }
            : updated;
        if (mission.id === 10 && stats.recapData) {
          persistSaveData(finalSave);
          setMission10RecapData(stats.recapData);
        }
        setSave(finalSave);
        saveRef.current = finalSave;
        setLastResult({
          missionId: mission.id,
          missionTitle: mission.title,
          operation: mission.operation,
          time: stats.time,
          parTime: mission.parTime,
          kills: stats.kills,
          headshots: stats.headshots,
          accuracy,
          score: stats.score,
          xpEarned: scaledXp + stats.intelCollected * 150,
          stars,
          rating,
          unlockedNext,
          isFinalMission: mission.id === 10,
          intelCollected: stats.intelCollected,
          intelTotal: stats.intelTotal,
        });
        setScreen(mission.id === 10 ? 'campaignComplete' : 'missionComplete');
      },
      onPlayerDeath: () => {
        setScreen('gameOver');
      },
      onPauseRequest: () => {
        engine.setMode('paused');
        setScreen('paused');
      },
      onInsertionWatched: (missionId) => {
        const updated = markInsertionWatched(saveRef.current, missionId);
        saveRef.current = updated;
        setSave(updated);
      },
    });

    engine.setWatchedInsertions(saveRef.current.watchedInsertions ?? []);
    engine.setLoadoutAndDifficulty(
      saveRef.current.loadout ?? DEFAULT_LOADOUT,
      saveRef.current.difficulty ?? 'operator'
    );
    engineRef.current = engine;

    let cancelled = false;
    engine.initialize(saveRef.current.lastMission || 1).then(() => {
      if (cancelled) return;
      engineReadyRef.current = true;
      if (splashDoneRef.current) {
        window.setTimeout(() => {
          if (!cancelled) enterMenuSmoothly();
        }, 360);
      }
    });

    const unsubscribeMusic = engine.audio.onMusicStatusChange((status) => {
      if (!cancelled) setMusicStatus(status);
    });

    const unlockOnGesture = () => {
      engine.audio.unlock();
    };
    window.addEventListener('pointerdown', unlockOnGesture, { passive: true });
    window.addEventListener('keydown', unlockOnGesture, { passive: true });

    return () => {
      cancelled = true;
      unsubscribeMusic();
      window.removeEventListener('pointerdown', unlockOnGesture);
      window.removeEventListener('keydown', unlockOnGesture);
      engine.dispose();
      engineRef.current = null;
    };
  }, [bootAttempt, capabilities.supported, enterMenuSmoothly]);

  // Keep browser URL synced for main SPA menu routes & support Back/Forward navigation
  useEffect(() => {
    if (IS_RELATIVE_BASE || typeof window === 'undefined' || !routeAppliedRef.current) return;
    const rawTarget = getRoutePathForScreen(screen, activeMissionId);
    if (!rawTarget) return;
    const targetPath = APP_BASE ? `${APP_BASE}${rawTarget}` : rawTarget;
    if (window.location.pathname !== targetPath) {
      try {
        window.history.pushState({ screen }, '', targetPath);
      } catch {
        // Ignore history restrictions in sandboxed/file origins
      }
    }
  }, [screen, activeMissionId]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onPopState = () => {
      if (!engineReadyRef.current) return;
      const target = parseAppRoute(window.location.pathname);
      if (target.kind === 'screen') {
        engineRef.current?.audio.stopCreditsScore();
        engineRef.current?.setMode('menu');
        engineRef.current?.audio.setMusicMode('menu');
        setScreen(target.screen);
      } else if (target.kind === 'firingRange') {
        void openMissionRef.current?.(-1, 'playing');
      } else if (target.kind === 'mission') {
        if (target.missionId <= saveRef.current.unlockedMission) {
          void openMissionRef.current?.(target.missionId, 'briefing');
        } else {
          setScreen('missionSelect');
        }
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const playClick = useCallback((confirm = false) => {
    engineRef.current?.audio.unlock();
    engineRef.current?.audio.playUiClick(confirm);
  }, []);

  const playHover = useCallback(() => {
    engineRef.current?.audio.playUiHover();
  }, []);

  const openCredits = useCallback(() => {
    engineRef.current?.audio.unlock();
    engineRef.current?.audio.playMenuTransition();
    scheduleScreen('credits', 340);
  }, [scheduleScreen]);

  const closeCredits = useCallback(() => {
    clearTransitionTimer();
    engineRef.current?.audio.stopCreditsScore();
    engineRef.current?.audio.setMusicMode('menu');
    engineRef.current?.setMode('menu');
    setTransitioningOut(false);
    setScreen('menu');
  }, [clearTransitionTimer]);

  const launchPartTwoTeaser = useCallback(() => {
    engineRef.current?.skipMission10Recap();
    setRecapHud(null);
    setScreen('partTwo');
  }, []);

  const launchCreditsAfterTeaser = useCallback(() => {
    setScreen('credits');
  }, []);

  const playPartTwoRevealAudio = useCallback(() => {
    engineRef.current?.audio.unlock();
    engineRef.current?.audio.playPartTwoReveal();
  }, []);

  const startMission10Recap = useCallback(() => {
    const engine = engineRef.current;
    const data = mission10RecapData ?? saveRef.current.lastMission10Recap;
    if (!engine || !data) {
      setScreen('partTwo');
      return;
    }
    engine.audio.unlock();
    setScreen('campaignRecap');
    engine.startMission10Recap(
      data,
      (snap) => setRecapHud(snap),
      () => {
        setRecapHud(null);
        setScreen('partTwo');
      }
    );
  }, [mission10RecapData]);

  const handleFadeOutCreditsMusic = useCallback((durSec: number) => {
    engineRef.current?.audio.fadeCreditsTo(0, durSec);
  }, []);

  const openMissionWithLoader = useCallback(
    async (missionId: number, targetMode: 'briefing' | 'playing') => {
      const engine = engineRef.current;
      if (!engine) {
        setMissionLoadError({
          resource: 'Game Engine',
          detail: 'Engine is not ready yet. Please retry.',
          recoverable: true,
        });
        setScreen('missionLoading');
        return;
      }

      setActiveMissionId(missionId);
      setPendingMissionTarget(targetMode);
      setMissionLoadError(null);
      setMissionLoadPct(0);
      setMissionLoadStage(1);
      setMissionLoadTotal(8);
      setMissionLoadLabel('Preparing Sector');
      setMissionLoadStatus('Unloading previous sector resources...');
      setScreen('missionLoading');

      let timedOut = false;
      const watchdog = window.setTimeout(() => {
        timedOut = true;
        setMissionLoadError({
          resource: `Mission ${missionId} Assets`,
          detail: 'Loading took longer than expected. Retry or return to the Main Menu.',
          recoverable: true,
        });
      }, 15000);

      try {
        await engine.loadMissionAsync(missionId, targetMode, (ev) => {
          if (timedOut) return;
          setMissionLoadPct(ev.progress);
          setMissionLoadStage(ev.stageIndex);
          setMissionLoadTotal(ev.totalStages);
          setMissionLoadLabel(ev.stageLabel);
          setMissionLoadStatus(ev.statusText);
        });
        window.clearTimeout(watchdog);
        if (timedOut) return;
        await new Promise((r) => window.setTimeout(r, 240));
        scheduleScreen(targetMode === 'playing' ? 'playing' : 'briefing', 220);
      } catch (err) {
        window.clearTimeout(watchdog);
        setMissionLoadError({
          resource: `Mission ${missionId} Environment`,
          detail:
            err instanceof Error
              ? err.message
              : 'Failed to load required mission resources. Please retry.',
          recoverable: true,
        });
      }
    },
    [scheduleScreen]
  );
  openMissionRef.current = openMissionWithLoader;

  const openBriefing = useCallback(
    (missionId: number) => {
      playClick(true);
      void openMissionWithLoader(missionId, 'briefing');
    },
    [openMissionWithLoader, playClick]
  );

  const markTutorialCompleted = useCallback(() => {
    if (saveRef.current.tutorialCompleted) return;
    const updated: SaveData = { ...saveRef.current, tutorialCompleted: true };
    setSave(updated);
    saveRef.current = updated;
    persistSaveData(updated);
  }, []);

  const handleCampaignClick = useCallback(() => {
    if (!saveRef.current.tutorialCompleted) {
      openBriefing(0);
    } else {
      openBriefing(1);
    }
  }, [openBriefing]);

  const handleFinishOrSkipTraining = useCallback(() => {
    markTutorialCompleted();
    openBriefing(1);
  }, [markTutorialCompleted, openBriefing]);

  const openHowToPlay = useCallback(
    (from: AppScreen) => {
      playClick(false);
      if (from === 'playing') {
        engineRef.current?.setMode('paused');
      }
      setReturnScreenFromHelp(from);
      setScreen('howToPlay');
    },
    [playClick]
  );

  const closeHowToPlay = useCallback(() => {
    playClick(false);
    if (returnScreenFromHelp === 'playing') {
      engineRef.current?.setMode('playing');
      setScreen('playing');
    } else {
      setScreen(returnScreenFromHelp);
    }
  }, [playClick, returnScreenFromHelp]);

  const startActiveMission = useCallback(() => {
    playClick(true);
    engineRef.current?.setMode('playing');
    setScreen('playing');
  }, [playClick]);

  const restartActiveMission = useCallback(() => {
    playClick(true);
    void openMissionWithLoader(activeMissionId, 'playing');
  }, [activeMissionId, openMissionWithLoader, playClick]);

  const openFiringRange = useCallback(() => {
    playClick(true);
    void openMissionWithLoader(-1, 'playing');
  }, [openMissionWithLoader, playClick]);

  const goMainMenu = useCallback(() => {
    clearTransitionTimer();
    playClick(false);
    engineRef.current?.setLoadingBackdrop(false);
    engineRef.current?.audio.setMusicMode('menu');
    engineRef.current?.setMode('menu');
    setMissionLoadError(null);
    setTransitioningOut(false);
    setScreen('menu');
  }, [clearTransitionTimer, playClick]);

  const handleDifficultyChange = useCallback((next: DifficultyId) => {
    const updated: SaveData = { ...saveRef.current, difficulty: next };
    setSave(updated);
    saveRef.current = updated;
    persistSaveData(updated);
    engineRef.current?.setLoadoutAndDifficulty(updated.loadout ?? DEFAULT_LOADOUT, next);
  }, []);

  const handleLoadoutChange = useCallback((next: LoadoutConfig) => {
    const updated: SaveData = { ...saveRef.current, loadout: next };
    setSave(updated);
    saveRef.current = updated;
    persistSaveData(updated);
    engineRef.current?.setLoadoutAndDifficulty(next, updated.difficulty ?? 'operator');
  }, []);

  const handleSettingsChange = useCallback((next: GameSettings) => {
    const updated: SaveData = { ...saveRef.current, settings: next };
    setSave(updated);
    saveRef.current = updated;
    persistSaveData(updated);
    engineRef.current?.applySettings(next);
  }, []);

  const handleResetCampaign = useCallback(() => {
    const cleared = resetCampaignSave();
    setSave(cleared);
    saveRef.current = cleared;
    setActiveMissionId(1);
    engineRef.current?.loadMission(1, 'menu');
  }, []);

  const handleToggleMute = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.audio.unlock();
    const next = !engine.audio.isMuted();
    engine.audio.setMuted(next);
    setMuted(next);
    engine.emitHud();
  }, []);

  const handleCreditsVolume = useCallback((vol: number) => {
    setCreditsVolume(vol);
    engineRef.current?.audio.unlock();
    engineRef.current?.audio.setCreditsVolume(vol);
    if (vol > 0 && muted) {
      engineRef.current?.audio.setMuted(false);
      setMuted(false);
    }
  }, [muted]);

  const handleHackKey = useCallback((p?: number) => {
    engineRef.current?.audio.playTerminalKey(p);
  }, []);
  const handleHackSuccess = useCallback(() => {
    engineRef.current?.completeHackResult(true);
  }, []);
  const handleHackFail = useCallback(() => {
    engineRef.current?.completeHackResult(false);
  }, []);
  const handleAlarmBreaker = useCallback(() => {
    engineRef.current?.audio.playSwitchToggle();
  }, []);
  const handleAlarmDisable = useCallback(() => {
    engineRef.current?.completeAlarmShutdown();
  }, []);
  const handleAbortSpecOps = useCallback(() => {
    engineRef.current?.abortSpecOpsModal();
  }, []);

  const activeMission =
    activeMissionId === -1
      ? FIRING_RANGE_MISSION
      : activeMissionId === 0
        ? TRAINING_MISSION
        : getMissionById(activeMissionId);

  if (!capabilities.supported) {
    return (
      <CompatibilityScreen
        capabilities={capabilities}
        onRetry={() => setCapabilities(detectBrowserCapabilities())}
      />
    );
  }

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#090b0c]">
      {/* Isolated WebGL canvas host — React state updates never recreate the 3D scene */}
      <div ref={mountRef} className="fixed inset-0 z-0" />

      {screen === 'splash' && <SplashScreen onComplete={handleSplashComplete} />}

      {screen === 'loading' && (
        <StartupLoadingScreen
          progress={loadPct}
          stageIndex={loadStage}
          totalStages={loadTotalStages}
          stageLabel={loadMsg}
          statusText={loadStatus}
          bindings={save.settings.keyBindings}
          isTouch={device.isTouch}
          sceneReady={menuSceneReady}
          lowPower={device.isMobile || save.settings.quality === 'LOW'}
          warnings={loadWarnings}
          error={loadError}
          onRetry={() => setBootAttempt((n) => n + 1)}
          onContinueFallback={() => {
            setLoadError(null);
            enterMenuSmoothly();
          }}
        />
      )}

      {screen === 'missionLoading' && (
        <MissionLoadingScreen
          mission={activeMission}
          difficulty={save.difficulty ?? 'operator'}
          loadout={save.loadout ?? DEFAULT_LOADOUT}
          bindings={save.settings.keyBindings}
          progress={missionLoadPct}
          stageIndex={missionLoadStage}
          totalStages={missionLoadTotal}
          stageLabel={missionLoadLabel}
          statusText={missionLoadStatus}
          isTouch={device.isTouch}
          lowPower={device.isMobile || save.settings.quality === 'LOW'}
          error={missionLoadError}
          onRetry={() => void openMissionWithLoader(activeMissionId, pendingMissionTarget)}
          onReturnMenu={goMainMenu}
        />
      )}

      {screen === 'menu' && (
        <ErrorBoundary scope="Main Menu" onReset={() => setScreen('menu')}>
          <MainMenu
            save={save}
            muted={muted}
            musicStatus={musicStatus}
            isTouch={device.isTouch}
            onToggleMute={handleToggleMute}
            onHover={playHover}
            onNewCampaign={handleCampaignClick}
            onContinue={() => openBriefing(save.lastMission)}
            onMissionSelect={() => {
              playClick(false);
              setScreen('missionSelect');
            }}
            onFiringRange={openFiringRange}
            onHowToPlay={() => openHowToPlay('menu')}
            onSettings={() => {
              playClick(false);
              setReturnScreenFromSettings('menu');
              setScreen('settings');
            }}
            onCredits={openCredits}
            onConfirmExit={() => {
              playClick(false);
              engineRef.current?.audio.playMenuTransition();
              setScreen('exited');
            }}
          />
        </ErrorBoundary>
      )}

      {screen === 'howToPlay' && (
        <ErrorBoundary scope="Field Manual" onReturnHome={goMainMenu}>
          <HowToPlayModal
            bindings={save.settings.keyBindings}
            compact={returnScreenFromHelp === 'playing' || returnScreenFromHelp === 'paused'}
            onBack={closeHowToPlay}
            onLaunchTraining={() => openBriefing(0)}
            onOpenSettings={() => {
              playClick(false);
              setReturnScreenFromSettings(returnScreenFromHelp === 'playing' ? 'paused' : returnScreenFromHelp);
              setScreen('settings');
            }}
          />
        </ErrorBoundary>
      )}

      {screen === 'missionSelect' && (
        <ErrorBoundary scope="Mission Select" onReturnHome={goMainMenu}>
          <MissionSelect
            save={save}
            onSelect={(id) => openBriefing(id)}
            onBack={goMainMenu}
          />
        </ErrorBoundary>
      )}

      {screen === 'briefing' && activeMission.id === 0 && (
        <ErrorBoundary scope="Training Briefing" onReturnHome={goMainMenu}>
          <BriefingOverlay
            mission={activeMission}
            bindings={save.settings.keyBindings}
            onStart={startActiveMission}
            onBack={goMainMenu}
            onSkipTraining={handleFinishOrSkipTraining}
          />
        </ErrorBoundary>
      )}

      {screen === 'briefing' && activeMission.id > 0 && (
        <ErrorBoundary scope="Command Center" onReturnHome={goMainMenu}>
          <CommandCenter
            mission={activeMission}
            bindings={save.settings.keyBindings}
            difficulty={save.difficulty ?? 'operator'}
            loadout={save.loadout ?? DEFAULT_LOADOUT}
            onDifficultyChange={handleDifficultyChange}
            onLoadoutChange={handleLoadoutChange}
            onPlayVoice={(text, role) => {
              engineRef.current?.audio.unlock();
              engineRef.current?.audio.playRadioVoice(text, role);
            }}
            onStopVoice={() => engineRef.current?.audio.stopRadioVoice()}
            onDeploy={startActiveMission}
            onBack={goMainMenu}
          />
        </ErrorBoundary>
      )}

      {screen === 'playing' && hud && (
        <ErrorBoundary scope="HUD" compact onReturnHome={goMainMenu}>
          <Hud
            hud={hud}
            bindings={save.settings.keyBindings}
            isTouch={device.isTouch}
            onToggleMute={handleToggleMute}
            onOpenControlHelp={() => openHowToPlay('playing')}
            onPause={() => {
              engineRef.current?.setMode('paused');
              setScreen('paused');
            }}
            onRequestLock={() => engineRef.current?.requestLock()}
            onZoomIn={() => engineRef.current?.cycleMinimapZoom(-1)}
            onZoomOut={() => engineRef.current?.cycleMinimapZoom(1)}
            onRadarScan={() => engineRef.current?.triggerRadarScan()}
            onStartCampaignFromTraining={handleFinishOrSkipTraining}
            onSkipTraining={handleFinishOrSkipTraining}
            onSkipCinematic={() => engineRef.current?.skipCinematic()}
            onHackKey={handleHackKey}
            onHackSuccess={handleHackSuccess}
            onHackFail={handleHackFail}
            onAlarmBreaker={handleAlarmBreaker}
            onAlarmDisable={handleAlarmDisable}
            onAbortSpecOps={handleAbortSpecOps}
          />
          {device.isTouch && !hud.cinematic?.active && !hud.activeHack && !hud.activeAlarmPanel && (
            <MobileControls
              hud={hud}
              isPortrait={device.isPortrait}
              sensitivity={save.settings.mobileTouchSensitivity ?? 1.0}
              buttonScale={save.settings.mobileButtonScale ?? 1.0}
              controlLayout={save.settings.mobileControlLayout ?? 'standard'}
              handlers={{
                onMove: (x, y, sprint) => engineRef.current?.setTouchMove(x, y, sprint),
                onLookDelta: (dx, dy) => engineRef.current?.applyTouchLook(dx, dy),
                onFireChange: (firing) => engineRef.current?.setTouchFire(firing),
                onAimToggle: (aiming) => engineRef.current?.setTouchAim(aiming),
                onJump: () => engineRef.current?.triggerTouchJump(),
                onCrouchToggle: () => engineRef.current?.toggleTouchCrouch(),
                onReload: () => engineRef.current?.triggerTouchReload(),
                onGrenade: () => engineRef.current?.triggerTouchGrenade(),
                onHeal: () => engineRef.current?.triggerTouchHeal(),
                onInteract: () => engineRef.current?.triggerTouchInteract(),
                onNvgToggle: () => engineRef.current?.toggleNvg(),
                onCycleWeapon: () => engineRef.current?.cycleWeapon(1),
              }}
            />
          )}
        </ErrorBoundary>
      )}

      {screen === 'paused' && (
        <ErrorBoundary scope="Pause Menu" onReturnHome={goMainMenu}>
          <PauseMenu
            mission={activeMission}
            onResume={() => {
              playClick(true);
              engineRef.current?.setMode('playing');
              setScreen('playing');
            }}
            onHowToPlay={() => openHowToPlay('paused')}
            onRestart={restartActiveMission}
            onSettings={() => {
              playClick(false);
              setReturnScreenFromSettings('paused');
              setScreen('settings');
            }}
            onMainMenu={goMainMenu}
          />
        </ErrorBoundary>
      )}

      {screen === 'settings' && (
        <ErrorBoundary scope="Settings" onReturnHome={goMainMenu}>
          <SettingsPanel
            settings={save.settings}
            musicStatus={musicStatus}
            compact={returnScreenFromSettings === 'paused'}
            onChange={handleSettingsChange}
            onBack={() => {
              playClick(false);
              setScreen(returnScreenFromSettings);
            }}
            onResetCampaign={returnScreenFromSettings === 'menu' ? handleResetCampaign : undefined}
          />
        </ErrorBoundary>
      )}

      {screen === 'missionComplete' && lastResult && (
        <MissionCompleteOverlay
          result={lastResult}
          onNext={() => openBriefing(Math.min(10, lastResult.missionId + 1))}
          onReplay={() => openBriefing(lastResult.missionId)}
          onMenu={goMainMenu}
        />
      )}

      {screen === 'campaignComplete' && (
        <ErrorBoundary scope="Campaign Complete" onReturnHome={goMainMenu}>
          <CampaignCompleteScreen
            save={save}
            result={lastResult}
            recapStats={mission10RecapData?.stats ?? null}
            onStartRecap={startMission10Recap}
            onSkipToCredits={() => setScreen('partTwo')}
          />
        </ErrorBoundary>
      )}

      {screen === 'campaignRecap' && recapHud && (
        <RecapOverlay
          recap={recapHud}
          onSkip={launchPartTwoTeaser}
        />
      )}

      {screen === 'partTwo' && (
        <PartTwoTeaser
          onRevealAudio={playPartTwoRevealAudio}
          onComplete={launchCreditsAfterTeaser}
        />
      )}

      {screen === 'gameOver' && (
        <GameOverOverlay
          hasCheckpoint={Boolean(hud?.checkpointActive)}
          onCheckpoint={() => {
            playClick(true);
            engineRef.current?.respawnAtCheckpoint();
            setScreen('playing');
          }}
          onRestart={restartActiveMission}
          onMenu={goMainMenu}
        />
      )}

      {screen === 'credits' && (
        <ErrorBoundary scope="Credits" onReturnHome={goMainMenu}>
          <CreditsSequence
            initialVolume={creditsVolume}
            muted={muted}
            onToggleMute={handleToggleMute}
            onVolumeChange={handleCreditsVolume}
            onStartMusic={() => {
              engineRef.current?.audio.unlock();
              engineRef.current?.audio.setCreditsVolume(creditsVolume);
              engineRef.current?.audio.setMusicMode('credits');
            }}
            onStopMusic={() => {
              engineRef.current?.audio.stopCreditsScore();
              engineRef.current?.audio.setMusicMode('menu');
            }}
            onFadeOutMusic={handleFadeOutCreditsMusic}
            onPlayFinalCue={() => {
              engineRef.current?.audio.playCreditsCue();
            }}
            onComplete={closeCredits}
          />
        </ErrorBoundary>
      )}

      {screen === 'exited' && <ExitOverlay onReturn={goMainMenu} />}

      <OfflineIndicator />

      {/* WebGL Context Loss Recovery Overlay */}
      {webglLost && (
        <div
          className="fixed inset-0 z-[80] bg-[rgba(5,7,8,0.96)] flex items-center justify-center p-6"
          role="alertdialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md bg-[#0f1314] border border-[rgba(226,164,66,0.45)] p-7 rounded-sm text-center">
            <div className="text-[11px] font-mono-num tracking-[0.22em] text-[#e2a442] uppercase">
              Graphics Recovery
            </div>
            <h2 className="mt-2 font-display text-3xl font-bold text-[#eef2ed] uppercase">
              WebGL Context Interrupted
            </h2>
            <p className="mt-3 text-sm text-[#b9c2b9] leading-relaxed">
              Your device temporarily reclaimed graphics memory. Your campaign progress is safely saved locally.
            </p>
            <div className="mt-6 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => {
                  engineRef.current?.restoreAfterContextLoss();
                  setWebglLost(false);
                }}
                className="w-full py-2.5 bg-[#8dc46a] text-[#090c0a] font-display text-sm font-bold tracking-[0.14em] uppercase rounded-sm cursor-pointer"
              >
                Attempt Recovery
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="w-full py-2.5 bg-[rgba(24,30,29,0.9)] border border-[rgba(154,168,152,0.3)] text-[#eef2ed] font-display text-sm tracking-[0.14em] uppercase rounded-sm cursor-pointer"
              >
                Reload Game
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Smooth black fade overlay during cinematic menu transitions */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 z-[60] bg-[#000000] transition-opacity duration-300 ${
          transitioningOut ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  );
}
