import React, { useEffect, useState } from 'react';
import { Download, Share, PlusSquare, Smartphone, Sparkles, WifiOff, X, CheckCircle2, ExternalLink } from 'lucide-react';

const DISMISS_KEY = 'kardly_pwa_dismissed_at';
const INSTALLED_KEY_PREFIX = 'kardly_pwa_installed:';
const DISMISS_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000;

function getInstalledKey() {
  if (typeof window === 'undefined') return `${INSTALLED_KEY_PREFIX}/`;
  return `${INSTALLED_KEY_PREFIX}${window.location.pathname || '/'}`;
}

function detectIsIos() {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

function detectIsAndroid() {
  if (typeof navigator === 'undefined') return false;
  return /Android/i.test(navigator.userAgent || '');
}

function detectIsInAppBrowser() {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return /FBAN|FBAV|Instagram|WhatsApp|LinkedInApp|Line|; wv\)/i.test(ua);
}

function detectIsMobileViewport() {
  if (typeof window === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const uaMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua);
  return uaMobile || window.innerWidth <= 768;
}

function detectIsStandalone() {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true
  );
}

export default function MobilePwaInstallModal({ deferredPrompt, clearDeferredPrompt, isPwaInstalled }) {
  const [isOpen, setIsOpen] = useState(false);
  const [explicitOpen, setExplicitOpen] = useState(false);
  const [showManualHint, setShowManualHint] = useState(false);
  const [installSuccess, setInstallSuccess] = useState(false);
  const [offlineDownloaded, setOfflineDownloaded] = useState(false);
  const [cardContext, setCardContext] = useState(() => (typeof window !== 'undefined' ? window.__kardlyCardPwaContext || null : null));
  const [livePrompt, setLivePrompt] = useState(() => (typeof window !== 'undefined' ? window.__kardlyDeferredPrompt || null : null));
  const [urlCopied, setUrlCopied] = useState(false);
  const isIos = detectIsIos();
  const isAndroid = detectIsAndroid();
  const isInApp = detectIsInAppBrowser();
  const activePrompt = deferredPrompt || livePrompt || (typeof window !== 'undefined' ? window.__kardlyDeferredPrompt : null);

  useEffect(() => {
    const syncPrompt = (e) => {
      if (e && typeof e.preventDefault === 'function' && e.type === 'beforeinstallprompt') {
        e.preventDefault();
        if (typeof window !== 'undefined') window.__kardlyDeferredPrompt = e;
        setLivePrompt(e);
      } else if (typeof window !== 'undefined') {
        setLivePrompt(window.__kardlyDeferredPrompt || null);
      }
    };
    const handleAppInstalled = () => {
      if (typeof window !== 'undefined') window.__kardlyDeferredPrompt = null;
      setLivePrompt(null);
      try { localStorage.setItem(getInstalledKey(), '1'); } catch {}
    };
    window.addEventListener('beforeinstallprompt', syncPrompt);
    window.addEventListener('kardly-install-prompt-ready', syncPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', syncPrompt);
      window.removeEventListener('kardly-install-prompt-ready', syncPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  useEffect(() => {
    const handleContextChange = (e) => {
      setCardContext(e?.detail || null);
    };
    window.addEventListener('kardly-card-pwa-context', handleContextChange);

    const handleForceOpen = (e) => {
      if (e?.detail) {
        setCardContext(e.detail);
      } else if (typeof window !== 'undefined' && window.__kardlyCardPwaContext) {
        setCardContext(window.__kardlyCardPwaContext);
      }
      if (typeof window !== 'undefined' && window.__kardlyDeferredPrompt) {
        setLivePrompt(window.__kardlyDeferredPrompt);
      }
      setExplicitOpen(Boolean(e?.detail?.explicitOpen));
      setShowManualHint(detectIsStandalone() && !(typeof window !== 'undefined' && window.__kardlyDeferredPrompt));
      setOfflineDownloaded(false);
      setUrlCopied(false);
      setIsOpen(true);
    };
    window.addEventListener('kardly-open-pwa-modal', handleForceOpen);

    if (isPwaInstalled || detectIsStandalone()) {
      return () => {
        window.removeEventListener('kardly-card-pwa-context', handleContextChange);
        window.removeEventListener('kardly-open-pwa-modal', handleForceOpen);
      };
    }

    let timer = null;
    try {
      const wasInstalled = localStorage.getItem(getInstalledKey()) === '1';
      const dismissedAt = Number(localStorage.getItem(DISMISS_KEY) || 0);
      const recentlyDismissed = dismissedAt > 0 && Date.now() - dismissedAt < DISMISS_COOLDOWN_MS;

      if (!wasInstalled && !recentlyDismissed && detectIsMobileViewport()) {
        timer = setTimeout(() => {
          setIsOpen(true);
        }, 1100);
      }
    } catch {
      if (detectIsMobileViewport()) {
        timer = setTimeout(() => setIsOpen(true), 1100);
      }
    }

    return () => {
      window.removeEventListener('kardly-card-pwa-context', handleContextChange);
      window.removeEventListener('kardly-open-pwa-modal', handleForceOpen);
      if (timer) clearTimeout(timer);
    };
  }, [isPwaInstalled]);

  const handleDismiss = () => {
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {}
    setExplicitOpen(false);
    setIsOpen(false);
  };

  const handleOpenInChrome = () => {
    if (typeof window === 'undefined') return;
    const hostPath = `${window.location.host}${window.location.pathname}${window.location.search}`;
    window.location.href = `intent://${hostPath}#Intent;scheme=https;package=com.android.chrome;end`;
  };

  const handleDownloadOfflineShortcut = () => {
    if (typeof window === 'undefined') return;
    const cardUrl = window.location.href;
    const safeName = (cardContext?.cardName || 'Kardly.site Dijital Kartvizit').replace(/[<>&"]/g, '');
    const safeTitle = [cardContext?.cardTitle, cardContext?.cardCompany].filter(Boolean).join(' • ').replace(/[<>&"]/g, '');
    const htmlContent = `<!doctype html><html lang="tr"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><title>${safeName}</title><meta http-equiv="refresh" content="0;url=${cardUrl}"/><style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;font-family:Arial,sans-serif;background:#0B1021;color:#fff;padding:24px;text-align:center}.card{max-width:380px;width:100%;padding:28px;border-radius:24px;background:#141A33;border:1px solid rgba(255,255,255,.12)}.btn{display:inline-block;margin-top:18px;padding:12px 24px;border-radius:999px;background:#F43F7A;color:#fff;font-weight:700;text-decoration:none}</style></head><body><div class="card"><h2 style="margin:0 0 6px">${safeName}</h2><p style="margin:0;color:#CBD5E1;font-size:14px">${safeTitle || 'Dijital Kartvizit'}</p><a class="btn" href="${cardUrl}">Kartviziti Aç</a></div></body></html>`;
    const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const slugPart = (window.location.pathname || 'kartvizit').replace(/[^a-zA-Z0-9-]+/g, '-').replace(/^-|-$/g, '') || 'kartvizit';
    a.href = url;
    a.download = `${slugPart}-kartvizit.html`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    setOfflineDownloaded(true);
  };

  const handleInstallClick = async () => {
    let promptToUse = deferredPrompt || livePrompt || (typeof window !== 'undefined' ? window.__kardlyDeferredPrompt : null);
    if (!promptToUse && typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      await new Promise((resolve) => setTimeout(resolve, 250));
      promptToUse = deferredPrompt || livePrompt || (typeof window !== 'undefined' ? window.__kardlyDeferredPrompt : null);
    }
    if (promptToUse) {
      try {
        await promptToUse.prompt();
        const choice = await promptToUse.userChoice;
        if (choice?.outcome === 'accepted') {
          try {
            localStorage.setItem(getInstalledKey(), '1');
          } catch {}
          setInstallSuccess(true);
          setTimeout(() => setIsOpen(false), 1200);
        }
      } catch {
        setShowManualHint(true);
      } finally {
        if (typeof window !== 'undefined') window.__kardlyDeferredPrompt = null;
        setLivePrompt(null);
        if (clearDeferredPrompt) clearDeferredPrompt();
      }
      return;
    }
    if (isInApp && isAndroid) {
      handleOpenInChrome();
      return;
    }
    setShowManualHint(true);
  };

  if (!isOpen || (isPwaInstalled && !explicitOpen)) return null;

  const isCardMode = Boolean(cardContext?.cardName);
  const modalTitle = isCardMode
    ? `${cardContext.cardName} Kartvizitini Yükle`
    : "Kardly.site'ı Telefonuna Kur";
  const modalSubtitle = isCardMode
    ? `${[cardContext.cardTitle, cardContext.cardCompany].filter(Boolean).join(' • ') || 'Dijital Kartvizit'} — Uygulama (APK) gibi tek dokunuşla açılır.`
    : 'Mağaza indirmeden tek dokunuşla ana ekranına ekle.';

  return (
    <div
      className="fixed inset-0 z-[9990] flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-sm p-3 sm:p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pwa-modal-title"
      data-testid="pwa-install-modal"
    >
      <div className="w-full max-w-md rounded-3xl bg-card dark:bg-card-dark border border-border dark:border-border-dark shadow-2xl overflow-hidden text-text-primary dark:text-text-primary-dark">
        {/* Top colorful gradient banner */}
        <div className="relative px-5 pt-5 pb-4 bg-gradient-to-br from-[#F43F7A] via-[#7C3AED] to-[#4F46E5] text-white">
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Kapat"
            className="absolute top-3.5 right-3.5 p-2 rounded-full bg-white/20 hover:bg-white/30 text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-3.5 pr-8">
            <div className="w-14 h-14 rounded-2xl bg-[#0B0E22] p-1.5 shadow-lg ring-2 ring-white/30 shrink-0 flex items-center justify-center overflow-hidden">
              <img
                src={cardContext?.cardAvatar || '/icons/icon-192.png'}
                alt={cardContext?.cardName || 'Kardly.site'}
                className="w-full h-full object-cover rounded-xl"
              />
            </div>
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/20 text-[10px] font-extrabold uppercase tracking-wider mb-1">
                <Smartphone className="w-3 h-3" />
                <span>{isCardMode ? 'Kartvizit PWA / APK' : 'PWA Mobil Uygulama'}</span>
              </div>
              <h2 id="pwa-modal-title" className="text-base font-extrabold leading-tight truncate">
                {modalTitle}
              </h2>
              <p className="text-xs text-white/85 mt-0.5 line-clamp-2">
                {modalSubtitle}
              </p>
            </div>
          </div>
        </div>

        <div className="p-5 space-y-4">
          {/* Feature Tiles */}
          <div className="grid grid-cols-3 gap-2">
            <div className="p-2.5 rounded-2xl bg-gradient-to-br from-rose-500/12 to-pink-500/12 border border-rose-500/20 flex flex-col items-center text-center gap-1">
              <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-rose-500 to-pink-600 text-white flex items-center justify-center shadow-sm">
                <Download className="w-4 h-4" />
              </span>
              <span className="text-[11px] font-bold leading-tight">Tek Tık Kurulum</span>
            </div>
            <div className="p-2.5 rounded-2xl bg-gradient-to-br from-indigo-500/12 to-violet-500/12 border border-indigo-500/20 flex flex-col items-center text-center gap-1">
              <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white flex items-center justify-center shadow-sm">
                <WifiOff className="w-4 h-4" />
              </span>
              <span className="text-[11px] font-bold leading-tight">Çevrimdışı QR</span>
            </div>
            <div className="p-2.5 rounded-2xl bg-gradient-to-br from-emerald-500/12 to-teal-500/12 border border-emerald-500/20 flex flex-col items-center text-center gap-1">
              <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-sm">
                <Sparkles className="w-4 h-4" />
              </span>
              <span className="text-[11px] font-bold leading-tight">Tam Ekran Hız</span>
            </div>
          </div>

          {installSuccess ? (
            <div className="p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs font-bold flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <span>Kurulum başlatıldı! Uygulama ana ekranınıza eklendi.</span>
            </div>
          ) : isIos ? (
            <div className="p-3.5 rounded-2xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark space-y-2 text-xs">
              <div className="font-extrabold text-text-primary dark:text-text-primary-dark">
                iPhone / iPad (Safari) Kurulum Adımları:
              </div>
              {isInApp && (
                <div className="text-amber-600 dark:text-amber-400 font-bold">
                  Uygulama içi tarayıcıdasınız — önce sağ üst/alt menüden &quot;Safari’de Aç&quot; seçin.
                </div>
              )}
              <div className="flex items-center gap-2 text-text-secondary dark:text-text-secondary-dark">
                <Share className="w-4 h-4 text-[#0284C7] shrink-0" />
                <span>1. Alttaki <strong>Paylaş</strong> simgesine dokunun</span>
              </div>
              <div className="flex items-center gap-2 text-text-secondary dark:text-text-secondary-dark">
                <PlusSquare className="w-4 h-4 text-[#F43F7A] shrink-0" />
                <span>2. Listeden <strong>&quot;Ana Ekrana Ekle&quot;</strong> seçeneğini seçin</span>
              </div>
            </div>
          ) : null}

          {showManualHint && !isIos && (
            <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-xs text-text-secondary dark:text-text-secondary-dark leading-relaxed space-y-2.5">
              <div>
                Tarayıcınız doğrudan kurulum penceresi açmadıysa sağ üst menüden (<strong>⋮</strong>) veya adres çubuğundaki <strong>Yükle</strong> simgesinden <strong>&quot;Uygulamayı Yükle / Ana Ekrana Ekle&quot;</strong> seçeneğine dokunun.
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {isAndroid && (
                  <button
                    type="button"
                    onClick={handleOpenInChrome}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#111633] text-white text-[11px] font-bold"
                  >
                    <ExternalLink className="w-3 h-3" />
                    <span>Chrome’da Aç</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleDownloadOfflineShortcut}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-action text-white text-[11px] font-bold"
                >
                  <Download className="w-3 h-3" />
                  <span>{offlineDownloaded ? 'İndirildi!' : 'Kısayol Dosyası İndir (.html)'}</span>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(window.location.href);
                      setUrlCopied(true);
                      setTimeout(() => setUrlCopied(false), 2000);
                    } catch {}
                  }}
                  className="text-[11px] font-bold text-[#F43F7A] underline"
                >
                  {urlCopied ? 'Kart linki kopyalandı!' : 'Linki kopyala'}
                </button>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-2">
            {!isIos ? (
              <button
                type="button"
                onClick={handleInstallClick}
                className="flex-1 py-3 px-4 rounded-2xl bg-gradient-to-r from-[#F43F7A] to-[#7C3AED] text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg shadow-[#F43F7A]/25 active:scale-[0.98] transition-all"
              >
                {isInApp && isAndroid && !activePrompt ? <ExternalLink className="w-4 h-4" /> : <Download className="w-4 h-4" />}
                <span>
                  {activePrompt
                    ? 'Uygulamayı Telefona Kur (WebAPK)'
                    : (isInApp && isAndroid ? 'Chrome’da Aç & Kur' : 'Uygulamayı Kur / İndir')}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleDismiss}
                className="flex-1 py-3 px-4 rounded-2xl bg-gradient-to-r from-[#F43F7A] to-[#7C3AED] text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg shadow-[#F43F7A]/25"
              >
                <span>Anladım</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleDismiss}
              className="py-3 px-4 rounded-2xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark text-text-muted dark:text-text-muted-dark font-bold text-xs sm:text-sm hover:text-text-primary transition-colors"
            >
              Daha Sonra
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
