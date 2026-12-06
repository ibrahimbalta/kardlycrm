import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence, MotionConfig } from 'framer-motion';
import {
  Mail, Phone, QrCode, Download, MessageCircle, Sun, Moon,
  ArrowUpRight, Check, X, Briefcase, Lock, Unlock,
  ChevronDown, Menu, Sparkles, Building2, Users, ShieldCheck,
  MapPin, ShoppingBag, Copy, CheckCircle2, Layers,
  BadgeCheck, RefreshCw, Compass, CreditCard, Monitor,
  BarChart3, Camera, FileSpreadsheet, Zap, Award
} from 'lucide-react';
import { SUPPORTED_LANGS, TRANSLATIONS } from '../i18n';
import { DEFAULT_PLANS } from '../plans';
import { Reveal, MagneticButton, TiltCard } from './MotionPrimitives';

const BRAND_PALETTES = [
  {
    id: 'kardly',
    name: 'Kardly Rose',
    accent: '#F43F7A',
    gradient: 'linear-gradient(135deg, #F43F7A 0%, #EC4899 52%, #7C3AED 100%)',
    softBg: 'rgba(244, 63, 122, 0.12)',
    darkBtn: '#111633',
  },
  {
    id: 'indigo',
    name: 'Midnight Indigo',
    accent: '#4F46E5',
    gradient: 'linear-gradient(135deg, #4338CA 0%, #6366F1 55%, #06B6D4 100%)',
    softBg: 'rgba(79, 70, 229, 0.12)',
    darkBtn: '#1E1B4B',
  },
  {
    id: 'emerald',
    name: 'Zümrüt Orman',
    accent: '#059669',
    gradient: 'linear-gradient(135deg, #059669 0%, #0D9488 55%, #0284C7 100%)',
    softBg: 'rgba(5, 150, 105, 0.12)',
    darkBtn: '#064E3B',
  },
  {
    id: 'sunset',
    name: 'Sunset Gold',
    accent: '#D97706',
    gradient: 'linear-gradient(135deg, #D97706 0%, #F59E0B 55%, #E11D48 100%)',
    softBg: 'rgba(217, 119, 6, 0.12)',
    darkBtn: '#291C12',
  },
  {
    id: 'obsidian',
    name: 'Obsidian Gold',
    accent: '#B45309',
    gradient: 'linear-gradient(135deg, #0F172A 0%, #1E293B 55%, #B45309 100%)',
    softBg: 'rgba(180, 83, 9, 0.12)',
    darkBtn: '#0F172A',
  },
  {
    id: 'minimal',
    name: 'Minimal Mono',
    accent: '#171717',
    gradient: 'linear-gradient(135deg, #171717 0%, #404040 100%)',
    softBg: 'rgba(23, 23, 23, 0.08)',
    darkBtn: '#0A0A0A',
  },
];

const TEMPLATE_META = {
  wave: {
    previewBg: 'linear-gradient(135deg, #4F46E5, #7C3AED)',
    shortLabel: 'Wave',
  },
  vip: {
    previewBg: 'linear-gradient(135deg, #0B0F1E, #1F2937)',
    shortLabel: 'VIP',
  },
  bento: {
    previewBg: 'linear-gradient(135deg, #F43F7A, #FB923C)',
    shortLabel: 'Bento',
  },
  creator: {
    previewBg: 'linear-gradient(135deg, #EC4899, #8B5CF6, #06B6D4)',
    shortLabel: 'Creator',
  },
  editorial: {
    previewBg: 'linear-gradient(135deg, #111633, #334155)',
    shortLabel: 'Editorial',
  },
  modern: {
    previewBg: 'linear-gradient(135deg, #0D9488, #0284C7)',
    shortLabel: 'Modern',
  },
};

export function LanguageSwitcher({ lang, onChangeLang, className = '' }) {
  return (
    <div
      className={`relative inline-flex items-center p-1 rounded-full bg-surface dark:bg-surface-dark border border-border dark:border-border-dark ${className}`}
      role="group"
      aria-label="Language switcher"
    >
      {SUPPORTED_LANGS.map((item) => {
        const active = lang === item.code;
        return (
          <button
            key={item.code}
            type="button"
            onClick={() => onChangeLang(item.code)}
            title={item.name}
            className={`relative z-10 px-2.5 py-1 rounded-full text-xs font-bold transition-colors ${
              active
                ? 'text-white'
                : 'text-text-muted dark:text-text-muted-dark hover:text-text-primary dark:hover:text-text-primary-dark'
            }`}
          >
            {active && (
              <motion.span
                layoutId="lang-pill"
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                className="absolute inset-0 rounded-full bg-[#F43F7A] -z-10 shadow-sm"
              />
            )}
            {item.label}
          </button>
        );
      })}
    </div>
  );
}

