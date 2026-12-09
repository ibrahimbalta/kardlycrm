import React, { useState, useEffect } from 'react';
import {
  Save, Mail, Phone, MessageCircle, Share2, Download, Sun, Moon,
  User, Briefcase, MapPin, ArrowUpRight, Eye, Check, QrCode,
  Sparkles, ShieldCheck, Camera, ChevronDown, ChevronUp, Rocket
} from 'lucide-react';
import { TurkeyBusinessCardBlocks, mergeCardBusinessData } from './TurkeyBusinessModules';
import { TRANSLATIONS, useLang } from '../i18n';
import { resolveSmartLinkVisual, getSymmetricalActionGrid, getSocialRowGridClass } from '../utils/linkVisuals';

export const CARD_STYLES = [
  {
    id: 'wave',
    name: 'Boğaziçi Wave',
    badge: 'Popüler',
    desc: 'Dalgalı kapak, çevrimiçi rozeti, 3’lü aksiyon barı ve gömülü canlı QR kutusu.',
    previewBg: 'linear-gradient(135deg, #4F46E5, #7C3AED)',
  },
  {
    id: 'vip',
    name: 'Obsidian VIP',
    badge: 'Lüks',
    desc: 'Koyu metal kartvizit estetiği, zarif parıltılı kenarlıklar ve prestijli duruş.',
    previewBg: 'linear-gradient(135deg, #0B0F1E, #1F2937)',
  },
  {
    id: 'bento',
    name: 'Bento Pro',
    badge: 'Yeni',
    desc: 'Modern kutucuklu (bento) aksiyon ızgarası ve düzenli modüler görünüm.',
    previewBg: 'linear-gradient(135deg, #F43F7A, #FB923C)',
  },
  {
    id: 'creator',
    name: 'Neon Creator',
    badge: 'Dinamik',
    desc: 'Canlı gradyan aura, renkli ikon blokları ve enerjik dijital üretici stili.',
    previewBg: 'linear-gradient(135deg, #EC4899, #8B5CF6, #06B6D4)',
  },
  {
    id: 'editorial',
    name: 'Editorial Dergi',
    badge: 'Minimal',
    desc: 'Sol hizalı kare portre, güçlü tipografi ve yüksek kontrastlı dergi düzeni.',
    previewBg: 'linear-gradient(135deg, #111633, #334155)',
  },
  {
    id: 'modern',
    name: 'Klasik Modern',
    badge: 'Sade',
    desc: 'Ortalanmış ferah kurumsal kartvizit ve yumuşak gölgeli butonlar.',
    previewBg: 'linear-gradient(135deg, #0D9488, #0284C7)',
  },
];

