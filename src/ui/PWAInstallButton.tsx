import React, { useEffect, useState } from 'react';
import { Download, WifiOff } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function PWAInstallButton() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(standalone);
    const ua = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(ua));

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  if (isInstalled) return null;

  if (deferredPrompt) {
    return (
      <button
        type="button"
        onClick={async () => {
          await deferredPrompt.prompt();
          const { outcome } = await deferredPrompt.userChoice;
          if (outcome === 'accepted') {
            setIsInstalled(true);
            setDeferredPrompt(null);
          }
        }}
        className="flex items-center gap-1.5 px-2.5 py-1.5 text-[10px] font-mono-num tracking-[0.12em] uppercase text-[#a9e087] hover:text-[#eef2ed] border border-[rgba(141,196,106,0.38)] hover:border-[#8dc46a] bg-[rgba(12,18,14,0.82)] rounded-sm cursor-pointer whitespace-nowrap"
      >
        <Download size={12} />
        <span>Install</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="flex items-center gap-1.5 px-2.5 py-1.5 text-[10px] font-mono-num tracking-[0.12em] uppercase text-[#c7cfc6] border border-[rgba(154,168,152,0.32)] bg-[rgba(12,15,16,0.8)] rounded-sm cursor-pointer whitespace-nowrap"
        >
          <Download size={12} />
          <span>Install</span>
        </button>
        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(4,6,7,0.88)] p-5">
            <div className="w-full max-w-sm bg-[#0f1314] border border-[rgba(141,196,106,0.35)] p-6 rounded-sm text-center">
              <h3 className="font-display text-2xl font-bold text-[#eef2ed] uppercase">
                Install BLACK VECTOR
              </h3>
              <p className="mt-2 text-xs text-[#b9c2b9] leading-relaxed">
                Tap the <strong>Share</strong> icon in Safari, then select{' '}
                <strong>Add to Home Screen</strong> for full-screen play.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-4 w-full py-2 bg-[#8dc46a] text-[#090c0a] font-display text-xs font-bold tracking-[0.14em] uppercase rounded-sm cursor-pointer"
              >
                Got It
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}

export function OfflineIndicator() {
  const [online, setOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);

  if (online) return null;

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-1.5 px-3 py-1 bg-[rgba(22,16,8,0.94)] border border-[rgba(226,164,66,0.55)] text-[10px] font-mono-num tracking-[0.1em] text-[#f0be65] rounded-sm pointer-events-none">
      <WifiOff size={12} />
      <span>OFFLINE — LOCAL SAVE ACTIVE</span>
    </div>
  );
}
