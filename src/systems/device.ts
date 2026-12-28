import { useEffect, useState } from 'react';
import { GraphicsQuality } from './types';

export interface DeviceProfile {
  isTouch: boolean;
  isMobile: boolean;
  isPortrait: boolean;
  isIOS: boolean;
  isSafari: boolean;
  recommendedQuality: GraphicsQuality;
  recommendedScale: number;
}

export function detectDeviceProfile(): DeviceProfile {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return {
      isTouch: false,
      isMobile: false,
      isPortrait: false,
      isIOS: false,
      isSafari: false,
      recommendedQuality: 'HIGH',
      recommendedScale: 1.0,
    };
  }

  const ua = navigator.userAgent || '';
  const hasCoarse =
    typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
  const maxTouch = navigator.maxTouchPoints || 0;
  const isIOS = /iPhone|iPad|iPod/i.test(ua) || (ua.includes('Mac') && maxTouch > 1);
  const isAndroid = /Android/i.test(ua);
  const isSafari = /^((?!chrome|android).)*safari/i.test(ua);
  const isTouch = hasCoarse || maxTouch > 0 || isIOS || isAndroid;
  const shortest = Math.min(window.innerWidth, window.innerHeight);
  const isMobile = isTouch && (isIOS || isAndroid || shortest <= 900);
  const isPortrait = window.innerHeight > window.innerWidth;

  // Capability-based automatic graphics preset (never forces ULTRA on weak phones)
  const cores = navigator.hardwareConcurrency || 4;
  const mem = (navigator as unknown as { deviceMemory?: number }).deviceMemory ?? (isMobile ? 4 : 8);

  let recommendedQuality: GraphicsQuality = 'HIGH';
  let recommendedScale = 1.0;

  if (isMobile) {
    if (cores <= 4 || mem <= 3) {
      recommendedQuality = 'LOW';
      recommendedScale = 0.7;
    } else if (cores <= 6 || mem <= 6) {
      recommendedQuality = 'MEDIUM';
      recommendedScale = 0.8;
    } else {
      recommendedQuality = 'MEDIUM';
      recommendedScale = 0.9;
    }
  } else if (cores <= 4 && mem <= 4) {
    recommendedQuality = 'MEDIUM';
    recommendedScale = 0.9;
  } else if (cores >= 8 && mem >= 8) {
    recommendedQuality = 'HIGH';
    recommendedScale = 1.0;
  }

  return {
    isTouch,
    isMobile,
    isPortrait,
    isIOS,
    isSafari,
    recommendedQuality,
    recommendedScale,
  };
}

export interface BrowserCapabilities {
  supported: boolean;
  webgl: boolean;
  webgl2: boolean;
  webgl1: boolean;
  isSoftwareGl: boolean;
  pointerLock: boolean;
  touch: boolean;
  audio: boolean;
  localStorage: boolean;
  indexedDB: boolean;
  browserName: string;
  platformName: string;
  blockingReasons: string[];
  warnings: string[];
}

