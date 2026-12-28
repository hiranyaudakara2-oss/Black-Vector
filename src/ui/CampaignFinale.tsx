import React, { useEffect, useMemo, useState } from 'react';
import { Award, CheckCircle2, Crosshair, Film, SkipForward } from 'lucide-react';
import { Mission10RecapStats, RecapHudSnapshot } from '../systems/recap';
import {
  getCampaignProgressPct,
  getCompletedMissionsCount,
  getTotalCollectibles,
  getTotalStars,
} from '../systems/save';
import { MissionResultSummary, SaveData } from '../systems/types';
import { StarRating, TacticalButton, TeamHirusaEmblem, formatTime } from './components';

/**
 * Step 2 & Step 3: Mission 10 Final Completion Screen & Real Campaign Statistics.
 */
export function CampaignCompleteScreen({
  save,
  result,
  recapStats,
  onStartRecap,
  onSkipToCredits,
}: {
  save: SaveData;
  result: MissionResultSummary | null;
  recapStats: Mission10RecapStats | null;
  onStartRecap: () => void;
  onSkipToCredits: () => void;
}) {
  const completedCount = getCompletedMissionsCount(save);
  const progressPct = getCampaignProgressPct(save);
  const collectibles = getTotalCollectibles(save);
  const stars = getTotalStars(save);
  const accuracy =
    save.totalShotsFired > 0
      ? Math.min(100, Math.round((save.totalShotsHit / save.totalShotsFired) * 100))
      : 100;

  return (
    <div className="fixed inset-0 z-50 bg-[#050708] flex items-center justify-center p-5 sm:p-8 overflow-y-auto">
      {/* Subtle warm tactical horizon gradient (no backdrop-blur over WebGL) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            'radial-gradient(ellipse 80% 50% at 50% 88%, rgba(112, 74, 34, 0.24) 0%, rgba(14, 24, 18, 0.22) 48%, rgba(5, 7, 8, 1) 100%)',
        }}
      />

      <div className="relative w-full max-w-3xl text-center animate-fade-in py-4">
        <div className="flex justify-center mb-4">
          <TeamHirusaEmblem size={60} />
        </div>

        <div className="inline-flex items-center gap-2 px-3 py-1 bg-[rgba(141,196,106,0.12)] border border-[rgba(141,196,106,0.45)] text-[11px] font-mono-num tracking-[0.26em] text-[#9fd47d] uppercase rounded-sm">
          <CheckCircle2 size={13} />
          <span>Campaign Status: Complete</span>
        </div>

        <h1 className="mt-4 font-display text-[clamp(2.6rem,6vw,4.6rem)] font-bold tracking-[0.14em] text-[#f3f5f2] leading-none black-vector-title uppercase">
          Mission 10 Completed
        </h1>
        <div className="mt-2 font-mono-num text-xs sm:text-sm tracking-[0.28em] text-[#e2a442] uppercase">
          Operation: Final Horizon
        </div>

        {result && (
          <div className="mt-4 flex flex-col items-center gap-1.5">
            <StarRating stars={result.stars} size={24} />
            <div className="text-[11px] font-mono-num tracking-[0.16em] text-[#a9b4ab] uppercase">
              Mission Rating: <span className="text-[#f0be65] font-bold">{result.rating}</span>
            </div>
          </div>
        )}

        {/* Real Recorded Campaign Statistics */}
        <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-2.5 sm:gap-3 text-center">
          {[
            ['Missions Completed', `${completedCount}/10`],
            ['Campaign Completion', `${progressPct}%`],
            ['Enemies Eliminated', String(save.totalKills)],
            ['Total Mission Time', formatTime(save.totalPlayTime)],
            ['Accuracy', `${accuracy}%`],
            ['Mission 10 Rating', result?.rating ?? '—'],
            ['Collectibles Found', String(collectibles)],
            ['Campaign Stars', `${stars}/30`],
          ].map(([label, val]) => (
            <div
              key={label}
              className="py-3 px-3 bg-[#0e1314] border border-[rgba(154,168,152,0.22)] rounded-sm"
            >
              <div className="text-[10px] font-mono-num tracking-[0.12em] text-[#8f9b93] uppercase">
                {label}
              </div>
              <div className="font-mono-num text-xl sm:text-2xl font-bold text-[#eef2ed] mt-1">
                {val}
              </div>
            </div>
          ))}
        </div>

        {/* Recorded Mission 10 Highlight Summary */}
        {recapStats && (
          <div className="mt-4 px-4 py-2.5 bg-[#0b1011] border border-[rgba(226,164,66,0.26)] rounded-sm flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-[11px] font-mono-num text-[#c7cfc7]">
            <span className="flex items-center gap-1.5 text-[#f0be65]">
              <Award size={13} />
              <span>FINAL OP</span>
            </span>
            <span>KILLS {recapStats.kills}</span>
            <span>HEADSHOTS {recapStats.headshots}</span>
            <span>GRENADES {recapStats.grenadesThrown}</span>
            <span>HACKS {recapStats.hacksCompleted}</span>
            <span>ALARMS CUT {recapStats.alarmsDisabled}</span>
          </div>
        )}

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <TacticalButton variant="primary" onClick={onStartRecap}>
            <span className="flex items-center gap-2">
              <Film size={16} />
              <span>Watch Your Final Operation</span>
            </span>
          </TacticalButton>
          <TacticalButton variant="ghost" onClick={onSkipToCredits}>
            Continue to Part II & Credits
          </TacticalButton>
        </div>
      </div>
    </div>
  );
}