export function CardStyleSelector({ selectedStyle = 'wave', onSelect }) {
  const { lang } = useLang();
  const tStyles = TRANSLATIONS[lang]?.cardStyles || TRANSLATIONS.tr.cardStyles;

  return (
    <div className="space-y-3">
      <div>
        <h3 className="text-sm font-bold text-text-primary dark:text-text-primary-dark">{tStyles.title}</h3>
        <p className="text-xs text-text-muted dark:text-text-muted-dark mt-0.5">
          {tStyles.subtitle}
        </p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {CARD_STYLES.map((style) => {
          const active = (selectedStyle || 'wave') === style.id;
          const localized = tStyles.items?.[style.id] || style;
          return (
            <button
              key={style.id}
              type="button"
              onClick={() => onSelect(style.id)}
              className={`text-left p-3.5 rounded-2xl border-2 transition-all ${
                active
                  ? 'border-action bg-link-bg/60 dark:bg-link-bg-dark shadow-md'
                  : 'border-border dark:border-border-dark bg-surface/60 dark:bg-surface-dark/40 hover:border-action/50'
              }`}
            >
              <div
                className="h-14 rounded-xl mb-2.5 p-2.5 flex items-start justify-between relative overflow-hidden"
                style={{ background: style.previewBg }}
              >
                <span className="px-2 py-0.5 rounded-full bg-black/30 backdrop-blur text-white text-[10px] font-bold">
                  {localized.badge}
                </span>
                {active && (
                  <span className="w-5 h-5 rounded-full bg-white text-action flex items-center justify-center shadow">
                    <Check className="w-3.5 h-3.5" />
                  </span>
                )}
                {style.id === 'wave' && (
                  <svg className="absolute bottom-0 inset-x-0 w-full h-4 text-white/90" viewBox="0 0 200 24" preserveAspectRatio="none">
                    <path d="M0,24 Q100,-8 200,24 Z" fill="currentColor" />
                  </svg>
                )}
              </div>
              <div className="font-extrabold text-sm text-text-primary dark:text-text-primary-dark">{localized.name}</div>
              <p className="text-[11px] text-text-muted dark:text-text-muted-dark mt-0.5 leading-snug">{localized.desc}</p>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ==========================================================================
   RICH CARD TEMPLATES (wave | vip | bento | creator | editorial)
   ========================================================================== */
export function RichCardLayout({
  styleId,
  data,
  publicSlug = '',
  settings,
  cardAccent,
  cardGradient,
  darkMode,
  toggleDarkMode,
  setShowQR,
  shouldShowInstallButton,
  onInstallClick,
  isOnline,
  offlineQrPayload,
  generateVCard,
  contactRevealed,
  setContactRevealed,
  showSendDetailsBlock,
  showSendOptions,
  setShowSendOptions,
  showWhatsappOption,
  showEmailSendOption,
  showDropCallOption,
  whatsappLink,
  emailLink,
  dropCallLink,
  sanitizeText,
  sanitizeHTML,
  LinkGlyph,
  socialItems,
  onOpenLeadForm,
  onOpenScanner,
  onTrackEvent,
}) {
  const { lang, setLang } = useLang();
  const tPub = TRANSLATIONS[lang]?.publicCard || TRANSLATIONS.tr.publicCard;
  const { personal = {}, contact = {}, images = {}, links = [], privacy = {} } = data || {};
  const [inlineQrUrl, setInlineQrUrl] = useState('');
  const [bioExpanded, setBioExpanded] = useState(false);

  const orgLogoUrl = settings?.company_logo_url || data?._orgBrand?.companyLogoUrl || '';
  const cardOrgSlug = data?._orgSlug || data?._orgBrand?.orgSlug || '';
  const orgMiniSiteHref = (cardOrgSlug && data?._orgBrand?.miniSiteEnabled !== false) ? `/${cardOrgSlug}/kurum` : '';
  const effectiveBanner = images.banner || settings?.default_cover_url || data?._orgBrand?.defaultCoverUrl || '';
  const mandatoryLinks = Array.isArray(settings?.mandatory_links) && settings.mandatory_links.length > 0
    ? settings.mandatory_links
    : (Array.isArray(data?._orgBrand?.mandatoryLinks) ? data._orgBrand.mandatoryLinks : []);

  const mergedCardData = React.useMemo(
    () => mergeCardBusinessData(data, settings),
    [data, settings]
  );

  const allLinks = React.useMemo(() => {
    const existingUrls = new Set((links || []).map((l) => l.url));
    const extras = mandatoryLinks
      .filter((m) => m.url && !existingUrls.has(m.url))
      .map((m, i) => ({ ...m, id: m.id || `org-${i}`, _isCorporate: true }));
    return [...(links || []), ...extras];
  }, [links, mandatoryLinks]);

  const fullName = sanitizeText(`${personal.firstName || ''} ${personal.lastName || ''}`).trim() || 'İsimsiz';
  const role = sanitizeText(personal.title || '');
  const company = sanitizeText(settings?.default_organisation || personal.company || '');
  const location = sanitizeText(personal.location || '');
  const requireInteraction = privacy.requireInteraction ?? true;
  const isRevealed = !requireInteraction || contactRevealed;

  const cardSlug = data?._slug || publicSlug || '';
  const customDomainHost = String(data?._orgBrand?.customDomain || settings?.custom_domain || '').toLowerCase();
  const isCustomHost = Boolean(
    typeof window !== 'undefined' &&
    customDomainHost &&
    window.location.hostname.toLowerCase() === customDomainHost
  );
  const readablePath = cardSlug
    ? (isCustomHost ? `/${cardSlug}` : (cardOrgSlug ? `/${cardOrgSlug}/${cardSlug}` : `/${cardSlug}`))
    : (data._shortCode ? `/${data._shortCode}` : '');
  const cardUrl = typeof window !== 'undefined'
    ? `${window.location.origin}${readablePath}?src=qr`
    : `https://kardly.site${readablePath}?src=qr`;

  useEffect(() => {
    if (styleId !== 'wave' && styleId !== 'bento') return;
    let cancelled = false;
    import('qrcode').then((QRCode) => {
      QRCode.toDataURL(cardUrl, { width: 160, margin: 1 }).then((url) => {
        if (!cancelled) setInlineQrUrl(url);
      }).catch(() => {});
    }).catch(() => {});
    return () => { cancelled = true; };
  }, [styleId, cardUrl]);

  const isVip = styleId === 'vip';
  const isWave = styleId === 'wave';
  const isBento = styleId === 'bento';
  const isCreator = styleId === 'creator';
  const isEditorial = styleId === 'editorial';

  const containerClass = isVip
    ? 'flex flex-col h-full bg-[#0A0D18] text-white'
    : isCreator
      ? 'flex flex-col h-full bg-gradient-to-b from-[#FAF5FF] via-white to-[#FFF1F6] dark:from-[#120D24] dark:via-[#0D1022] dark:to-[#180E22] text-text-primary dark:text-text-primary-dark'
      : 'flex flex-col h-full bg-card dark:bg-card-dark text-text-primary dark:text-text-primary-dark';

  const surfaceTile = isVip
    ? 'bg-white/[0.06] hover:bg-white/[0.1] ring-1 ring-white/10 text-white'
    : 'bg-white dark:bg-white/[0.05] ring-1 ring-black/[0.06] dark:ring-white/[0.08] text-text-primary dark:text-text-primary-dark shadow-sm hover:shadow-md';

  const mutedText = isVip ? 'text-slate-400' : 'text-text-muted dark:text-text-muted-dark';

  const langSwitcherPill = (
    <div className={`inline-flex items-center rounded-full p-0.5 backdrop-blur-md ring-1 ${
      isEditorial
        ? 'bg-surface dark:bg-white/10 ring-black/[0.06] dark:ring-white/15'
        : 'bg-black/35 ring-white/20'
    }`}>
      {['tr', 'en', 'de'].map((code) => (
        <button
          key={code}
          type="button"
          onClick={() => setLang(code)}
          className={`px-1.5 py-0.5 rounded-full text-[9px] font-extrabold uppercase transition-colors ${
            lang === code
              ? (isEditorial ? 'bg-action text-white shadow-sm' : 'bg-white text-slate-900 shadow-sm')
              : (isEditorial ? 'text-text-muted hover:text-text-primary dark:text-slate-300' : 'text-white/80 hover:text-white')
          }`}
        >
          {code}
        </button>
      ))}
    </div>
  );

  const plainBioText = sanitizeText(String(personal.bio || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
  const needsBioToggle = plainBioText.length > 140;
  const clampedBioText = needsBioToggle && !bioExpanded
    ? `${plainBioText.slice(0, 140).replace(/\s+\S*$/, '')}...`
    : plainBioText;

  const topControls = (
    <div className="flex items-center gap-1.5">
      {langSwitcherPill}
      <button onClick={toggleDarkMode} className="bg-black/35 hover:bg-black/55 backdrop-blur-md p-2 rounded-full text-white transition-all ring-1 ring-white/20">
        {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
      </button>
      <button onClick={() => setShowQR(true)} className="bg-black/35 hover:bg-black/55 backdrop-blur-md p-2 rounded-full text-white transition-all ring-1 ring-white/20" title={tPub.qrCode}>
        <Share2 className="w-4 h-4" />
      </button>
      {shouldShowInstallButton && (
        <button onClick={onInstallClick} className="bg-black/35 hover:bg-black/55 backdrop-blur-md p-2 rounded-full text-white transition-all ring-1 ring-white/20" title={lang === 'de' ? 'Zum Startbildschirm hinzufügen' : lang === 'en' ? 'Add to Phone' : 'Telefona Ekle'}>
          <Download className="w-4 h-4" />
        </button>
      )}
    </div>
  );

  return (
    <div className={containerClass}>
      {/* ==================== HEADER / BANNER BY STYLE ==================== */}
      {isEditorial ? (
        <div className="px-6 pt-5 pb-4">
          <div className="flex items-center justify-between mb-5 gap-2">
            <div className="flex items-center gap-2 min-w-0">
              {orgLogoUrl && (
                <img src={orgLogoUrl} alt={company} className="h-6 w-auto max-w-[90px] object-contain rounded" />
              )}
              <span className="text-[11px] font-extrabold uppercase tracking-[0.18em] truncate" style={{ color: cardAccent }}>
                {company || 'KARDLY.SITE'}
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {langSwitcherPill}
              <button onClick={toggleDarkMode} className="p-2 rounded-full bg-surface dark:bg-white/10 text-text-primary dark:text-white">
                {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
              <button onClick={() => setShowQR(true)} className="p-2 rounded-full bg-surface dark:bg-white/10 text-text-primary dark:text-white" title={tPub.qrCode}>
                <QrCode className="w-4 h-4" />
              </button>
              {shouldShowInstallButton && (
                <button onClick={onInstallClick} className="p-2 rounded-full bg-surface dark:bg-white/10 text-text-primary dark:text-white" title={lang === 'de' ? 'Als App (PWA/APK) installieren' : lang === 'en' ? 'Install as App (PWA/APK)' : 'Kartviziti Uygulama (PWA/APK) Olarak Yükle'} aria-label={lang === 'de' ? 'Auf Telefon installieren' : lang === 'en' ? 'Install on Phone' : 'Kartviziti Telefona Yükle'}>
                  <Download className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="w-24 h-24 rounded-2xl overflow-hidden shadow-lg shrink-0 ring-2 ring-black/5 dark:ring-white/10 bg-surface dark:bg-surface-dark">
              {images.avatar ? (
                <img src={images.avatar} alt={fullName} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center"><User className="w-10 h-10 opacity-40" /></div>
              )}
            </div>
            <div className="min-w-0">
              <h1 className="text-2xl font-extrabold tracking-tight leading-tight">{fullName}</h1>
              {role && <div className="text-sm font-bold mt-1" style={{ color: cardAccent }}>{role}</div>}
              {location && (
                <div className={`text-xs mt-1.5 flex items-center gap-1 ${mutedText}`}>
                  <MapPin className="w-3.5 h-3.5" /> {location}
                </div>
              )}
            </div>
          </div>
          {personal.bio && (
            needsBioToggle ? (
              <button
                type="button"
                onClick={() => setBioExpanded((v) => !v)}
                className={`mt-4 w-full text-left text-xs leading-relaxed border-l-2 pl-3 ${mutedText}`}
                style={{ borderColor: cardAccent }}
              >
                {bioExpanded ? (
                  <span dangerouslySetInnerHTML={{ __html: sanitizeHTML(personal.bio) }} />
                ) : (
                  <span>{clampedBioText}</span>
                )}
                <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-extrabold text-action">
                  <span>{bioExpanded ? tPub.aboutShowLess : tPub.aboutReadMore}</span>
                  {bioExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                </span>
              </button>
            ) : (
              <p className={`mt-4 text-xs leading-relaxed border-l-2 pl-3 ${mutedText}`} style={{ borderColor: cardAccent }} dangerouslySetInnerHTML={{ __html: sanitizeHTML(personal.bio) }} />
            )
          )}
        </div>
      ) : (
        <div className={`relative w-full overflow-hidden ${isWave ? 'h-56' : 'h-48'}`}>
          {effectiveBanner ? (
            <img src={effectiveBanner} alt="banner" className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full" style={{ background: isVip ? 'linear-gradient(135deg, #111827 0%, #1E1B4B 55%, #090D18 100%)' : cardGradient }} />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-black/30 pointer-events-none" />

          {/* Top Bar */}
          <div className="absolute top-4 inset-x-4 flex items-center justify-between z-10 gap-2">
            {(() => {
              const badgeNode = orgLogoUrl ? (
                <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-white/90 dark:bg-black/55 backdrop-blur-md shadow-sm max-w-full">
                  <img src={orgLogoUrl} alt={company} className="h-5 w-auto max-w-[70px] object-contain" />
                  {company && <span className="text-[10px] font-extrabold text-[#111633] dark:text-white truncate">{company}</span>}
                </div>
              ) : isWave ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/35 backdrop-blur-md ring-1 ring-white/20 text-white text-[11px] font-bold">
                  <Sparkles className="w-3 h-3 text-amber-300" /> {company || 'Profesyonel'}
                </span>
              ) : isVip ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/15 backdrop-blur-md ring-1 ring-amber-400/40 text-amber-300 text-[10px] font-extrabold uppercase tracking-widest">
                  VIP · {company || 'Kardly'}
                </span>
              ) : (
                <span className="px-3 py-1 rounded-full bg-black/30 backdrop-blur-md ring-1 ring-white/15 text-white text-[11px] font-bold">
                  {company || 'Kardly.site'}
                </span>
              );
              return orgMiniSiteHref ? (
                <a href={orgMiniSiteHref} title="Kurumsal Vitrin & Ekip Sayfasını Aç" className="max-w-[58%] hover:scale-[1.03] transition-transform">
                  {badgeNode}
                </a>
              ) : badgeNode;
            })()}

            <div className="flex items-center gap-2">
              {isWave && (
                <span className="hidden xs:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/35 backdrop-blur-md ring-1 ring-white/20 text-white text-[11px] font-bold">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" /> Çevrimiçi
                </span>
              )}
              {topControls}
            </div>
          </div>

          {/* Concave Organic Wave Cutout for Boğaziçi Wave */}
          {isWave && (
            <svg
              className="absolute -bottom-[1px] inset-x-0 w-full h-12 text-card dark:text-card-dark pointer-events-none"
              viewBox="0 0 400 48"
              preserveAspectRatio="none"
            >
              <path d="M0,48 Q200,-18 400,48 L400,48 L0,48 Z" fill="currentColor" />
            </svg>
          )}
        </div>
      )}

      {/* ==================== BODY ==================== */}
      <div className={`px-5 sm:px-6 pb-8 relative flex-1 flex flex-col ${isEditorial ? 'pt-2' : isWave ? '-mt-16' : '-mt-14'}`}>
        {/* Centered Avatar + Verified Name (Non-editorial) */}
        {!isEditorial && (
          <div className="flex flex-col items-center text-center mb-5">
            <div className="relative mb-3">
              <div
                className="w-28 h-28 rounded-full p-[3px] shadow-2xl"
                style={{
                  background: isVip ? 'linear-gradient(135deg, #F59E0B, #FDE68A, #B45309)' : cardGradient,
                  boxShadow: isWave || isCreator ? `0 0 28px -4px ${cardAccent}88` : undefined,
                }}
              >
                <div className={`w-full h-full rounded-full overflow-hidden ring-4 ${isVip ? 'ring-[#0A0D18] bg-[#111827]' : 'ring-white dark:ring-card-dark bg-surface dark:bg-surface-dark'}`}>
                  {images.avatar ? (
                    <img src={images.avatar} alt={fullName} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center"><User className="w-11 h-11 opacity-40" /></div>
                  )}
                </div>
              </div>
              {(isWave || isVip) && (
                <span
                  className="absolute bottom-1 right-1 w-7 h-7 rounded-full flex items-center justify-center text-white ring-2 ring-white dark:ring-card-dark shadow-md"
                  style={{ backgroundColor: isVip ? '#D97706' : cardAccent }}
                >
                  <Check className="w-4 h-4 stroke-[3]" />
                </span>
              )}
            </div>

            <div className="inline-flex items-center gap-1.5">
              <h1 className="text-2xl font-extrabold tracking-tight leading-tight">{fullName}</h1>
              {isWave && <ShieldCheck className="w-5 h-5 text-[#3B82F6] shrink-0" />}
            </div>

            {role && (
              <div className="text-sm font-bold mt-1" style={{ color: isVip ? '#FBBF24' : cardAccent }}>
                {role}
              </div>
            )}

            {(company || location) && (
              <div className={`flex flex-wrap items-center justify-center gap-2 mt-2 text-xs ${mutedText}`}>
                {company && <span className="inline-flex items-center gap-1"><Briefcase className="w-3.5 h-3.5" /> {company}</span>}
                {company && location && <span>·</span>}
                {location && <span className="inline-flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> {location}</span>}
              </div>
            )}

            {personal.bio && (
              needsBioToggle ? (
                <button
                  type="button"
                  onClick={() => setBioExpanded((v) => !v)}
                  className={`mt-3 max-w-xs text-center text-xs italic leading-relaxed ${mutedText}`}
                >
                  {bioExpanded ? (
                    <span className="block" dangerouslySetInnerHTML={{ __html: sanitizeHTML(personal.bio) }} />
                  ) : (
                    <span className="block">{clampedBioText}</span>
                  )}
                  <span className="mt-1 inline-flex items-center gap-1 text-[11px] not-italic font-extrabold text-action">
                    <span>{bioExpanded ? tPub.aboutShowLess : tPub.aboutReadMore}</span>
                    {bioExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                  </span>
                </button>
              ) : (
                <p className={`mt-3 text-xs italic leading-relaxed max-w-xs ${mutedText}`} dangerouslySetInnerHTML={{ __html: sanitizeHTML(personal.bio) }} />
              )
            )}
          </div>
        )}

        {/* ==================== SYMMETRICAL ACTION ROW ==================== */}
        {!isRevealed && (contact.email || contact.phone) ? (
          <button
            onClick={() => setContactRevealed(true)}
            className="w-full mb-5 py-3.5 rounded-2xl font-bold text-sm text-white flex items-center justify-center gap-2 shadow-lg transition-all hover:-translate-y-0.5"
            style={{ background: isVip ? 'linear-gradient(135deg, #D97706, #F59E0B)' : cardGradient }}
          >
            <Eye className="w-4 h-4" /> {tPub.showContact}
          </button>
        ) : (() => {
          const actionTiles = [
            {
              id: 'save',
              label: tPub.saveContact,
              icon: Save,
              style: {
                background: isVip ? 'linear-gradient(135deg, #D97706, #F59E0B)' : cardGradient,
                boxShadow: `0 10px 22px -8px ${isVip ? '#F59E0B' : cardAccent}88`,
              },
              onClick: generateVCard,
            },
            ...(whatsappLink ? [{
              id: 'wa',
              label: tPub.whatsapp,
              icon: MessageCircle,
              cls: 'bg-gradient-to-br from-emerald-500 to-teal-600 shadow-lg shadow-emerald-500/25',
              href: whatsappLink,
              external: true,
              track: 'whatsapp',
            }] : []),
            ...(contact.phone ? [{
              id: 'call',
              label: tPub.call,
              icon: Phone,
              cls: 'bg-gradient-to-br from-blue-500 to-indigo-600 shadow-lg shadow-indigo-500/25',
              href: `tel:${contact.phone}`,
              track: 'call',
            }] : []),
            ...(contact.email ? [{
              id: 'email',
              label: tPub.email,
              icon: Mail,
              cls: 'bg-gradient-to-br from-rose-500 to-pink-600 shadow-lg shadow-rose-500/25',
              href: `mailto:${contact.email}`,
              track: 'email',
            }] : []),
            {
              id: 'qr',
              label: tPub.qrCode,
              icon: QrCode,
              cls: 'bg-gradient-to-br from-amber-500 to-orange-600 shadow-lg shadow-amber-500/25',
              onClick: () => setShowQR(true),
            },
            ...(showSendDetailsBlock && onOpenLeadForm ? [{
              id: 'lead',
              label: tPub.leaveInfo,
              icon: Sparkles,
              cls: 'bg-gradient-to-br from-violet-600 to-fuchsia-600 shadow-lg shadow-violet-500/25',
              onClick: onOpenLeadForm,
            }] : []),
          ];
          const { gridClass, getItemSpan } = getSymmetricalActionGrid(actionTiles.length);
          return (
            <div className="mb-6">
              <div className={`grid ${gridClass} gap-2.5`}>
                {actionTiles.map((act, idx) => {
                  const IconComp = act.icon;
                  const tileCls = `${getItemSpan(idx)} py-3 sm:py-3.5 px-2 rounded-2xl ${act.cls || ''} text-white font-bold text-[11px] sm:text-xs flex flex-col items-center justify-center gap-1.5 shadow-md transition-all hover:-translate-y-0.5 active:scale-95`;
                  const inner = (
                    <>
                      <span className="w-9 h-9 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                        <IconComp className="w-4 h-4" />
                      </span>
                      <span className="leading-tight text-center truncate w-full px-1">{act.label}</span>
                    </>
                  );
                  return act.href ? (
                    <a
                      key={act.id}
                      href={act.href}
                      target={act.external ? '_blank' : undefined}
                      rel={act.external ? 'noreferrer' : undefined}
                      onClick={() => act.track && onTrackEvent && onTrackEvent(act.track)}
                      className={tileCls}
                      style={act.style}
                    >
                      {inner}
                    </a>
                  ) : (
                    <button
                      key={act.id}
                      type="button"
                      onClick={act.onClick}
                      className={tileCls}
                      style={act.style}
                    >
                      {inner}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })()}

        {/* ==================== EMBEDDED LIVE QR BANNER + MODERN BENTO LINKS ==================== */}
        {isWave && allLinks.length === 0 ? (
          <div className="grid grid-cols-12 gap-3 mb-6 items-stretch">
            <div className={`col-span-7 rounded-2xl p-4 flex flex-col justify-center text-center ${surfaceTile}`}>
              <div className="text-xs font-bold">{tPub.quickShare}</div>
              <p className={`text-[11px] mt-1 ${mutedText}`}>{tPub.quickShareHint}</p>
            </div>
            <button
              type="button"
              onClick={() => setShowQR(true)}
              className={`col-span-5 rounded-2xl p-3 flex flex-col items-center justify-center text-center gap-2 transition-all hover:-translate-y-0.5 ${surfaceTile}`}
            >
              {inlineQrUrl ? (
                <img src={inlineQrUrl} alt="QR" className="w-24 h-24 rounded-xl bg-white p-1.5 shadow-sm" />
              ) : (
                <QrCode className="w-16 h-16 opacity-70" />
              )}
              <div>
                <div className="text-[11px] font-extrabold leading-tight">{tPub.scanQr}</div>
                <div className={`text-[9px] mt-0.5 ${mutedText}`}>{tPub.savePhone}</div>
              </div>
            </button>
          </div>
        ) : (
          <div className="space-y-4 mb-6">
            {allLinks.length > 0 && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between px-1">
                  <span className={`text-[10px] font-extrabold uppercase tracking-[0.14em] inline-flex items-center gap-1.5 ${mutedText}`}>
                    <Rocket className="w-3 h-3 text-action" />
                    <span>{tPub.projectsAndLinks}</span>
                  </span>
                </div>
                <div className={`grid ${allLinks.length === 1 ? 'grid-cols-1' : 'grid-cols-2'} gap-2.5`}>
                  {allLinks.map((link, idx) => {
                    let host = '';
                    try { host = new URL(link.url).hostname.replace(/^www\./, ''); } catch (e) {}
                    const visual = resolveSmartLinkVisual(link.url, link.title, idx);
                    const isOddLast = allLinks.length > 1 && allLinks.length % 2 === 1 && idx === allLinks.length - 1;
                    return (
                      <a
                        key={link.id || idx}
                        href={link.url}
                        target="_blank"
                        rel="noreferrer"
                        onClick={() => onTrackEvent && onTrackEvent('link_click', link.title)}
                        className={`${isOddLast ? 'col-span-2 ' : ''}group p-3 rounded-2xl transition-all hover:-translate-y-0.5 active:scale-[0.98] flex flex-col justify-between gap-2 text-left ${surfaceTile}`}
                      >
                        <div className="flex items-center justify-between gap-1.5 w-full">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span
                              className={`w-8 h-8 rounded-xl bg-gradient-to-br ${visual.grad} text-white flex items-center justify-center shrink-0 shadow-sm transition-transform group-hover:scale-105`}
                            >
                              {link.iconUrl ? (
                                <LinkGlyph link={link} className="w-4 h-4" />
                              ) : (
                                visual.renderIcon('w-4 h-4')
                              )}
                            </span>
                            {link._isCorporate && (
                              <span className={`px-1.5 py-0.5 rounded-full text-[8px] font-extrabold uppercase whitespace-nowrap ${
                                isVip ? 'bg-white/10 text-amber-300' : 'bg-action/10 text-action'
                              }`}>
                                {tPub.corpBadge}
                              </span>
                            )}
                          </div>
                          <ArrowUpRight className="w-3.5 h-3.5 opacity-50 group-hover:opacity-100 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                        </div>
                        <div className="min-w-0 w-full">
                          <div className="text-xs font-extrabold leading-snug group-hover:text-action transition-colors">
                            {sanitizeText(link.title || host || '')}
                          </div>
                          {host && <div className={`text-[10px] font-semibold truncate mt-0.5 ${mutedText}`}>{host}</div>}
                        </div>
                      </a>
                    );
                  })}
                </div>
              </div>
            )}

            {(isWave || isBento) && (
              <button
                type="button"
                onClick={() => setShowQR(true)}
                className={`w-full rounded-2xl p-3 flex items-center justify-between gap-3 text-left transition-all hover:-translate-y-0.5 ${surfaceTile}`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  {inlineQrUrl ? (
                    <img src={inlineQrUrl} alt="QR" className="w-16 h-16 rounded-xl bg-white p-1 shadow-sm shrink-0" />
                  ) : (
                    <span className="w-14 h-14 rounded-xl bg-surface dark:bg-white/10 flex items-center justify-center shrink-0">
                      <QrCode className="w-8 h-8 opacity-75" />
                    </span>
                  )}
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold leading-tight">{tPub.scanQr}</div>
                    <div className={`text-[11px] mt-0.5 ${mutedText}`}>{tPub.savePhone}</div>
                  </div>
                </div>
                <span
                  className="px-3 py-1.5 rounded-full text-[11px] font-extrabold text-white shrink-0 inline-flex items-center gap-1 shadow-sm"
                  style={{ background: isVip ? 'linear-gradient(135deg, #D97706, #F59E0B)' : cardGradient }}
                >
                  <Share2 className="w-3 h-3" />
                  <span>{tPub.qrCode}</span>
                </span>
              </button>
            )}
          </div>
        )}

        {/* Bilgilerini Gönder + Lead CRM Capture */}
        {showSendDetailsBlock && (
          <div className="mb-6">
            <button
              type="button"
              onClick={() => setShowSendOptions((v) => !v)}
              className={`w-full py-3 rounded-2xl font-bold text-xs flex items-center justify-center gap-2 transition-all ${
                isVip ? 'bg-white/10 hover:bg-white/15 text-white ring-1 ring-white/15' : 'bg-[#111633] dark:bg-white text-white dark:text-[#111633]'
              }`}
            >
              <MessageCircle className="w-4 h-4" />
              <span>{tPub.sendDetails}</span>
            </button>
            {showSendOptions && (
              <div className={`mt-2 space-y-2 rounded-2xl p-3 ${surfaceTile}`}>
                {onOpenLeadForm && (
                  <button
                    type="button"
                    onClick={onOpenLeadForm}
                    className="w-full py-2.5 rounded-xl font-bold text-xs text-white flex items-center justify-center gap-2 shadow-sm"
                    style={{ background: cardGradient }}
                  >
                    <Sparkles className="w-4 h-4" /> {tPub.sendForm}
                  </button>
                )}
                {showWhatsappOption && (
                  <a
                    href={whatsappLink}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => onTrackEvent && onTrackEvent('whatsapp')}
                    className="w-full py-2.5 rounded-xl bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-2"
                  >
                    <MessageCircle className="w-4 h-4" /> {tPub.viaWhatsapp}
                  </a>
                )}
                {showEmailSendOption && (
                  <a
                    href={emailLink}
                    onClick={() => onTrackEvent && onTrackEvent('email')}
                    className={`w-full py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 ${surfaceTile}`}
                  >
                    <Mail className="w-4 h-4" /> {tPub.viaEmail}
                  </a>
                )}
                {showDropCallOption && (
                  <a
                    href={dropCallLink}
                    onClick={() => onTrackEvent && onTrackEvent('call')}
                    className={`w-full py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 ${surfaceTile}`}
                  >
                    <Phone className="w-4 h-4" /> {tPub.dropCall}
                  </a>
                )}
              </div>
            )}
          </div>
        )}

        {/* Turkey Business Modules (Randevu, Katalog, Yorum, Mağaza + Konum & Yol Tarifi) */}
        <TurkeyBusinessCardBlocks data={mergedCardData} accentColor={isVip ? '#F59E0B' : cardAccent} onTrackEvent={onTrackEvent} />

        {/* Social Media Dock (Symmetrical Circular Brand Icons) */}
        {socialItems.length > 0 && (
          <div className="space-y-2.5 mb-7">
            <div className={`text-[10px] font-extrabold uppercase tracking-[0.14em] text-center ${mutedText}`}>
              {tPub.socialChannels}
            </div>
            <div className={`grid ${getSocialRowGridClass(socialItems.length)} gap-2.5 mx-auto`}>
              {socialItems.map(({ url, Icon, label }) => {
                const l = String(label || '').toLowerCase();
                const tileGrad = l.includes('instagram')
                  ? 'from-pink-500 via-rose-500 to-amber-500'
                  : l.includes('linkedin')
                    ? 'from-sky-500 to-blue-700'
                    : l.includes('youtube')
                      ? 'from-red-500 to-rose-700'
                      : l.includes('facebook')
                        ? 'from-blue-500 to-indigo-700'
                        : l.includes('github')
                          ? 'from-slate-700 to-slate-900'
                          : l === 'x' || l.includes('twitter')
                            ? 'from-zinc-800 to-black'
                            : 'from-violet-500 to-fuchsia-600';
                return (
                  <a
                    key={label}
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                    title={label}
                    className="flex flex-col items-center gap-1 group"
                  >
                    <div
                      className={`w-11 h-11 rounded-full bg-gradient-to-br ${tileGrad} text-white flex items-center justify-center shadow-md transition-all group-hover:-translate-y-0.5 active:scale-95`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className={`text-[10px] font-bold truncate max-w-[64px] ${mutedText}`}>{label}</span>
                  </a>
                );
              })}
            </div>
          </div>
        )}

        {/* Minimal Employee Action Pills (only visible to logged-in owner/member) */}
        {data?._viewerCanScan && onOpenScanner && (
          <div className="flex items-center justify-center gap-2 mb-3">
            <button
              type="button"
              onClick={onOpenScanner}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[11px] font-bold bg-action/10 text-action hover:bg-action hover:text-white ring-1 ring-action/20 transition-all"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Kart Tara (OCR)</span>
            </button>
            <a
              href="/people"
              className={`inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full text-[11px] font-semibold transition-all ${surfaceTile}`}
            >
              <span>Panelim</span>
              <ArrowUpRight className="w-3 h-3 opacity-70" />
            </a>
          </div>
        )}

        {/* Footer Brand Pill + Corporate Showcase Shortcut */}
        <div className="pt-3 pb-1 text-center mt-auto flex flex-wrap items-center justify-center gap-2">
          {orgMiniSiteHref && (
            <a
              href={orgMiniSiteHref}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[11px] font-extrabold transition-all hover:text-action ${surfaceTile}`}
            >
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
              <span>{tPub.corporateShowcase}</span>
              <ArrowUpRight className="w-3 h-3 opacity-70" />
            </a>
          )}
          <div className={`inline-flex items-center justify-center px-3.5 py-1.5 rounded-full ${isVip ? 'bg-white/[0.06] ring-1 ring-white/10' : 'bg-surface/70 dark:bg-white/[0.04]'}`}>
            {isVip ? (
              <img src="/graphics/Kardly_Logo_DarkBg.svg" alt="Kardly.site" className="h-5 w-auto" />
            ) : (
              <>
                <img src="/graphics/Kardly_Logo.svg" alt="Kardly.site" className="h-5 w-auto dark:hidden" />
                <img src="/graphics/Kardly_Logo_DarkBg.svg" alt="Kardly.site" className="h-5 w-auto hidden dark:block" />
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