function detectBrowserAndPlatform(ua: string, maxTouch: number): { browserName: string; platformName: string } {
  let browserName = 'Browser';
  if (/Edg\//i.test(ua)) browserName = 'Microsoft Edge';
  else if (/Firefox\//i.test(ua)) browserName = 'Mozilla Firefox';
  else if (/Chrome\//i.test(ua) || /CriOS/i.test(ua)) browserName = 'Google Chrome';
  else if (/Safari\//i.test(ua)) browserName = 'Apple Safari';

  let platformName = 'Desktop';
  if (/iPhone|iPad|iPod/i.test(ua) || (ua.includes('Mac') && maxTouch > 1)) platformName = 'iOS / iPadOS';
  else if (/Android/i.test(ua)) platformName = 'Android';
  else if (/Win/i.test(ua)) platformName = 'Windows';
  else if (/Mac/i.test(ua)) platformName = 'macOS';
  else if (/Linux/i.test(ua)) platformName = 'Linux';

  return { browserName, platformName };
}

export function detectBrowserCapabilities(): BrowserCapabilities {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return {
      supported: true,
      webgl: true,
      webgl2: true,
      webgl1: true,
      isSoftwareGl: false,
      pointerLock: true,
      touch: false,
      audio: true,
      localStorage: true,
      indexedDB: true,
      browserName: 'Server',
      platformName: 'Node',
      blockingReasons: [],
      warnings: [],
    };
  }

  const ua = navigator.userAgent || '';
  const maxTouch = navigator.maxTouchPoints || 0;
  const { browserName, platformName } = detectBrowserAndPlatform(ua, maxTouch);

  let webgl2 = false;
  let webgl1 = false;
  let isSoftwareGl = false;

  try {
    const probeCanvas = document.createElement('canvas');
    const gl2 = probeCanvas.getContext('webgl2', { powerPreference: 'high-performance' }) as WebGL2RenderingContext | null;
    if (gl2) {
      webgl2 = true;
      const ext = gl2.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl2.RENDERER;
      const gpu = String(gl2.getParameter(param) || '');
      isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      gl2.getExtension('WEBGL_lose_context')?.loseContext();
    } else {
      const gl1 = (probeCanvas.getContext('webgl') ||
        probeCanvas.getContext('experimental-webgl')) as WebGLRenderingContext | null;
      if (gl1) {
        webgl1 = true;
        const ext = gl1.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl1.RENDERER;
        const gpu = String(gl1.getParameter(param) || '');
        isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
        gl1.getExtension('WEBGL_lose_context')?.loseContext();
      }
    }
  } catch {
    webgl2 = false;
    webgl1 = false;
  }

  const webgl = webgl2 || webgl1;
  const hasRaf = typeof window.requestAnimationFrame === 'function';
  const pointerLock =
    typeof document !== 'undefined' &&
    'pointerLockElement' in document &&
    typeof HTMLElement !== 'undefined' &&
    'requestPointerLock' in HTMLElement.prototype;
  const touch =
    maxTouch > 0 ||
    'ontouchstart' in window ||
    (typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches);
  const audio = 'AudioContext' in window || 'webkitAudioContext' in (window as unknown as Record<string, unknown>);

  let hasLocalStorage = false;
  try {
    const testKey = '__bv_cap_test__';
    window.localStorage.setItem(testKey, '1');
    window.localStorage.removeItem(testKey);
    hasLocalStorage = true;
  } catch {
    hasLocalStorage = false;
  }
  const hasIndexedDB = 'indexedDB' in window;

  const blockingReasons: string[] = [];
  const warnings: string[] = [];

  if (!webgl) {
    blockingReasons.push(
      'Hardware-accelerated WebGL 3D rendering is disabled or unsupported in this browser session.'
    );
  }
  if (!hasRaf) {
    blockingReasons.push('This browser is missing animation frame timing required for 3D gameplay.');
  }

  if (webgl && !webgl2) {
    warnings.push('Running in WebGL 1 compatibility mode with balanced graphics.');
  }
  if (webgl && isSoftwareGl) {
    warnings.push('Software WebGL renderer detected; automatic performance scaling will be applied.');
  }
  if (!audio) {
    warnings.push('Web Audio API is unavailable; visual gameplay remains playable without sound.');
  }
  if (!hasLocalStorage && !hasIndexedDB) {
    warnings.push('Browser storage is restricted; campaign progress will stay active for this session only.');
  }

  return {
    supported: blockingReasons.length === 0,
    webgl,
    webgl2,
    webgl1,
    isSoftwareGl,
    pointerLock,
    touch,
    audio,
    localStorage: hasLocalStorage,
    indexedDB: hasIndexedDB,
    browserName,
    platformName,
    blockingReasons,
    warnings,
  };
}

export function useDeviceProfile(): DeviceProfile {
  const [profile, setProfile] = useState<DeviceProfile>(() => detectDeviceProfile());

  useEffect(() => {
    const update = () => setProfile(detectDeviceProfile());
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
    };
  }, []);

  return profile;
}
