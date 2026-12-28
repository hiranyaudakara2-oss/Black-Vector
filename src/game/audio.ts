import { BiomeType, GameSettings, WeaponId } from '../systems/types';

const BASE_PREFIX = (import.meta.env.BASE_URL || '/').replace(/\/?$/, '/');
export const APPROVED_BG_MUSIC_URL = `${BASE_PREFIX}assets/aistudio/Hardened_Perimeter_152ce243.mp3`;

export type ApprovedMusicStatus = 'idle' | 'loading' | 'playing' | 'missing' | 'blocked';

let _singletonBgAudio: HTMLAudioElement | null = null;
let _singletonBgUrl = '';

export class TacticalAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private ambienceGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private bgMusic: HTMLAudioElement | null = null;
  private bgMusicFailed = false;
  private bgMusicUrl = APPROVED_BG_MUSIC_URL;
  private bgMusicEnabled = true;
  private bgMusicStatus: ApprovedMusicStatus = 'idle';
  private bgMusicStatusListeners = new Set<(status: ApprovedMusicStatus, url: string) => void>();
  private bgMusicErrorHandler: (() => void) | null = null;
  private bgMusicPlayHandler: (() => void) | null = null;
  private bgFadeRaf = 0;
  private bgCurrentVol = 0;
  private bgTargetVol = 0;
  private ambienceSource: AudioBufferSourceNode | null = null;
  private ambienceFilter: BiquadFilterNode | null = null;
  private unlocked = false;
  private muted = false;
  private volumes = {
    master: 0.8,
    music: 0.45,
    sfx: 0.85,
    ambience: 0.55,
  };
  private currentBiome: BiomeType = 'jungle';
  private musicMode: 'menu' | 'combat' | 'calm' | 'credits' = 'menu';
  private creditsGain: GainNode | null = null;
  private creditsVolume = 0.72;

  private setMusicStatus(next: ApprovedMusicStatus): void {
    if (this.bgMusicStatus === next) return;
    this.bgMusicStatus = next;
    this.bgMusicStatusListeners.forEach((cb) => {
      try {
        cb(next, this.bgMusicUrl);
      } catch {
        // ignore listener failure
      }
    });
  }

  public getMusicStatus(): { status: ApprovedMusicStatus; url: string; enabled: boolean } {
    return { status: this.bgMusicStatus, url: this.bgMusicUrl, enabled: this.bgMusicEnabled };
  }

  public onMusicStatusChange(cb: (status: ApprovedMusicStatus, url: string) => void): () => void {
    this.bgMusicStatusListeners.add(cb);
    cb(this.bgMusicStatus, this.bgMusicUrl);
    return () => {
      this.bgMusicStatusListeners.delete(cb);
    };
  }

  private detachBgListeners(audio: HTMLAudioElement): void {
    if (this.bgMusicErrorHandler) {
      audio.removeEventListener('error', this.bgMusicErrorHandler);
      this.bgMusicErrorHandler = null;
    }
    if (this.bgMusicPlayHandler) {
      audio.removeEventListener('playing', this.bgMusicPlayHandler);
      this.bgMusicPlayHandler = null;
    }
  }

  private ensureBgMusic(): HTMLAudioElement | null {
    if (this.bgMusicFailed || typeof Audio === 'undefined') return null;

    if (!_singletonBgAudio || _singletonBgUrl !== this.bgMusicUrl) {
      if (_singletonBgAudio) {
        this.detachBgListeners(_singletonBgAudio);
        _singletonBgAudio.pause();
        _singletonBgAudio.removeAttribute('src');
        _singletonBgAudio.load();
      }
      const audio = new Audio(this.bgMusicUrl);
      audio.loop = true;
      audio.preload = 'auto';
      audio.crossOrigin = 'anonymous';
      _singletonBgAudio = audio;
      _singletonBgUrl = this.bgMusicUrl;
    }

    if (this.bgMusic !== _singletonBgAudio) {
      if (this.bgMusic) {
        this.detachBgListeners(this.bgMusic);
      }
      const audio = _singletonBgAudio;
      const onError = () => {
        this.bgMusicFailed = true;
        this.setMusicStatus('missing');
      };
      const onPlaying = () => {
        this.bgMusicFailed = false;
        this.setMusicStatus('playing');
      };
      this.bgMusicErrorHandler = onError;
      this.bgMusicPlayHandler = onPlaying;
      audio.addEventListener('error', onError);
      audio.addEventListener('playing', onPlaying);
      this.bgMusic = audio;
    }
    this.syncBgMusicVolume();
    return this.bgMusic;
  }

  private computeTargetMusicVolume(): number {
    if (this.muted || !this.bgMusicEnabled) return 0;
    const modeMult =
      this.musicMode === 'combat'
        ? 0.85
        : this.musicMode === 'menu'
          ? 0.78
          : this.musicMode === 'credits'
            ? Math.max(0.25, Math.min(1, this.creditsVolume))
            : 0.42;
    return Math.max(0, Math.min(1, this.volumes.master * this.volumes.music * modeMult));
  }

  private syncBgMusicVolume(immediate = false): void {
    const audio = this.bgMusic;
    if (!audio) return;
    audio.muted = this.muted || !this.bgMusicEnabled;
    this.bgTargetVol = this.computeTargetMusicVolume();
    if (immediate) {
      if (this.bgFadeRaf) {
        cancelAnimationFrame(this.bgFadeRaf);
        this.bgFadeRaf = 0;
      }
      this.bgCurrentVol = this.bgTargetVol;
      audio.volume = this.bgCurrentVol;
      return;
    }
    if (!this.bgFadeRaf) {
      const stepFade = () => {
        if (!this.bgMusic) {
          this.bgFadeRaf = 0;
          return;
        }
        const diff = this.bgTargetVol - this.bgCurrentVol;
        if (Math.abs(diff) < 0.008) {
          this.bgCurrentVol = this.bgTargetVol;
          this.bgMusic.volume = this.bgCurrentVol;
          this.bgFadeRaf = 0;
          return;
        }
        this.bgCurrentVol += diff * 0.14;
        this.bgMusic.volume = Math.max(0, Math.min(1, this.bgCurrentVol));
        this.bgFadeRaf = requestAnimationFrame(stepFade);
      };
      this.bgFadeRaf = requestAnimationFrame(stepFade);
    }
  }

  private tryPlayBgMusic(): void {
    if (!this.bgMusicEnabled) {
      if (this.bgMusic && !this.bgMusic.paused) {
        this.bgMusic.pause();
      }
      return;
    }
    const audio = this.ensureBgMusic();
    if (!audio || this.muted) return;
    this.syncBgMusicVolume();
    if (audio.paused) {
      this.setMusicStatus('loading');
      audio.play().then(
        () => {
          this.bgMusicFailed = false;
          this.setMusicStatus('playing');
        },
        () => {
          if (!this.bgMusicFailed) {
            this.setMusicStatus('blocked');
          }
        }
      );
    } else {
      this.setMusicStatus('playing');
    }
  }

  public setMusicUrl(customUrl?: string): void {
    const cleaned = (customUrl ?? '').trim();
    const resolved = cleaned.length > 0 ? cleaned : APPROVED_BG_MUSIC_URL;
    if (resolved === this.bgMusicUrl && !this.bgMusicFailed) return;
    this.bgMusicUrl = resolved;
    this.bgMusicFailed = false;
    this.setMusicStatus('idle');
    if (this.unlocked && this.bgMusicEnabled && !this.muted) {
      this.tryPlayBgMusic();
    }
  }

  public setMusicEnabled(enabled: boolean): void {
    this.bgMusicEnabled = enabled;
    if (!enabled) {
      this.syncBgMusicVolume(true);
      if (this.bgMusic && !this.bgMusic.paused) {
        this.bgMusic.pause();
      }
      return;
    }
    this.syncBgMusicVolume();
    if (this.unlocked && !this.muted) {
      this.tryPlayBgMusic();
    }
  }

  public applySettings(settings: GameSettings): void {
    this.volumes.master = settings.masterVolume;
    this.volumes.music = settings.musicVolume;
    this.volumes.sfx = settings.sfxVolume;
    this.volumes.ambience = settings.ambienceVolume;
    this.bgMusicEnabled = settings.musicEnabled !== false;
    if (typeof settings.musicUrl === 'string') {
      const targetUrl = settings.musicUrl.trim() || APPROVED_BG_MUSIC_URL;
      if (targetUrl !== this.bgMusicUrl) {
        this.setMusicUrl(targetUrl);
      }
    }
    this.syncGains();
    if (!this.bgMusicEnabled && this.bgMusic && !this.bgMusic.paused) {
      this.bgMusic.pause();
    } else if (this.unlocked && this.bgMusicEnabled && !this.muted && this.bgMusic?.paused && !this.bgMusicFailed) {
      this.tryPlayBgMusic();
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    this.syncGains();
    if (!muted && this.unlocked && this.bgMusicEnabled) {
      this.tryPlayBgMusic();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setCreditsVolume(vol: number): void {
    this.creditsVolume = Math.max(0, Math.min(1, vol));
    this.syncBgMusicVolume();
  }

  public getCreditsVolume(): number {
    return this.creditsVolume;
  }

  public fadeCreditsTo(targetVol: number, _durationSec = 1.4): void {
    const clamped = Math.max(0, Math.min(1, targetVol));
    this.creditsVolume = clamped;
    this.syncBgMusicVolume();
  }

  private syncGains(): void {
    this.syncBgMusicVolume();
    if (!this.ctx || !this.masterGain || !this.sfxGain || !this.musicGain || !this.ambienceGain) return;
    const t = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volumes.master, t, 0.04);
    this.sfxGain.gain.setTargetAtTime(this.volumes.sfx, t, 0.04);
    this.musicGain.gain.setTargetAtTime(this.volumes.music * 0.35, t, 0.08);
    this.ambienceGain.gain.setTargetAtTime(
      this.musicMode === 'credits' ? 0.04 * this.volumes.ambience : this.volumes.ambience * 0.25,
      t,
      0.16
    );
  }

  public unlock(): void {
    if (this.unlocked) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      if (!this.bgMusicFailed && this.bgMusicEnabled && !this.muted) {
        this.tryPlayBgMusic();
      }
      return;
    }
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.ambienceGain = this.ctx.createGain();
      this.creditsGain = this.ctx.createGain();

      this.sfxGain.connect(this.masterGain);
      this.musicGain.connect(this.masterGain);
      this.ambienceGain.connect(this.masterGain);
      this.creditsGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      const len = this.ctx.sampleRate * 2;
      this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      this.unlocked = true;
      this.syncGains();
      this.startAmbience(this.currentBiome);
      if (this.bgMusicEnabled && !this.bgMusicFailed) {
        this.tryPlayBgMusic();
      }
    } catch {
      this.unlocked = true;
      if (this.bgMusicEnabled && !this.bgMusicFailed) {
        this.tryPlayBgMusic();
      }
    }
  }

  public setMusicMode(mode: 'menu' | 'combat' | 'calm' | 'credits'): void {
    this.musicMode = mode;
    this.syncGains();
    if (this.unlocked && this.bgMusicEnabled && !this.bgMusicFailed) {
      this.tryPlayBgMusic();
    }
  }

  public startCreditsScore(): void {
    this.musicMode = 'credits';
    this.creditsVolume = Math.max(0.25, this.creditsVolume || 0.72);
    this.syncGains();
    if (this.unlocked && this.bgMusicEnabled && !this.bgMusicFailed) {
      this.tryPlayBgMusic();
    }
  }

  public stopCreditsScore(): void {
    if (this.musicMode === 'credits') {
      this.musicMode = 'menu';
      this.syncGains();
    }
  }

  public playMission10Fanfare(): void {
    if (!this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    // Noble victorious brass/string progression (Dm -> C -> Bb -> D major)
    const chords = [
      { time: 0.0, notes: [146.83, 220.0, 293.66, 349.23], dur: 1.4 },
      { time: 1.1, notes: [130.81, 196.0, 261.63, 329.63], dur: 1.3 },
      { time: 2.2, notes: [116.54, 174.61, 233.08, 293.66], dur: 1.4 },
      { time: 3.3, notes: [146.83, 220.0, 293.66, 369.99, 440.0], dur: 3.6 },
    ];
    chords.forEach((ch) => {
      ch.notes.forEach((freq, i) => {
        if (!this.ctx || !this.sfxGain) return;
        const osc = this.ctx.createOscillator();
        osc.type = i === 0 ? 'sawtooth' : 'triangle';
        osc.frequency.setValueAtTime(freq, t + ch.time);
        const lp = this.ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(520, t + ch.time);
        lp.frequency.linearRampToValueAtTime(1450, t + ch.time + ch.dur * 0.45);
        lp.frequency.linearRampToValueAtTime(420, t + ch.time + ch.dur);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.001, t + ch.time);
        g.gain.linearRampToValueAtTime(i === 0 ? 0.14 : 0.1, t + ch.time + 0.16);
        g.gain.exponentialRampToValueAtTime(0.001, t + ch.time + ch.dur);
        osc.connect(lp);
        lp.connect(g);
        g.connect(this.sfxGain);
        osc.start(t + ch.time);
        osc.stop(t + ch.time + ch.dur + 0.08);
      });
    });
  }

  public playRecapCutSfx(): void {
    if (!this.ctx || !this.noiseBuffer || !this.sfxGain || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(98, t);
    osc.frequency.exponentialRampToValueAtTime(40, t + 0.36);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.18, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.4);

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(420, t);
    bp.frequency.exponentialRampToValueAtTime(1200, t + 0.22);
    bp.Q.value = 1.6;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.001, t);
    ng.gain.linearRampToValueAtTime(0.08, t + 0.05);
    ng.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
    src.connect(bp);
    bp.connect(ng);
    ng.connect(this.sfxGain);
    src.start(t);
    src.stop(t + 0.28);
  }

  public playPartTwoReveal(): void {
    if (!this.ctx || !this.noiseBuffer || !this.sfxGain || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;

    // Deep dramatic trailer braam
    [55.0, 73.42, 110.0].forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = i === 0 ? 'sine' : 'sawtooth';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.94, t + 4.4);
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(180, t);
      lp.frequency.exponentialRampToValueAtTime(980, t + 0.4);
      lp.frequency.exponentialRampToValueAtTime(190, t + 4.2);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(i === 0 ? 0.34 : 0.14, t + 0.18);
      g.gain.exponentialRampToValueAtTime(0.001, t + 4.6);
      osc.connect(lp);
      lp.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 4.7);
    });

    // Metallic high shimmer
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(1800, t);
    hp.frequency.exponentialRampToValueAtTime(620, t + 2.8);
    hp.Q.value = 3.5;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.001, t);
    ng.gain.linearRampToValueAtTime(0.09, t + 0.15);
    ng.gain.exponentialRampToValueAtTime(0.001, t + 3.0);
    src.connect(hp);
    hp.connect(ng);
    ng.connect(this.sfxGain);
    src.start(t);
    src.stop(t + 3.1);
  }

  public playCreditsCue(): void {
    if (!this.ctx || !this.creditsGain || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    // Resonant final resolution chord (D major / suspended add9)
    [73.42, 146.83, 220.0, 293.66, 369.99, 440.0].forEach((freq, i) => {
      if (!this.ctx || !this.creditsGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = i < 2 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1400, t);
      lp.frequency.exponentialRampToValueAtTime(280, t + 4.4);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(i < 2 ? 0.18 : 0.08, t + 0.12);
      g.gain.exponentialRampToValueAtTime(0.001, t + 4.6);
      osc.connect(lp);
      lp.connect(g);
      g.connect(this.creditsGain);
      osc.start(t);
      osc.stop(t + 4.7);
    });
  }

  public setAmbienceBiome(biome: BiomeType): void {
    this.currentBiome = biome;
    if (this.unlocked) {
      this.startAmbience(biome);
    }
  }

  private startAmbience(biome: BiomeType): void {
    if (!this.ctx || !this.noiseBuffer || !this.ambienceGain) return;
    if (this.ambienceSource) {
      try {
        this.ambienceSource.stop();
        this.ambienceSource.disconnect();
      } catch {
        // ignore
      }
    }
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    if (biome === 'snow' || biome === 'mountain' || biome === 'desert') {
      filter.type = 'bandpass';
      filter.frequency.value = biome === 'snow' ? 620 : biome === 'desert' ? 480 : 380;
      filter.Q.value = 1.4;
    } else if (biome === 'city' || biome === 'port' || biome === 'hq') {
      filter.type = 'lowpass';
      filter.frequency.value = biome === 'city' ? 900 : 360;
    } else if (biome === 'underground' || biome === 'warehouse') {
      filter.type = 'lowpass';
      filter.frequency.value = 140;
    } else {
      filter.type = 'bandpass';
      filter.frequency.value = 520;
      filter.Q.value = 0.7;
    }

    const g = this.ctx.createGain();
    g.gain.value = 0.45;
    src.connect(filter);
    filter.connect(g);
    g.connect(this.ambienceGain);
    src.start();
    this.ambienceSource = src;
    this.ambienceFilter = filter;
  }

  private startMusicLoop(): void {
    // Strictly disabled: BLACK VECTOR uses only the approved soundtrack file.
  }

  public updateListener(
    pos: { x: number; y: number; z: number },
    forward: { x: number; y: number; z: number }
  ): void {
    if (!this.ctx) return;
    const l = this.ctx.listener;
    if (l.positionX) {
      l.positionX.value = pos.x;
      l.positionY.value = pos.y;
      l.positionZ.value = pos.z;
      l.forwardX.value = forward.x;
      l.forwardY.value = forward.y;
      l.forwardZ.value = forward.z;
      l.upX.value = 0;
      l.upY.value = 1;
      l.upZ.value = 0;
    }
  }

  private createPanner(worldPos?: { x: number; y: number; z: number }): AudioNode | null {
    if (!this.ctx || !this.sfxGain) return null;
    if (!worldPos) return this.sfxGain;
    const panner = this.ctx.createPanner();
    panner.panningModel = 'HRTF';
    panner.distanceModel = 'inverse';
    panner.refDistance = 5;
    panner.maxDistance = 85;
    panner.rolloffFactor = 1.25;
    if (panner.positionX) {
      panner.positionX.value = worldPos.x;
      panner.positionY.value = worldPos.y;
      panner.positionZ.value = worldPos.z;
    }
    panner.connect(this.sfxGain);
    return panner;
  }

  public playGunshot(
    weaponId: WeaponId,
    worldPos?: { x: number; y: number; z: number },
    gainMult = 1,
    suppressed = false
  ): void {
    if (!this.ctx || !this.noiseBuffer || this.ctx.state !== 'running') return;
    const out = this.createPanner(worldPos);
    if (!out) return;
    const t = this.ctx.currentTime;

    const specs: Record<WeaponId, { dur: number; lp: number; punch: number; vol: number }> = {
      assault: { dur: 0.14, lp: 2400, punch: 155, vol: 0.55 },
      battle: { dur: 0.19, lp: 1850, punch: 120, vol: 0.72 },
      smg: { dur: 0.09, lp: 3200, punch: 195, vol: 0.42 },
      shotgun: { dur: 0.28, lp: 1400, punch: 85, vol: 0.9 },
      sniper: { dur: 0.34, lp: 2200, punch: 95, vol: 0.95 },
      pistol: { dur: 0.11, lp: 2800, punch: 175, vol: 0.46 },
    };
    const s = specs[weaponId];
    const lpFreq = suppressed ? Math.min(820, s.lp * 0.34) : s.lp;
    const dur = suppressed ? s.dur * 0.72 : s.dur;
    const volMult = suppressed ? gainMult * 0.42 : gainMult;

    // Crack noise burst
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(lpFreq, t);
    filter.frequency.exponentialRampToValueAtTime(suppressed ? 160 : 240, t + dur);
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(s.vol * volMult, t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + dur);
    noise.connect(filter);
    filter.connect(ng);
    ng.connect(out);
    noise.start(t);
    noise.stop(t + dur + 0.02);

    // Low body thump
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(suppressed ? s.punch * 1.15 : s.punch, t);
    osc.frequency.exponentialRampToValueAtTime(suppressed ? 62 : 38, t + dur * 0.75);
    const og = this.ctx.createGain();
    og.gain.setValueAtTime(s.vol * (suppressed ? 0.32 : 0.65) * volMult, t);
    og.gain.exponentialRampToValueAtTime(0.001, t + dur * 0.8);
    osc.connect(og);
    og.connect(out);
    osc.start(t);
    osc.stop(t + s.dur);
  }

  public playReload(stage: 'start' | 'done'): void {
    if (!this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(stage === 'start' ? 380 : 620, t);
    osc.frequency.exponentialRampToValueAtTime(stage === 'start' ? 190 : 940, t + 0.08);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1200;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.18, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    osc.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.1);
  }

  public playFootstep(sprinting: boolean, biome: BiomeType): void {
    if (!this.ctx || !this.noiseBuffer || !this.sfxGain || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value =
      biome === 'snow' ? 1600 : biome === 'jungle' || biome === 'desert' ? 680 : 420;
    filter.Q.value = 1.8;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(sprinting ? 0.18 : 0.1, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
    noise.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    noise.start(t);
    noise.stop(t + 0.08);
  }

  public playExplosion(worldPos: { x: number; y: number; z: number }): void {
    if (!this.ctx || !this.noiseBuffer || this.ctx.state !== 'running') return;
    const out = this.createPanner(worldPos);
    if (!out) return;
    const t = this.ctx.currentTime;

    // Shockwave rumble
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(95, t);
    osc.frequency.exponentialRampToValueAtTime(22, t + 0.9);
    const og = this.ctx.createGain();
    og.gain.setValueAtTime(1.1, t);
    og.gain.exponentialRampToValueAtTime(0.001, t + 1.0);
    osc.connect(og);
    og.connect(out);
    osc.start(t);
    osc.stop(t + 1.05);

    // Debris roar
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1100, t);
    filter.frequency.exponentialRampToValueAtTime(110, t + 1.15);
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.95, t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + 1.2);
    noise.connect(filter);
    filter.connect(ng);
    ng.connect(out);
    noise.start(t);
    noise.stop(t + 1.22);
  }

  public playImpact(worldPos: { x: number; y: number; z: number }, metal = false): void {
    if (!this.ctx || !this.noiseBuffer || this.ctx.state !== 'running') return;
    const out = this.createPanner(worldPos);
    if (!out) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = metal ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(metal ? 1850 + Math.random() * 600 : 320, t);
    osc.frequency.exponentialRampToValueAtTime(metal ? 620 : 95, t + 0.06);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.16, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
    osc.connect(g);
    g.connect(out);
    osc.start(t);
    osc.stop(t + 0.08);
  }

  public playHitMarker(kill: boolean, headshot = false): void {
    if (!this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(headshot ? 1750 : kill ? 1320 : 920, t);
    osc.frequency.exponentialRampToValueAtTime(kill ? 420 : 620, t + (kill ? 0.14 : 0.05));
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(kill ? 0.34 : 0.2, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + (kill ? 0.15 : 0.06));
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.16);
  }

  public playEnemyAlert(worldPos: { x: number; y: number; z: number }): void {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const out = this.createPanner(worldPos);
    if (!out) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(240, t);
    osc.frequency.linearRampToValueAtTime(340, t + 0.12);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 750;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.18, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    osc.connect(filter);
    filter.connect(g);
    g.connect(out);
    osc.start(t);
    osc.stop(t + 0.22);
  }

  public playUiHover(): void {
    if (!this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(860, t);
    osc.frequency.exponentialRampToValueAtTime(1180, t + 0.025);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.045, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.032);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.038);
  }

  public playMenuTransition(): void {
    if (!this.ctx || !this.noiseBuffer || !this.sfxGain || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(220, t);
    bp.frequency.exponentialRampToValueAtTime(920, t + 0.24);
    bp.Q.value = 1.2;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.11, t + 0.08);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.sfxGain);
    src.start(t);
    src.stop(t + 0.36);

    const boom = this.ctx.createOscillator();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(92, t);
    boom.frequency.exponentialRampToValueAtTime(38, t + 0.42);
    const bg = this.ctx.createGain();
    bg.gain.setValueAtTime(0.16, t);
    bg.gain.exponentialRampToValueAtTime(0.001, t + 0.44);
    boom.connect(bg);
    bg.connect(this.sfxGain);
    boom.start(t);
    boom.stop(t + 0.46);
  }

  public playUiClick(confirm = false): void {
    if (!this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(confirm ? 720 : 520, t);
    osc.frequency.exponentialRampToValueAtTime(confirm ? 1040 : 380, t + 0.06);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.14, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.08);
  }

  public playObjectiveComplete(): void {
    if (!this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((f, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = f;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, t + i * 0.08);
      g.gain.linearRampToValueAtTime(0.22, t + i * 0.08 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.08 + 0.35);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t + i * 0.08);
      osc.stop(t + i * 0.08 + 0.36);
    });
  }

  public playMissionComplete(): void {
    if (!this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const chord = [261.63, 329.63, 392.0, 523.25, 659.25];
    chord.forEach((f, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = f;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, t + i * 0.09);
      g.gain.linearRampToValueAtTime(0.2, t + i * 0.09 + 0.05);
      g.gain.exponentialRampToValueAtTime(0.001, t + 1.8);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t + i * 0.09);
      osc.stop(t + 1.9);
    });
  }

  public playPickup(): void {
    if (!this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(580, t);
    osc.frequency.exponentialRampToValueAtTime(980, t + 0.12);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.18, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.15);
  }

  public playGrenadePin(): void {
    if (!this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1450, t);
    osc.frequency.exponentialRampToValueAtTime(2200, t + 0.06);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.18, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.09);
  }

  public playGrenadeThrow(): void {
    if (!this.ctx || !this.noiseBuffer || !this.sfxGain || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(420, t);
    filter.frequency.exponentialRampToValueAtTime(1150, t + 0.14);
    filter.Q.value = 1.6;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.24, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    noise.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    noise.start(t);
    noise.stop(t + 0.18);
  }

  public playGrenadeBounce(worldPos: { x: number; y: number; z: number }, intensity = 0.7): void {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const out = this.createPanner(worldPos);
    if (!out) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(620 + Math.random() * 140, t);
    osc.frequency.exponentialRampToValueAtTime(210, t + 0.055);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(Math.min(0.32, 0.24 * intensity), t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.065);
    osc.connect(g);
    g.connect(out);
    osc.start(t);
    osc.stop(t + 0.075);
  }

  public playHealStart(): void {
    if (!this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(440, t);
    osc.frequency.linearRampToValueAtTime(660, t + 0.18);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.16, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.24);
  }

  public playHealComplete(): void {
    if (!this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    [523.25, 659.25, 1046.5].forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, t + i * 0.06);
      g.gain.linearRampToValueAtTime(0.16, t + i * 0.06 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.06 + 0.28);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t + i * 0.06);
      osc.stop(t + i * 0.06 + 0.3);
    });
  }

  public playRadarPing(): void {
    if (!this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1180, t);
    osc.frequency.exponentialRampToValueAtTime(980, t + 0.38);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.18, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.45);
  }

  public playSwitchToggle(): void {
    if (!this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(320, t);
    osc.frequency.setValueAtTime(520, t + 0.05);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 950;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.16, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    osc.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.15);
  }

  public playFallThud(severity: number): void {
    if (!this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(115, t);
    osc.frequency.exponentialRampToValueAtTime(34, t + 0.2);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(Math.min(0.65, 0.28 + severity * 0.35), t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.24);
  }

  public playIntelPickup(): void {
    if (!this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    [740, 987.77, 1318.5].forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, t + i * 0.055);
      g.gain.linearRampToValueAtTime(0.17, t + i * 0.055 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.055 + 0.24);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t + i * 0.055);
      osc.stop(t + i * 0.055 + 0.26);
    });
  }

  public playWeaponInspect(): void {
    if (!this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(480, t);
    osc.frequency.exponentialRampToValueAtTime(290, t + 0.08);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.11, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.1);
  }

  public playRadioSquelch(open: boolean): void {
    if (!this.ctx || !this.noiseBuffer || !this.sfxGain || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    // Crisp bandpass radio static click
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(open ? 1850 : 1450, t);
    bp.Q.value = 1.9;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(open ? 0.16 : 0.12, t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + (open ? 0.14 : 0.1));
    noise.connect(bp);
    bp.connect(ng);
    ng.connect(this.sfxGain);
    noise.start(t);
    noise.stop(t + 0.16);

    // Classic military PTT chirp
    const osc = this.ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(open ? 1240 : 880, t);
    osc.frequency.setValueAtTime(open ? 1660 : 620, t + 0.032);
    const og = this.ctx.createGain();
    og.gain.setValueAtTime(0.06, t);
    og.gain.exponentialRampToValueAtTime(0.001, t + 0.075);
    osc.connect(og);
    og.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.085);
  }

  public playRadioVoice(text: string, role: 'COMMAND' | 'SQUAD' | 'ENEMY' | 'PLAYER' = 'COMMAND'): void {
    if (this.muted) return;
    this.playRadioSquelch(true);
    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        const synth = window.speechSynthesis;
        synth.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        utter.rate = role === 'ENEMY' ? 1.08 : role === 'COMMAND' ? 0.96 : 1.02;
        utter.pitch = role === 'COMMAND' ? 0.82 : role === 'ENEMY' ? 0.72 : 0.92;
        utter.volume = Math.max(0.05, Math.min(1, this.volumes.master * Math.max(0.55, this.volumes.sfx)));
        const voices = synth.getVoices();
        const english = voices.filter((v) => v.lang.toLowerCase().startsWith('en'));
        if (english.length > 0) {
          utter.voice =
            role === 'ENEMY' && english.length > 1
              ? english[1]
              : english.find((v) => /male|daniel|david|mark|alex|google uk english male/i.test(v.name)) ||
                english[0];
        }
        utter.onend = () => {
          this.playRadioSquelch(false);
        };
        utter.onerror = () => {
          this.playRadioSquelch(false);
        };
        synth.speak(utter);
      } else {
        globalThis.setTimeout(() => this.playRadioSquelch(false), 1800);
      }
    } catch {
      // Ignore synthesis errors gracefully while subtitles remain visible
    }
  }

  public stopRadioVoice(): void {
    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    } catch {
      // ignore
    }
  }

  public playHelicopterPulse(intensity = 0.7, closeness = 1.0): void {
    if (!this.ctx || !this.noiseBuffer || !this.sfxGain || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const close = Math.max(0.15, Math.min(1, closeness));
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    // Distant helicopter sounds deep & muffled; close helicopter adds crisp blade slap
    lp.frequency.setValueAtTime(110 + close * 220, t);
    const ng = this.ctx.createGain();
    const vol = Math.min(0.48, Math.max(0.015, 0.34 * intensity));
    ng.gain.setValueAtTime(0.001, t);
    ng.gain.linearRampToValueAtTime(vol, t + 0.036);
    ng.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
    noise.connect(lp);
    lp.connect(ng);
    ng.connect(this.sfxGain);
    noise.start(t);
    noise.stop(t + 0.145);

    // Subtle deep rotor thump core
    if (close > 0.35) {
      const sub = this.ctx.createOscillator();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(58 + close * 14, t);
      sub.frequency.exponentialRampToValueAtTime(32, t + 0.09);
      const sg = this.ctx.createGain();
      sg.gain.setValueAtTime(vol * 0.42, t);
      sg.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
      sub.connect(sg);
      sg.connect(this.sfxGain);
      sub.start(t);
      sub.stop(t + 0.11);
    }
  }

  public playHelicopterDoor(opening: boolean): void {
    if (!this.ctx || !this.noiseBuffer || !this.sfxGain || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    // Sliding metallic track noise
    const slide = this.ctx.createBufferSource();
    slide.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(opening ? 620 : 880, t);
    bp.frequency.linearRampToValueAtTime(opening ? 940 : 480, t + 0.55);
    bp.Q.value = 2.6;
    const sg = this.ctx.createGain();
    sg.gain.setValueAtTime(0.001, t);
    sg.gain.linearRampToValueAtTime(0.18, t + 0.08);
    sg.gain.exponentialRampToValueAtTime(0.001, t + 0.62);
    slide.connect(bp);
    bp.connect(sg);
    sg.connect(this.sfxGain);
    slide.start(t);
    slide.stop(t + 0.65);

    // Heavy latch clunk at start/end
    const clunk = this.ctx.createOscillator();
    clunk.type = 'triangle';
    clunk.frequency.setValueAtTime(opening ? 180 : 120, opening ? t : t + 0.54);
    clunk.frequency.exponentialRampToValueAtTime(52, (opening ? t : t + 0.54) + 0.12);
    const cg = this.ctx.createGain();
    cg.gain.setValueAtTime(0.24, opening ? t : t + 0.54);
    cg.gain.exponentialRampToValueAtTime(0.001, (opening ? t : t + 0.54) + 0.14);
    clunk.connect(cg);
    cg.connect(this.sfxGain);
    clunk.start(opening ? t : t + 0.54);
    clunk.stop((opening ? t : t + 0.54) + 0.16);
  }

  public playRopeDeploy(retracting: boolean): void {
    if (!this.ctx || !this.noiseBuffer || !this.sfxGain || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(retracting ? 1100 : 1650, t);
    bp.frequency.exponentialRampToValueAtTime(retracting ? 2100 : 780, t + 0.85);
    bp.Q.value = 3.2;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.14, t + 0.12);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.92);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.sfxGain);
    src.start(t);
    src.stop(t + 0.95);
  }

  public playWindGust(intensity = 0.6): void {
    if (!this.ctx || !this.noiseBuffer || !this.sfxGain || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(240, t);
    bp.frequency.linearRampToValueAtTime(520, t + 0.45);
    bp.frequency.exponentialRampToValueAtTime(190, t + 1.15);
    bp.Q.value = 0.9;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(Math.min(0.28, 0.22 * intensity), t + 0.25);
    g.gain.exponentialRampToValueAtTime(0.001, t + 1.2);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.sfxGain);
    src.start(t);
    src.stop(t + 1.25);
  }

  public playCabinHum(duration = 1.6): void {
    if (!this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(64, t);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 115;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.16, t + 0.2);
    g.gain.setValueAtTime(0.14, Math.max(t + 0.25, t + duration - 0.3));
    g.gain.exponentialRampToValueAtTime(0.001, t + duration);
    osc.connect(lp);
    lp.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + duration + 0.05);
  }

  public playTakeoffSwell(): void {
    if (!this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(86, t);
    osc.frequency.exponentialRampToValueAtTime(210, t + 1.6);
    osc.frequency.exponentialRampToValueAtTime(140, t + 2.5);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(220, t);
    lp.frequency.linearRampToValueAtTime(520, t + 1.2);
    lp.frequency.exponentialRampToValueAtTime(160, t + 2.5);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.18, t + 0.45);
    g.gain.exponentialRampToValueAtTime(0.001, t + 2.55);
    osc.connect(lp);
    lp.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 2.6);
  }

  public playVehicleRumble(): void {
    if (!this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(48, t);
    osc.frequency.linearRampToValueAtTime(64, t + 0.5);
    osc.frequency.exponentialRampToValueAtTime(34, t + 1.4);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 140;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.22, t + 0.2);
    g.gain.exponentialRampToValueAtTime(0.001, t + 1.45);
    osc.connect(lp);
    lp.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 1.5);
  }

  public playDistantGunfire(): void {
    if (!this.ctx || !this.noiseBuffer || !this.ambienceGain || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const shots = 2 + Math.floor(Math.random() * 2);
    for (let i = 0; i < shots; i++) {
      const start = t + i * (0.1 + Math.random() * 0.06);
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(520, start);
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.11, start);
      ng.gain.exponentialRampToValueAtTime(0.001, start + 0.09);
      noise.connect(lp);
      lp.connect(ng);
      ng.connect(this.ambienceGain);
      noise.start(start);
      noise.stop(start + 0.11);
    }
  }

  public playTerminalKey(pitch = 1): void {
    if (!this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(760 * pitch, t);
    osc.frequency.exponentialRampToValueAtTime(920 * pitch, t + 0.045);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.09, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.065);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.075);
  }

  public playHackResult(success: boolean): void {
    if (!this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const notes = success ? [523.25, 659.25, 783.99, 1046.5] : [220, 165];
    notes.forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = success ? 'triangle' : 'sawtooth';
      osc.frequency.value = freq;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, t + i * 0.07);
      g.gain.linearRampToValueAtTime(success ? 0.14 : 0.11, t + i * 0.07 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.07 + (success ? 0.22 : 0.28));
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t + i * 0.07);
      osc.stop(t + i * 0.07 + 0.3);
    });
  }

  public playAlarmSirenTick(): void {
    if (!this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(540, t);
    osc.frequency.linearRampToValueAtTime(860, t + 0.32);
    osc.frequency.linearRampToValueAtTime(520, t + 0.65);
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 740;
    bp.Q.value = 1.6;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.09, t + 0.08);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.68);
    osc.connect(bp);
    bp.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.72);
  }

  public playAlarmDisable(): void {
    if (!this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(620, t);
    osc.frequency.exponentialRampToValueAtTime(110, t + 0.55);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.16, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.58);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.6);
  }

  public playRopeSlide(climbing: boolean): void {
    if (!this.ctx || !this.noiseBuffer || !this.sfxGain || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(climbing ? 980 : 1280, t);
    bp.Q.value = 2.2;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.09, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.sfxGain);
    src.start(t);
    src.stop(t + 0.16);
  }

  public playZiplineWhoosh(intensity = 0.7): void {
    if (!this.ctx || !this.noiseBuffer || !this.sfxGain || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1400 + intensity * 900, t);
    bp.Q.value = 3.0;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.08 * intensity, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.sfxGain);
    src.start(t);
    src.stop(t + 0.2);
  }

  public playNvgToggle(on: boolean): void {
    if (!this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    // Authentic high-frequency NVG capacitor whine up or power-down drop
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(on ? 1150 : 2850, t);
    osc.frequency.exponentialRampToValueAtTime(on ? 3800 : 340, t + (on ? 0.34 : 0.24));
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(on ? 0.11 : 0.08, t + 0.04);
    g.gain.exponentialRampToValueAtTime(0.001, t + (on ? 0.38 : 0.26));
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.42);

    // Crisp mechanical helmet mount click
    const click = this.ctx.createOscillator();
    click.type = 'triangle';
    click.frequency.setValueAtTime(on ? 420 : 310, t);
    click.frequency.exponentialRampToValueAtTime(110, t + 0.05);
    const cg = this.ctx.createGain();
    cg.gain.setValueAtTime(0.18, t);
    cg.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
    click.connect(cg);
    cg.connect(this.sfxGain);
    click.start(t);
    click.stop(t + 0.07);
  }

  public playTargetDing(headshot: boolean): void {
    if (!this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(headshot ? 1960 : 1240, t);
    osc.frequency.exponentialRampToValueAtTime(headshot ? 1480 : 880, t + 0.18);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.22, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.24);
  }

  public dispose(): void {
    this.stopRadioVoice();
    this.stopCreditsScore();
    if (this.bgFadeRaf) {
      cancelAnimationFrame(this.bgFadeRaf);
      this.bgFadeRaf = 0;
    }
    this.bgMusicStatusListeners.clear();
    if (this.bgMusic) {
      this.detachBgListeners(this.bgMusic);
      this.bgMusic.pause();
      this.bgMusic = null;
    }
    if (this.ambienceSource) {
      try {
        this.ambienceSource.stop();
      } catch {
        // ignore
      }
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
