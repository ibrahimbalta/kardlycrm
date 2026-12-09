import React, { useState, useEffect } from 'react';
import {
  Copy, Check, MapPin, Navigation, ExternalLink, Mail, Code,
  Calendar, FileText, Video, Star, Download, Monitor
} from 'lucide-react';
import { TRANSLATIONS, useLang } from '../i18n';

export const LOCAL_PLATFORMS = [
  { key: 'trendyol', name: 'Trendyol', short: 'TY', bg: '#F27A1A', fg: '#FFFFFF', placeholder: 'https://www.trendyol.com/magaza/...' },
  { key: 'hepsiburada', name: 'Hepsiburada', short: 'HB', bg: '#FF6000', fg: '#FFFFFF', placeholder: 'https://www.hepsiburada.com/magaza/...' },
  { key: 'sahibinden', name: 'Sahibinden', short: 'SH', bg: '#FFE800', fg: '#111633', placeholder: 'https://....sahibinden.com' },
  { key: 'getircarsi', name: 'GetirÇarşı', short: 'GÇ', bg: '#5D3EBC', fg: '#FFFFFF', placeholder: 'https://getir.com/carsi/...' },
  { key: 'yemeksepeti', name: 'Yemeksepeti', short: 'YS', bg: '#FA0050', fg: '#FFFFFF', placeholder: 'https://www.yemeksepeti.com/restaurant/...' },
  { key: 'bionluk', name: 'Bionluk', short: 'BL', bg: '#10B981', fg: '#FFFFFF', placeholder: 'https://bionluk.com/...' },
  { key: 'armut', name: 'Armut', short: 'AR', bg: '#27AE60', fg: '#FFFFFF', placeholder: 'https://armut.com/hizmetveren/...' },
];

const copySafe = async (text) => {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  try { document.execCommand('copy'); } finally { document.body.removeChild(ta); }
};

export function buildNavigationLinks(nav = {}) {
  const lat = (nav.lat || '').trim();
  const lng = (nav.lng || '').trim();
  const hasCoords = lat && lng && !isNaN(Number(lat)) && !isNaN(Number(lng));
  const query = encodeURIComponent((nav.address || nav.label || '').trim());

  const google = nav.googleMapsUrl
    ? nav.googleMapsUrl
    : hasCoords
      ? `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`
      : query
        ? `https://www.google.com/maps/search/?api=1&query=${query}`
        : null;

  const yandex = hasCoords
    ? `https://yandex.com.tr/harita/?rtext=~${lat},${lng}&rtt=auto`
    : query
      ? `https://yandex.com.tr/harita/?text=${query}`
      : null;

  const apple = hasCoords
    ? `https://maps.apple.com/?daddr=${lat},${lng}`
    : query
      ? `https://maps.apple.com/?q=${query}`
      : null;

  return { google, yandex, apple };
}

const pickFilledStrings = (obj) => {
  const out = {};
  if (!obj || typeof obj !== 'object') return out;
  Object.entries(obj).forEach(([k, v]) => {
    if (typeof v === 'string' && v.trim()) out[k] = v.trim();
  });
  return out;
};

/** Merge org-wide, branch-level, and card-level business extensions, ignoring empty placeholders. */
export function mergeCardBusinessData(data, settings) {
  if (!data) return data;
  const branch = data._branch;
  const mergedPlatforms = {
    ...pickFilledStrings(settings?.local_platforms),
    ...pickFilledStrings(data?._orgBrand?.localPlatforms),
    ...pickFilledStrings(branch?.localPlatforms),
    ...pickFilledStrings(data?.localPlatforms),
  };
  if (!branch) {
    return Object.keys(mergedPlatforms).length > 0
      ? { ...data, localPlatforms: mergedPlatforms }
      : data;
  }
  const hasNav = data?.navigation?.enabled;
  return {
    ...data,
    navigation: hasNav ? data.navigation : {
      enabled: Boolean(branch.address || branch.googleMapsUrl || (branch.lat && branch.lng)),
      label: branch.name || 'Şube Konumu',
      address: branch.address || '',
      googleMapsUrl: branch.googleMapsUrl || '',
      lat: branch.lat || '',
      lng: branch.lng || '',
    },
    localPlatforms: mergedPlatforms,
  };
}

/* ==========================================================================
   1. PUBLIC CARD BLOCKS (Randevu, Katalog/Video, Yorum, Mağaza & Konum)
   ========================================================================== */