/**
 * In-engine 3D Mission 10 Recap Overlay ("YOUR FINAL OPERATION").
 */
export function RecapOverlay({
  recap,
  onSkip,
}: {
  recap: RecapHudSnapshot;
  onSkip: () => void;
}) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        onSkip();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onSkip]);

  return (
    <div className="fixed inset-0 z-40 pointer-events-none select-none overflow-hidden">
      {/* Subtle cinematic letterbox framing */}
      <div className="fixed inset-x-0 top-0 h-[10vh] bg-[#040506]" />
      <div className="fixed inset-x-0 bottom-0 h-[12vh] bg-[#040506]" />

      {/* Smooth cut transition fade */}
      <div
        aria-hidden="true"
        className="fixed inset-0 bg-[#000000]"
        style={{ opacity: Math.min(1, Math.max(0, recap.fade * 0.9)) }}
      />

      {/* Top Header */}
      <div className="fixed top-4 left-6 right-6 flex items-center justify-between z-50">
        <div>
          <div className="text-[10px] font-mono-num tracking-[0.28em] text-[#e2a442] uppercase">
            Mission 10 Highlight Reel
          </div>
          <div className="font-display text-xl sm:text-2xl font-bold tracking-[0.16em] text-[#eef2ed] uppercase leading-tight">
            Your Final Operation
          </div>
        </div>
        <div className="flex items-center gap-4">
          {recap.slowMo && (
            <span className="hidden sm:inline-block px-2.5 py-0.5 text-[10px] font-mono-num tracking-[0.22em] text-[#f0be65] border border-[rgba(240,190,101,0.5)] uppercase">
              Slow Motion
            </span>
          )}
          <span className="font-mono-num text-xs text-[#9aa39b]">
            {String(recap.beatIndex + 1).padStart(2, '0')} /{' '}
            {String(recap.totalBeats).padStart(2, '0')}
          </span>
        </div>
      </div>

      {/* Bottom Event Caption & Progress */}
      <div className="fixed bottom-4 left-6 right-6 z-50 flex flex-col gap-2">
        <div className="flex items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-mono-num tracking-[0.18em] text-[#8dc46a] uppercase">
              <Crosshair size={12} />
              <span>T+{formatTime(recap.timestampSec)}</span>
            </div>
            <div className="font-display text-2xl sm:text-3xl font-bold tracking-[0.12em] text-[#f3f5f2] uppercase leading-tight">
              {recap.title}
            </div>
            <div className="text-xs font-mono-num tracking-[0.08em] text-[#b8c2b9]">
              {recap.subtitle}
            </div>
          </div>

          <button
            type="button"
            onClick={onSkip}
            className="pointer-events-auto flex items-center gap-1.5 px-3.5 py-1.5 bg-[#111718] border border-[rgba(154,168,152,0.38)] hover:border-[#e2a442] text-xs font-mono-num tracking-[0.12em] uppercase text-[#e7ebe6] rounded-sm cursor-pointer shrink-0"
          >
            <SkipForward size={13} />
            <span>Skip Recap [ESC]</span>
          </button>
        </div>

        <div className="h-[3px] w-full bg-[rgba(255,255,255,0.14)] overflow-hidden">
          <div
            className="h-full bg-[#e2a442]"
            style={{ width: `${Math.round(recap.progress * 100)}%` }}
          />
        </div>
      </div>
    </div>
  );
}

/**
 * Step 3: Full-screen dramatic sequel announcement — BLACK VECTOR: PART II — COMING SOON.
 * Pure cinematic teaser — no fake download or non-functional sequel button.
 */