/* Visual preview renderer that reflects all 6 real card templates */
function LiveCorporateCardPreview({
  templateId,
  palette,
  companyName,
  persona,
  showQr,
  onToggleQr,
  onPrimaryAction,
  tHero,
}) {
  const isDarkVip = templateId === 'vip';
  const isEditorial = templateId === 'editorial';
  const isBento = templateId === 'bento';
  const isWave = templateId === 'wave';
  const isCreator = templateId === 'creator';

  const cardSurface = isDarkVip
    ? 'bg-[#0B1021] text-white border-[#273153]'
    : 'bg-white dark:bg-[#11152B] text-[#111633] dark:text-white border-[#E7E1F2] dark:border-[#242C54]';

  const subText = isDarkVip
    ? 'text-slate-300'
    : 'text-[#64708C] dark:text-[#94A3B8]';

  const chipSurface = isDarkVip
    ? 'bg-white/10 border-white/15 text-white'
    : 'bg-[#FAF9FC] dark:bg-[#191F3D] border-[#E7E1F2] dark:border-[#242C54] text-[#111633] dark:text-white';

  return (
    <div
      className={`rounded-[28px] border shadow-[0_24px_64px_rgba(17,22,51,0.14)] dark:shadow-[0_24px_64px_rgba(0,0,0,0.5)] overflow-hidden transition-all duration-300 ${cardSurface}`}
    >
      {/* Header Treatment */}
      {isEditorial ? (
        <div className="px-5 pt-5 pb-3 flex items-center justify-between border-b border-[#E7E1F2] dark:border-[#242C54]">
          <span className="text-[11px] font-extrabold uppercase tracking-[0.16em]" style={{ color: palette.accent }}>
            {companyName}
          </span>
          <button
            type="button"
            onClick={onToggleQr}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#F4F1FA] dark:bg-[#1D2448] text-[#111633] dark:text-white hover:opacity-85"
          >
            <QrCode className="w-3 h-3" />
            <span>{showQr ? tHero.cardBackToggle : tHero.cardQrToggle}</span>
          </button>
        </div>
      ) : (
        <div
          className="h-24 p-3.5 flex items-start justify-between relative transition-all duration-500"
          style={{
            background: isDarkVip
              ? 'linear-gradient(135deg, #090D1A 0%, #17203A 70%, rgba(245,158,11,0.35) 100%)'
              : isCreator
              ? `radial-gradient(circle at 20% 20%, rgba(255,255,255,0.28), transparent 45%), ${palette.gradient}`
              : palette.gradient,
          }}
        >
          <span className="px-2.5 py-1 rounded-full bg-black/25 backdrop-blur-md text-white text-[10px] font-bold tracking-wide flex items-center gap-1.5 max-w-[65%] truncate">
            <Building2 className="w-3 h-3 shrink-0" />
            <span className="truncate">{companyName}</span>
          </span>
          <button
            type="button"
            onClick={onToggleQr}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/20 hover:bg-white/30 backdrop-blur-md text-white text-[11px] font-bold transition-colors shrink-0"
          >
            <QrCode className="w-3 h-3" />
            <span>{showQr ? tHero.cardBackToggle : tHero.cardQrToggle}</span>
          </button>
          {isWave && (
            <svg
              aria-hidden="true"
              className="absolute bottom-0 inset-x-0 w-full h-5 text-white dark:text-[#11152B]"
              viewBox="0 0 200 24"
              preserveAspectRatio="none"
            >
              <path d="M0,24 Q100,-6 200,24 Z" fill="currentColor" />
            </svg>
          )}
        </div>
      )}

      <AnimatePresence mode="wait">
        {showQr ? (
          <motion.div
            key="qr-side"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.22 }}
            className="p-6 text-center space-y-4"
          >
            <div className="w-40 h-40 mx-auto rounded-2xl bg-white p-3 border border-[#E7E1F2] flex items-center justify-center shadow-inner">
              <QrCode className="w-28 h-28 text-[#111633]" />
            </div>
            <div>
              <div className="font-extrabold text-base">{persona.name}</div>
              <div className="text-[11px] font-semibold mt-0.5" style={{ color: isDarkVip ? '#FBBF24' : palette.accent }}>
                {companyName}
              </div>
              <p className={`text-[11px] mt-1.5 leading-snug ${subText}`}>{tHero.cardQrNote}</p>
            </div>
            <button
              type="button"
              onClick={onToggleQr}
              className="w-full py-2.5 rounded-full text-xs font-bold text-white transition-opacity hover:opacity-90"
              style={{ backgroundColor: palette.accent }}
            >
              {tHero.cardBackToggle}
            </button>
          </motion.div>
        ) : (
          <motion.div
            key={`card-side-${templateId}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            className={`px-5 pb-5 ${isEditorial ? 'pt-4' : '-mt-9'} relative`}
          >
            {/* Avatar & Identity Header */}
            <div className={isEditorial ? 'flex items-center gap-3.5 mb-4' : 'mb-4'}>
              <div
                className={`relative shrink-0 overflow-hidden shadow-lg ${
                  isEditorial
                    ? 'w-16 h-16 rounded-2xl border-2 border-[#E7E1F2] dark:border-[#242C54]'
                    : `w-[72px] h-[72px] rounded-full border-4 ${isDarkVip ? 'border-[#0B1021]' : 'border-white dark:border-[#11152B]'} mb-2.5`
                } bg-[#F4F1FA] dark:bg-[#1B2142]`}
              >
                <img
                  src={persona.avatar}
                  alt={persona.name}
                  loading="eager"
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h3 className="text-lg font-extrabold tracking-tight truncate">{persona.name}</h3>
                  <BadgeCheck className="w-4 h-4 shrink-0" style={{ color: isDarkVip ? '#FBBF24' : palette.accent }} />
                </div>
                <div className="text-xs font-bold truncate" style={{ color: isDarkVip ? '#FBBF24' : palette.accent }}>
                  {persona.role}
                </div>
                <div className={`flex items-center gap-1 text-[11px] mt-0.5 truncate ${subText}`}>
                  <Briefcase className="w-3 h-3 shrink-0" />
                  <span className="truncate">{companyName} · {persona.location}</span>
                </div>
              </div>
            </div>

            {/* Template-Adaptive Action Block */}
            {isBento ? (
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={onPrimaryAction}
                  className="w-full py-2.5 rounded-2xl font-bold text-xs text-white shadow-md flex items-center justify-center gap-1.5"
                  style={{ background: palette.gradient }}
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{tHero.cardSave}</span>
                </button>
                <div className="grid grid-cols-2 gap-2">
                  <div className={`p-2.5 rounded-2xl border text-[11px] font-bold flex items-center gap-1.5 ${chipSurface}`}>
                    <Mail className="w-3.5 h-3.5 shrink-0" style={{ color: palette.accent }} />
                    <span className="truncate">{tHero.cardEmail}</span>
                  </div>
                  <div className={`p-2.5 rounded-2xl border text-[11px] font-bold flex items-center gap-1.5 ${chipSurface}`}>
                    <Phone className="w-3.5 h-3.5 shrink-0" style={{ color: palette.accent }} />
                    <span className="truncate">{tHero.cardCall}</span>
                  </div>
                  <div className={`p-2.5 rounded-2xl border text-[11px] font-bold flex items-center gap-1.5 ${chipSurface}`}>
                    <MapPin className="w-3.5 h-3.5 shrink-0" style={{ color: palette.accent }} />
                    <span className="truncate">{tHero.cardDirections}</span>
                  </div>
                  <div className={`p-2.5 rounded-2xl border text-[11px] font-bold flex items-center gap-1.5 ${chipSurface}`}>
                    <MessageCircle className="w-3.5 h-3.5 shrink-0 text-[#10B981]" />
                    <span className="truncate">WhatsApp</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={onPrimaryAction}
                  className="w-full py-2.5 rounded-full font-bold text-xs text-white shadow-md flex items-center justify-center gap-1.5 transition-transform active:scale-[0.98]"
                  style={{ background: isDarkVip ? 'linear-gradient(135deg, #F59E0B, #D97706)' : palette.accent }}
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{tHero.cardSave}</span>
                </button>

                <div className="grid grid-cols-3 gap-1.5">
                  <div className="flex flex-col items-center justify-center gap-1 py-2.5 rounded-2xl bg-gradient-to-br from-rose-500 to-pink-600 text-white text-[10px] font-bold shadow-sm">
                    <Mail className="w-3.5 h-3.5" />
                    <span>{tHero.cardEmail}</span>
                  </div>
                  <div className="flex flex-col items-center justify-center gap-1 py-2.5 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white text-[10px] font-bold shadow-sm">
                    <Phone className="w-3.5 h-3.5" />
                    <span>{tHero.cardCall}</span>
                  </div>
                  <div className="flex flex-col items-center justify-center gap-1 py-2.5 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white text-[10px] font-bold shadow-sm">
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>WhatsApp</span>
                  </div>
                </div>

                <div
                  className="w-full py-2 rounded-full font-bold text-[11px] text-white flex items-center justify-center gap-1.5"
                  style={{ backgroundColor: isDarkVip ? '#1E293B' : palette.darkBtn }}
                >
                  <MessageCircle className="w-3.5 h-3.5 text-[#34D399]" />
                  <span>{tHero.cardSend}</span>
                </div>
              </div>
            )}

            {/* Highlight Footer */}
            <div className={`mt-3 pt-2.5 border-t flex items-center justify-between text-[10px] font-semibold ${isDarkVip ? 'border-white/10 text-slate-300' : 'border-[#F0ECF8] dark:border-[#1E2547] text-[#64708C] dark:text-[#94A3B8]'}`}>
              <span className="truncate">kardly.site/{persona.slug}</span>
              <span className="shrink-0 font-bold" style={{ color: isDarkVip ? '#FBBF24' : palette.accent }}>
                {TEMPLATE_META[templateId]?.shortLabel}
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function LandingPage({
  lang,
  onChangeLang,
  darkMode,
  toggleDarkMode,
  isAuthenticated,
  onRegister,
  onLogin,
  onDashboard,
  onSelectPlan,
  onHowItWorks,
}) {
  const t = TRANSLATIONS[lang] || TRANSLATIONS.tr;
  const personas = t.hero.personas || [];

  const [plans, setPlans] = useState(DEFAULT_PLANS);
  const billingCycle = 'yearly';

  useEffect(() => {
    let active = true;
    fetch('/api/plans')
      .then((res) => (res.ok ? res.json() : null))
      .then((list) => {
        if (active && Array.isArray(list) && list.length > 0) {
          setPlans(list.filter((p) => p.plan_key !== 'starter'));
        }
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  const [companyInput, setCompanyInput] = useState('');
  const [selectedPersonaIdx, setSelectedPersonaIdx] = useState(0);
  const [templateId, setTemplateId] = useState('wave');
  const [paletteId, setPaletteId] = useState('kardly');
  const [brandLocked, setBrandLocked] = useState(true);
  const [showQr, setShowQr] = useState(false);
  const [heroMode, setHeroMode] = useState('card'); // card | zoombg | signature
  const [activeSuiteTab, setActiveSuiteTab] = useState('fleet'); // fleet | zoombg | signature | ocr | analytics

  // Governance Interactive States
  const [syncApplied, setSyncApplied] = useState(false);
  const [locksState, setLocksState] = useState(() =>
    (t.governance?.locksList || []).map((item) => item.locked)
  );
  const [sigCopied, setSigCopied] = useState(false);
  const [fieldTab, setFieldTab] = useState('vcard');

  // ROI Calculator State
  const [teamSize, setTeamSize] = useState(25);

  // FAQ & Mobile Nav
  const [openFaq, setOpenFaq] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const companyName = companyInput.trim() || t.hero.defaultCompany;
  const activePersona = personas[selectedPersonaIdx] || personas[0];
  const activePalette = BRAND_PALETTES.find((p) => p.id === paletteId) || BRAND_PALETTES[0];
  const activeTemplate = (t.templatesShowcase?.styles || []).find((s) => s.id === templateId) || t.templatesShowcase.styles[0];

  const handleBulkSyncDemo = () => {
    setSyncApplied(true);
    setTimeout(() => setSyncApplied(false), 2600);
  };

  const toggleGovLock = (idx) => {
    setLocksState((prev) => prev.map((v, i) => (i === idx ? !v : v)));
  };

  const handleCopySignature = () => {
    setSigCopied(true);
    setTimeout(() => setSigCopied(false), 2000);
  };

  // Savings calculation
  const annualSavings =
    lang === 'tr'
      ? `₺${(teamSize * 450).toLocaleString('tr-TR')}`
      : lang === 'de'
      ? `€${(teamSize * 14).toLocaleString('de-DE')}`
      : `$${(teamSize * 15).toLocaleString('en-US')}`;
  const cardsSaved = (teamSize * 250).toLocaleString(lang === 'tr' ? 'tr-TR' : lang === 'de' ? 'de-DE' : 'en-US');
  const setupMinutes = teamSize <= 20 ? (lang === 'tr' ? '5 dk' : lang === 'de' ? '5 Min.' : '5 min') : teamSize <= 100 ? (lang === 'tr' ? '12 dk' : lang === 'de' ? '12 Min.' : '12 min') : (lang === 'tr' ? '20 dk' : lang === 'de' ? '20 Min.' : '20 min');

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#FAF9FC] dark:bg-[#090C1C] text-[#111633] dark:text-[#F8FAFC] relative overflow-x-hidden selection:bg-[#F43F7A]/20 selection:text-[#F43F7A]">
        {/* Architectural hairline grid background */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-0 opacity-[0.45] dark:opacity-[0.18]"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(17,22,51,0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(17,22,51,0.05) 1px, transparent 1px)',
            backgroundSize: '64px 64px',
            maskImage: 'radial-gradient(ellipse 80% 60% at 50% 0%, #000 50%, transparent 100%)',
          }}
        />

        {/* Restrained ambient spotlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-x-0 top-0 h-[580px] z-0"
          style={{
            background: darkMode
              ? 'radial-gradient(ellipse 60% 50% at 72% 18%, rgba(244, 63, 122, 0.16), transparent 70%), radial-gradient(ellipse 50% 40% at 22% 10%, rgba(124, 58, 237, 0.14), transparent 70%)'
              : 'radial-gradient(ellipse 60% 50% at 72% 18%, rgba(244, 63, 122, 0.10), transparent 70%), radial-gradient(ellipse 50% 40% at 22% 10%, rgba(79, 70, 229, 0.08), transparent 70%)',
          }}
        />

        {/* FLOATING CAPSULE NAVIGATION */}
        <header className="sticky top-2 sm:top-3 z-50 px-3 sm:px-6 lg:px-8 pt-2.5 sm:pt-3">
          <div className="max-w-7xl mx-auto h-14 sm:h-16 px-3 sm:px-5 rounded-full backdrop-blur-xl bg-white/90 dark:bg-[#11152B]/90 border border-[#E7E1F2] dark:border-[#22294D] shadow-[0_10px_30px_rgba(17,22,51,0.07)] flex items-center justify-between gap-2 sm:gap-3 overflow-hidden">
            <a href="#top" className="flex items-center shrink-0 min-w-0">
              <img src="/graphics/Kardly_Logo.svg" alt="Kardly.site" className="h-7 sm:h-9 w-auto dark:hidden" />
              <img src="/graphics/Kardly_Logo_DarkBg.svg" alt="Kardly.site" className="h-7 sm:h-9 w-auto hidden dark:block" />
            </a>

            <nav className="hidden lg:flex items-center gap-5 text-[13px] font-semibold text-[#475070] dark:text-[#CBD5E1]">
              <button
                type="button"
                onClick={onHowItWorks}
                className="text-[#F43F7A] font-extrabold hover:opacity-80 transition-opacity whitespace-nowrap"
              >
                {t.nav.howItWorks}
              </button>
              <a href="#solutions" className="hover:text-[#111633] dark:hover:text-white transition-colors whitespace-nowrap">{t.nav.solutions}</a>
              <a href="#governance" className="hover:text-[#111633] dark:hover:text-white transition-colors whitespace-nowrap">{t.nav.governance}</a>
              <a href="#templates" className="hover:text-[#111633] dark:hover:text-white transition-colors whitespace-nowrap">{t.nav.templates}</a>
              <a href="#roi" className="hover:text-[#111633] dark:hover:text-white transition-colors whitespace-nowrap">{t.nav.roi}</a>
              <a href="#pricing" className="hover:text-[#111633] dark:hover:text-white transition-colors whitespace-nowrap">{t.nav.pricing}</a>
              <a href="#faq" className="hover:text-[#111633] dark:hover:text-white transition-colors whitespace-nowrap">{t.nav.faq}</a>
            </nav>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <LanguageSwitcher lang={lang} onChangeLang={onChangeLang} className="hidden sm:inline-flex" />

              <button
                type="button"
                onClick={toggleDarkMode}
                className="w-8 h-8 sm:w-9 sm:h-9 shrink-0 rounded-full bg-[#F4F1FA] dark:bg-[#1C2245] border border-[#E7E1F2] dark:border-[#2A3261] text-[#3B4263] dark:text-[#CBD5E1] flex items-center justify-center hover:border-[#F43F7A] active:scale-95 transition-all"
                aria-label="Toggle color mode"
              >
                {darkMode ? <Sun className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> : <Moon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />}
              </button>

              {isAuthenticated ? (
                <button
                  type="button"
                  onClick={onDashboard}
                  className="shrink-0 whitespace-nowrap inline-flex items-center gap-1 px-3 sm:px-4 py-1.5 sm:py-2 rounded-full bg-gradient-to-r from-[#111633] to-[#232954] dark:from-[#F43F7A] dark:to-[#EC4899] text-white text-[11px] sm:text-sm font-bold shadow-md shadow-[#111633]/15 dark:shadow-[#F43F7A]/25 hover:opacity-95 active:scale-95 transition-all"
                >
                  <span>{t.nav.dashboard}</span>
                  <ArrowUpRight className="w-3 h-3 sm:w-3.5 sm:h-3.5 opacity-85 shrink-0" />
                </button>
              ) : (
                <div className="hidden sm:flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={onLogin}
                    className="px-4 py-2 rounded-full text-xs sm:text-sm font-semibold text-[#111633] dark:text-white hover:bg-[#F4F1FA] dark:hover:bg-[#1C2245] transition-colors whitespace-nowrap"
                  >
                    {t.nav.login}
                  </button>
                  <button
                    type="button"
                    onClick={onRegister}
                    className="px-4 py-2 rounded-full bg-[#111633] dark:bg-[#F43F7A] text-white text-xs sm:text-sm font-bold hover:bg-[#F43F7A] dark:hover:bg-[#E11D62] transition-colors shadow-sm whitespace-nowrap"
                  >
                    {t.nav.register}
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={() => setMobileMenuOpen((v) => !v)}
                className={`lg:hidden w-8 h-8 sm:w-9 sm:h-9 shrink-0 rounded-full border flex items-center justify-center active:scale-95 transition-all ${
                  mobileMenuOpen
                    ? 'bg-[#F43F7A] border-[#F43F7A] text-white shadow-md shadow-[#F43F7A]/25'
                    : 'bg-[#F4F1FA] dark:bg-[#1C2245] border-[#E7E1F2] dark:border-[#2A3261] text-[#111633] dark:text-white hover:border-[#F43F7A]'
                }`}
                aria-label="Menu"
              >
                {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <AnimatePresence>
            {mobileMenuOpen && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
                className="lg:hidden mt-2 max-w-7xl mx-auto p-4 rounded-3xl bg-white/95 dark:bg-[#11152B]/95 backdrop-blur-xl border border-[#E7E1F2] dark:border-[#22294D] shadow-2xl space-y-3"
              >
                <div className="grid grid-cols-2 gap-1.5 text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => { setMobileMenuOpen(false); if (onHowItWorks) onHowItWorks(); }}
                    className="col-span-2 text-left px-3 py-2.5 rounded-2xl bg-[#FFF1F6] dark:bg-[#271530] text-[#F43F7A] font-extrabold transition-colors"
                  >
                    {t.nav.howItWorks}
                  </button>
                  <a href="#solutions" onClick={() => setMobileMenuOpen(false)} className="px-3 py-2.5 rounded-2xl hover:bg-[#F4F1FA] dark:hover:bg-[#1C2245] transition-colors">{t.nav.solutions}</a>
                  <a href="#governance" onClick={() => setMobileMenuOpen(false)} className="px-3 py-2.5 rounded-2xl hover:bg-[#F4F1FA] dark:hover:bg-[#1C2245] transition-colors">{t.nav.governance}</a>
                  <a href="#templates" onClick={() => setMobileMenuOpen(false)} className="px-3 py-2.5 rounded-2xl hover:bg-[#F4F1FA] dark:hover:bg-[#1C2245] transition-colors">{t.nav.templates}</a>
                  <a href="#roi" onClick={() => setMobileMenuOpen(false)} className="px-3 py-2.5 rounded-2xl hover:bg-[#F4F1FA] dark:hover:bg-[#1C2245] transition-colors">{t.nav.roi}</a>
                  <a href="#pricing" onClick={() => setMobileMenuOpen(false)} className="px-3 py-2.5 rounded-2xl hover:bg-[#F4F1FA] dark:hover:bg-[#1C2245] transition-colors">{t.nav.pricing}</a>
                  <a href="#faq" onClick={() => setMobileMenuOpen(false)} className="px-3 py-2.5 rounded-2xl hover:bg-[#F4F1FA] dark:hover:bg-[#1C2245] transition-colors">{t.nav.faq}</a>
                </div>
                <div className="pt-3 border-t border-[#E7E1F2] dark:border-[#22294D] flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <LanguageSwitcher lang={lang} onChangeLang={onChangeLang} />
                    {isAuthenticated && (
                      <button
                        type="button"
                        onClick={() => { setMobileMenuOpen(false); onDashboard(); }}
                        className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full bg-gradient-to-r from-[#F43F7A] to-[#7C3AED] text-white text-xs font-bold shadow-sm whitespace-nowrap"
                      >
                        <span>{t.nav.dashboard}</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  {!isAuthenticated && (
                    <div className="grid grid-cols-2 gap-2">
                      <button type="button" onClick={onLogin} className="px-3.5 py-2.5 rounded-full text-xs font-bold border border-[#E7E1F2] dark:border-[#2A3261] whitespace-nowrap">
                        {t.nav.login}
                      </button>
                      <button type="button" onClick={onRegister} className="px-4 py-2.5 rounded-full text-xs font-bold bg-[#F43F7A] text-white whitespace-nowrap">
                        {t.nav.register}
                      </button>
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </header>

        {/* B2B CORPORATE HERO + LIVE CORPORATE STUDIO CONSOLE */}
        <section id="top" className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-14 lg:pt-12 lg:pb-20">
          <div className="grid lg:grid-cols-12 gap-9 lg:gap-10 items-center">
            {/* Left Editorial Column (5 cols — clean, spacious, Brevo-grade SaaS clarity) */}
            <div className="lg:col-span-5 space-y-6 min-w-0">
              <motion.a
                href="#suite"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45 }}
                className="flex sm:inline-flex items-center gap-2 p-1 pr-3 rounded-full bg-white dark:bg-[#141933] border border-[#E7E1F2] dark:border-[#262E59] shadow-sm hover:border-[#F43F7A] transition-colors max-w-full min-w-0 overflow-hidden"
              >
                <span className="px-2.5 py-0.5 rounded-full bg-[#F43F7A] text-white text-[10px] font-extrabold tracking-wider uppercase shrink-0">
                  {t.hero.announcementTag || 'YENİ'}
                </span>
                <span className="text-[11px] sm:text-xs font-bold text-[#3B4263] dark:text-[#CBD5E1] truncate min-w-0 flex-1">
                  {t.hero.announcementText || t.hero.eyebrow}
                </span>
                <ArrowUpRight className="w-3.5 h-3.5 text-[#F43F7A] shrink-0" />
              </motion.a>

              <motion.h1
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
                className="text-[2.15rem] sm:text-5xl lg:text-[3.35rem] font-extrabold tracking-[-0.035em] leading-[1.08] text-[#111633] dark:text-white break-words"
              >
                {t.hero.titleStart}{' '}
                <span className="text-[#F43F7A]">{t.hero.titleAccent}</span>
                {t.hero.titleEnd ? ` ${t.hero.titleEnd}` : ''}
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, delay: 0.14 }}
                className="text-base sm:text-[17px] text-[#475070] dark:text-[#94A3B8] leading-relaxed"
              >
                {t.hero.subtitle}
              </motion.p>

              {/* Primary CTAs */}
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, delay: 0.2 }}
                className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3"
              >
                {isAuthenticated ? (
                  <MagneticButton
                    onClick={onDashboard}
                    className="group w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 sm:px-7 py-3 sm:py-4 rounded-full bg-[#111633] dark:bg-[#F43F7A] text-white font-bold text-[13px] sm:text-base whitespace-nowrap shadow-xl shadow-[#111633]/15 hover:bg-[#F43F7A] dark:hover:bg-[#E11D62] transition-colors"
                  >
                    <span>{t.hero.ctaDashboard}</span>
                    <ArrowUpRight className="w-4 h-4 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </MagneticButton>
                ) : (
                  <>
                    <MagneticButton
                      onClick={onRegister}
                      className="group w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 sm:px-7 py-3 sm:py-4 rounded-full bg-[#111633] dark:bg-[#F43F7A] text-white font-bold text-[13px] sm:text-base whitespace-nowrap shadow-xl shadow-[#111633]/15 hover:bg-[#F43F7A] dark:hover:bg-[#E11D62] transition-colors"
                    >
                      <span>{t.hero.ctaRegister}</span>
                      <ArrowUpRight className="w-4 h-4 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </MagneticButton>
                    <button
                      type="button"
                      onClick={onLogin}
                      className="w-full sm:w-auto inline-flex items-center justify-center px-5 sm:px-6 py-3 sm:py-4 rounded-full bg-white dark:bg-[#11152B] border border-[#E7E1F2] dark:border-[#242C54] text-[#111633] dark:text-white font-bold text-[13px] sm:text-base whitespace-nowrap hover:border-[#F43F7A] transition-colors"
                    >
                      {t.hero.ctaLogin}
                    </button>
                  </>
                )}
              </motion.div>

              {/* Trust Bullets */}
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.24 }}
                className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1"
              >
                {(t.hero.trustBullets || []).map((bullet) => (
                  <div key={bullet} className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#475070] dark:text-[#CBD5E1]">
                    <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0" />
                    <span>{bullet}</span>
                  </div>
                ))}
              </motion.div>

              {/* Executive Metrics Strip */}
              <div className="grid grid-cols-3 gap-2.5 sm:gap-4 pt-4 border-t border-[#E7E1F2] dark:border-[#22294D]">
                {t.hero.metrics.map((m, i) => (
                  <div key={i} className="min-w-0">
                    <div className="text-lg sm:text-2xl font-extrabold tracking-tight text-[#111633] dark:text-white">{m.value}</div>
                    <div className="text-[11px] sm:text-xs text-[#64708C] dark:text-[#94A3B8] mt-0.5 leading-snug">{m.label}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Interactive Corporate Studio Console (7 cols) */}
            <div className="lg:col-span-7 min-w-0">
              <motion.div
                initial={{ opacity: 0, scale: 0.97, y: 18 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
                className="rounded-[28px] sm:rounded-[32px] p-3.5 sm:p-5 bg-white/95 dark:bg-[#11152B]/95 border border-[#E7E1F2] dark:border-[#242C54] shadow-[0_30px_80px_rgba(17,22,51,0.10)] dark:shadow-[0_30px_80px_rgba(0,0,0,0.45)] space-y-3.5 sm:space-y-4 overflow-hidden"
              >
                {/* Console Top Bar + Quick Company Input */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#F0ECF8] dark:border-[#1E2547]">
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <div
                      className="w-9 h-9 rounded-2xl flex items-center justify-center text-white font-extrabold text-sm shrink-0 shadow-sm"
                      style={{ background: activePalette.gradient }}
                    >
                      {companyName.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <input
                        type="text"
                        value={companyInput}
                        onChange={(e) => setCompanyInput(e.target.value)}
                        placeholder={t.hero.companyPlaceholder}
                        aria-label={t.hero.companyLabel}
                        className="w-full max-w-[220px] px-2.5 py-1 rounded-lg bg-[#FAF9FC] dark:bg-[#0B0F23] border border-[#E7E1F2] dark:border-[#242C54] text-xs font-extrabold text-[#111633] dark:text-white focus:outline-none focus:border-[#F43F7A]"
                      />
                      <div className="text-[10px] text-[#64708C] dark:text-[#94A3B8] flex items-center gap-1.5 mt-1 truncate">
                        <span className="font-bold text-[#059669] dark:text-[#34D399] truncate">{t.hero.consoleStaffCount}</span>
                        <span>·</span>
                        <span className="font-semibold shrink-0" style={{ color: activePalette.accent }}>{activeTemplate.name}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2">
                    <div className="flex items-center gap-1">
                      {BRAND_PALETTES.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setPaletteId(p.id)}
                          title={p.name}
                          aria-label={p.name}
                          className={`w-5 h-5 rounded-full border-2 transition-transform ${
                            paletteId === p.id
                              ? 'scale-110 border-[#111633] dark:border-white shadow-sm'
                              : 'border-transparent opacity-70 hover:opacity-100'
                          }`}
                          style={{ background: p.gradient }}
                        />
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => setBrandLocked((v) => !v)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[10px] font-bold border transition-colors shrink-0 ${
                        brandLocked
                          ? 'bg-[#FFF1F6] dark:bg-[#2A142D] border-[#FECDD3] dark:border-[#4D2047] text-[#F43F7A]'
                          : 'bg-[#ECFDF5] dark:bg-[#0D2E25] border-[#A7F3D0] dark:border-[#164E3D] text-[#059669] dark:text-[#34D399]'
                      }`}
                    >
                      {brandLocked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                      <span>{brandLocked ? t.hero.lockActive : t.hero.lockOpen}</span>
                    </button>
                  </div>
                </div>

                {/* Studio Output Mode Switcher + Template Strip */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="grid grid-cols-3 sm:inline-flex p-1 rounded-2xl sm:rounded-full bg-[#F4F1FA] dark:bg-[#0B0F23] border border-[#E7E1F2] dark:border-[#22294D] w-full sm:w-auto gap-0.5">
                    {[
                      { id: 'card', label: t.hero.studioTabs?.card || 'Dijital Kart', icon: Layers },
                      { id: 'zoombg', label: t.hero.studioTabs?.zoombg || 'Zoom / Meet', icon: Monitor },
                      { id: 'signature', label: t.hero.studioTabs?.signature || 'E-Posta İmza', icon: Mail },
                    ].map((tab) => {
                      const TabIcon = tab.icon;
                      const active = heroMode === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setHeroMode(tab.id)}
                          className={`inline-flex items-center justify-center gap-1 px-1.5 sm:px-3 py-1.5 rounded-xl sm:rounded-full text-[10px] sm:text-[11px] font-bold transition-all min-w-0 ${
                            active
                              ? 'bg-[#111633] dark:bg-[#F43F7A] text-white shadow-sm'
                              : 'text-[#64708C] dark:text-[#94A3B8] hover:text-[#111633] dark:hover:text-white'
                          }`}
                        >
                          <TabIcon className="w-3 h-3 shrink-0" />
                          <span className="truncate">{tab.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {heroMode === 'card' && (
                    <div className="flex flex-wrap gap-1">
                      {(t.templatesShowcase?.styles || []).map((st) => {
                        const active = templateId === st.id;
                        return (
                          <button
                            key={st.id}
                            type="button"
                            onClick={() => setTemplateId(st.id)}
                            className={`px-2.5 py-1 rounded-full text-[10px] font-bold transition-all ${
                              active
                                ? 'bg-[#F43F7A] text-white shadow-sm'
                                : 'bg-[#FAF9FC] dark:bg-[#1B2142] text-[#475070] dark:text-[#CBD5E1] hover:text-[#F43F7A]'
                            }`}
                          >
                            {TEMPLATE_META[st.id]?.shortLabel || st.name}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Department / Persona Switcher */}
                <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
                  {personas.map((p, idx) => {
                    const active = idx === selectedPersonaIdx;
                    return (
                      <button
                        key={p.slug}
                        type="button"
                        onClick={() => {
                          setSelectedPersonaIdx(idx);
                          setShowQr(false);
                        }}
                        className={`p-1.5 sm:p-2 rounded-2xl border text-left transition-all flex items-center gap-1.5 sm:gap-2 min-w-0 overflow-hidden ${
                          active
                            ? 'bg-[#111633] dark:bg-[#1E254B] text-white border-[#111633] dark:border-[#F43F7A] shadow-md'
                            : 'bg-[#FAF9FC] dark:bg-[#0B0F23] text-[#475070] dark:text-[#94A3B8] border-[#E7E1F2] dark:border-[#22294D] hover:border-[#F43F7A]/60'
                        }`}
                      >
                        <img
                          src={p.avatar}
                          alt={p.name}
                          className="w-6 h-6 sm:w-8 sm:h-8 rounded-full object-cover shrink-0 border border-white/40"
                        />
                        <div className="min-w-0">
                          <div className="text-[11px] font-extrabold truncate">{p.dept}</div>
                          <div className={`text-[10px] truncate ${active ? 'text-white/75' : 'text-[#64708C] dark:text-[#94A3B8]'}`}>
                            {p.name.split(' ')[0]}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Live Studio Viewport */}
                <AnimatePresence mode="wait">
                  {heroMode === 'card' && (
                    <motion.div
                      key="mode-card"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.2 }}
                      className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center"
                    >
                      <div className="sm:col-span-7 min-w-0">
                        <TiltCard>
                          <LiveCorporateCardPreview
                            templateId={templateId}
                            palette={activePalette}
                            companyName={companyName}
                            persona={activePersona}
                            showQr={showQr}
                            onToggleQr={() => setShowQr((v) => !v)}
                            onPrimaryAction={isAuthenticated ? onDashboard : onRegister}
                            tHero={t.hero}
                          />
                        </TiltCard>
                      </div>

                      <div className="sm:col-span-5 space-y-2.5 min-w-0">
                        <div className="px-3 py-2 rounded-2xl bg-[#FAF9FC] dark:bg-[#0B0F23] border border-[#E7E1F2] dark:border-[#22294D] flex items-center justify-between">
                          <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#64708C] dark:text-[#94A3B8]">
                            {t.hero.consoleSyncBadge}
                          </span>
                          <RefreshCw className="w-3.5 h-3.5 text-[#10B981]" />
                        </div>

                        {personas.map((peer, idx) => {
                          const isCurrent = idx === selectedPersonaIdx;
                          return (
                            <button
                              key={peer.slug}
                              type="button"
                              onClick={() => {
                                setSelectedPersonaIdx(idx);
                                setShowQr(false);
                              }}
                              className={`w-full text-left p-2.5 rounded-2xl border transition-all flex items-center gap-2.5 ${
                                isCurrent
                                  ? 'border-[#F43F7A] bg-[#FFF1F6]/60 dark:bg-[#23142E]/70 shadow-sm'
                                  : 'border-[#E7E1F2] dark:border-[#22294D] bg-white dark:bg-[#0D1126] hover:border-[#F43F7A]/50'
                              }`}
                            >
                              <div
                                className="w-1.5 self-stretch rounded-full shrink-0"
                                style={{ background: activePalette.gradient }}
                              />
                              <img
                                src={peer.avatar}
                                alt={peer.name}
                                className="w-9 h-9 rounded-full object-cover shrink-0"
                              />
                              <div className="min-w-0 flex-1">
                                <div className="text-xs font-extrabold truncate text-[#111633] dark:text-white">
                                  {peer.name}
                                </div>
                                <div className="text-[10px] font-semibold truncate text-[#64708C] dark:text-[#94A3B8]">
                                  {companyName} · {peer.dept}
                                </div>
                                <div className="text-[10px] font-bold truncate mt-0.5" style={{ color: activePalette.accent }}>
                                  {peer.highlight}
                                </div>
                              </div>
                            </button>
                          );
                        })}

                        <div className="p-3 rounded-2xl bg-[#111633] text-white text-[11px] leading-snug space-y-1">
                          <div className="flex items-center gap-1.5 font-bold text-[#FDA4AF]">
                            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                            <span>{brandLocked ? t.hero.lockActive : t.hero.lockOpen}</span>
                          </div>
                          <p className="text-white/75 text-[10px]">{t.hero.syncNotice}</p>
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {heroMode === 'zoombg' && (
                    <motion.div
                      key="mode-zoombg"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.2 }}
                      className="space-y-3"
                    >
                      <div className="aspect-video w-full rounded-3xl overflow-hidden bg-gradient-to-br from-[#0B1021] via-[#121936] to-[#1E293B] border border-[#242C54] p-4 sm:p-5 flex flex-col justify-between relative text-white shadow-xl">
                        <div className="absolute top-0 inset-x-0 h-1.5" style={{ background: activePalette.gradient }} />
                        <div className="flex items-start justify-between gap-3 relative z-10">
                          <div className="p-3 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 max-w-[58%]">
                            <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-white/15 text-[9px] font-extrabold uppercase tracking-wider mb-1.5">
                              <Building2 className="w-2.5 h-2.5" />
                              <span className="truncate">{companyName}</span>
                            </div>
                            <div className="text-sm sm:text-base font-extrabold truncate">{activePersona.name}</div>
                            <div className="text-xs font-bold truncate" style={{ color: '#FDA4AF' }}>{activePersona.role}</div>
                            <div className="text-[10px] text-white/75 truncate mt-0.5">{activePersona.location}</div>
                          </div>

                          <div className="bg-white text-[#111633] p-2.5 rounded-2xl text-center shadow-lg shrink-0">
                            <div className="h-1 rounded-full mb-1.5" style={{ backgroundColor: activePalette.accent }} />
                            <QrCode className="w-16 h-16 sm:w-20 sm:h-20 mx-auto" />
                            <div className="text-[9px] font-extrabold mt-1">{t.hero.zoomScanLabel || 'Kartvizitimi Tara'}</div>
                            <div className="text-[8px] font-mono text-slate-500">kardly.site/{activePersona.slug}</div>
                          </div>
                        </div>

                        <div className="flex items-center justify-center relative z-10 pb-1">
                          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-[11px] font-semibold text-white/85 backdrop-blur-md">
                            <Monitor className="w-3.5 h-3.5 text-[#34D399]" />
                            <span>{t.hero.zoomCallNote || 'Kamera Alanı (Zoom / Meet / Teams)'}</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-1.5 text-[10px] sm:text-[11px] text-[#64708C] dark:text-[#94A3B8] px-1">
                        <span>1920×1080 PNG · Koyu / Açık / Marka Gradyanı</span>
                        <span className="font-bold text-[#F43F7A]">İş &amp; İmza → Toplantı Arka Planı</span>
                      </div>
                    </motion.div>
                  )}

                  {heroMode === 'signature' && (
                    <motion.div
                      key="mode-signature"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.2 }}
                      className="rounded-3xl bg-[#FAF9FC] dark:bg-[#0B0F23] border border-[#E7E1F2] dark:border-[#242C54] overflow-hidden shadow-inner"
                    >
                      <div className="px-3.5 sm:px-4 py-2.5 bg-white dark:bg-[#141A36] border-b border-[#E7E1F2] dark:border-[#242C54] flex items-center justify-between gap-2 text-[11px] text-[#64708C] dark:text-[#94A3B8]">
                        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1">
                          <span className="w-2.5 h-2.5 rounded-full bg-rose-400 shrink-0" />
                          <span className="w-2.5 h-2.5 rounded-full bg-amber-400 shrink-0" />
                          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shrink-0" />
                          <span className="font-semibold ml-1 truncate min-w-0">Gmail / Outlook — Kurumsal İmza Önizleme</span>
                        </div>
                        <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 font-bold text-[10px] shrink-0">HTML Ready</span>
                      </div>
                      <div className="p-4 sm:p-6 space-y-4">
                        <div className="text-xs text-[#64708C] dark:text-[#94A3B8] space-y-1">
                          <div>Merhaba, toplantımız için teklif dosyamız ektedir.</div>
                          <div>İyi çalışmalar dilerim,</div>
                        </div>

                        <div className="p-4 sm:p-5 rounded-2xl bg-white border border-[#E2E8F0] shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-[#111633] overflow-hidden">
                          <div className="pb-3 sm:pb-0 sm:pr-4 border-b-[2px] sm:border-b-0 sm:border-r-[3px] min-w-0 flex-1 space-y-1" style={{ borderColor: activePalette.accent }}>
                            <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#64708C] min-w-0">
                              <Building2 className="w-3 h-3 shrink-0" style={{ color: activePalette.accent }} />
                              <span className="truncate">{companyName}</span>
                            </div>
                            <div className="text-base font-extrabold truncate">{activePersona.name}</div>
                            <div className="text-xs font-bold truncate" style={{ color: activePalette.accent }}>{activePersona.role}</div>
                            <div className="text-[11px] text-slate-600 truncate">+90 532 000 00 00 · {activePersona.slug}@firma.com</div>
                            <div className="pt-1.5">
                              <span
                                className="inline-block px-3 py-1 rounded-full text-white text-[10px] font-bold"
                                style={{ backgroundColor: activePalette.accent }}
                              >
                                Dijital Kartvizitim (Kardly.site)
                              </span>
                            </div>
                          </div>
                          <div className="flex sm:block items-center justify-between gap-3 sm:text-center shrink-0">
                            <div className="p-1.5 rounded-xl border border-slate-200 bg-white inline-block">
                              <QrCode className="w-12 h-12 sm:w-14 sm:h-14 text-[#111633]" />
                            </div>
                            <div className="text-[10px] sm:text-[9px] font-bold text-slate-500 sm:mt-1 truncate">kardly.site/{activePersona.slug}</div>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            </div>
          </div>
        </section>

        {/* ECOSYSTEM & INTEGRATION TRUST STRIP */}
        <section className="relative z-10 border-y border-[#ECE7F4] dark:border-[#1B2242] bg-white/80 dark:bg-[#0D1124]/80 backdrop-blur">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col lg:flex-row items-center justify-between gap-4">
            <span className="text-xs font-bold uppercase tracking-wider text-[#64708C] dark:text-[#94A3B8] text-center lg:text-left shrink-0">
              {t.trustStrip?.label}
            </span>
            <div className="flex flex-wrap items-center justify-center lg:justify-end gap-2">
              {(t.trustStrip?.items || []).map((item) => (
                <span
                  key={item}
                  className="px-3 py-1.5 rounded-full bg-[#FAF9FC] dark:bg-[#141A36] border border-[#E7E1F2] dark:border-[#242C54] text-xs font-bold text-[#3B4263] dark:text-[#CBD5E1]"
                >
                  {item}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* INTERACTIVE 5-PILLAR PLATFORM SUITE SHOWCASE */}
        <section id="suite" className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
          <Reveal className="text-center max-w-3xl mx-auto mb-10 space-y-3">
            <div className="text-[11px] font-extrabold tracking-[0.16em] uppercase text-[#F43F7A]">
              {t.suite?.eyebrow}
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#111633] dark:text-white">
              {t.suite?.title}
            </h2>
            <p className="text-sm sm:text-base text-[#475070] dark:text-[#94A3B8]">
              {t.suite?.subtitle}
            </p>
          </Reveal>

          {(() => {
            const tabs = t.suite?.tabs || [];
            const currentTab = tabs.find((x) => x.id === activeSuiteTab) || tabs[0];
            if (!currentTab) return null;
            const tabIcons = {
              fleet: Layers,
              zoombg: Monitor,
              signature: Mail,
              ocr: Camera,
              analytics: BarChart3,
            };
            return (
              <div className="space-y-6">
                {/* Pillar Selector Tabs */}
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {tabs.map((tab) => {
                    const TabIcon = tabIcons[tab.id] || Layers;
                    const active = currentTab.id === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveSuiteTab(tab.id)}
                        className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs sm:text-sm font-bold border transition-all ${
                          active
                            ? 'bg-[#111633] dark:bg-[#F43F7A] text-white border-[#111633] dark:border-[#F43F7A] shadow-md'
                            : 'bg-white dark:bg-[#11152B] text-[#475070] dark:text-[#CBD5E1] border-[#E7E1F2] dark:border-[#242C54] hover:border-[#F43F7A]'
                        }`}
                      >
                        <TabIcon className="w-4 h-4" />
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Active Pillar Detail Card */}
                <div className="rounded-[32px] p-6 sm:p-10 bg-white dark:bg-[#11152B] border border-[#E7E1F2] dark:border-[#22294D] shadow-[0_24px_70px_rgba(17,22,51,0.06)] grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                  <div className="lg:col-span-5 space-y-5 min-w-0">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFF1F6] dark:bg-[#271530] text-[#F43F7A] text-[11px] font-extrabold uppercase tracking-wider">
                      <Zap className="w-3.5 h-3.5" />
                      <span>{currentTab.badge}</span>
                    </span>
                    <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111633] dark:text-white leading-snug">
                      {currentTab.headline}
                    </h3>
                    <p className="text-sm text-[#475070] dark:text-[#94A3B8] leading-relaxed">
                      {currentTab.desc}
                    </p>
                    <ul className="space-y-2.5">
                      {(currentTab.bullets || []).map((b) => (
                        <li key={b} className="flex items-start gap-2.5 text-xs sm:text-sm font-semibold text-[#111633] dark:text-[#E2E8F0]">
                          <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                    <div className="pt-2">
                      <button
                        type="button"
                        onClick={isAuthenticated ? onDashboard : onRegister}
                        className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#F43F7A] hover:bg-[#E11D62] text-white text-xs sm:text-sm font-bold shadow-lg shadow-[#F43F7A]/20 transition-colors"
                      >
                        <span>{isAuthenticated ? t.nav.dashboard : currentTab.cta}</span>
                        <ArrowUpRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Interactive Visual Panel for Active Pillar */}
                  <div className="lg:col-span-7 min-w-0">
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={currentTab.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.22 }}
                        className="rounded-3xl p-5 sm:p-6 bg-[#FAF9FC] dark:bg-[#0B0F23] border border-[#E7E1F2] dark:border-[#242C54]"
                      >
                        {currentTab.id === 'fleet' && (
                          <div className="space-y-3">
                            <div className="flex items-center justify-between text-xs font-bold">
                              <span className="text-[#111633] dark:text-white">{companyName} · Kurumsal Ekip</span>
                              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 text-[10px] font-extrabold">Şube &amp; Rol Aktif</span>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              {[
                                { branch: 'İstanbul Merkez Şube', member: 'Mert Kaya', role: 'Yönetici', status: 'Aktif · /mert-kaya' },
                                { branch: 'Ankara Bölge Şubesi', member: 'Selin Arslan', role: 'Üye · Davetli', status: 'Aktif · /selin-arslan' },
                              ].map((card) => (
                                <div key={card.member} className="p-4 rounded-2xl bg-white dark:bg-[#11152B] border border-[#E7E1F2] dark:border-[#242C54] space-y-2">
                                  <div className="flex items-center justify-between text-[10px] font-bold">
                                    <span className="px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-300">{card.branch}</span>
                                    <span className="text-[#64708C]">{card.role}</span>
                                  </div>
                                  <div className="text-sm font-extrabold text-[#111633] dark:text-white">{card.member}</div>
                                  <div className="text-[11px] font-mono text-emerald-600">{card.status}</div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {currentTab.id === 'zoombg' && (
                          <div className="aspect-video rounded-2xl bg-gradient-to-br from-[#0B1021] to-[#192244] p-4 sm:p-5 flex flex-col justify-between text-white relative overflow-hidden">
                            <div className="absolute top-0 inset-x-0 h-1.5" style={{ background: activePalette.gradient }} />
                            <div className="flex items-start justify-between gap-3">
                              <div className="p-3 rounded-xl bg-white/10 border border-white/15">
                                <div className="text-xs font-extrabold">{activePersona.name}</div>
                                <div className="text-[11px] font-bold text-[#FDA4AF]">{activePersona.role}</div>
                                <div className="text-[10px] text-white/75">{companyName}</div>
                              </div>
                              <div className="bg-white text-[#111633] p-2 rounded-xl text-center">
                                <QrCode className="w-12 h-12" />
                                <div className="text-[8px] font-extrabold mt-0.5">1920×1080</div>
                              </div>
                            </div>
                            <div className="text-center text-[11px] text-white/75 font-semibold">Zoom · Google Meet · Microsoft Teams</div>
                          </div>
                        )}

                        {currentTab.id === 'signature' && (
                          <div className="p-4 sm:p-5 rounded-2xl bg-white border border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-[#111633] overflow-hidden">
                            <div className="pb-3 sm:pb-0 sm:pr-4 border-b-[2px] sm:border-b-0 sm:border-r-[3px] min-w-0 flex-1 space-y-1" style={{ borderColor: activePalette.accent }}>
                              <div className="text-[10px] font-extrabold uppercase text-slate-500 truncate">{companyName}</div>
                              <div className="text-base font-extrabold truncate">{activePersona.name}</div>
                              <div className="text-xs font-bold truncate" style={{ color: activePalette.accent }}>{activePersona.role}</div>
                              <div className="text-[11px] text-slate-600 truncate">Tel: +90 532 000 00 00 · Web: kardly.site</div>
                              <span className="inline-block mt-1 px-3 py-1 rounded-full text-white text-[10px] font-bold" style={{ backgroundColor: activePalette.accent }}>
                                Dijital Kartvizitim
                              </span>
                            </div>
                            <div className="flex sm:block items-center justify-between gap-3 sm:text-center shrink-0">
                              <QrCode className="w-12 h-12 sm:w-14 sm:h-14 text-[#111633] sm:mx-auto" />
                              <div className="text-[10px] sm:text-[9px] font-bold text-slate-500 sm:mt-1">Gmail / Outlook</div>
                            </div>
                          </div>
                        )}

                        {currentTab.id === 'ocr' && (
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-stretch">
                            <div className="p-4 rounded-2xl bg-white dark:bg-[#11152B] border border-[#E7E1F2] dark:border-[#242C54] space-y-2">
                              <Camera className="w-5 h-5 text-[#F43F7A]" />
                              <div className="text-xs font-extrabold">1. Kağıt Kart Fotoğrafı</div>
                              <div className="text-[11px] text-[#64708C]">“Mehmet Kaya · ABC A.Ş. · +90 532...”</div>
                            </div>
                            <div className="p-4 rounded-2xl bg-white dark:bg-[#11152B] border border-[#E7E1F2] dark:border-[#242C54] space-y-2">
                              <ShieldCheck className="w-5 h-5 text-emerald-500" />
                              <div className="text-xs font-extrabold">2. KVKK Lead Havuzu</div>
                              <div className="text-[11px] text-[#64708C]">Zaman damgası + IP onayı &amp; durum takibi</div>
                            </div>
                            <div className="p-4 rounded-2xl bg-white dark:bg-[#11152B] border border-[#E7E1F2] dark:border-[#242C54] space-y-2">
                              <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
                              <div className="text-xs font-extrabold">3. Google Sheets (2 sn)</div>
                              <div className="text-[11px] text-[#64708C]">Apps Script / Webhook ile anlık satır</div>
                            </div>
                          </div>
                        )}

                        {currentTab.id === 'analytics' && (
                          <div className="space-y-3">
                            <div className="flex items-center justify-between text-xs font-extrabold text-[#111633] dark:text-white">
                              <span className="flex items-center gap-1.5"><Award className="w-4 h-4 text-amber-500" /> Ekip &amp; Şube Sıralaması</span>
                              <span className="text-[10px] text-[#64708C]">Canlı Performans</span>
                            </div>
                            {[
                              { rank: 1, name: 'Mert Kaya', branch: 'İstanbul Merkez', views: 342, vcf: 89, leads: 28 },
                              { rank: 2, name: 'Selin Arslan', branch: 'Ankara Şube', views: 289, vcf: 74, leads: 21 },
                              { rank: 3, name: 'Lara Yıldız', branch: 'İzmir Ege', views: 215, vcf: 51, leads: 16 },
                            ].map((row) => (
                              <div key={row.name} className="p-3 rounded-2xl bg-white dark:bg-[#11152B] border border-[#E7E1F2] dark:border-[#242C54] flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 text-xs">
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <span className="w-6 h-6 rounded-lg bg-[#F43F7A]/10 text-[#F43F7A] font-extrabold flex items-center justify-center shrink-0">
                                    {row.rank}
                                  </span>
                                  <div className="min-w-0">
                                    <div className="font-bold truncate text-[#111633] dark:text-white">{row.name}</div>
                                    <div className="text-[10px] text-[#64708C] truncate">{row.branch}</div>
                                  </div>
                                </div>
                                <div className="flex items-center gap-3 font-bold text-[11px] shrink-0">
                                  <span>{row.views} gör.</span>
                                  <span className="text-emerald-600">{row.vcf} .vcf</span>
                                  <span className="text-[#F43F7A]">{row.leads} lead</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </motion.div>
                    </AnimatePresence>
                  </div>
                </div>
              </div>
            );
          })()}
        </section>

        {/* B2B SOLUTIONS / WHO IT'S FOR */}
        <section id="solutions" className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
          <Reveal className="flex flex-col md:flex-row md:items-end justify-between gap-5 mb-10">
            <div className="space-y-2.5 max-w-2xl">
              <div className="text-[11px] font-extrabold tracking-[0.16em] uppercase text-[#F43F7A]">
                {t.useCases.eyebrow}
              </div>
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#111633] dark:text-white">
                {t.useCases.title}
              </h2>
            </div>
            <p className="text-sm sm:text-base text-[#64708C] dark:text-[#94A3B8] max-w-md">
              {t.useCases.subtitle}
            </p>
          </Reveal>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {t.useCases.items.map((item, idx) => {
              const icons = [Compass, Users, MapPin, ShoppingBag];
              const Icon = icons[idx % icons.length];
              return (
                <Reveal key={idx} delay={idx * 0.05}>
                  <div className="h-full rounded-[24px] p-6 bg-white dark:bg-[#11152B] border border-[#E7E1F2] dark:border-[#22294D] hover:border-[#F43F7A]/60 transition-colors flex flex-col justify-between gap-5">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-[#F4F1FA] dark:bg-[#1C2245] text-[#475070] dark:text-[#CBD5E1]">
                          {item.tag}
                        </span>
                        <div className="w-9 h-9 rounded-2xl bg-[#FFF1F6] dark:bg-[#271530] text-[#F43F7A] flex items-center justify-center">
                          <Icon className="w-4 h-4" />
                        </div>
                      </div>
                      <h3 className="text-lg font-extrabold text-[#111633] dark:text-white leading-snug">
                        {item.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-[#64708C] dark:text-[#94A3B8] leading-relaxed">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </section>

        {/* CORPORATE GOVERNANCE & FIELD MODULES BENTO */}
        <section id="governance" className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
          <Reveal className="max-w-2xl mb-12 space-y-3">
            <div className="text-[11px] font-extrabold tracking-[0.16em] uppercase text-[#F43F7A]">
              {t.governance.eyebrow}
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#111633] dark:text-white leading-tight">
              {t.governance.title}
            </h2>
            <p className="text-sm sm:text-base text-[#64708C] dark:text-[#94A3B8]">
              {t.governance.subtitle}
            </p>
          </Reveal>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Module 1 (7 cols) — Bulk Template & Theme Sync */}
            <Reveal className="lg:col-span-7">
              <div className="h-full rounded-[28px] p-7 sm:p-9 bg-[#111633] text-white flex flex-col justify-between gap-7 relative overflow-hidden">
                <div className="space-y-3 max-w-xl">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-[#FDA4AF] text-[11px] font-extrabold uppercase tracking-wider">
                    <Layers className="w-3.5 h-3.5" />
                    <span>{companyName}</span>
                  </div>
                  <h3 className="text-2xl font-extrabold tracking-tight">{t.governance.syncTitle}</h3>
                  <p className="text-sm text-white/75 leading-relaxed">{t.governance.syncDesc}</p>
                </div>

                {/* Live Fleet Mini Cards */}
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {[
                      { name: 'Mert Kaya', role: t.governance.syncPreviewRole1, avatar: '/demo/avatar-1.jpg' },
                      { name: 'Elif Demir', role: t.governance.syncPreviewRole2, avatar: '/demo/avatar-5.jpg' },
                      { name: 'Selin Arslan', role: t.governance.syncPreviewRole3, avatar: '/demo/avatar-3.jpg' },
                    ].map((emp) => (
                      <div key={emp.name} className="p-3.5 rounded-2xl bg-white/8 border border-white/12 space-y-2.5">
                        <div className="h-2.5 rounded-full w-full transition-all duration-500" style={{ background: activePalette.gradient }} />
                        <div className="flex items-center gap-2.5">
                          <img src={emp.avatar} alt={emp.name} className="w-8 h-8 rounded-full object-cover" />
                          <div className="min-w-0">
                            <div className="text-xs font-bold truncate">{emp.name}</div>
                            <div className="text-[10px] text-white/65 truncate">{emp.role}</div>
                          </div>
                        </div>
                        <div className="flex items-center justify-between text-[10px] text-white/75 pt-1 border-t border-white/10">
                          <span className="truncate">{companyName}</span>
                          <span className="font-bold text-[#FDA4AF]">{TEMPLATE_META[templateId]?.shortLabel}</span>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <div className="flex items-center gap-1.5">
                      {BRAND_PALETTES.slice(0, 5).map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setPaletteId(p.id)}
                          aria-label={p.name}
                          className={`w-6 h-6 rounded-full border-2 transition-transform ${
                            paletteId === p.id ? 'border-white scale-110' : 'border-transparent opacity-70 hover:opacity-100'
                          }`}
                          style={{ background: p.gradient }}
                        />
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={handleBulkSyncDemo}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#F43F7A] hover:bg-[#E11D62] text-white text-xs font-bold transition-colors shadow-lg"
                    >
                      {syncApplied ? <CheckCircle2 className="w-3.5 h-3.5" /> : <RefreshCw className="w-3.5 h-3.5" />}
                      <span>{t.governance.syncActionLabel}</span>
                    </button>
                  </div>
                </div>
              </div>
            </Reveal>

            {/* Module 2 (5 cols) — Interactive Permission Locks */}
            <Reveal delay={0.08} className="lg:col-span-5">
              <div className="h-full rounded-[28px] p-7 sm:p-9 bg-white dark:bg-[#11152B] border border-[#E7E1F2] dark:border-[#22294D] flex flex-col justify-between gap-6">
                <div className="space-y-2">
                  <h3 className="text-2xl font-extrabold tracking-tight text-[#111633] dark:text-white">{t.governance.locksTitle}</h3>
                  <p className="text-sm text-[#475070] dark:text-[#94A3B8] leading-relaxed">{t.governance.locksDesc}</p>
                </div>

                <div className="space-y-2">
                  {t.governance.locksList.map((item, idx) => {
                    const isLocked = locksState[idx];
                    return (
                      <button
                        key={item.label}
                        type="button"
                        onClick={() => toggleGovLock(idx)}
                        className="w-full flex items-center justify-between gap-3 px-4 py-2.5 rounded-2xl bg-[#FAF9FC] dark:bg-[#0B0F23] border border-[#E7E1F2] dark:border-[#242C54] text-left hover:border-[#F43F7A] transition-colors"
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <div className="mt-0.5 shrink-0">
                            {isLocked ? (
                              <Lock className="w-3.5 h-3.5 text-[#F43F7A]" />
                            ) : (
                              <Unlock className="w-3.5 h-3.5 text-[#10B981]" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-extrabold text-[#111633] dark:text-white truncate">{item.label}</div>
                            <div className="text-[10px] text-[#64708C] dark:text-[#94A3B8] truncate">{item.desc}</div>
                          </div>
                        </div>
                        <span
                          className={`w-9 h-5 rounded-full p-0.5 transition-colors flex items-center shrink-0 ${
                            isLocked ? 'bg-[#111633] dark:bg-[#F43F7A] justify-end' : 'bg-[#CBD5E1] dark:bg-[#334155] justify-start'
                          }`}
                        >
                          <span className="w-4 h-4 rounded-full bg-white shadow" />
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </Reveal>

            {/* Module 3 (5 cols) — Corporate HTML Email Signature */}
            <Reveal delay={0.12} className="lg:col-span-5">
              <div className="h-full rounded-[28px] p-7 sm:p-9 bg-[#FFF1F6] dark:bg-[#1A132B] border border-[#FECDD3] dark:border-[#3D1D3B] flex flex-col justify-between gap-6">
                <div className="space-y-2.5">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F43F7A] text-white text-[10px] font-extrabold uppercase tracking-wider">
                    <Mail className="w-3 h-3" />
                    <span>{t.governance.sigBadge}</span>
                  </div>
                  <h3 className="text-2xl font-extrabold tracking-tight text-[#111633] dark:text-white">{t.governance.sigTitle}</h3>
                  <p className="text-sm text-[#475070] dark:text-[#CBD5E1] leading-relaxed">{t.governance.sigDesc}</p>
                </div>

                <div className="p-4 rounded-2xl bg-white dark:bg-[#11152B] border border-[#FECDD3]/70 dark:border-[#2A3261] shadow-sm space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <img src={activePersona.avatar} alt={activePersona.name} className="w-11 h-11 rounded-xl object-cover shrink-0" />
                      <div className="min-w-0">
                        <div className="text-sm font-extrabold text-[#111633] dark:text-white truncate">{activePersona.name}</div>
                        <div className="text-[11px] font-bold truncate" style={{ color: activePalette.accent }}>{activePersona.role}</div>
                        <div className="text-[11px] font-semibold text-[#64708C] dark:text-[#94A3B8] truncate">{companyName}</div>
                      </div>
                    </div>
                    <div className="w-12 h-12 rounded-xl bg-[#FAF9FC] dark:bg-[#0B0F23] border border-[#E7E1F2] dark:border-[#242C54] flex items-center justify-center shrink-0">
                      <QrCode className="w-8 h-8 text-[#111633] dark:text-white" />
                    </div>
                  </div>
                  <div className="pt-2.5 border-t border-[#F0ECF8] dark:border-[#22294D] flex items-center justify-between">
                    <span className="font-mono text-[10px] text-[#64708C] dark:text-[#94A3B8] truncate">
                      kardly.site/{activePersona.slug}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopySignature}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F4F1FA] dark:bg-[#1C2245] text-[11px] font-bold text-[#111633] dark:text-white hover:text-[#F43F7A]"
                    >
                      {sigCopied ? <Check className="w-3 h-3 text-[#10B981]" /> : <Copy className="w-3 h-3" />}
                      <span>{sigCopied ? t.governance.sigCopied : t.governance.sigCopy}</span>
                    </button>
                  </div>
                </div>
              </div>
            </Reveal>

            {/* Module 4 (7 cols) — Field & Turkey Business Modules */}
            <Reveal delay={0.16} className="lg:col-span-7">
              <div className="h-full rounded-[28px] p-7 sm:p-9 bg-white dark:bg-[#11152B] border border-[#E7E1F2] dark:border-[#22294D] flex flex-col justify-between gap-6">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="space-y-2 max-w-md">
                    <h3 className="text-2xl font-extrabold tracking-tight text-[#111633] dark:text-white">{t.governance.fieldTitle}</h3>
                    <p className="text-sm text-[#475070] dark:text-[#94A3B8] leading-relaxed">{t.governance.fieldDesc}</p>
                  </div>

                  <div className="inline-flex items-center p-1 rounded-full bg-[#F4F1FA] dark:bg-[#1A2042] border border-[#E7E1F2] dark:border-[#262E59] shrink-0">
                    {t.governance.fieldTabs.map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setFieldTab(tab.id)}
                        className={`px-3 py-1.5 rounded-full text-xs font-bold transition-colors ${
                          fieldTab === tab.id
                            ? 'bg-[#111633] dark:bg-[#F43F7A] text-white'
                            : 'text-[#64708C] dark:text-[#94A3B8]'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-5 rounded-2xl bg-[#FAF9FC] dark:bg-[#0B0F23] border border-[#E7E1F2] dark:border-[#22294D]">
                  {fieldTab === 'vcard' && (
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                      <div className="font-mono text-xs space-y-1 text-[#3B4263] dark:text-[#CBD5E1]">
                        <div className="text-[#F43F7A] font-bold">BEGIN:VCARD · VERSION:3.0</div>
                        <div>FN:{activePersona.name}</div>
                        <div>ORG:{companyName}</div>
                        <div>TEL;TYPE=CELL:+90 532 000 00 00</div>
                      </div>
                      <div className="w-20 h-20 rounded-2xl bg-white border border-[#E7E1F2] flex items-center justify-center shrink-0">
                        <QrCode className="w-14 h-14 text-[#111633]" />
                      </div>
                    </div>
                  )}

                  {fieldTab === 'maps' && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      {[
                        { name: 'Google Maps', note: 'Genel Merkez Rotası', color: '#10B981' },
                        { name: 'Yandex Haritalar', note: 'Canlı Trafik & Yol Tarifi', color: '#EF4444' },
                        { name: 'Apple Maps', note: 'iPhone Tek Tık Rota', color: '#3B82F6' },
                      ].map((mapItem) => (
                        <div key={mapItem.name} className="p-3 rounded-xl bg-white dark:bg-[#11152B] border border-[#E7E1F2] dark:border-[#242C54] space-y-1">
                          <div className="flex items-center gap-1.5 text-xs font-extrabold">
                            <MapPin className="w-3.5 h-3.5" style={{ color: mapItem.color }} />
                            <span>{mapItem.name}</span>
                          </div>
                          <div className="text-[11px] text-[#64708C] dark:text-[#94A3B8]">{mapItem.note}</div>
                        </div>
                      ))}
                    </div>
                  )}

                  {fieldTab === 'market' && (
                    <div className="flex flex-wrap gap-2">
                      {['Trendyol Mağaza', 'Hepsiburada', 'Sahibinden Galeri', 'GetirÇarşı', 'Yemeksepeti', 'Bionluk', 'Armut'].map((brand) => (
                        <span
                          key={brand}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white dark:bg-[#11152B] border border-[#E7E1F2] dark:border-[#242C54] text-xs font-bold"
                        >
                          <ShoppingBag className="w-3.5 h-3.5 text-[#F43F7A]" />
                          {brand}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* 6 CORPORATE CARD TEMPLATES ATELIER */}
        <section id="templates" className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
          <Reveal className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div className="space-y-3 max-w-xl">
              <div className="text-[11px] font-extrabold tracking-[0.16em] uppercase text-[#F43F7A]">
                {t.templatesShowcase.eyebrow}
              </div>
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#111633] dark:text-white">
                {t.templatesShowcase.title}
              </h2>
            </div>
            <p className="text-sm sm:text-base text-[#64708C] dark:text-[#94A3B8] max-w-md">
              {t.templatesShowcase.subtitle}
            </p>
          </Reveal>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {t.templatesShowcase.styles.map((style) => {
              const meta = TEMPLATE_META[style.id] || TEMPLATE_META.wave;
              const active = templateId === style.id;
              return (
                <motion.div
                  key={style.id}
                  whileHover={{ y: -4 }}
                  transition={{ duration: 0.2 }}
                  className={`rounded-[24px] p-5 bg-white dark:bg-[#11152B] border-2 transition-colors flex flex-col justify-between gap-4 ${
                    active ? 'border-[#F43F7A] shadow-lg shadow-[#F43F7A]/10' : 'border-[#E7E1F2] dark:border-[#22294D]'
                  }`}
                >
                  <div>
                    <div
                      className="h-24 rounded-2xl mb-4 p-3 flex items-start justify-between relative overflow-hidden"
                      style={{ background: meta.previewBg }}
                    >
                      <span className="px-2.5 py-0.5 rounded-full bg-black/30 backdrop-blur text-white text-[10px] font-bold uppercase tracking-wider">
                        {style.badge}
                      </span>
                      {active && (
                        <span className="px-2.5 py-0.5 rounded-full bg-white text-[#F43F7A] text-[10px] font-extrabold shadow">
                          {t.templatesShowcase.activeTag}
                        </span>
                      )}
                      {style.id === 'wave' && (
                        <svg aria-hidden="true" className="absolute bottom-0 inset-x-0 w-full h-4 text-white dark:text-[#11152B]" viewBox="0 0 200 24" preserveAspectRatio="none">
                          <path d="M0,24 Q100,-6 200,24 Z" fill="currentColor" />
                        </svg>
                      )}
                    </div>
                    <h3 className="font-extrabold text-base text-[#111633] dark:text-white mb-1">{style.name}</h3>
                    <p className="text-xs text-[#64708C] dark:text-[#94A3B8] leading-relaxed">{style.desc}</p>
                  </div>

                  <a
                    href="#top"
                    onClick={() => setTemplateId(style.id)}
                    className={`inline-flex items-center justify-center gap-1.5 w-full py-2.5 rounded-xl text-xs font-bold transition-colors ${
                      active
                        ? 'bg-[#F43F7A] text-white'
                        : 'bg-[#F4F1FA] dark:bg-[#1B2142] text-[#111633] dark:text-white hover:bg-[#F43F7A] hover:text-white'
                    }`}
                  >
                    <span>{t.templatesShowcase.applyToHero}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </a>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* 3-STEP CORPORATE ONBOARDING WORKFLOW */}
        <section className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
          <Reveal className="text-center max-w-2xl mx-auto mb-12 space-y-3">
            <div className="text-[11px] font-extrabold tracking-[0.16em] uppercase text-[#7C3AED] dark:text-[#A78BFA]">
              {t.workflow.eyebrow}
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#111633] dark:text-white">
              {t.workflow.title}
            </h2>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {t.workflow.steps.map((step, i) => (
              <Reveal key={step.num} delay={i * 0.08}>
                <div className="h-full rounded-[28px] p-7 bg-white dark:bg-[#11152B] border border-[#E7E1F2] dark:border-[#22294D] space-y-4">
                  <div className="inline-flex items-center justify-center w-11 h-11 rounded-2xl bg-[#111633] dark:bg-[#F43F7A] text-white font-extrabold text-sm">
                    {step.num}
                  </div>
                  <h3 className="text-xl font-extrabold text-[#111633] dark:text-white">{step.title}</h3>
                  <p className="text-sm text-[#64708C] dark:text-[#94A3B8] leading-relaxed">{step.desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        {/* INTERACTIVE ROI SIMULATOR + COMPARISON TABLE */}
        <section id="roi" className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
          <Reveal className="text-center max-w-2xl mx-auto mb-12 space-y-3">
            <div className="text-[11px] font-extrabold tracking-[0.16em] uppercase text-[#7C3AED] dark:text-[#A78BFA]">
              {t.roi.eyebrow}
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#111633] dark:text-white">
              {t.roi.title}
            </h2>
            <p className="text-sm sm:text-base text-[#64708C] dark:text-[#94A3B8]">{t.roi.subtitle}</p>
          </Reveal>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Simulator Card */}
            <Reveal className="lg:col-span-5">
              <div className="h-full rounded-[28px] p-7 bg-[#111633] text-white flex flex-col justify-between gap-6">
                <div className="space-y-4">
                  <div className="text-xs font-extrabold uppercase tracking-wider text-[#FDA4AF]">{t.roi.calcTitle}</div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm font-bold">
                      <span className="text-white/80">{t.roi.employeesLabel}</span>
                      <span className="px-3 py-1 rounded-full bg-[#F43F7A] text-white font-extrabold">
                        {teamSize} {t.roi.employeesUnit}
                      </span>
                    </div>
                    <input
                      type="range"
                      min="5"
                      max="250"
                      step="5"
                      value={teamSize}
                      onChange={(e) => setTeamSize(Number(e.target.value))}
                      aria-label={t.roi.employeesLabel}
                      className="w-full accent-[#F43F7A] cursor-pointer"
                    />
                    <div className="flex justify-between text-[10px] text-white/50 font-mono">
                      <span>5</span>
                      <span>50</span>
                      <span>150</span>
                      <span>250</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 pt-2">
                    <div className="p-4 rounded-2xl bg-white/8 border border-white/10">
                      <div className="text-xs text-white/70">{t.roi.costPerCardLabel}</div>
                      <div className="text-3xl font-extrabold text-[#34D399] mt-1">{annualSavings}</div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="p-4 rounded-2xl bg-white/8 border border-white/10">
                        <div className="text-[11px] text-white/70">{t.roi.cardsSavedLabel}</div>
                        <div className="text-xl font-extrabold text-white mt-1">{cardsSaved}</div>
                      </div>
                      <div className="p-4 rounded-2xl bg-white/8 border border-white/10">
                        <div className="text-[11px] text-white/70">{t.roi.setupTimeLabel}</div>
                        <div className="text-xl font-extrabold text-[#FDA4AF] mt-1">{setupMinutes}</div>
                      </div>
                    </div>
                  </div>
                </div>

                <p className="text-[11px] text-white/55 leading-relaxed">{t.roi.calcNote}</p>
              </div>
            </Reveal>

            {/* Comparison Matrix */}
            <Reveal delay={0.08} className="lg:col-span-7">
              <div className="h-full rounded-[28px] bg-white dark:bg-[#11152B] border border-[#E7E1F2] dark:border-[#22294D] overflow-hidden shadow-sm">
                <div className="grid grid-cols-12 px-5 sm:px-6 py-4 bg-[#FAF9FC] dark:bg-[#0C1024] border-b border-[#E7E1F2] dark:border-[#22294D] text-[11px] font-extrabold uppercase tracking-wider">
                  <div className="col-span-4 text-[#64708C] dark:text-[#94A3B8]">—</div>
                  <div className="col-span-4 text-[#64708C] dark:text-[#94A3B8]">{t.roi.colPaper}</div>
                  <div className="col-span-4 text-[#F43F7A]">{t.roi.colKardly}</div>
                </div>
                {t.roi.rows.map((row, i) => (
                  <div
                    key={i}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-4 px-5 sm:px-6 py-4 border-b last:border-b-0 border-[#F0ECF8] dark:border-[#1B2244] items-center text-xs sm:text-sm"
                  >
                    <div className="sm:col-span-4 font-bold text-[#111633] dark:text-white">{row.label}</div>
                    <div className="sm:col-span-4 text-[#64708C] dark:text-[#94A3B8] flex items-start gap-2">
                      <X className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                      <span>{row.paper}</span>
                    </div>
                    <div className="sm:col-span-4 font-semibold text-[#111633] dark:text-white flex items-start gap-2">
                      <Check className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
                      <span>{row.kardly}</span>
                    </div>
                  </div>
                ))}
              </div>
            </Reveal>
          </div>
        </section>

        {/* SUBSCRIPTION PACKAGES & PRICING */}
        <section id="pricing" className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
          <Reveal className="text-center max-w-2xl mx-auto space-y-3 mb-10">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold tracking-[0.16em] uppercase text-[#F43F7A]">
              <CreditCard className="w-3.5 h-3.5" />
              <span>{t.pricing.eyebrow}</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#111633] dark:text-white">
              {t.pricing.title}
            </h2>
            <p className="text-sm sm:text-base text-[#475070] dark:text-[#94A3B8]">
              {t.pricing.subtitle}
            </p>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-2 max-w-4xl mx-auto gap-6 items-stretch">
            {plans.map((plan) => {
              const name = plan[`name_${lang}`] || plan.name_tr;
              const badge = plan[`badge_${lang}`] || plan.badge_tr;
              const desc = plan[`description_${lang}`] || plan.description_tr;
              const features = plan[`features_${lang}`] || plan.features_tr || [];
              const price = billingCycle === 'yearly' ? plan.price_yearly : plan.price_monthly;
              const popular = Boolean(plan.is_popular);

              return (
                <div
                  key={plan.plan_key}
                  className={`relative rounded-[28px] p-7 flex flex-col justify-between transition-all ${
                    popular
                      ? 'bg-[#111633] text-white shadow-2xl shadow-[#111633]/20 ring-2 ring-[#F43F7A]'
                      : 'bg-white dark:bg-[#11152B] text-[#111633] dark:text-white border border-[#E7E1F2] dark:border-[#22294D] shadow-sm'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-4">
                      <span className="text-lg font-extrabold">{name}</span>
                      {badge && (
                        <span
                          className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold ${
                            popular
                              ? 'bg-[#F43F7A] text-white'
                              : 'bg-[#F4F1FA] dark:bg-[#1C2245] text-[#475070] dark:text-[#CBD5E1]'
                          }`}
                        >
                          {badge}
                        </span>
                      )}
                    </div>

                    <p className={`text-xs leading-relaxed mb-5 ${popular ? 'text-white/75' : 'text-[#64708C] dark:text-[#94A3B8]'}`}>
                      {desc}
                    </p>

                    <div className="flex items-baseline gap-1.5 mb-5">
                      <span className="text-4xl font-black tracking-tight">
                        {Number(price) === 0 ? t.pricing.free : `₺${Number(price).toLocaleString('tr-TR')}`}
                      </span>
                      {Number(price) > 0 && (
                        <span className={`text-xs font-semibold ${popular ? 'text-white/65' : 'text-[#64708C]'}`}>
                          {billingCycle === 'yearly' ? t.pricing.perYear : t.pricing.perMonth}
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2 mb-6">
                      <div className={`px-3 py-2 rounded-xl text-xs font-bold ${popular ? 'bg-white/10' : 'bg-[#FAF9FC] dark:bg-[#0B0F23] border border-[#E7E1F2] dark:border-[#22294D]'}`}>
                        <span className="opacity-75 block text-[10px] uppercase">{t.pricing.cardsLimit}</span>
                        <span>{plan.max_cards >= 9999 ? t.pricing.unlimited : plan.max_cards}</span>
                      </div>
                      <div className={`px-3 py-2 rounded-xl text-xs font-bold ${popular ? 'bg-white/10' : 'bg-[#FAF9FC] dark:bg-[#0B0F23] border border-[#E7E1F2] dark:border-[#22294D]'}`}>
                        <span className="opacity-75 block text-[10px] uppercase">{t.pricing.branchesLimit}</span>
                        <span>{plan.max_branches >= 999 ? t.pricing.unlimited : plan.max_branches}</span>
                      </div>
                    </div>

                    <ul className="space-y-2.5 text-xs mb-7">
                      {features.map((feat, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <Check className={`w-4 h-4 shrink-0 mt-0.5 ${popular ? 'text-[#FDA4AF]' : 'text-[#10B981]'}`} />
                          <span className={popular ? 'text-white/90' : 'text-[#475070] dark:text-[#CBD5E1]'}>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      if (Number(price) === 0 && isAuthenticated) {
                        onDashboard();
                      } else if (onSelectPlan) {
                        onSelectPlan(plan.plan_key, billingCycle);
                      } else if (isAuthenticated) {
                        onDashboard();
                      } else {
                        onRegister();
                      }
                    }}
                    className={`w-full py-3.5 px-5 rounded-full font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-all ${
                      popular
                        ? 'bg-[#F43F7A] hover:bg-[#E11D62] text-white shadow-lg shadow-[#F43F7A]/30'
                        : 'bg-[#111633] dark:bg-[#1C2245] hover:bg-[#F43F7A] text-white'
                    }`}
                  >
                    <span>
                      {Number(price) === 0
                        ? (isAuthenticated ? t.nav.dashboard : t.pricing.ctaFree)
                        : (isAuthenticated ? t.pricing.ctaUpgrade : t.pricing.ctaSelect)}
                    </span>
                    <ArrowUpRight className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* CORPORATE FAQ ACCORDION */}
        <section id="faq" className="relative z-10 max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
          <Reveal className="text-center mb-12 space-y-3">
            <div className="text-[11px] font-extrabold tracking-[0.16em] uppercase text-[#F59E0B]">{t.faq.eyebrow}</div>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#111633] dark:text-white">{t.faq.title}</h2>
          </Reveal>

          <div className="space-y-3">
            {t.faq.items.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={idx}
                  className="rounded-2xl bg-white dark:bg-[#11152B] border border-[#E7E1F2] dark:border-[#22294D] overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="w-full px-6 py-5 flex items-center justify-between gap-4 text-left font-bold text-sm sm:text-base text-[#111633] dark:text-white"
                  >
                    <span>{item.q}</span>
                    <ChevronDown className={`w-5 h-5 text-[#64708C] shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180 text-[#F43F7A]' : ''}`} />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                      >
                        <div className="px-6 pb-5 text-sm text-[#475070] dark:text-[#94A3B8] leading-relaxed">
                          {item.a}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </section>

        {/* HIGH-CONTRAST CORPORATE CTA */}
        <section className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">
          <Reveal>
            <div className="rounded-[28px] sm:rounded-[32px] p-6 sm:p-14 bg-[#111633] text-white relative overflow-hidden">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-24 -top-24 w-96 h-96 rounded-full opacity-35 blur-3xl"
                style={{ background: 'radial-gradient(circle, #F43F7A, transparent 70%)' }}
              />
              <div className="relative z-10 max-w-2xl space-y-4 sm:space-y-5">
                <div className="inline-flex items-center gap-2 text-[11px] sm:text-xs font-extrabold tracking-[0.16em] uppercase text-[#FDA4AF]">
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span>{t.cta.eyebrow}</span>
                </div>
                <h2 className="text-[1.75rem] sm:text-5xl font-extrabold tracking-tight leading-[1.1]">{t.cta.title}</h2>
                <p className="text-sm sm:text-lg text-white/75 leading-relaxed">{t.cta.subtitle}</p>
                <div className="pt-2 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3.5">
                  {isAuthenticated ? (
                    <MagneticButton
                      onClick={onDashboard}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 sm:px-7 py-3 sm:py-4 rounded-full bg-[#F43F7A] text-white font-bold text-[13px] sm:text-base whitespace-nowrap hover:bg-[#E11D62] transition-colors"
                    >
                      <span>{t.cta.btnDashboard}</span>
                      <ArrowUpRight className="w-4 h-4 shrink-0" />
                    </MagneticButton>
                  ) : (
                    <>
                      <MagneticButton
                        onClick={onRegister}
                        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 sm:px-7 py-3 sm:py-4 rounded-full bg-[#F43F7A] text-white font-bold text-[13px] sm:text-base whitespace-nowrap hover:bg-[#E11D62] transition-colors shadow-lg shadow-[#F43F7A]/25"
                      >
                        <span>{t.cta.btnRegister}</span>
                        <ArrowUpRight className="w-4 h-4 shrink-0" />
                      </MagneticButton>
                      <button
                        type="button"
                        onClick={onLogin}
                        className="w-full sm:w-auto inline-flex items-center justify-center px-5 sm:px-7 py-3 sm:py-4 rounded-full bg-white/10 hover:bg-white/20 text-white font-bold text-[13px] sm:text-base whitespace-nowrap border border-white/15 transition-colors"
                      >
                        {t.cta.btnLogin}
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          </Reveal>
        </section>

        {/* ARCHITECTURAL FOOTER */}
        <footer className="relative z-10 border-t border-[#E7E1F2] dark:border-[#22294D] bg-white/80 dark:bg-[#090C1C]/80 backdrop-blur">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
            <div className="md:col-span-5 space-y-3">
              <img src="/graphics/Kardly_Logo.svg" alt="Kardly.site" className="h-9 w-auto dark:hidden" />
              <img src="/graphics/Kardly_Logo_DarkBg.svg" alt="Kardly.site" className="h-9 w-auto hidden dark:block" />
              <p className="text-sm text-[#64708C] dark:text-[#94A3B8] max-w-xs">{t.footer.tagline}</p>
            </div>
            <div className="md:col-span-3 space-y-2.5 text-sm">
              <div className="font-extrabold text-[#111633] dark:text-white">{t.footer.product}</div>
              <div className="flex flex-col gap-2 text-[#64708C] dark:text-[#94A3B8]">
                <button type="button" onClick={onHowItWorks} className="text-left hover:text-[#F43F7A] font-semibold text-[#F43F7A]">
                  {t.nav.howItWorks}
                </button>
                <a href="#solutions" className="hover:text-[#F43F7A]">{t.nav.solutions}</a>
                <a href="#governance" className="hover:text-[#F43F7A]">{t.nav.governance}</a>
                <a href="#templates" className="hover:text-[#F43F7A]">{t.nav.templates}</a>
                <a href="#roi" className="hover:text-[#F43F7A]">{t.nav.roi}</a>
                <a href="#faq" className="hover:text-[#F43F7A]">{t.nav.faq}</a>
              </div>
            </div>
            <div className="md:col-span-4 flex flex-col md:items-end justify-between gap-4">
              {!isAuthenticated && (
                <div className="flex items-center gap-3 text-sm font-bold">
                  <button type="button" onClick={onLogin} className="text-[#475070] dark:text-[#CBD5E1] hover:text-[#F43F7A]">
                    {t.footer.login}
                  </button>
                  <button type="button" onClick={onRegister} className="px-4 py-2 rounded-full bg-[#111633] dark:bg-[#F43F7A] text-white text-xs">
                    {t.footer.register}
                  </button>
                </div>
              )}
              <LanguageSwitcher lang={lang} onChangeLang={onChangeLang} />
              <p className="text-xs text-[#64708C] dark:text-[#94A3B8]">
                © {new Date().getFullYear()} Kardly.site — {t.footer.rights}
              </p>
            </div>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}