export function TurkeyBusinessCardBlocks({ data, accentColor = '#F43F7A', onTrackEvent }) {
  const { lang } = useLang();
  const tPub = TRANSLATIONS[lang]?.publicCard || TRANSLATIONS.tr.publicCard;
  const navigation = data?.navigation || {};
  const localPlatforms = data?.localPlatforms || {};
  const booking = data?.booking || {};
  const media = data?.media || {};
  const review = data?.review || {};

  const activePlatforms = LOCAL_PLATFORMS.filter((p) => localPlatforms[p.key]);
  const navLinks = buildNavigationLinks(navigation);
  const hasNavigation = navigation.enabled && (navigation.address || navigation.googleMapsUrl || (navigation.lat && navigation.lng));
  const hasBooking = Boolean(booking.enabled && booking.url);
  const hasPdf = Boolean(media.pdfUrl);
  const hasVideo = Boolean(media.videoUrl);
  const hasReview = Boolean(review.enabled && review.url);

  if (!hasNavigation && activePlatforms.length === 0 && !hasBooking && !hasPdf && !hasVideo && !hasReview) return null;

  return (
    <div className="space-y-4 mb-7">
      {/* Toplantı / Randevu Planlama */}
      {hasBooking && (
        <a
          href={booking.url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => onTrackEvent && onTrackEvent('booking_click', booking.label || 'booking')}
          className="group flex items-center gap-3 p-4 rounded-2xl bg-white dark:bg-white/[0.04] ring-1 ring-black/[0.06] dark:ring-white/[0.08] shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all"
        >
          <span
            className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0 shadow-sm"
            style={{ backgroundColor: accentColor }}
          >
            <Calendar className="w-5 h-5" />
          </span>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-extrabold text-text-primary dark:text-text-primary-dark truncate">
              {booking.label || tPub.bookingDefault}
            </div>
            <div className="text-[11px] text-text-muted dark:text-text-muted-dark truncate">
              {tPub.bookingHint}
            </div>
          </div>
          <ExternalLink className="w-4 h-4 text-text-muted opacity-50 group-hover:opacity-100 shrink-0" />
        </a>
      )}

      {/* Katalog / Broşür PDF & Tanıtım Videosu */}
      {(hasPdf || hasVideo) && (
        <div className="grid grid-cols-1 gap-2.5">
          {hasPdf && (
            <a
              href={media.pdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => onTrackEvent && onTrackEvent('pdf_click', media.pdfTitle || 'pdf')}
              className="group flex items-center gap-3 p-3.5 rounded-2xl bg-white dark:bg-white/[0.04] ring-1 ring-black/[0.06] dark:ring-white/[0.08] shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all"
            >
              <span className="w-9 h-9 rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                <FileText className="w-4 h-4" />
              </span>
              <div className="flex-1 min-w-0">
                <div className="text-xs font-extrabold text-text-primary dark:text-text-primary-dark truncate">
                  {media.pdfTitle || tPub.pdfDefault}
                </div>
                <div className="text-[10px] text-text-muted dark:text-text-muted-dark">{tPub.pdfHint}</div>
              </div>
              <Download className="w-4 h-4 text-text-muted opacity-60 group-hover:opacity-100 shrink-0" />
            </a>
          )}
          {hasVideo && (
            <a
              href={media.videoUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => onTrackEvent && onTrackEvent('video_click', media.videoTitle || 'video')}
              className="group flex items-center gap-3 p-3.5 rounded-2xl bg-white dark:bg-white/[0.04] ring-1 ring-black/[0.06] dark:ring-white/[0.08] shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all"
            >
              <span className="w-9 h-9 rounded-xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                <Video className="w-4 h-4" />
              </span>
              <div className="flex-1 min-w-0">
                <div className="text-xs font-extrabold text-text-primary dark:text-text-primary-dark truncate">
                  {media.videoTitle || tPub.videoDefault}
                </div>
                <div className="text-[10px] text-text-muted dark:text-text-muted-dark">{tPub.videoHint}</div>
              </div>
              <ExternalLink className="w-4 h-4 text-text-muted opacity-60 group-hover:opacity-100 shrink-0" />
            </a>
          )}
        </div>
      )}

      {/* Google Yorum / Puan Bırak */}
      {hasReview && (
        <a
          href={review.url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => onTrackEvent && onTrackEvent('review_click', review.label || 'review')}
          className="group flex items-center gap-3 p-3.5 rounded-2xl bg-amber-50/80 dark:bg-amber-900/20 ring-1 ring-amber-400/30 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all"
        >
          <span className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-sm">
            <Star className="w-4 h-4 fill-current" />
          </span>
          <div className="flex-1 min-w-0">
            <div className="text-xs font-extrabold text-text-primary dark:text-text-primary-dark truncate">
              {review.label || tPub.reviewDefault}
            </div>
            <div className="text-[10px] text-amber-700 dark:text-amber-300 font-semibold">
              ★★★★★ {tPub.reviewHint}
            </div>
          </div>
          <ExternalLink className="w-4 h-4 text-amber-600 opacity-70 group-hover:opacity-100 shrink-0" />
        </a>
      )}
      {/* E-Ticaret & Yerel Platform Rozetleri */}
      {activePlatforms.length > 0 && (
        <div className="space-y-2.5">
          <div className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-text-muted dark:text-text-muted-dark px-1">
            {tPub.storesTitle}
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {activePlatforms.map((p, idx) => (
              <a
                key={p.key}
                href={localPlatforms[p.key]}
                target="_blank"
                rel="noopener noreferrer"
                className={`${activePlatforms.length % 2 === 1 && idx === activePlatforms.length - 1 ? 'col-span-2 ' : ''}group flex items-center gap-2 p-2.5 rounded-2xl bg-white dark:bg-white/[0.04] ring-1 ring-black/[0.06] dark:ring-white/[0.08] shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all`}
              >
                <span
                  className="w-7 h-7 rounded-xl flex items-center justify-center text-[10px] font-extrabold shrink-0 shadow-sm transition-transform group-hover:scale-105"
                  style={{ backgroundColor: p.bg, color: p.fg }}
                >
                  {p.short}
                </span>
                <span className="text-xs font-bold text-text-primary dark:text-text-primary-dark truncate flex-1">
                  {p.name}
                </span>
                <ExternalLink className="w-3.5 h-3.5 text-text-muted opacity-50 group-hover:opacity-100 shrink-0" />
              </a>
            ))}
          </div>
        </div>
      )}

      {/* Akıllı Konum & Yol Tarifi Bloğu */}
      {hasNavigation && (
        <div className="rounded-2xl p-4 bg-white dark:bg-white/[0.04] ring-1 ring-black/[0.06] dark:ring-white/[0.08] shadow-sm space-y-3">
          <div className="flex items-start gap-3">
            <span
              className="w-9 h-9 rounded-xl flex items-center justify-center text-white shrink-0 shadow-sm"
              style={{ backgroundColor: accentColor }}
            >
              <MapPin className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <div className="text-sm font-extrabold text-text-primary dark:text-text-primary-dark">
                {navigation.label || tPub.locationTitle}
              </div>
              {navigation.address && (
                <p className="text-xs text-text-muted dark:text-text-muted-dark mt-0.5 leading-relaxed">
                  {navigation.address}
                </p>
              )}
            </div>
          </div>

          {(() => {
            const navCount = [navLinks.google, navLinks.yandex, navLinks.apple].filter(Boolean).length;
            const navGridCls = navCount === 1 ? 'grid-cols-1' : navCount === 2 ? 'grid-cols-2' : 'grid-cols-3';
            return (
              <div className={`grid ${navGridCls} gap-2`}>
            {navLinks.google && (
              <a
                href={navLinks.google}
                target="_blank"
                rel="noopener noreferrer"
                className="py-2.5 px-2 rounded-xl bg-surface/80 dark:bg-white/[0.05] ring-1 ring-black/[0.05] dark:ring-white/[0.08] text-center text-[11px] font-bold text-text-primary dark:text-text-primary-dark hover:-translate-y-0.5 hover:shadow-sm transition-all flex flex-col items-center gap-1"
              >
                <Navigation className="w-3.5 h-3.5 text-[#4285F4]" />
                <span>Google Maps</span>
              </a>
            )}
            {navLinks.yandex && (
              <a
                href={navLinks.yandex}
                target="_blank"
                rel="noopener noreferrer"
                className="py-2.5 px-2 rounded-xl bg-surface/80 dark:bg-white/[0.05] ring-1 ring-black/[0.05] dark:ring-white/[0.08] text-center text-[11px] font-bold text-text-primary dark:text-text-primary-dark hover:-translate-y-0.5 hover:shadow-sm transition-all flex flex-col items-center gap-1"
              >
                <Navigation className="w-3.5 h-3.5 text-[#FC3F1D]" />
                <span>Yandex</span>
              </a>
            )}
            {navLinks.apple && (
              <a
                href={navLinks.apple}
                target="_blank"
                rel="noopener noreferrer"
                className="py-2.5 px-2 rounded-xl bg-surface/80 dark:bg-white/[0.05] ring-1 ring-black/[0.05] dark:ring-white/[0.08] text-center text-[11px] font-bold text-text-primary dark:text-text-primary-dark hover:-translate-y-0.5 hover:shadow-sm transition-all flex flex-col items-center gap-1"
              >
                <Navigation className="w-3.5 h-3.5 text-text-primary dark:text-white" />
                <span>Apple Maps</span>
              </a>
            )}
              </div>
            );
          })()}
        </div>
      )}
    </div>
  );
}