export function PartTwoTeaser({
  onRevealAudio,
  onComplete,
}: {
  onRevealAudio: () => void;
  onComplete: () => void;
}) {
  const [stage, setStage] = useState(0); // 0=fade-in, 1=brand, 2=title+partII, 3=comingSoon, 4=fadeOut

  const particles = useMemo(
    () =>
      Array.from({ length: 34 }, (_, i) => ({
        id: i,
        left: `${3 + ((i * 31) % 94)}%`,
        size: i % 5 === 0 ? 4 : i % 3 === 0 ? 3 : 2,
        duration: `${10 + (i % 7) * 2.2}s`,
        delay: `${-(i * 1.4)}s`,
        opacity: 0.25 + (i % 4) * 0.16,
      })),
    []
  );

  useEffect(() => {
    onRevealAudio();
    const t1 = window.setTimeout(() => setStage(1), 250);
    const t2 = window.setTimeout(() => setStage(2), 1450);
    const t3 = window.setTimeout(() => setStage(3), 2900);
    const t4 = window.setTimeout(() => setStage(4), 6800);
    const t5 = window.setTimeout(() => onComplete(), 8000);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape' || e.code === 'Space') {
        e.preventDefault();
        onComplete();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(t4);
      window.clearTimeout(t5);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onComplete, onRevealAudio]);

  return (
    <div className="fixed inset-0 z-50 bg-[#020304] flex flex-col items-center justify-center overflow-hidden select-none">
      {/* Dramatic smoke & metallic horizon lighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            'radial-gradient(ellipse 75% 48% at 50% 62%, rgba(128, 62, 26, 0.28) 0%, rgba(28, 34, 38, 0.22) 48%, rgba(2, 3, 4, 1) 100%)',
        }}
      />

      {/* Rising ember & ash atmosphere */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        {particles.map((pt) => (
          <span
            key={pt.id}
            className="animate-ember absolute bottom-0 rounded-full bg-[#e69a5c]"
            style={{
              left: pt.left,
              width: pt.size,
              height: pt.size,
              opacity: pt.opacity,
              animationDuration: pt.duration,
              animationDelay: pt.delay,
            }}
          />
        ))}
      </div>

      {/* Main announcement lockup with smooth zoom */}
      <div
        className="relative z-10 flex flex-col items-center text-center px-6 transition-all duration-[1800ms] ease-out"
        style={{
          transform: stage >= 2 ? 'scale(1.04)' : 'scale(0.95)',
          opacity: stage === 4 ? 0 : 1,
        }}
      >
        <div
          className={`text-xs sm:text-sm font-mono-num tracking-[0.44em] text-[#a7b2a9] uppercase transition-opacity duration-1000 ${
            stage >= 1 ? 'opacity-100' : 'opacity-0'
          }`}
        >
          Team Hirusa Presents
        </div>

        <h1
          className={`mt-5 font-display text-[clamp(3.2rem,8vw,6.4rem)] font-bold tracking-[0.22em] text-[#eef2ed] leading-none transition-all duration-1000 ${
            stage >= 2 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
          }`}
        >
          BLACK VECTOR
        </h1>

        <div
          className={`mt-3 font-display text-[clamp(4.8rem,14vw,11.5rem)] font-black tracking-[0.18em] leading-none uppercase transition-all duration-[1400ms] ${
            stage >= 2 ? 'opacity-100 scale-100' : 'opacity-0 scale-90'
          }`}
          style={{
            background:
              'linear-gradient(180deg, #fff1d1 0%, #e6a94f 52%, #7d481e 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            textShadow: '0 0 60px rgba(226, 164, 66, 0.25)',
          }}
        >
          PART II
        </div>

        <div
          className={`mt-6 flex items-center gap-5 transition-opacity duration-1000 ${
            stage >= 3 ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <span className="h-[1px] w-14 sm:w-20 bg-gradient-to-r from-transparent to-[#e2a442]" />
          <span className="font-mono-num text-sm sm:text-lg tracking-[0.48em] text-[#f0be65] uppercase">
            Coming Soon
          </span>
          <span className="h-[1px] w-14 sm:w-20 bg-gradient-to-l from-transparent to-[#e2a442]" />
        </div>
      </div>

      {/* Subtle skip button */}
      <button
        type="button"
        onClick={onComplete}
        className="fixed bottom-6 right-6 z-20 flex items-center gap-1.5 px-3 py-1.5 bg-[#0c0f10] border border-[rgba(154,168,152,0.28)] hover:border-[#e2a442] text-[10px] font-mono-num tracking-[0.16em] uppercase text-[#a8b0aa] hover:text-[#eef2ed] rounded-sm cursor-pointer"
      >
        <SkipForward size={12} />
        <span>Skip</span>
      </button>

      {/* Final fade-to-black into Credits */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 z-30 bg-[#000000] transition-opacity duration-[1100ms] ${
          stage === 4 ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  );
}