/* ==========================================================================
   2. CARD EDITOR TAB — KONUM, YEREL PLATFORMLAR & E-POSTA İMZASI
   ========================================================================== */
export function TurkeyBusinessEditor({ data, setData, slug, settings }) {
  const navigation = data.navigation || { enabled: false, label: '', address: '', googleMapsUrl: '', lat: '', lng: '' };
  const booking = data.booking || { enabled: false, label: '', url: '' };
  const media = data.media || { pdfTitle: '', pdfUrl: '', videoTitle: '', videoUrl: '' };
  const review = data.review || { enabled: false, label: '', url: '' };

  const [subSection, setSubSection] = useState('location'); // location | growth | signature | zoombg
  const [sigCopied, setSigCopied] = useState(null);
  const [sigQrUrl, setSigQrUrl] = useState('');
  const [bgVariant, setBgVariant] = useState('dark');
  const [generatingBg, setGeneratingBg] = useState(false);

  const orgSlug = data._orgSlug || data._orgBrand?.orgSlug || settings?.org_slug || '';
  const cardSlug = data._slug || slug || '';
  const customDomainHost = String(data._orgBrand?.customDomain || settings?.custom_domain || '').toLowerCase();
  const isCustomHost = Boolean(
    typeof window !== 'undefined' &&
    customDomainHost &&
    window.location.hostname.toLowerCase() === customDomainHost
  );
  const readablePath = cardSlug
    ? (isCustomHost ? `/${cardSlug}` : (orgSlug ? `/${orgSlug}/${cardSlug}` : `/${cardSlug}`))
    : (data._shortCode ? `/${data._shortCode}` : '');
  const cardUrl = typeof window !== 'undefined'
    ? `${window.location.origin}${readablePath}?src=qr`
    : `https://kardly.site${readablePath}?src=qr`;

  const matchedThemeColor =
    settings?.theme_colors?.find((c) => c.name === data.theme?.color) || settings?.theme_colors?.[0];
  const accentHex =
    (matchedThemeColor?.buttonStyle?.startsWith('#') ? matchedThemeColor.buttonStyle : null) ||
    matchedThemeColor?.hexBase ||
    '#F43F7A';
  const secondaryHex = matchedThemeColor?.hexSecondary || '#7C3AED';

  useEffect(() => {
    if (subSection !== 'signature' && subSection !== 'zoombg') return;
    let cancelled = false;
    import('qrcode').then((QRCode) => {
      QRCode.toDataURL(cardUrl, { width: 240, margin: 1 }).then((url) => {
        if (!cancelled) setSigQrUrl(url);
      }).catch(() => {});
    }).catch(() => {});
    return () => { cancelled = true; };
  }, [subSection, cardUrl]);

  const updateBooking = (patch) => {
    setData((prev) => ({
      ...prev,
      booking: { ...(prev.booking || booking), ...patch },
    }));
  };

  const updateMedia = (patch) => {
    setData((prev) => ({
      ...prev,
      media: { ...(prev.media || media), ...patch },
    }));
  };

  const updateReview = (patch) => {
    setData((prev) => ({
      ...prev,
      review: { ...(prev.review || review), ...patch },
    }));
  };

  const fullName = `${data.personal?.firstName || ''} ${data.personal?.lastName || ''}`.trim() || 'Ad Soyad';
  const role = data.personal?.title || 'Unvan';
  const company = settings?.default_organisation || data.personal?.company || 'Kardly.site';
  const branchLabel = data._branch?.name || data.personal?.location || '';
  const phone = data.contact?.phone || '';
  const email = data.contact?.email || '';
  const website = data.contact?.website || '';
  const rawLogo = settings?.company_logo_url || data?._orgBrand?.companyLogoUrl || '';
  const logoSrc = rawLogo
    ? (rawLogo.startsWith('http') ? rawLogo : (typeof window !== 'undefined' ? `${window.location.origin}${rawLogo}` : rawLogo))
    : '';
  const shortDisplayUrl = `kardly.site/${data._shortCode || slug || ''}`;

  const signatureSocials = (Array.isArray(data.links) ? data.links : [])
    .filter((l) => l && l.url && ['linkedin', 'instagram', 'x', 'twitter', 'youtube', 'facebook'].includes(String(l.icon || '').toLowerCase()))
    .slice(0, 4)
    .map((l) => {
      const iconKey = String(l.icon || '').toLowerCase();
      const labelMap = { linkedin: 'LinkedIn', instagram: 'Instagram', x: 'X', twitter: 'X', youtube: 'YouTube', facebook: 'Facebook' };
      return { label: labelMap[iconKey] || l.title || 'Link', url: l.url };
    });

  const handleDownloadZoomBackground = async () => {
    setGeneratingBg(true);
    try {
      const QRCode = await import('qrcode');
      const qrDataUrl = await QRCode.toDataURL(cardUrl, { width: 340, margin: 1 });
      const canvas = document.createElement('canvas');
      canvas.width = 1920;
      canvas.height = 1080;
      const ctx = canvas.getContext('2d');

      const isLight = bgVariant === 'light';
      const isBrand = bgVariant === 'brand';
      const grad = ctx.createLinearGradient(0, 0, 1920, 1080);
      if (isBrand) {
        grad.addColorStop(0, '#0F172A');
        grad.addColorStop(0.55, accentHex);
        grad.addColorStop(1, secondaryHex);
      } else if (isLight) {
        grad.addColorStop(0, '#F8FAFC');
        grad.addColorStop(1, '#EEF2FF');
      } else {
        grad.addColorStop(0, '#0B1021');
        grad.addColorStop(1, '#192244');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1920, 1080);

      // Subtle atmospheric radial glows
      ctx.save();
      ctx.globalAlpha = isLight ? 0.14 : 0.22;
      const glow1 = ctx.createRadialGradient(260, 180, 20, 260, 180, 520);
      glow1.addColorStop(0, accentHex);
      glow1.addColorStop(1, 'transparent');
      ctx.fillStyle = glow1;
      ctx.fillRect(0, 0, 900, 800);

      const glow2 = ctx.createRadialGradient(1700, 220, 20, 1700, 220, 520);
      glow2.addColorStop(0, secondaryHex);
      glow2.addColorStop(1, 'transparent');
      ctx.fillStyle = glow2;
      ctx.fillRect(1100, 0, 820, 800);
      ctx.restore();

      // Accent top bar
      ctx.fillStyle = accentHex;
      ctx.fillRect(0, 0, 1920, 14);

      // Left-top corporate identity card (keeps middle 40%-70% clear for speaker)
      const cardH = logoSrc ? 310 : 250;
      ctx.fillStyle = isLight ? 'rgba(255,255,255,0.88)' : 'rgba(11,16,33,0.62)';
      ctx.beginPath();
      ctx.roundRect(72, 68, 660, cardH, 30);
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = isLight ? 'rgba(17,22,51,0.08)' : 'rgba(255,255,255,0.14)';
      ctx.stroke();

      let textStartY = 136;
      if (logoSrc) {
        await new Promise((resolve) => {
          const logoImg = new Image();
          logoImg.crossOrigin = 'anonymous';
          logoImg.onload = () => {
            const maxH = 54;
            const maxW = 220;
            const ratio = Math.min(maxW / (logoImg.width || 1), maxH / (logoImg.height || 1));
            const drawW = Math.max(24, Math.round(logoImg.width * ratio));
            const drawH = Math.max(24, Math.round(logoImg.height * ratio));
            ctx.fillStyle = 'rgba(255,255,255,0.95)';
            ctx.beginPath();
            ctx.roundRect(104, 96, drawW + 24, drawH + 16, 14);
            ctx.fill();
            ctx.drawImage(logoImg, 116, 104, drawW, drawH);
            textStartY = 208;
            resolve();
          };
          logoImg.onerror = () => resolve();
          logoImg.src = logoSrc;
        });
      }

      ctx.textAlign = 'left';
      ctx.fillStyle = isLight ? '#111633' : '#FFFFFF';
      ctx.font = 'bold 46px Arial, sans-serif';
      ctx.fillText(fullName.slice(0, 28), 108, textStartY);

      ctx.fillStyle = isBrand ? '#FDE68A' : accentHex;
      ctx.font = 'bold 29px Arial, sans-serif';
      ctx.fillText(role.slice(0, 36), 108, textStartY + 46);

      ctx.fillStyle = isLight ? '#475569' : '#CBD5E1';
      ctx.font = '25px Arial, sans-serif';
      const companyLine = branchLabel ? `${company} · ${branchLabel}` : company;
      ctx.fillText(companyLine.slice(0, 42), 108, textStartY + 88);

      const subContact = [phone, email].filter(Boolean).join('  ·  ');
      if (subContact) {
        ctx.fillStyle = isLight ? '#64748B' : '#94A3B8';
        ctx.font = '20px Arial, sans-serif';
        ctx.fillText(subContact.slice(0, 52), 108, textStartY + 124);
      }

      // Right-top QR card for instant camera scan during Zoom / Teams / Meet calls
      const qrBoxX = 1504;
      const qrBoxY = 68;
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.roundRect(qrBoxX, qrBoxY, 344, 424, 30);
      ctx.fill();

      ctx.fillStyle = accentHex;
      ctx.beginPath();
      ctx.roundRect(qrBoxX + 24, qrBoxY + 24, 296, 8, 4);
      ctx.fill();

      await new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
          ctx.drawImage(img, qrBoxX + 32, qrBoxY + 46, 280, 280);
          resolve();
        };
        img.onerror = resolve;
        img.src = qrDataUrl;
      });

      ctx.fillStyle = '#111633';
      ctx.font = 'bold 24px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Kartvizitimi Tara', qrBoxX + 172, qrBoxY + 358);
      ctx.fillStyle = '#64748B';
      ctx.font = 'bold 17px Arial, sans-serif';
      ctx.fillText(shortDisplayUrl.slice(0, 30), qrBoxX + 172, qrBoxY + 392);

      const url = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = `${slug || 'kardly'}-toplanti-arkaplani.png`;
      a.click();
    } finally {
      setGeneratingBg(false);
    }
  };

  const updateNavigation = (patch) => {
    setData((prev) => ({
      ...prev,
      navigation: { ...(prev.navigation || navigation), ...patch },
    }));
  };

  const escapeHtml = (val) =>
    String(val || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const safeFullName = escapeHtml(fullName);
  const safeRole = escapeHtml(role);
  const safeCompany = escapeHtml(company);
  const safeBranch = escapeHtml(branchLabel);
  const safePhone = escapeHtml(phone);
  const safeEmail = escapeHtml(email);
  const safeWebsite = escapeHtml(website);

  const signatureHtml = `<table cellpadding="0" cellspacing="0" border="0" style="font-family:Arial,Helvetica,sans-serif;color:#111633;line-height:1.45;border-collapse:collapse;">
  <tr>
    <td style="padding-right:18px;border-right:3px solid ${accentHex};vertical-align:top;">
      ${logoSrc ? `<div style="margin-bottom:8px;"><img src="${escapeHtml(logoSrc)}" alt="${safeCompany}" style="height:28px;max-width:150px;object-fit:contain;display:block;" /></div>` : ''}
      <div style="font-size:16px;font-weight:700;color:#111633;">${safeFullName}</div>
      <div style="font-size:13px;font-weight:700;color:${accentHex};margin-top:2px;">${safeRole}</div>
      <div style="font-size:12px;color:#64708C;margin-bottom:8px;">${safeCompany}${safeBranch ? ` &middot; ${safeBranch}` : ''}</div>
      ${phone ? `<div style="font-size:12px;color:#334155;">Tel: <a href="tel:${safePhone}" style="color:#111633;text-decoration:none;font-weight:600;">${safePhone}</a></div>` : ''}
      ${email ? `<div style="font-size:12px;color:#334155;">E-posta: <a href="mailto:${safeEmail}" style="color:#111633;text-decoration:none;font-weight:600;">${safeEmail}</a></div>` : ''}
      ${website ? `<div style="font-size:12px;color:#334155;">Web: <a href="${safeWebsite}" style="color:${accentHex};text-decoration:none;font-weight:600;">${safeWebsite}</a></div>` : ''}
      ${signatureSocials.length > 0 ? `<div style="margin-top:6px;font-size:11px;color:#64708C;">${signatureSocials.map((s) => `<a href="${escapeHtml(s.url)}" style="color:#475569;text-decoration:none;font-weight:600;">${escapeHtml(s.label)}</a>`).join(' &nbsp;&middot;&nbsp; ')}</div>` : ''}
      <div style="margin-top:10px;">
        <a href="${escapeHtml(cardUrl)}" style="display:inline-block;padding:6px 14px;background:${accentHex};color:#ffffff;font-size:11px;font-weight:700;border-radius:999px;text-decoration:none;">Dijital Kartvizitim (Kardly.site)</a>
      </div>
    </td>
    ${sigQrUrl ? `<td style="padding-left:16px;vertical-align:middle;text-align:center;">
      <a href="${escapeHtml(cardUrl)}"><img src="${sigQrUrl}" width="82" height="82" alt="QR" style="display:block;border-radius:10px;border:1px solid #E2E8F0;padding:3px;background:#FFFFFF;" /></a>
      <div style="font-size:9px;font-weight:700;color:#111633;margin-top:4px;">Kartviziti Tara</div>
      <div style="font-size:9px;color:#64708C;">Kardly.site</div>
    </td>` : ''}
  </tr>
</table>`;

  const handleCopySignatureRich = async () => {
    try {
      if (navigator.clipboard && window.ClipboardItem) {
        const htmlBlob = new Blob([signatureHtml], { type: 'text/html' });
        const textBlob = new Blob([`${fullName} | ${role} — ${company}\n${cardUrl}`], { type: 'text/plain' });
        await navigator.clipboard.write([new window.ClipboardItem({ 'text/html': htmlBlob, 'text/plain': textBlob })]);
      } else {
        await copySafe(signatureHtml);
      }
      setSigCopied('rich');
      setTimeout(() => setSigCopied(null), 2000);
    } catch {
      await copySafe(signatureHtml);
      setSigCopied('rich');
      setTimeout(() => setSigCopied(null), 2000);
    }
  };

  const handleCopySignatureHtml = async () => {
    await copySafe(signatureHtml);
    setSigCopied('html');
    setTimeout(() => setSigCopied(null), 2000);
  };

  return (
    <div className="space-y-5">
      {/* Sub-navigation pills */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {[
          { id: 'location', label: 'Konum & Harita', icon: MapPin },
          { id: 'growth', label: 'Randevu & Medya', icon: Calendar },
          { id: 'signature', label: 'E-Posta İmzası', icon: Mail },
          { id: 'zoombg', label: 'Toplantı Arka Planı', icon: Monitor },
        ].map((item) => {
          const Icon = item.icon;
          const active = subSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSubSection(item.id)}
              className={`px-3 py-2.5 rounded-input text-xs font-bold flex items-center justify-center gap-1.5 border transition-all ${
                active
                  ? 'bg-action text-white border-action shadow-sm'
                  : 'bg-surface dark:bg-surface-dark border-border dark:border-border-dark text-text-secondary dark:text-text-secondary-dark hover:border-action'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* 1. Akıllı Konum & Yol Tarifi Editor */}
      {subSection === 'location' && (
        <div className="space-y-4">
          <label className="flex items-center justify-between p-4 rounded-input bg-surface dark:bg-surface-dark border border-border dark:border-border-dark cursor-pointer">
            <div>
              <div className="text-sm font-bold text-text-primary dark:text-text-primary-dark">Akıllı Yol Tarifi Bloğunu Göster</div>
              <div className="text-xs text-text-muted dark:text-text-muted-dark">Google Maps, Yandex Navigasyon ve Apple Harita tek dokunuşla açılır.</div>
            </div>
            <input
              type="checkbox"
              checked={Boolean(navigation.enabled)}
              onChange={(e) => updateNavigation({ enabled: e.target.checked })}
              className="w-5 h-5 accent-[#F43F7A]"
            />
          </label>

          <input
            type="text"
            value={navigation.label || ''}
            onChange={(e) => updateNavigation({ label: e.target.value })}
            placeholder="Şube / Ofis Adı (Örn. Merkez Ofis — Maslak)"
            className="w-full px-4 py-2.5 rounded-input border border-input-border dark:border-input-border-dark bg-input-bg dark:bg-input-bg-dark text-sm text-text-primary dark:text-text-primary-dark"
          />
          <textarea
            rows={2}
            value={navigation.address || ''}
            onChange={(e) => updateNavigation({ address: e.target.value })}
            placeholder="Açık Adres (Yandex & Apple Maps araması için kullanılır)"
            className="w-full px-4 py-2.5 rounded-input border border-input-border dark:border-input-border-dark bg-input-bg dark:bg-input-bg-dark text-sm text-text-primary dark:text-text-primary-dark"
          />
          <input
            type="url"
            value={navigation.googleMapsUrl || ''}
            onChange={(e) => updateNavigation({ googleMapsUrl: e.target.value })}
            placeholder="Google Haritalar Paylaşım Linki (Opsiyonel)"
            className="w-full px-4 py-2.5 rounded-input border border-input-border dark:border-input-border-dark bg-input-bg dark:bg-input-bg-dark text-sm text-text-primary dark:text-text-primary-dark"
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              value={navigation.lat || ''}
              onChange={(e) => updateNavigation({ lat: e.target.value })}
              placeholder="Enlem (Örn. 41.1086)"
              className="px-4 py-2.5 rounded-input border border-input-border dark:border-input-border-dark bg-input-bg dark:bg-input-bg-dark text-xs font-mono text-text-primary dark:text-text-primary-dark"
            />
            <input
              type="text"
              value={navigation.lng || ''}
              onChange={(e) => updateNavigation({ lng: e.target.value })}
              placeholder="Boylam (Örn. 29.0205)"
              className="px-4 py-2.5 rounded-input border border-input-border dark:border-input-border-dark bg-input-bg dark:bg-input-bg-dark text-xs font-mono text-text-primary dark:text-text-primary-dark"
            />
          </div>
        </div>
      )}

      {/* 2. Randevu, Katalog PDF, Video & Google Yorum */}
      {subSection === 'growth' && (
        <div className="space-y-5">
          {/* Booking */}
          <div className="p-4 rounded-2xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark space-y-3">
            <label className="flex items-center justify-between cursor-pointer">
              <div>
                <div className="text-sm font-bold text-text-primary dark:text-text-primary-dark">Toplantı / Randevu Planlama</div>
                <div className="text-xs text-text-muted">Calendly, Cal.com veya Google Takvim linkiniz</div>
              </div>
              <input
                type="checkbox"
                checked={Boolean(booking.enabled)}
                onChange={(e) => updateBooking({ enabled: e.target.checked })}
                className="w-5 h-5 accent-[#F43F7A]"
              />
            </label>
            <input
              type="text"
              value={booking.label || ''}
              onChange={(e) => updateBooking({ label: e.target.value })}
              placeholder="Buton Başlığı (Örn. 15 Dk Tanışma Toplantısı)"
              className="w-full px-3.5 py-2 rounded-xl bg-input-bg dark:bg-input-bg-dark border border-input-border dark:border-input-border-dark text-sm"
            />
            <input
              type="url"
              value={booking.url || ''}
              onChange={(e) => updateBooking({ url: e.target.value })}
              placeholder="https://cal.com/adiniz veya https://calendly.com/..."
              className="w-full px-3.5 py-2 rounded-xl bg-input-bg dark:bg-input-bg-dark border border-input-border dark:border-input-border-dark text-sm"
            />
          </div>

          {/* Katalog / Video */}
          <div className="p-4 rounded-2xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark space-y-3">
            <div className="text-sm font-bold text-text-primary dark:text-text-primary-dark">Katalog PDF & Tanıtım Videosu</div>
            <input
              type="text"
              value={media.pdfTitle || ''}
              onChange={(e) => updateMedia({ pdfTitle: e.target.value })}
              placeholder="Broşür Başlığı (Örn. 2026 Kurumsal Fiyat Listesi)"
              className="w-full px-3.5 py-2 rounded-xl bg-input-bg dark:bg-input-bg-dark border border-input-border dark:border-input-border-dark text-sm"
            />
            <input
              type="url"
              value={media.pdfUrl || ''}
              onChange={(e) => updateMedia({ pdfUrl: e.target.value })}
              placeholder="PDF Katalog URL (https://...)"
              className="w-full px-3.5 py-2 rounded-xl bg-input-bg dark:bg-input-bg-dark border border-input-border dark:border-input-border-dark text-sm"
            />
            <input
              type="text"
              value={media.videoTitle || ''}
              onChange={(e) => updateMedia({ videoTitle: e.target.value })}
              placeholder="Video Başlığı (Örn. Şirket Tanıtım Filmi)"
              className="w-full px-3.5 py-2 rounded-xl bg-input-bg dark:bg-input-bg-dark border border-input-border dark:border-input-border-dark text-sm"
            />
            <input
              type="url"
              value={media.videoUrl || ''}
              onChange={(e) => updateMedia({ videoUrl: e.target.value })}
              placeholder="YouTube / Vimeo URL (https://youtube.com/...)"
              className="w-full px-3.5 py-2 rounded-xl bg-input-bg dark:bg-input-bg-dark border border-input-border dark:border-input-border-dark text-sm"
            />
          </div>

          {/* Google Yorum */}
          <div className="p-4 rounded-2xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark space-y-3">
            <label className="flex items-center justify-between cursor-pointer">
              <div>
                <div className="text-sm font-bold text-text-primary dark:text-text-primary-dark">Google Yorum & Puan Toplama</div>
                <div className="text-xs text-text-muted">Müşterilerinizi tek tıkla Google yorum sayfanıza yönlendirin</div>
              </div>
              <input
                type="checkbox"
                checked={Boolean(review.enabled)}
                onChange={(e) => updateReview({ enabled: e.target.checked })}
                className="w-5 h-5 accent-[#F43F7A]"
              />
            </label>
            <input
              type="text"
              value={review.label || ''}
              onChange={(e) => updateReview({ label: e.target.value })}
              placeholder="Buton Başlığı (Örn. Bizi Google'da Değerlendirin)"
              className="w-full px-3.5 py-2 rounded-xl bg-input-bg dark:bg-input-bg-dark border border-input-border dark:border-input-border-dark text-sm"
            />
            <input
              type="url"
              value={review.url || ''}
              onChange={(e) => updateReview({ url: e.target.value })}
              placeholder="Google Yorum Linki (https://g.page/r/.../review)"
              className="w-full px-3.5 py-2 rounded-xl bg-input-bg dark:bg-input-bg-dark border border-input-border dark:border-input-border-dark text-sm"
            />
          </div>
        </div>
      )}

      {/* 4. Sanal Toplantı Arka Planı (Zoom / Meet / Teams) */}
      {subSection === 'zoombg' && (
        <div className="space-y-4">
          <div className="p-3.5 rounded-2xl bg-indigo-50/70 dark:bg-indigo-500/10 border border-indigo-200/60 dark:border-indigo-500/20 text-xs text-text-secondary dark:text-text-secondary-dark leading-relaxed">
            <strong className="text-text-primary dark:text-text-primary-dark">Zoom, Google Meet &amp; Microsoft Teams:</strong> Kamera ortada siz kalacak şekilde köşelere adınız, şirket logonuz ve telefonla taranabilir QR kodunuz yerleştirilir.
          </div>

          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'dark', label: 'Koyu Kurumsal', cls: 'bg-[#0B1021] text-white' },
              { id: 'light', label: 'Açık Modern', cls: 'bg-slate-100 text-[#111633]' },
              { id: 'brand', label: 'Marka Gradyanı', cls: 'text-white', style: { background: `linear-gradient(135deg, #0F172A, ${accentHex}, ${secondaryHex})` } },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setBgVariant(t.id)}
                style={t.style}
                className={`py-2.5 px-2 rounded-xl text-xs font-bold border-2 transition-all ${
                  bgVariant === t.id ? `border-action ring-2 ring-action/25 ${t.cls}` : `border-border dark:border-border-dark ${t.id === 'brand' ? 'opacity-80' : ''}`
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div
            style={
              bgVariant === 'brand'
                ? { background: `linear-gradient(135deg, #0F172A 0%, ${accentHex} 60%, ${secondaryHex} 100%)` }
                : undefined
            }
            className={`aspect-video w-full rounded-2xl overflow-hidden border border-border dark:border-border-dark p-3.5 sm:p-4 flex items-start justify-between relative ${
              bgVariant === 'dark'
                ? 'bg-gradient-to-br from-[#0B1021] to-[#192244] text-white'
                : bgVariant === 'light'
                ? 'bg-gradient-to-br from-slate-50 to-indigo-50 text-[#111633]'
                : 'text-white'
            }`}
          >
            <div className="absolute top-0 inset-x-0 h-1.5" style={{ backgroundColor: accentHex }} />
            <div className={`p-2.5 sm:p-3 rounded-xl max-w-[56%] backdrop-blur-sm border ${
              bgVariant === 'light' ? 'bg-white/85 border-black/[0.06]' : 'bg-[#0B1021]/60 border-white/15'
            }`}>
              {logoSrc && (
                <div className="inline-block bg-white/95 px-2 py-1 rounded-lg mb-1.5">
                  <img src={logoSrc} alt={company} className="h-4 max-w-[90px] object-contain block" />
                </div>
              )}
              <div className="font-extrabold text-xs sm:text-sm truncate">{fullName}</div>
              <div className="text-[11px] font-bold truncate" style={{ color: bgVariant === 'brand' ? '#FDE68A' : accentHex }}>{role}</div>
              <div className="text-[10px] opacity-80 truncate">{branchLabel ? `${company} · ${branchLabel}` : company}</div>
            </div>

            {/* Subtle webcam placeholder hint (preview only, not exported in PNG) */}
            <div className="pointer-events-none absolute inset-x-0 bottom-2 flex justify-center">
              <span className="px-2.5 py-0.5 rounded-full text-[9px] font-semibold bg-black/20 text-white/75 backdrop-blur-sm">
                Kamera Alanı (Siz)
              </span>
            </div>

            {sigQrUrl && (
              <div className="bg-white p-2 rounded-xl text-center shadow-md shrink-0">
                <div className="h-1 rounded-full mb-1.5" style={{ backgroundColor: accentHex }} />
                <img src={sigQrUrl} alt="QR" className="w-14 h-14 sm:w-16 sm:h-16" />
                <div className="text-[9px] font-bold text-[#111633] mt-0.5">Kartvizitimi Tara</div>
                <div className="text-[8px] text-slate-500 truncate max-w-[64px]">{shortDisplayUrl}</div>
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={generatingBg}
            onClick={handleDownloadZoomBackground}
            className="w-full py-3 rounded-full bg-action text-white font-bold text-xs flex items-center justify-center gap-2 hover:opacity-90 shadow-md"
          >
            <Download className="w-4 h-4" />
            <span>{generatingBg ? '1920×1080 PNG Hazırlanıyor...' : 'Toplantı Arka Planı İndir (1920×1080 PNG)'}</span>
          </button>
        </div>
      )}

      {/* 5. E-Posta İmzası Oluşturucu */}
      {subSection === 'signature' && (
        <div className="space-y-4">
          <div className="p-3.5 rounded-2xl bg-emerald-50/70 dark:bg-emerald-500/10 border border-emerald-200/60 dark:border-emerald-500/20 text-xs text-text-secondary dark:text-text-secondary-dark leading-relaxed">
            <strong className="text-text-primary dark:text-text-primary-dark">Kurumsal E-Posta İmza Merkezi:</strong> Şirket logonuz, kurumsal marka renginiz, iletişim bilgileriniz ve QR kodunuzla tek standart imza. Gmail, Outlook veya Apple Mail’e tek tıkla yapıştırın.
          </div>

          <div className="p-5 rounded-container bg-white border border-border shadow-sm overflow-x-auto">
            <div dangerouslySetInnerHTML={{ __html: signatureHtml }} />
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={handleCopySignatureRich}
              className="flex-1 py-3 px-4 rounded-full bg-action text-white text-xs font-bold flex items-center justify-center gap-2 hover:bg-action-hover transition-colors shadow-md"
            >
              {sigCopied === 'rich' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {sigCopied === 'rich' ? 'Kopyalandı! Gmail/Outlook’a Yapıştırın' : 'Gmail / Outlook İçin Kopyala'}
            </button>
            <button
              type="button"
              onClick={handleCopySignatureHtml}
              className="py-3 px-4 rounded-full bg-surface dark:bg-surface-dark border border-border dark:border-border-dark text-text-primary dark:text-text-primary-dark text-xs font-bold flex items-center justify-center gap-2 hover:border-action transition-colors"
            >
              {sigCopied === 'html' ? <Check className="w-4 h-4 text-emerald-500" /> : <Code className="w-4 h-4" />}
              {sigCopied === 'html' ? 'HTML Kopyalandı!' : 'HTML Kodu Kopyala'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
