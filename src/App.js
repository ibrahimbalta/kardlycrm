import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Routes, Route, useNavigate, useLocation, useParams } from 'react-router-dom';
import DOMPurify from 'dompurify';
import PhoneInput from 'react-phone-number-input';
import 'react-phone-number-input/style.css';
import flags from 'country-flag-icons/react/3x2';
import {
  Camera, Upload, Save, Share2, Phone, Mail, Globe,
  Edit3, Eye,
  X, Check, User, MapPin, Briefcase, Lock, LogIn, AlertCircle,
  Plus, Trash2, ArrowLeft, Users, ExternalLink, RefreshCw,
  Download, FileText, Calendar, Video, Music, ShoppingCart,
  Link as LinkIcon, Youtube, Facebook, MessageCircle, Sun, Moon,
  ChevronUp, ChevronDown, GripVertical, Settings, Copy,
  BarChart3, Building2, QrCode, Sparkles, ShieldAlert, ShieldCheck, CreditCard, LayoutGrid,
  Rocket, ArrowUpRight
} from 'lucide-react';
import { siX, siInstagram, siGithub, siMatrix } from 'simple-icons';
import { resolveSmartLinkVisual, getSymmetricalActionGrid, getSocialRowGridClass } from './utils/linkVisuals';
import { DndContext, PointerSensor, closestCenter, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { arrayMove } from '@dnd-kit/sortable';
import LandingPage, { LanguageSwitcher } from './components/LandingPage';
import HowItWorksPage from './components/HowItWorksPage';
import { TurkeyBusinessCardBlocks, TurkeyBusinessEditor, LOCAL_PLATFORMS, mergeCardBusinessData } from './components/TurkeyBusinessModules';
import { CardStyleSelector, RichCardLayout } from './components/CardTemplates';
import { LeadCaptureModal, SuspendedCardView, QuickStatusModal, AdminEnterpriseHub, TeamDirectoryView, CardScannerLeadModal, CreateCardWizardModal, CardAssignModal, OrgBackupCard, downloadAuthorizedBackup } from './components/EnterpriseModules';
import { SubscriptionSettingsSection } from './components/SubscriptionModals';
import { SuperAdminPanel } from './components/SuperAdminPanel';
import MobilePwaInstallModal from './components/MobilePwaInstallModal';
import { TRANSLATIONS, getStoredLang, setStoredLang, hasManualLangChoice, LangContext, useLang } from './i18n';

const API_ENDPOINT = '/api';
const APP_VERSION = require('../package.json').version;
const BRAND_NAME = 'Kardly.site';

// Try to read branch info from active-branch.json (generated at build time)
let GIT_BRANCH = null;
try {
  const branchInfo = require('./active-branch.json');
  GIT_BRANCH = branchInfo.branch;
} catch (e) {
  GIT_BRANCH = null;
}
const kardlyTheme = require('./theme/kardly');
const indigoTheme = require('./theme/indigo');
const sunsetTheme = require('./theme/sunset');
const emeraldTheme = require('./theme/emerald');
const obsidianTheme = require('./theme/obsidian');
const minimalTheme = require('./theme/minimal');
const THEME_FILES = {
  kardly: kardlyTheme,
  indigo: indigoTheme,
  sunset: sunsetTheme,
  emerald: emeraldTheme,
  obsidian: obsidianTheme,
  minimal: minimalTheme,
  vizitim: kardlyTheme,
  swiish: kardlyTheme,
};

const LINKEDIN_ICON_PATH = 'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z';

function BrandIcon({ path, className, ...props }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <path d={path} />
    </svg>
  );
}

const LinkedinIcon = (props) => <BrandIcon path={LINKEDIN_ICON_PATH} {...props} />;
const TwitterIcon = (props) => <BrandIcon path={siX.path} {...props} />;
const InstagramIcon = (props) => <BrandIcon path={siInstagram.path} {...props} />;
const GithubIcon = (props) => <BrandIcon path={siGithub.path} {...props} />;
const MatrixIcon = (props) => <BrandIcon path={siMatrix.path} {...props} />;

const THEME_PRESETS = {
  kardly: [
    { name: "rose", gradient: "from-rose-500 to-pink-600", button: "bg-rose-500 hover:bg-rose-600", link: "text-rose-600 bg-rose-50 border-rose-100 hover:bg-rose-100", text: "text-rose-600" },
    { name: "indigo", gradient: "from-indigo-600 to-violet-600", button: "bg-indigo-600 hover:bg-indigo-700", link: "text-indigo-600 bg-indigo-50 border-indigo-100 hover:bg-indigo-100", text: "text-indigo-600" },
    { name: "amber", gradient: "from-amber-500 to-orange-500", button: "bg-amber-500 hover:bg-amber-600", link: "text-amber-700 bg-amber-50 border-amber-100 hover:bg-amber-100", text: "text-amber-600" },
    { name: "slate", gradient: "from-slate-800 to-indigo-950", button: "bg-slate-900 hover:bg-slate-800", link: "text-slate-700 bg-slate-100 border-slate-200 hover:bg-slate-200", text: "text-slate-800" },
    { name: "rose", gradient: "from-teal-500 to-cyan-600", button: "bg-teal-600 hover:bg-teal-700", link: "text-teal-700 bg-teal-50 border-teal-100 hover:bg-teal-100", text: "text-teal-600" }
  ],
  indigo: [
    { name: "indigo", gradient: "from-indigo-600 to-violet-600", button: "bg-indigo-600 hover:bg-indigo-700", link: "text-indigo-600 bg-indigo-50 border-indigo-100 hover:bg-indigo-100", text: "text-indigo-600" },
    { name: "blue", gradient: "from-blue-600 to-cyan-500", button: "bg-blue-600 hover:bg-blue-700", link: "text-blue-600 bg-blue-50 border-blue-100 hover:bg-blue-100", text: "text-blue-600" },
    { name: "purple", gradient: "from-purple-600 to-fuchsia-600", button: "bg-purple-600 hover:bg-purple-700", link: "text-purple-600 bg-purple-50 border-purple-100 hover:bg-purple-100", text: "text-purple-600" },
    { name: "slate", gradient: "from-slate-800 to-slate-950", button: "bg-slate-800 hover:bg-slate-900", link: "text-slate-700 bg-slate-100 border-slate-200 hover:bg-slate-200", text: "text-slate-800" }
  ],
  sunset: [
    { name: "amber", gradient: "from-amber-500 to-orange-600", button: "bg-amber-600 hover:bg-amber-700", link: "text-amber-700 bg-amber-50 border-amber-100 hover:bg-amber-100", text: "text-amber-700" },
    { name: "rose", gradient: "from-rose-600 to-orange-500", button: "bg-rose-600 hover:bg-rose-700", link: "text-rose-700 bg-rose-50 border-rose-100 hover:bg-rose-100", text: "text-rose-700" },
    { name: "slate", gradient: "from-stone-800 to-stone-950", button: "bg-stone-800 hover:bg-stone-900", link: "text-stone-700 bg-stone-100 border-stone-200 hover:bg-stone-200", text: "text-stone-800" }
  ],
  emerald: [
    { name: "emerald", gradient: "from-emerald-600 to-teal-500", button: "bg-emerald-600 hover:bg-emerald-700", link: "text-emerald-700 bg-emerald-50 border-emerald-100 hover:bg-emerald-100", text: "text-emerald-600" },
    { name: "teal", gradient: "from-teal-600 to-cyan-600", button: "bg-teal-600 hover:bg-teal-700", link: "text-teal-700 bg-teal-50 border-teal-100 hover:bg-teal-100", text: "text-teal-600" },
    { name: "slate", gradient: "from-slate-800 to-emerald-950", button: "bg-slate-800 hover:bg-slate-900", link: "text-slate-700 bg-slate-100 border-slate-200 hover:bg-slate-200", text: "text-slate-800" }
  ],
  obsidian: [
    { name: "amber", gradient: "from-amber-600 to-yellow-500", button: "bg-amber-600 hover:bg-amber-700", link: "text-amber-700 bg-amber-50 border-amber-100 hover:bg-amber-100", text: "text-amber-600" },
    { name: "slate", gradient: "from-slate-900 to-zinc-800", button: "bg-slate-900 hover:bg-slate-800", link: "text-slate-700 bg-slate-100 border-slate-200 hover:bg-slate-200", text: "text-slate-800" },
    { name: "indigo", gradient: "from-indigo-700 to-slate-900", button: "bg-indigo-700 hover:bg-indigo-800", link: "text-indigo-600 bg-indigo-50 border-indigo-100 hover:bg-indigo-100", text: "text-indigo-600" }
  ],
  minimal: [
    { name: "mono-dark", gradient: "from-neutral-900 to-neutral-700", button: "bg-neutral-900 hover:bg-neutral-800", link: "text-neutral-900 bg-neutral-100 border-neutral-200 hover:bg-neutral-200", text: "text-neutral-900" },
    { name: "mono-mid", gradient: "from-neutral-700 to-neutral-500", button: "bg-neutral-700 hover:bg-neutral-600", link: "text-neutral-700 bg-neutral-50 border-neutral-200 hover:bg-neutral-100", text: "text-neutral-700" },
    { name: "mono-light", gradient: "from-neutral-300 to-neutral-200", button: "bg-neutral-200 hover:bg-neutral-300 text-neutral-900", link: "text-neutral-700 bg-white border-neutral-200 hover:bg-neutral-100", text: "text-neutral-700" }
  ]
};

// Define applyThemeCssVars outside component to ensure it's always available
// This function sets all CSS custom properties from the selected theme file
const applyThemeCssVars = (variant) => {
  const root = document.documentElement;
  const theme = THEME_FILES[variant] || kardlyTheme;
  const colors = theme.colors || {};
  
  // Helper to convert camelCase to kebab-case
  const toKebabCase = (str) => str.replace(/([A-Z])/g, (match) => '-' + match).toLowerCase();
  
  // Set all color CSS variables from theme
  Object.keys(colors).forEach((colorKey) => {
    const colorValue = colors[colorKey];
    if (colorValue && typeof colorValue === 'object' && colorValue.light !== undefined) {
      const cssVarName = `--color-${toKebabCase(colorKey)}`;
      root.style.setProperty(`${cssVarName}-light`, colorValue.light);
      root.style.setProperty(`${cssVarName}-dark`, colorValue.dark);
    }
  });
  
  // Set texture variables
  const textures = theme.textures?.main || {};
  root.style.setProperty('--texture-main-light', textures.light ? `url(${textures.light})` : 'none');
  root.style.setProperty('--texture-main-dark', textures.dark ? `url(${textures.dark})` : 'none');
  root.style.setProperty('--texture-main-size', textures.size || '540px 540px');
  root.style.setProperty('--texture-main-blend-light', textures.blendLight || 'multiply');
  root.style.setProperty('--texture-main-blend-dark', textures.blendDark || 'overlay');
  root.style.setProperty('--texture-main-opacity-light', textures.opacityLight ?? 0.08);
  root.style.setProperty('--texture-main-opacity-dark', textures.opacityDark ?? 0.1);
};

// --- QR PAYLOAD STORAGE KEYS ---
const QR_STORAGE_KEY = 'kardly:lastQrPayload';

// Copies text to the clipboard, falling back to a hidden textarea where the Clipboard API is unavailable
const copyTextToClipboard = async (text) => {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  try {
    document.execCommand('copy');
  } finally {
    document.body.removeChild(textarea);
  }
};

// Build a vCard string for QR code encoding (simplified for reliable scanning)
// When scanned, this will add the contact directly to the phone
const buildQrPayload = (qrUrlOrShortCode, data) => {
  const { personal = {}, contact = {} } = data || {};

  const safe = (v, maxLen = 120) => sanitizeText(v || '').substring(0, maxLen);
  
  const firstName = safe(personal.firstName || '', 40);
  const lastName = safe(personal.lastName || '', 40);
  const fullName = `${firstName} ${lastName}`.trim();
  const company = safe(personal.company || '', 80);
  const email = safe(contact.email || '', 120);
  const phone = safe(contact.phone || '', 50);

  // Use readable corporate/card URL when available, falling back to shortCode
  const rawRef = String(qrUrlOrShortCode || '').trim();
  const cardUrl = rawRef.startsWith('http')
    ? rawRef
    : (typeof window !== 'undefined' && rawRef ? `${window.location.origin}/${rawRef}` : '');

  // Build vCard 3.0 format (minimal for QR scanning reliability)
  let vcard = 'BEGIN:VCARD\nVERSION:3.0\n';
  
  if (fullName) {
    vcard += `FN:${fullName}\n`;
    vcard += `N:${lastName};${firstName};;;\n`;
  }
  
  if (company) {
    vcard += `ORG:${company}\n`;
  }
  
  if (email) {
    vcard += `EMAIL;TYPE=WORK:${email}\n`;
  }
  
  if (phone) {
    vcard += `TEL;TYPE=CELL:${phone}\n`;
  }
  
  if (cardUrl) {
    vcard += `URL:${cardUrl}\n`;
  }
  
  vcard += 'END:VCARD';

  return vcard;
};

const saveQrPayloadToStorage = (payload) => {
  try {
    if (!payload) return;
    const record = {
      payload,
      savedAt: new Date().toISOString()
    };
    localStorage.setItem(QR_STORAGE_KEY, JSON.stringify(record));
  } catch (e) {
    console.warn('Failed to save QR payload', e);
  }
};

const loadQrPayloadFromStorage = () => {
  try {
    const raw = localStorage.getItem(QR_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.payload || null;
  } catch (e) {
    console.warn('Failed to load QR payload', e);
    return null;
  }
};

// Helper function to sanitize text content
const sanitizeText = (text) => {
  if (!text) return '';
  return DOMPurify.sanitize(text, { ALLOWED_TAGS: [] });
};

// Helper function to sanitize HTML content (for bio)
const sanitizeHTML = (html) => {
  if (!html) return '';
  return DOMPurify.sanitize(html, { 
    ALLOWED_TAGS: ['p', 'br', 'strong', 'em', 'u'],
    ALLOWED_ATTR: []
  });
};

// --- ICONS MAPPING ---
const ICON_MAP = {
  link: LinkIcon,
  globe: Globe,
  map: MapPin,
  briefcase: Briefcase,
  shop: ShoppingCart,
  whatsapp: MessageCircle,
  mail: Mail,
  phone: Phone,
  calendar: Calendar,
  file: FileText,
  download: Download,
  video: Video,
  music: Music,
  youtube: Youtube,
  facebook: Facebook,
  share: Share2
};

function LinkGlyph({ link, className = "w-4 h-4" }) {
  const [failedIconUrl, setFailedIconUrl] = useState(null);
  if (link.iconUrl && link.iconUrl !== failedIconUrl) {
    return (
      <img
        src={link.iconUrl}
        alt=""
        loading="lazy"
        decoding="async"
        onError={() => setFailedIconUrl(link.iconUrl)}
        className={`${className} object-contain`}
      />
    );
  }
  const Icon = ICON_MAP[link.icon] || LinkIcon;
  return <Icon className={className} />;
}

// --- DATA TEMPLATE ---
const getDefaultTemplate = (settings) => ({
  personal: {
    firstName: "Yeni",
    lastName: "Kullanıcı",
    title: "Unvan",
    company: settings?.default_organisation || "Kurumum",
    bio: "Dijital kartvizitime hoş geldiniz.",
    location: "İstanbul, Türkiye"
  },
  contact: {
    email: "",
    phone: "",
    website: "",
  },
  social: { linkedin: "", twitter: "", instagram: "", github: "", matrix: "" },
  theme: { color: "rose", style: settings?.default_card_style || "wave" },
  images: { avatar: null, banner: null },
  links: [],
  privacy: {
    requireInteraction: true,
    clientSideObfuscation: false,
    blockRobots: false
  },
  sendDetails: {
    enabled: true,
    whatsapp: true,
    email: true,
    call: true
  },
  navigation: {
    enabled: false,
    label: "",
    address: "",
    googleMapsUrl: "",
    lat: "",
    lng: ""
  },
  localPlatforms: {
    trendyol: "",
    hepsiburada: "",
    sahibinden: "",
    getircarsi: "",
    yemeksepeti: "",
    bionluk: "",
    armut: ""
  }
});

// --- STYLES ---
// Helper functions to get color classes from settings
const getThemeGradient = (colorName, settings) => {
  if (!settings?.theme_colors) return "linear-gradient(135deg, #4f46e5, #7c3aed)";
  const color = settings.theme_colors.find(c => c.name === colorName);
  return color?.gradientStyle || "linear-gradient(135deg, #4f46e5, #7c3aed)";
};

const getButtonColor = (colorName, settings) => {
  if (!settings?.theme_colors) return "#4f46e5";
  const color = settings.theme_colors.find(c => c.name === colorName);
  return color?.buttonStyle || "#4f46e5";
};

const getLinkColor = (colorName, settings) => {
  if (!settings?.theme_colors) return "#4f46e5";
  const color = settings.theme_colors.find(c => c.name === colorName);
  return color?.linkStyle || "#4f46e5";
};

const getTextColor = (colorName, settings) => {
  if (!settings?.theme_colors) return "#4f46e5";
  const color = settings.theme_colors.find(c => c.name === colorName);
  return color?.textStyle || "#4f46e5";
};

// --- COLOR GENERATION UTILITIES ---
const TAILWIND_COLORS = ['indigo', 'blue', 'rose', 'emerald', 'slate', 'purple', 'cyan', 'teal', 'orange', 'pink', 'violet', 'fuchsia', 'amber', 'lime', 'green', 'yellow', 'red'];

const COMPLEMENTARY_MAP = {
  indigo: 'purple',
  blue: 'cyan',
  rose: 'orange',
  emerald: 'teal',
  slate: 'slate',
  purple: 'indigo',
  cyan: 'blue',
  teal: 'emerald',
  orange: 'rose',
  pink: 'fuchsia',
  violet: 'purple',
  fuchsia: 'pink',
  amber: 'orange',
  lime: 'green',
  green: 'emerald',
  yellow: 'amber',
  red: 'rose'
};

const getComplementaryColor = (baseColor) => {
  return COMPLEMENTARY_MAP[baseColor] || 'purple';
};

const getTailwindShades = () => {
  return [400, 500, 600, 700, 800];
};

// Tailwind color to hex mapping (for common shades)
const TAILWIND_TO_HEX = {
  indigo: { 400: '#818cf8', 500: '#6366f1', 600: '#4f46e5', 700: '#4338ca', 800: '#3730a3' },
  blue: { 400: '#60a5fa', 500: '#3b82f6', 600: '#2563eb', 700: '#1d4ed8', 800: '#1e40af' },
  rose: { 400: '#fb7185', 500: '#f43f5e', 600: '#e11d48', 700: '#be123c', 800: '#9f1239' },
  emerald: { 400: '#34d399', 500: '#10b981', 600: '#059669', 700: '#047857', 800: '#065f46' },
  slate: { 400: '#94a3b8', 500: '#64748b', 600: '#475569', 700: '#334155', 800: '#1e293b' },
  purple: { 400: '#a78bfa', 500: '#8b5cf6', 600: '#7c3aed', 700: '#6d28d9', 800: '#5b21b6' },
  cyan: { 400: '#22d3ee', 500: '#06b6d4', 600: '#0891b2', 700: '#0e7490', 800: '#155e75' },
  teal: { 400: '#2dd4bf', 500: '#14b8a6', 600: '#0d9488', 700: '#0f766e', 800: '#115e59' },
  orange: { 400: '#fb923c', 500: '#f97316', 600: '#ea580c', 700: '#c2410c', 800: '#9a3412' },
  pink: { 400: '#f472b6', 500: '#ec4899', 600: '#db2777', 700: '#be185d', 800: '#9f1239' },
  violet: { 400: '#a78bfa', 500: '#8b5cf6', 600: '#7c3aed', 700: '#6d28d9', 800: '#5b21b6' },
  fuchsia: { 400: '#f0abfc', 500: '#d946ef', 600: '#c026d3', 700: '#a21caf', 800: '#86198f' },
  amber: { 400: '#fbbf24', 500: '#f59e0b', 600: '#d97706', 700: '#b45309', 800: '#92400e' },
  lime: { 400: '#a3e635', 500: '#84cc16', 600: '#65a30d', 700: '#4d7c0f', 800: '#365314' },
  green: { 400: '#4ade80', 500: '#22c55e', 600: '#16a34a', 700: '#15803d', 800: '#166534' },
  yellow: { 400: '#facc15', 500: '#eab308', 600: '#ca8a04', 700: '#a16207', 800: '#854d0e' },
  red: { 400: '#f87171', 500: '#ef4444', 600: '#dc2626', 700: '#b91c1c', 800: '#991b1b' }
};

const getTailwindColorHex = (colorName, shade = 600) => {
  return TAILWIND_TO_HEX[colorName]?.[shade] || '#4f46e5';
};

// Utility to darken a hex color
const darkenHex = (hex, percent) => {
  // Remove # if present
  hex = hex.replace('#', '');
  
  // Convert to RGB
  const r = parseInt(hex.substring(0, 2), 16);
  const g = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);
  
  // Darken by percent
  const factor = 1 - (percent / 100);
  const newR = Math.max(0, Math.floor(r * factor));
  const newG = Math.max(0, Math.floor(g * factor));
  const newB = Math.max(0, Math.floor(b * factor));
  
  // Convert back to hex
  const toHex = (n) => {
    const hex = n.toString(16);
    return hex.length === 1 ? '0' + hex : hex;
  };
  
  return `#${toHex(newR)}${toHex(newG)}${toHex(newB)}`;
};


// Extract base color from existing gradient class (for migration)
const extractBaseColorFromGradient = (gradient) => {
  if (!gradient) return null;
  const match = gradient.match(/from-(\w+)-(\d+)/);
  if (match) {
    return { baseColor: match[1], shade: parseInt(match[2]) };
  }
  return null;
};

// Modal Component
function Modal({ isOpen, onClose, type = 'info', title, message, onConfirm, confirmText = 'Tamam', cancelText = 'İptal', inputLabel, inputPlaceholder, inputValue, onInputChange, urlPreviewPrefix = '' }) {
  if (!isOpen) return null;

  const typeStyles = {
    info: { icon: AlertCircle, iconColor: 'text-info-text dark:text-info-text-dark', bgColor: 'bg-info-bg dark:bg-info-bg-dark', borderColor: 'border-info-border dark:border-info-border-dark' },
    success: { icon: Check, iconColor: 'text-success-text dark:text-success-text-dark', bgColor: 'bg-success-bg dark:bg-success-bg-dark', borderColor: 'border-success-border dark:border-success-border-dark' },
    error: { icon: AlertCircle, iconColor: 'text-error-text dark:text-error-text-dark', bgColor: 'bg-error-bg dark:bg-error-bg-dark', borderColor: 'border-error-border dark:border-error-border-dark' },
    confirm: { icon: AlertCircle, iconColor: 'text-text-muted dark:text-text-muted-dark', bgColor: 'bg-surface dark:bg-surface-dark', borderColor: 'border-border dark:border-border-dark' }
  };

  const style = typeStyles[type] || typeStyles.info;
  const Icon = style.icon;
  const hasInput = inputLabel || inputPlaceholder;

  const handleConfirm = () => {
    if (onConfirm) {
      onConfirm();
    }
    // onClose will handle calling the onClose callback
    onClose();
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && hasInput) {
      handleConfirm();
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 dark:bg-black/80 backdrop-blur-sm z-[100] flex items-center justify-center p-4" onClick={onClose}>
      <div 
        className="bg-card dark:bg-card-dark rounded-card shadow-2xl max-w-sm w-full p-6 animate-in fade-in duration-200" 
        onClick={(e) => e.stopPropagation()}
      >
        <div className={`w-12 h-12 rounded-full ${style.bgColor} flex items-center justify-center mx-auto mb-4`}>
          <Icon className={`w-6 h-6 ${style.iconColor}`} />
        </div>
        {title && <h3 className="text-xl font-bold text-text-primary dark:text-text-primary-dark text-center mb-2">{title}</h3>}
        {message && <p className="text-text-secondary dark:text-text-secondary-dark text-center mb-6">{message}</p>}
        {hasInput && (
          <div className="mb-6">
            {inputLabel && <label className="block text-sm font-medium text-text-primary dark:text-text-secondary-dark mb-2">{inputLabel}</label>}
            <input
              type="text"
              value={inputValue || ''}
              onChange={(e) => onInputChange && onInputChange(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder={inputPlaceholder}
              className="w-full px-4 py-2.5 rounded-input border border-border dark:border-border-dark bg-input-bg dark:bg-input-bg-dark text-text-primary dark:text-text-primary-dark focus:outline-none focus:ring-2 focus:ring-2 focus:ring-focus-ring dark:focus:ring-focus-ring-dark focus:border-action dark:focus:border-action-dark"
              autoFocus
            />
            {urlPreviewPrefix && (
              <div className="mt-2 px-3 py-2 rounded-xl bg-surface dark:bg-surface-dark border border-border/70 dark:border-white/10 text-[11px] font-mono text-text-secondary dark:text-slate-300 break-all">
                <span className="font-sans font-bold text-text-muted block text-[10px] uppercase tracking-wider mb-0.5">
                  Oluşacak Kartvizit Linki
                </span>
                {urlPreviewPrefix}
                <span className="text-action font-bold">
                  {(inputValue || inputPlaceholder || '').toLowerCase().trim().replace(/[^a-z0-9-]/g, '') || 'ahmet-yilmaz'}
                </span>
              </div>
            )}
          </div>
        )}
        <div className="flex gap-3">
          {(type === 'confirm' || hasInput) && (
            <button
              onClick={onClose}
              className="flex-1 px-4 py-2.5 rounded-full font-medium text-text-secondary dark:text-text-secondary-dark bg-surface dark:bg-surface-dark hover:bg-surface dark:hover:bg-surface-dark transition-colors"
            >
              {cancelText}
            </button>
          )}
          <button
            onClick={handleConfirm}
            className={`flex-1 px-4 py-2.5 rounded-full font-bold text-white transition-colors ${
              type === 'error' ? 'bg-error dark:bg-error-dark hover:bg-error-hover dark:hover:bg-error-hover-dark' :
              type === 'success' ? 'bg-success dark:bg-success-dark hover:bg-success-hover dark:hover:bg-success-hover-dark' :
              type === 'confirm' ? 'bg-confirm dark:bg-confirm-dark hover:bg-confirm-hover dark:hover:bg-confirm-hover-dark text-confirm-text dark:text-confirm-text-dark' :
              'bg-info dark:bg-info-dark hover:bg-info-hover dark:hover:bg-info-hover-dark'
            }`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}

function VersionBadge() {
  return (
    <div className="hidden sm:block fixed bottom-4 left-4 z-50">
      <span
        className="inline-flex items-center gap-1.5 text-xs font-medium bg-card/90 dark:bg-card-dark/90 backdrop-blur border border-border dark:border-border-dark px-2.5 py-1 rounded-full shadow-sm text-text-muted dark:text-text-muted-dark"
        title="Kardly.site Dijital Kartvizit Platformu"
      >
        <span className="w-1.5 h-1.5 rounded-full bg-[#F43F7A]" />
        {BRAND_NAME} v{APP_VERSION}
      </span>
    </div>
  );
}

export default function App() {
  const navigate = useNavigate();
  const location = useLocation();
  // Note: useParams() doesn't work at App level (Routes are children), so we extract params from location.pathname
  const [customOrg, setCustomOrg] = useState(() => (
    typeof window !== 'undefined' && window.__KARDLY_CUSTOM_ORG__ ? window.__KARDLY_CUSTOM_ORG__ : null
  ));
  const [view, setView] = useState(() => {
    // Initialize view based on current path - don't default to 'loading' for public routes
    const initialPath = typeof window !== 'undefined' ? window.location.pathname : '';
    const hasCustomOrg = Boolean(typeof window !== 'undefined' && window.__KARDLY_CUSTOM_ORG__);
    if (hasCustomOrg && (initialPath === '/' || initialPath === '/kurum' || initialPath === '/ekip')) {
      return 'team-directory';
    }
    const pathParts = initialPath.substring(1).split('/').filter(p => p);
    const isShortCode = pathParts.length === 1 && /^[a-zA-Z0-9]{7}$/.test(pathParts[0]) && pathParts[0] !== 'account';
    const isOrgScoped = pathParts.length === 2 && pathParts[0] && pathParts[1] && !initialPath.startsWith('/reset-password/') && !initialPath.startsWith('/verify-email/');
    const isPublicRoute = isShortCode || isOrgScoped || (pathParts.length === 1 && pathParts[0] && !initialPath.startsWith('/people') && !initialPath.startsWith('/login') && !initialPath.startsWith('/register') && !initialPath.startsWith('/setup') && !initialPath.startsWith('/settings') && !initialPath.startsWith('/users') && !initialPath.startsWith('/cards') && !initialPath.startsWith('/super-admin') && initialPath !== '/forgot-password' && !initialPath.startsWith('/reset-password/') && !initialPath.startsWith('/verify-email/') && initialPath !== '/account' && initialPath !== '/nasil-calisir' && initialPath !== '/how-it-works' && initialPath !== '/');
    return isPublicRoute ? 'public-loading' : 'loading';
  }); 

  // Fallback custom-domain resolution if the cached HTML shell wasn't SSR-injected
  useEffect(() => {
    if (customOrg || typeof window === 'undefined') return;
    const h = window.location.hostname.toLowerCase();
    if (!h || h === 'kardly.site' || h === 'www.kardly.site' || h === 'localhost' || h === '127.0.0.1') return;
    fetch(`${API_ENDPOINT}/org/by-host`)
      .then((r) => (r.ok ? r.json() : null))
      .then((res) => {
        if (res && res.matched && res.orgSlug) {
          setCustomOrg({ orgSlug: res.orgSlug, orgName: res.orgName, customDomain: res.customDomain || h });
        }
      })
      .catch(() => {});
  }, [customOrg]); 
  const [data, setData] = useState(() => getDefaultTemplate(null));
  const [currentSlug, setCurrentSlug] = useState('');
  const [isPublicLoading, setIsPublicLoading] = useState(false);
  const [cardList, setCardList] = useState([]);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userRole, setUserRole] = useState(null); // 'owner', 'member', or 'super_admin'
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [authProviders, setAuthProviders] = useState({ googleEnabled: false, smtpConfigured: false });
  const [csrfToken, setCsrfToken] = useState('');
  const [csrfStatus, setCsrfStatus] = useState('idle');
  const csrfRequestRef = useRef(null);
  const [error, setError] = useState('');
  const [modal, setModal] = useState({ isOpen: false, type: 'info', title: '', message: '', onConfirm: null, onClose: null, confirmText: 'OK', cancelText: 'Cancel' });
  const [createCardModal, setCreateCardModal] = useState({ isOpen: false, slug: '', userId: null });
  const [targetUserIdForNewCard, setTargetUserIdForNewCard] = useState(null);
  const editInProgressRef = useRef(false);
  const [actionSelectionModal, setActionSelectionModal] = useState({ isOpen: false });
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showCreateUserModal, setShowCreateUserModal] = useState(false);
  const [newUser, setNewUser] = useState({ email: '', password: '', role: 'member' });
  const [newInvitation, setNewInvitation] = useState({ email: '', role: 'member' });
  const [isSavingUser, setIsSavingUser] = useState(false);
  const [editingUserId, setEditingUserId] = useState(null);
  const [currentUserId, setCurrentUserId] = useState(null);
  const [currentUserEmail, setCurrentUserEmail] = useState(null);
  const [setupStatus, setSetupStatus] = useState(null);
  const [registerData, setRegisterData] = useState({ organisationName: '', email: '', password: '' });
  const [isRegistering, setIsRegistering] = useState(false);
  const [dashboardSearch, setDashboardSearch] = useState('');
  const [copiedCardSlug, setCopiedCardSlug] = useState(null);
  const [dashboardTab, setDashboardTab] = useState('cards');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(true);
  const [statusModalCard, setStatusModalCard] = useState(null);
  const [dashboardBranches, setDashboardBranches] = useState([]);
  const [dashboardInvitations, setDashboardInvitations] = useState([]);
  const [selectedBranchFilter, setSelectedBranchFilter] = useState('all');
  const [assignModalCard, setAssignModalCard] = useState(null);
  const [globalDeferredPrompt, setGlobalDeferredPrompt] = useState(() => (typeof window !== 'undefined' ? window.__kardlyDeferredPrompt || null : null));
  const [globalIsPwaInstalled, setGlobalIsPwaInstalled] = useState(false);

  const refreshDashboardMeta = useCallback(() => {
    fetch(`${API_ENDPOINT}/admin/branches`, { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : []))
      .then((list) => { if (Array.isArray(list)) setDashboardBranches(list); })
      .catch(() => {});
    if (userRole === 'owner') {
      fetch(`${API_ENDPOINT}/admin/invitations`, { credentials: 'include' })
        .then((r) => (r.ok ? r.json() : null))
        .then((json) => { if (json && Array.isArray(json.invitations)) setDashboardInvitations(json.invitations); })
        .catch(() => {});
    }
  }, [userRole]);

  useEffect(() => {
    if (isAuthenticated && view === 'admin-dashboard') {
      refreshDashboardMeta();
    }
  }, [isAuthenticated, view, dashboardTab, refreshDashboardMeta]);

  useEffect(() => {
    const checkStandalone = () => {
      if (window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true) {
        setGlobalIsPwaInstalled(true);
      }
    };
    const onBeforeInstall = (e) => {
      e.preventDefault();
      window.__kardlyDeferredPrompt = e;
      setGlobalDeferredPrompt(e);
    };
    const onPromptReady = () => {
      if (window.__kardlyDeferredPrompt) {
        setGlobalDeferredPrompt(window.__kardlyDeferredPrompt);
      }
    };
    const onAppInstalled = () => {
      window.__kardlyDeferredPrompt = null;
      setGlobalIsPwaInstalled(true);
      setGlobalDeferredPrompt(null);
    };
    checkStandalone();
    if (window.__kardlyDeferredPrompt) {
      setGlobalDeferredPrompt(window.__kardlyDeferredPrompt);
    }
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('kardly-install-prompt-ready', onPromptReady);
    window.addEventListener('appinstalled', onAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('kardly-install-prompt-ready', onPromptReady);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, []);
  const [setupData, setSetupData] = useState({ organisationName: '', adminEmail: '', adminPassword: '' });
  const [isSettingUp, setIsSettingUp] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [isSuccessSetup, setIsSuccessSetup] = useState(false);
  const [isSuccessCreateUser, setIsSuccessCreateUser] = useState(false);
  const [isSuccessInvite, setIsSuccessInvite] = useState(false);
  
  // Demo mode state management
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [demoResetInterval, setDemoResetInterval] = useState(60);
  
  // Dark mode state management
  const [darkMode, setDarkMode] = useState(() => {
    const stored = localStorage.getItem('darkMode');
    if (stored !== null) {
      const isDark = stored === 'true';
      // Sync with document class immediately
      if (isDark) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
      return isDark;
    }
    // Use system preference
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (prefersDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    return prefersDark;
  });

  // Apply dark mode class to document whenever state changes
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  // Listen for system preference changes (only if no manual preference set)
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (e) => {
      const stored = localStorage.getItem('darkMode');
      if (stored === null) {
        setDarkMode(e.matches);
      }
    };
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  // Check for demo mode on app load
  useEffect(() => {
    fetch(`${API_ENDPOINT}/demo/status`)
      .then(res => res.json())
      .then(data => {
        if (data.demoMode) {
          setIsDemoMode(true);
          setDemoResetInterval(data.resetInterval || 60);
        }
      })
      .catch(err => {
        // Silently fail - demo endpoint may not exist if demo mode is off
      });
  }, []);

  const toggleDarkMode = () => {
    const currentDark = document.documentElement.classList.contains('dark');
    const newValue = !currentDark;

    if (newValue) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }

    // Save to localStorage
    localStorage.setItem('darkMode', newValue.toString());

    // Update React state
    setDarkMode(newValue);

    setTimeout(() => {
      const sampleEl = document.querySelector('.bg-main');
      if (sampleEl) {
        void sampleEl.offsetHeight;
      }
    }, 100);
  };

  // Demo Mode Banner Component
  const DemoModeBanner = () => {
    if (!isDemoMode) return null;

    return (
      <div className="sticky top-0 left-0 right-0 z-50 bg-amber-100 dark:bg-amber-900 border-b-2 border-amber-400 dark:border-amber-700 px-4 py-3 text-center">
        <div className="flex items-center justify-center gap-3">
          <span className="text-2xl">🛠️</span>
          <span className="font-semibold text-amber-900 dark:text-amber-100">
            Demo Mode
          </span>
          <span className="text-sm text-amber-700 dark:text-amber-300">
            All changes reset every {demoResetInterval} minutes
          </span>
        </div>
      </div>
    );
  };

  // Helper functions to show modals
  const showAlert = (message, type = 'info', title = '', onClose = null) => {
    setModal({ isOpen: true, type, title, message, onConfirm: null, onClose, confirmText: 'OK', cancelText: 'Cancel' });
  };

  const showConfirm = (message, onConfirm, title = 'Confirm', confirmText = 'Confirm', cancelText = 'İptal') => {
    setModal({ isOpen: true, type: 'confirm', title, message, onConfirm, onClose: null, confirmText, cancelText });
  };

  const closeModal = () => {
    const currentModal = modal;
    setModal(prev => ({ ...prev, isOpen: false }));
    // Call onClose callback after state update
    if (currentModal.onClose) {
      setTimeout(() => currentModal.onClose(), 0);
    }
  };

  const [lang, setLang] = useState(getStoredLang);
  const handleChangeLang = (newLang, isManual = true) => {
    setLang(newLang);
    setStoredLang(newLang, isManual);
  };
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang || 'tr';
    }
  }, [lang]);
  useEffect(() => {
    if (hasManualLangChoice()) return;
    fetch(`${API_ENDPOINT}/geo/locale`)
      .then((r) => (r.ok ? r.json() : null))
      .then((geo) => {
        if (!geo || !['tr', 'en', 'de'].includes(geo.lang) || hasManualLangChoice()) return;
        if (geo.source === 'geo-header') {
          setLang(geo.lang);
          setStoredLang(geo.lang, false);
        }
      })
      .catch(() => {});
  }, []);
  const t = TRANSLATIONS[lang] || TRANSLATIONS.tr;

const THEME_PRESETS = {
  kardly: [
    { name: "rose", gradient: "from-rose-500 to-pink-600", button: "bg-rose-500 hover:bg-rose-600", link: "text-rose-600 bg-rose-50 border-rose-100 hover:bg-rose-100", text: "text-rose-600" },
    { name: "indigo", gradient: "from-indigo-600 to-violet-600", button: "bg-indigo-600 hover:bg-indigo-700", link: "text-indigo-600 bg-indigo-50 border-indigo-100 hover:bg-indigo-100", text: "text-indigo-600" },
    { name: "amber", gradient: "from-amber-500 to-orange-500", button: "bg-amber-500 hover:bg-amber-600", link: "text-amber-700 bg-amber-50 border-amber-100 hover:bg-amber-100", text: "text-amber-600" },
    { name: "slate", gradient: "from-slate-800 to-indigo-950", button: "bg-slate-900 hover:bg-slate-800", link: "text-slate-700 bg-slate-100 border-slate-200 hover:bg-slate-200", text: "text-slate-800" },
    { name: "rose", gradient: "from-teal-500 to-cyan-600", button: "bg-teal-600 hover:bg-teal-700", link: "text-teal-700 bg-teal-50 border-teal-100 hover:bg-teal-100", text: "text-teal-600" }
  ],
  indigo: [
    { name: "indigo", gradient: "from-indigo-600 to-violet-600", button: "bg-indigo-600 hover:bg-indigo-700", link: "text-indigo-600 bg-indigo-50 border-indigo-100 hover:bg-indigo-100", text: "text-indigo-600" },
    { name: "blue", gradient: "from-blue-600 to-cyan-500", button: "bg-blue-600 hover:bg-blue-700", link: "text-blue-600 bg-blue-50 border-blue-100 hover:bg-blue-100", text: "text-blue-600" },
    { name: "purple", gradient: "from-purple-600 to-fuchsia-600", button: "bg-purple-600 hover:bg-purple-700", link: "text-purple-600 bg-purple-50 border-purple-100 hover:bg-purple-100", text: "text-purple-600" },
    { name: "slate", gradient: "from-slate-800 to-slate-950", button: "bg-slate-800 hover:bg-slate-900", link: "text-slate-700 bg-slate-100 border-slate-200 hover:bg-slate-200", text: "text-slate-800" }
  ],
  sunset: [
    { name: "amber", gradient: "from-amber-500 to-orange-600", button: "bg-amber-600 hover:bg-amber-700", link: "text-amber-700 bg-amber-50 border-amber-100 hover:bg-amber-100", text: "text-amber-700" },
    { name: "rose", gradient: "from-rose-600 to-orange-500", button: "bg-rose-600 hover:bg-rose-700", link: "text-rose-700 bg-rose-50 border-rose-100 hover:bg-rose-100", text: "text-rose-700" },
    { name: "slate", gradient: "from-stone-800 to-stone-950", button: "bg-stone-800 hover:bg-stone-900", link: "text-stone-700 bg-stone-100 border-stone-200 hover:bg-stone-200", text: "text-stone-800" }
  ],
  emerald: [
    { name: "emerald", gradient: "from-emerald-600 to-teal-500", button: "bg-emerald-600 hover:bg-emerald-700", link: "text-emerald-700 bg-emerald-50 border-emerald-100 hover:bg-emerald-100", text: "text-emerald-600" },
    { name: "teal", gradient: "from-teal-600 to-cyan-600", button: "bg-teal-600 hover:bg-teal-700", link: "text-teal-700 bg-teal-50 border-teal-100 hover:bg-teal-100", text: "text-teal-600" },
    { name: "slate", gradient: "from-slate-800 to-emerald-950", button: "bg-slate-800 hover:bg-slate-900", link: "text-slate-700 bg-slate-100 border-slate-200 hover:bg-slate-200", text: "text-slate-800" }
  ],
  obsidian: [
    { name: "amber", gradient: "from-amber-600 to-yellow-500", button: "bg-amber-600 hover:bg-amber-700", link: "text-amber-700 bg-amber-50 border-amber-100 hover:bg-amber-100", text: "text-amber-600" },
    { name: "slate", gradient: "from-slate-900 to-zinc-800", button: "bg-slate-900 hover:bg-slate-800", link: "text-slate-700 bg-slate-100 border-slate-200 hover:bg-slate-200", text: "text-slate-800" },
    { name: "indigo", gradient: "from-indigo-700 to-slate-900", button: "bg-indigo-700 hover:bg-indigo-800", link: "text-indigo-600 bg-indigo-50 border-indigo-100 hover:bg-indigo-100", text: "text-indigo-600" }
  ],
  minimal: [
    { name: "mono-dark", gradient: "from-neutral-900 to-neutral-700", button: "bg-neutral-900 hover:bg-neutral-800", link: "text-neutral-900 bg-neutral-100 border-neutral-200 hover:bg-neutral-200", text: "text-neutral-900" },
    { name: "mono-mid", gradient: "from-neutral-700 to-neutral-500", button: "bg-neutral-700 hover:bg-neutral-600", link: "text-neutral-700 bg-neutral-50 border-neutral-200 hover:bg-neutral-100", text: "text-neutral-700" },
    { name: "mono-light", gradient: "from-neutral-300 to-neutral-200", button: "bg-neutral-200 hover:bg-neutral-300 text-neutral-900", link: "text-neutral-700 bg-white border-neutral-200 hover:bg-neutral-100", text: "text-neutral-700" }
  ]
};

const [settings, setSettings] = useState({
  default_organisation: 'Kardly Studio',
  theme_variant: 'kardly',
  theme_colors: THEME_PRESETS.kardly
  });

  // Share an in-flight request so concurrent callers cannot race CSRF cookies.
  const fetchCsrfToken = () => {
    if (csrfRequestRef.current) return csrfRequestRef.current;

    setCsrfStatus('loading');
    const request = (async () => {
      try {
        const res = await fetch(`${API_ENDPOINT}/csrf-token`, {
          credentials: 'include'
        });
        if (!res.ok) throw new Error(`CSRF token request failed (${res.status})`);
        const data = await res.json();
        if (typeof data.csrfToken !== 'string' || !data.csrfToken.trim()) {
          throw new Error('Invalid CSRF token response');
        }
        setCsrfToken(data.csrfToken);
        setCsrfStatus('ready');
        return data.csrfToken;
      } catch (e) {
        console.error('Failed to fetch CSRF token:', e);
        setCsrfStatus('error');
        return null;
      }
    })();

    csrfRequestRef.current = request.finally(() => {
      csrfRequestRef.current = null;
    });
    return csrfRequestRef.current;
  };

  // Helper function to make authenticated API calls
  const apiCall = async (url, options = {}) => {
    const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
    const headers = {
      ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
      ...options.headers
    };
    
    const method = (options.method || 'GET').toUpperCase();
    if (csrfToken && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
      headers['X-CSRF-Token'] = csrfToken;
    }

    return fetch(url, {
      ...options,
      headers,
      credentials: 'include'
    });
  };
  
  // Check setup status
  const checkSetupStatus = async () => {
    try {
      const res = await fetch(`${API_ENDPOINT}/setup/status`, {
        credentials: 'include'
      });
      if (res.ok) {
        const data = await res.json();
        setSetupStatus(data);
        return data;
      }
    } catch (e) {
      console.error('Failed to check setup status:', e);
    }
    return null;
  };

  // Router Logic - handle route changes and set view based on route
  useEffect(() => {
    const path = location.pathname;
    // Handle editor route (/people/edit/:slug) - extract slug from pathname since useParams() doesn't work at App level
    if (path.startsWith('/people/edit/')) {
      // Extract slug from pathname (remove '/people/edit/' prefix)
      const slug = path.replace('/people/edit/', '');
      // Only load if this is a different slug or we're not already in editor view
      if (currentSlug !== slug || view !== 'admin-editor') {
        setCurrentSlug(slug);
        fetchCsrfToken();
        checkAuth().then((authResult) => {
          if (authResult.isAuthenticated) {
            // After auth check, load the card data — but skip if handleEdit is already
            // in progress (e.g. triggered by the admin clicking the Edit button, which
            // navigates here and would otherwise cause a second fetch without userId)
            if (!editInProgressRef.current) {
              // Resolve the card's owner from the freshly loaded card list so direct
              // loads / refreshes of /people/edit/:slug keep editing the right user's
              // card (owners can have multiple users sharing the same slug).
              const matchingCard = (authResult.cardList || []).find(c => c.slug === slug);
              handleEdit(slug, matchingCard?.userId || null);
            }
          } else {
            // If auth fails, redirect to login (explicit redirect for unauthorized access)
            navigate('/login');
          }
        }).catch(() => {
          // If auth fails, redirect to login
          navigate('/login');
        });
      }
      return;
    }
    
    // Skip public card route handling here - PublicCardRoute component handles it
    // This prevents duplicate fetches
    // Public routes: /:orgSlug/:cardSlug or /:slug (short code or legacy)
    const pathParts = path.substring(1).split('/').filter(p => p);
    const isShortCode = pathParts.length === 1 && /^[a-zA-Z0-9]{7}$/.test(pathParts[0]) && pathParts[0] !== 'account';
    const isOrgScoped = pathParts.length === 2 && pathParts[0] && pathParts[1] && !path.startsWith('/reset-password/') && !path.startsWith('/verify-email/');
    const isCustomDirectoryPath = Boolean(customOrg?.orgSlug && (path === '/kurum' || path === '/ekip'));
    const isPublicRoute = !isCustomDirectoryPath && (isShortCode || isOrgScoped || (pathParts.length === 1 && pathParts[0] && !path.startsWith('/people') && !path.startsWith('/login') && !path.startsWith('/register') && !path.startsWith('/setup') && !path.startsWith('/settings') && !path.startsWith('/users') && !path.startsWith('/cards') && !path.startsWith('/super-admin') && path !== '/forgot-password' && !path.startsWith('/reset-password/') && !path.startsWith('/verify-email/') && path !== '/account' && path !== '/nasil-calisir' && path !== '/how-it-works' && path !== '/'));
    
    if (isPublicRoute) {
      // Don't interfere with public card routes - let PublicCardRoute handle it
      // Only set initial state if view is still 'loading' (first render)
      // Once PublicCardRoute takes over (view is 'public-loading' or 'public-card'), don't touch it
      if (view === 'loading') {
        setView('public-loading');
      } else if (view === 'public-loading' || view === 'public-card' || view === '404') {
        // PublicCardRoute is managing state - don't interfere
      }
      return;
    }
    
    // Set view based on route
    if (path === '/setup') {
      // Check if setup is already complete - if so, redirect to login
      fetchCsrfToken();
      checkSetupStatus().then((status) => {
        if (status && status.setupComplete && status.userCount > 0) {
          // Setup already complete, redirect to login
          navigate('/login', { replace: true });
        } else {
          // Setup not complete, show wizard
          setView('setup-wizard');
          document.title = "Initial Setup";
        }
      }).catch(() => {
        // If check fails, show wizard anyway
        setView('setup-wizard');
        document.title = "Initial Setup";
      });
      return;
    } else if (path === '/register') {
      setError('');
      setView('admin-register');
      document.title = 'Kardly.site — Üye Ol';
      fetchCsrfToken();
      fetch(`${API_ENDPOINT}/auth/providers`).then(r => (r.ok ? r.json() : null)).then(p => { if (p) setAuthProviders(p); }).catch(() => {});
      checkSession().then((session) => {
        if (session?.isAuthenticated) {
          navigate('/people', { replace: true });
        }
      }).catch(() => {});
      return;
    } else if (path === '/login') {
      // Login page - check for an active session on mount and immediately
      // redirect logged-in users to the main panel. The session check relies
      // on /auth/me alone so a transient card-list failure can't leave an
      // authenticated user stuck on the login form.
      setView('loading');
      fetchCsrfToken();
      fetch(`${API_ENDPOINT}/auth/providers`).then(r => (r.ok ? r.json() : null)).then(p => { if (p) setAuthProviders(p); }).catch(() => {});
      const oauthErr = new URLSearchParams(window.location.search).get('oauth_error');
      if (oauthErr) {
        const msgMap = {
          google_not_configured: 'Google ile giriş henüz yapılandırılmamış (Süper Admin -> Ödeme, SMTP & Google ayarlarından ekleyin).',
          google_auth_cancelled: 'Google giriş işlemi iptal edildi.',
          google_state_expired: 'Güvenlik oturumu zaman aşımına uğradı, lütfen tekrar deneyin.',
          google_token_failed: 'Google kimlik doğrulaması başarısız oldu.',
          google_no_email: 'Google hesabınızdan doğrulanmış e-posta alınamadı.',
        };
        setError(msgMap[oauthErr] || 'Google ile giriş yapılamadı.');
      }
      checkSession().then((session) => {
        if (session.isAuthenticated) {
          const returnTo = new URLSearchParams(location.search).get('returnTo');
          if (returnTo && returnTo.startsWith('/') && !returnTo.startsWith('//') && !returnTo.startsWith('/login')) {
            navigate(returnTo, { replace: true });
          } else if (session.userData?.isSuperAdmin && !session.userData?.organisationId) {
            navigate('/super-admin', { replace: true });
          } else {
            navigate('/people', { replace: true });
          }
        } else {
          // Not authenticated, show login page
          setView('admin-login');
          document.title = "Admin Login";
        }
      }).catch(() => {
        // Not authenticated, show login page
        setView('admin-login');
        document.title = "Admin Login";
      });
    } else if (path === '/forgot-password') {
      // Request a password reset email. No session is required.
      fetchCsrfToken();
      setView('admin-forgot-password');
      document.title = "Forgot Password";
    } else if (path.startsWith('/reset-password/')) {
      // Reset form, reached from the link in the password reset email.
      fetchCsrfToken();
      setView('admin-reset-password');
      document.title = "Reset Password";
    } else if (path.startsWith('/verify-email/')) {
      // Verification landing page, reached from the link in the verification email.
      setView('admin-verify-email');
      document.title = "Verify Email";
    } else if (path === '/account') {
      setView('loading');
      fetchCsrfToken();
      checkAuth().then((authResult) => {
        if (!authResult.isAuthenticated) {
          navigate('/login', { replace: true });
        } else {
          setView('account-settings');
        }
      }).catch(() => {
        navigate('/login', { replace: true });
      });
    } else if (path === '/settings') {
      setView('loading');
      fetchCsrfToken();
      checkAuth().then((authResult) => {
        if (!authResult.isAuthenticated) {
          navigate('/login', { replace: true });
        } else {
          setView('admin-settings');
        }
      }).catch(() => {
        navigate('/login', { replace: true });
      });
    } else if (path === '/super-admin') {
      setView('loading');
      fetchCsrfToken();
      checkAuth().then((authResult) => {
        if (!authResult.isAuthenticated) {
          navigate('/login', { replace: true });
        } else if (!authResult.userData?.isSuperAdmin) {
          navigate('/people', { replace: true });
        } else {
          setView('super-admin');
          document.title = 'Kardly SaaS Süper Admin';
        }
      }).catch(() => {
        navigate('/login', { replace: true });
      });
    } else if (path === '/users') {
      setView('loading');
      fetchCsrfToken();
      checkAuth().then((authResult) => {
        if (!authResult.isAuthenticated) {
          navigate('/login', { replace: true });
        } else {
          setView('user-management');
        }
      }).catch(() => {
        navigate('/login', { replace: true });
      });
    } else if (path === '/nasil-calisir' || path === '/how-it-works') {
      fetchCsrfToken();
      setView('how-it-works');
      document.title = 'Nasıl Çalışır? — Örnek Şirket Hikayesi | Kardly.site';
      checkSetupStatus().then((status) => {
        if (status?.setupComplete) {
          checkSession().catch(() => {});
        }
      }).catch(() => {});
    } else if (path === '/' || (customOrg?.orgSlug && (path === '/kurum' || path === '/ekip'))) {
      if (customOrg?.orgSlug) {
        setView('team-directory');
        return;
      }
      fetchCsrfToken();
      setView('landing');
      document.title = 'Kardly.site — Kurumsal Dijital Kartvizit Platformu';
      checkSetupStatus().then((status) => {
        if (status?.setupComplete) {
          checkSession().catch(() => {});
        }
      }).catch(() => {});
    } else if (path === '/admin' || path === '/people') {
      // Check demo mode status first (will be known from setup/status response)
      fetchCsrfToken();
      checkSetupStatus().then((status) => {
        // Check if demo mode is active (from status response or isDemoMode state)
        const demoModeActive = status?.demoMode || isDemoMode;

        if (demoModeActive) {
          // Demo mode: skip setup, go directly to auth check
          if (path === '/' || path === '/admin') {
            // Redirect root/admin to /people (explicit redirect)
            navigate('/people', { replace: true });
            return; // Let next effect run handle /people
          }
          // Set view to loading while checking auth
          setView('loading');
          checkAuth().then((authResult) => {
            if (authResult.isAuthenticated) {
              // Demo mode: always show dashboard for demo user (owner role)
              setView('admin-dashboard');
              document.title = "Admin Dashboard";
            } else {
              // This shouldn't happen in demo mode, but fallback to login just in case
              navigate('/login', { replace: true });
            }
          }).catch((e) => {
            console.error('Auth check failed:', e);
            navigate('/login', { replace: true });
          });
          return;
        }

        // Normal mode: continue with regular auth flow
        // (status already checked above, setupComplete must be true to get here)
        if (status === null) {
          // If check failed (server not running, network error, etc.), default to setup wizard
          navigate('/setup', { replace: true });
          document.title = "Initial Setup";
        } else if (!status.setupComplete || status.userCount === 0) {
          // Setup not complete or no users exist, show setup wizard
          navigate('/setup', { replace: true });
          document.title = "Initial Setup";
        } else {
          // Setup complete, check authentication
          if (path === '/' || path === '/admin') {
            // Redirect root/admin to /people (explicit redirect)
            navigate('/people', { replace: true });
            return; // Let next effect run handle /people
          }
          // Set view to loading while checking auth
          setView('loading');
          checkAuth().then((authResult) => {
            if (authResult.isAuthenticated) {
              if (authResult.userData?.isSuperAdmin && !authResult.userData?.organisationId) {
                navigate('/super-admin', { replace: true });
                return;
              }
              const requestedTab = new URLSearchParams(location.search).get('tab');
              if (['cards', 'leads', 'analytics', 'branches', 'bulk'].includes(requestedTab)) {
                setDashboardTab(requestedTab);
                setMobileMenuOpen(false);
              }
              // Determine view based on role and route
              if (authResult.userData.role === 'member') {
                if (authResult.cardList.length === 0 && !['leads', 'analytics'].includes(requestedTab)) {
                  setView('member-empty');
                } else {
                  setView('admin-dashboard');
                }
                document.title = "Üye Paneli & Leadlerim";
              } else {
                // Owner - show dashboard
                setView('admin-dashboard');
                document.title = "Admin Dashboard";
              }
            } else {
              // Not authenticated, redirect to login (explicit redirect)
              navigate('/login', { replace: true });
            }
          }).catch((e) => {
            console.error('Auth check failed:', e);
            navigate('/login', { replace: true });
          });
        }
      }).catch((e) => {
        // If promise rejects, default to setup wizard
        console.error('Setup status check failed:', e);
        navigate('/setup', { replace: true });
        document.title = "Initial Setup";
      });
    }
  }, [location.pathname, location.search, navigate, customOrg]);


  // checkSession: Only checks whether the current session is valid (no navigation)
  // Returns { isAuthenticated: boolean, userData: object | null }
  const checkSession = async () => {
    try {
      // Fetch CSRF token first if not already fetched
      if (!csrfToken) {
        await fetchCsrfToken();
      }
      // Fetch user info to confirm the session is still active
      const userRes = await apiCall(`${API_ENDPOINT}/auth/me`);
      if (userRes.ok) {
        const userData = await userRes.json();
        setUserRole(userData.role);
        setIsSuperAdmin(Boolean(userData.isSuperAdmin));
        setCurrentUserId(userData.id);
        setCurrentUserEmail(userData.email);
        setIsAuthenticated(true);
        return { isAuthenticated: true, userData };
      }
    } catch (e) {
      console.error('Session check failed:', e);
    }
    setIsAuthenticated(false);
    setUserRole(null);
    setIsSuperAdmin(false);
    return { isAuthenticated: false, userData: null };
  };

  // checkAuth: Only updates state, never navigates
  // Returns { isAuthenticated: boolean, userData: object | null, cardList: array }
  // Authentication is based on the active session only; a failure to load the
  // card list must not invalidate a valid session (it is fetched best-effort).
  const checkAuth = async () => {
    const session = await checkSession();
    if (!session.isAuthenticated) {
      return { isAuthenticated: false, userData: null, cardList: [] };
    }

    const { userData } = session;
    if (!userData.organisationId) {
      return { isAuthenticated: true, userData, cardList: [] };
    }

    // Fetch cards (best-effort - failure here shouldn't log the user out)
    let list = [];
    try {
      const res = await apiCall(`${API_ENDPOINT}/admin/cards`);
      if (res.ok) {
        list = await res.json();
        setCardList(list);
      }
    } catch (e) {
      console.error('Failed to fetch card list:', e);
    }

    if (userData.role === 'member') {
      fetchPublicSettings(userData.orgSlug || 'default');
    } else {
      fetchSettings();
    }

    return { isAuthenticated: true, userData, cardList: list };
  };

  const fetchPublicCard = async (slug) => {
    setIsPublicLoading(true);
    setView('public-loading'); // Ensure view is set to loading while fetching
    try {
      // Fetch settings first so colors are available
      await fetchPublicSettings();
      const res = await fetch(`${API_ENDPOINT}/cards/${slug}`);
      if (res.ok) {
        const json = await res.json();
        const defaultTemplate = getDefaultTemplate(settings);
        setData({ 
          ...defaultTemplate, 
          ...json, 
          links: json.links || [],
          privacy: json.privacy || defaultTemplate.privacy
        });
        setView('public-card');
        document.title = json.personal?.name ? `${json.personal.name} - Kardly.site Kartvizit` : "Kardly.site Kartvizit";
      } else {
        setError('Card not found');
        setView('404');
        document.title = "Card Not Found";
      }
    } catch (e) {
      console.error('Error fetching public card:', e);
      setError('Connection failed');
      setView('404');
      document.title = "Error Loading Card";
    } finally {
      setIsPublicLoading(false);
    }
  };

  const fetchCardByShortCode = useCallback(async (shortCode) => {
    setIsPublicLoading(true);
    try {
      // Fetch card first to get org slug, then fetch settings for that org
      const res = await fetch(`${API_ENDPOINT}/cards/short/${shortCode}`);
      if (res.ok) {
        const cardData = await res.json();
        // Fetch settings for the organization that owns this card
        const orgSlug = cardData._orgSlug || 'default';
        await fetchPublicSettings(orgSlug);
        
        const defaultTemplate = getDefaultTemplate(settings);
        const mergedData = { 
          ...defaultTemplate, 
          ...cardData, 
          links: cardData.links || [],
          privacy: cardData.privacy || defaultTemplate.privacy,
          _shortCode: cardData._shortCode // Preserve short code from backend
        };
        // Set isPublicLoading to false FIRST, then data, then view
        // This prevents renderAdminViews from showing loading when view='public-card'
        setIsPublicLoading(false);
        setData(mergedData);
        setView('public-card');
        const name = `${cardData.personal?.firstName || ''} ${cardData.personal?.lastName || ''}`.trim();
        document.title = name || 'Card';
      } else {
        setView('404');
        setError('Card not found');
        document.title = 'Card Not Found';
      }
    } catch (e) {
      console.error('[FRONTEND] Error fetching card by short code:', e);
      setView('404');
      setError('Failed to load card');
      document.title = 'Card Not Found';
    } finally {
      setIsPublicLoading(false);
    }
  }, [settings]);

  const fetchCardByOrgAndSlug = useCallback(async (orgSlug, cardSlug) => {
    setIsPublicLoading(true);
    try {
      // Fetch settings for the organization from the URL
      await fetchPublicSettings(orgSlug);
      const res = await fetch(`${API_ENDPOINT}/cards/${orgSlug}/${cardSlug}`);
      if (res.ok) {
        const cardData = await res.json();
        const defaultTemplate = getDefaultTemplate(settings);
        const mergedData = { 
          ...defaultTemplate, 
          ...cardData, 
          links: cardData.links || [],
          privacy: cardData.privacy || defaultTemplate.privacy,
          _shortCode: cardData._shortCode // Preserve short code from backend
        };
        // Set isPublicLoading to false FIRST, then data, then view
        // This prevents renderAdminViews from showing loading when view='public-card'
        setIsPublicLoading(false);
        setData(mergedData);
        setView('public-card');
        const name = `${cardData.personal?.firstName || ''} ${cardData.personal?.lastName || ''}`.trim();
        document.title = name || 'Card';
      } else {
        setView('404');
        setError('Card not found');
        document.title = 'Card Not Found';
      }
    } catch (e) {
      console.error('[FRONTEND] Error fetching card by org and slug:', e);
      setView('404');
      setError('Failed to load card');
      document.title = 'Card Not Found';
    } finally {
      setIsPublicLoading(false);
    }
  }, [settings]);

  // Helper to initialize color data for settings (shared between fetchSettings and SettingsView)
  // Note: SettingsView has its own initializeColorData function, but we need this one for fetchSettings
  const initializeColorDataForSettings = (colors) => {
    if (!colors || !Array.isArray(colors)) return [];
    return colors.map(color => {
      let hexBase, baseColor, colorType;
      
      // Determine if this is a standard color (has Tailwind gradient or baseColor) or custom hex
      const hasValidTailwindGradient = color.gradient && typeof color.gradient === 'string' && color.gradient.startsWith('from-');
      const hasHexBase = color.hexBase && typeof color.hexBase === 'string' && color.hexBase.startsWith('#');
      
      if (hasValidTailwindGradient) {
        // Convert from Tailwind gradient to hex
        const extracted = extractBaseColorFromGradient(color.gradient);
        if (extracted) {
          baseColor = extracted.baseColor;
          hexBase = getTailwindColorHex(extracted.baseColor, 600); // Always use shade 600
          colorType = 'standard';
        } else {
          // Fallback if extraction fails
          baseColor = color.baseColor || 'indigo';
          hexBase = hasHexBase ? color.hexBase : getTailwindColorHex(baseColor, 600);
          colorType = color.colorType === 'custom' ? 'custom' : 'standard';
        }
      } else if (hasHexBase) {
        // Has hexBase - determine if standard or custom
        if (color.baseColor && color.colorType !== 'custom') {
          // Standard color with hexBase
          baseColor = color.baseColor;
          hexBase = color.hexBase;
          colorType = 'standard';
        } else {
          // Custom hex color
          baseColor = null;
          hexBase = color.hexBase;
          colorType = 'custom';
        }
      } else if (color.gradientStyle) {
        // Has gradientStyle but no hexBase - extract from gradientStyle or use default
        baseColor = null;
        hexBase = '#4f46e5'; // Default
        colorType = 'custom';
      } else {
        // Fallback - treat as standard with default
        baseColor = color.baseColor || 'indigo';
        hexBase = getTailwindColorHex(baseColor, 600);
        colorType = color.colorType === 'custom' ? 'custom' : 'standard';
      }
      
      // Always auto-generate complementary secondary color
      const complementaryColor = baseColor ? getComplementaryColor(baseColor) : null;
      const hexSecondary = color.hexSecondary || (complementaryColor ? getTailwindColorHex(complementaryColor, 600) : hexBase);
      
      // Generate all inline styles
      const gradientStyle = `linear-gradient(135deg, ${hexBase}, ${hexSecondary})`;
      const buttonStyle = hexBase;
      const linkStyle = hexBase;
      const textStyle = hexBase;
      
      // Build clean hex-only color object
      return {
        name: color.name,
        colorType: colorType,
        baseColor: baseColor, // null for custom, Tailwind name for standard
        hexBase: hexBase,
        hexSecondary: hexSecondary,
        gradientStyle: gradientStyle,
        buttonStyle: buttonStyle,
        linkStyle: linkStyle,
        textStyle: textStyle
      };
    });
  };

  const fetchSettings = async () => {
    try {
      const res = await apiCall(`${API_ENDPOINT}/admin/settings`);
      if (res.ok) {
        const settingsData = await res.json();
      const merged = {
        ...settingsData,
        theme_variant: settingsData.theme_variant || 'kardly',
        theme_colors: initializeColorDataForSettings(settingsData.theme_colors || [])
      };
      setSettings(merged);
      applyThemeCssVars(merged.theme_variant);
      document.body.classList.remove('theme-swiish', 'theme-kardly', 'theme-indigo', 'theme-sunset', 'theme-minimal', 'theme-custom');
      document.body.classList.add(`theme-${merged.theme_variant}`);
      }
    } catch (e) {
      console.error('Failed to fetch settings:', e);
    }
  };

  const fetchPublicSettings = async (orgSlug = 'default') => {
    try {
      const url = orgSlug ? `${API_ENDPOINT}/settings?orgSlug=${encodeURIComponent(orgSlug)}` : `${API_ENDPOINT}/settings`;
      const res = await fetch(url);
      if (res.ok) {
        const settingsData = await res.json();
        const mergedVariant = settingsData.theme_variant || 'kardly';
        
        // Match admin pattern: create new object from API response
        // This ensures React sees it as a new object and triggers re-renders
        const merged = {
          default_organisation: settingsData.default_organisation || 'My Organisation',
          theme_variant: mergedVariant,
          theme_colors: (settingsData.theme_colors && Array.isArray(settingsData.theme_colors)) 
            ? initializeColorDataForSettings(settingsData.theme_colors)
            : THEME_PRESETS.kardly,
          // Customisation locks: members need these so the editor only offers edits the server will keep
          allow_theme_customisation: settingsData.allow_theme_customisation !== false,
          allow_image_customisation: settingsData.allow_image_customisation !== false,
          allow_links_customisation: settingsData.allow_links_customisation !== false,
          allow_privacy_customisation: settingsData.allow_privacy_customisation !== false,
          allow_send_details_customisation: settingsData.allow_send_details_customisation !== false
        };
        
        // Set state and apply theme immediately (same pattern as fetchSettings)
        setSettings(merged);
        applyThemeCssVars(mergedVariant);
        document.body.classList.remove('theme-swiish', 'theme-kardly', 'theme-indigo', 'theme-sunset', 'theme-minimal', 'theme-custom');
        document.body.classList.add(`theme-${mergedVariant}`);
      }
    } catch (e) {
      console.error('Failed to fetch public settings:', e);
    }
  };

  // Group cards by user (userId or userEmail as fallback)
  const groupCardsByUser = (cards) => {
    const userMap = new Map();
    
    cards.forEach(card => {
      // Use userId as primary key, fallback to userEmail if userId not available
      const userKey = card.userId || card.userEmail || 'unknown';
      
      if (!userMap.has(userKey)) {
        userMap.set(userKey, {
          userId: card.userId || null,
          userEmail: card.userEmail || null,
          userRole: card.userRole || null,
          userCreatedAt: card.userCreatedAt || null,
          cards: []
        });
      }
      
      // Add card to user's cards array (even if slug is null, it represents a user without cards)
      userMap.get(userKey).cards.push(card);
    });
    
    // Convert map to array and sort by user creation date (newest first)
    return Array.from(userMap.values()).sort((a, b) => {
      if (!a.userCreatedAt && !b.userCreatedAt) return 0;
      if (!a.userCreatedAt) return 1;
      if (!b.userCreatedAt) return -1;
      return new Date(b.userCreatedAt) - new Date(a.userCreatedAt);
    });
  };

  const fetchCardList = async () => {
    try {
      const res = await apiCall(`${API_ENDPOINT}/admin/cards`);
      if (res.ok) {
        const list = await res.json();
        setCardList(list);
        // Removed setView('admin-dashboard') - fetchCardList should only update data, not view
        // View should be determined by route, not by data fetching
        setIsAuthenticated(true);
        // Fetch settings when dashboard loads (only if we're actually on dashboard)
        if (location.pathname === '/people') {
        fetchSettings();
        }
      } else {
        setIsAuthenticated(false);
        // Only set view to login if we're on a protected route
        if (location.pathname !== '/login' && location.pathname !== '/setup') {
        setView('admin-login');
        }
      }
    } catch (e) {
      setIsAuthenticated(false);
      // Only set view to login if we're on a protected route
      if (location.pathname !== '/login' && location.pathname !== '/setup') {
      setView('admin-login');
      }
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const res = await fetch(`${API_ENDPOINT}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email: email.toLowerCase().trim(), password })
      });
      if (res.ok) {
        // Token is now in httpOnly cookie, fetch CSRF token and check auth
        await fetchCsrfToken();
        const authResult = await checkAuth();
        if (authResult.isAuthenticated) {
          const returnTo = new URLSearchParams(location.search).get('returnTo');
          if (returnTo && returnTo.startsWith('/') && !returnTo.startsWith('//') && !returnTo.startsWith('/login')) {
            navigate(returnTo, { replace: true });
          } else if (authResult.userData?.isSuperAdmin && !authResult.userData?.organisationId) {
            navigate('/super-admin');
          } else {
            navigate('/people');
          }
        }
      } else {
        const errorData = await res.json().catch(() => ({}));
        setError(errorData.error || 'Invalid email or password');
      }
    } catch (e) { 
      setError('Login failed'); 
    }
  };

  const handleLogout = async () => {
    try {
      await fetch(`${API_ENDPOINT}/logout`, {
        method: 'POST',
        credentials: 'include'
      });
    } catch (e) {
      console.error('Logout API call failed:', e);
    }
    // Force hard redirect immediately - don't set state first as it causes race conditions
    // The hard redirect will reload the page and useEffect will handle the login view
    window.location.href = '/login';
  };

  const handleSetup = async (e) => {
    e.preventDefault();
    setIsSettingUp(true);
    setError('');
    try {
      const res = await fetch(`${API_ENDPOINT}/setup/initialize`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': csrfToken
        },
        credentials: 'include',
        body: JSON.stringify({
          organisationName: setupData.organisationName.trim(),
          adminEmail: setupData.adminEmail.toLowerCase().trim(),
          adminPassword: setupData.adminPassword
        })
      });
      if (res.ok) {
        // Setup successful, automatically log in
        setIsSuccessSetup(true);
        setTimeout(() => setIsSuccessSetup(false), 2000);
        const authResult = await checkAuth();
        if (authResult.isAuthenticated) {
          // Navigate to dashboard after successful setup (explicit user action)
          navigate('/people');
        }
      } else {
        const errorData = await res.json().catch(() => ({}));
        setError(errorData.error || 'Setup failed');
      }
    } catch (e) {
      setError('Setup failed. Please try again.');
    } finally {
      setIsSettingUp(false);
    }
  };

  const handleCreateNew = () => {
    if (userRole === 'owner') {
      // Show action selection modal for owners
      setActionSelectionModal({ isOpen: true });
    } else {
      // Members go directly to card creation (for themselves, no userId needed)
      setCreateCardModal({ isOpen: true, slug: '', userId: null });
    }
  };

  const handleCreateCardConfirm = () => {
    const slug = createCardModal.slug.toLowerCase().trim().replace(/[^a-z0-9-]/g, '');
    if (!slug) {
      showAlert('Please enter a valid user URL (e.g., "sarah")', 'error', 'Invalid User URL');
      return;
    }
    if (slug.length < 1) {
      showAlert('User URL must be at least 1 character long', 'error', 'Invalid User URL');
      return;
    }
    // Prevent duplicate user URLs for the same user
    // Flatten all cards from grouped structure to check for duplicates
    const allCards = cardList.filter(c => c.slug === slug);
    if (allCards.length > 0) {
      showAlert(`A card with user URL "${slug}" already exists. Please choose another user URL.`, 'error', 'User URL already exists');
      return;
    }
    // Store userId for this new card if provided
    if (createCardModal.userId) {
      setTargetUserIdForNewCard(createCardModal.userId);
    }
    setCreateCardModal({ isOpen: false, slug: '', userId: null });
    setCurrentSlug(slug);
    setData(getDefaultTemplate(settings)); 
    setView('admin-editor');
    // Navigate to editor route, just like handleEdit does
    navigate(`/people/edit/${slug}`);
  };

  const handleCreateCardCancel = () => {
    setCreateCardModal({ isOpen: false, slug: '' });
  };

  const handleCreateUser = async () => {
    if (!newUser.email || !newUser.password) {
      if (showAlert) showAlert('Email and password are required', 'error');
      return;
    }

    if (newUser.password.length < 8) {
      if (showAlert) showAlert('Password must be at least 8 characters long', 'error');
      return;
    }

    setIsSavingUser(true);
    try {
      const res = await apiCall(`${API_ENDPOINT}/admin/users`, {
        method: 'POST',
        body: JSON.stringify(newUser)
      });
      
      if (res.ok) {
        setIsSuccessCreateUser(true);
        setTimeout(() => setIsSuccessCreateUser(false), 2000);
        setShowCreateUserModal(false);
        setNewUser({ email: '', password: '', role: 'member' });
        checkAuth(); // Refresh card list
      } else {
        // Try to parse error response
        let errorMessage = 'Failed to create user';
        try {
          const errorData = await res.json();
          errorMessage = errorData.error || errorData.message || errorMessage;
          console.error('User creation failed:', {
            status: res.status,
            statusText: res.statusText,
            error: errorData
          });
        } catch (parseError) {
          // Response is not JSON, use status text
          console.error('User creation failed - non-JSON response:', {
            status: res.status,
            statusText: res.statusText
          });
          errorMessage = `Failed to create user: ${res.status} ${res.statusText}`;
        }
        if (showAlert) showAlert(errorMessage, 'error');
        // Don't close modal on error - let user fix and retry
      }
    } catch (e) {
      console.error('Error creating user:', e);
      const errorMessage = e.message || 'Error creating user. Please try again.';
      if (showAlert) showAlert(errorMessage, 'error');
    } finally {
      setIsSavingUser(false);
    }
  };

  const handleSendInvitation = async () => {
    if (!newInvitation.email) {
      if (showAlert) showAlert('Email is required', 'error');
      return;
    }

    setIsSavingUser(true);
    try {
      const res = await apiCall(`${API_ENDPOINT}/admin/invitations`, {
        method: 'POST',
        body: JSON.stringify(newInvitation)
      });
      if (res.ok) {
        setIsSuccessInvite(true);
        setTimeout(() => setIsSuccessInvite(false), 2000);
        setShowInviteModal(false);
        setNewInvitation({ email: '', role: 'member' });
      } else {
        const errorData = await res.json().catch(() => ({}));
        if (showAlert) showAlert(errorData.error || 'Failed to send invitation', 'error');
      }
    } catch (e) {
      if (showAlert) showAlert('Error sending invitation', 'error');
    } finally {
      setIsSavingUser(false);
    }
  };

  const handleUpdateRole = async (userId, newRole) => {
    try {
      const res = await apiCall(`${API_ENDPOINT}/admin/users/${userId}`, {
        method: 'PATCH',
        body: JSON.stringify({ role: newRole })
      });
      if (res.ok) {
        if (showAlert) showAlert('User role updated successfully', 'success');
        checkAuth(); // Refresh card list
        setEditingUserId(null);
      } else {
        const errorData = await res.json().catch(() => ({}));
        if (showAlert) showAlert(errorData.error || 'Failed to update role', 'error');
      }
    } catch (e) {
      if (showAlert) showAlert('Error updating role', 'error');
    }
  };

  const handleRemoveUser = async (userId, userEmail) => {
    if (showConfirm) {
      showConfirm(
        `Are you sure you want to permanently delete ${userEmail}? This will delete the user and all their cards. This action cannot be undone.`,
        async () => {
          try {
            const res = await apiCall(`${API_ENDPOINT}/admin/users/${userId}`, {
              method: 'DELETE'
            });
            if (res.ok) {
              if (showAlert) showAlert('User deleted successfully', 'success');
              checkAuth(); // Refresh card list
            } else {
              const errorData = await res.json().catch(() => ({}));
              if (showAlert) showAlert(errorData.error || 'Failed to delete user', 'error');
            }
          } catch (e) {
            if (showAlert) showAlert('Error deleting user', 'error');
          }
        },
        'Delete User',
        'Delete',
        'Cancel'
      );
    }
  };

  const handleEdit = async (slug, userId) => {
    editInProgressRef.current = true;
    try {
      // User IDs are UUID strings (crypto.randomUUID()). Guard against null/undefined/non-string values.
      const validUserId = userId && typeof userId === 'string' && userId.trim() ? userId : null;
      const isOtherUser = validUserId !== null && validUserId !== currentUserId;
      // Always load through an authenticated, user-scoped route. The public /cards/:slug route
      // resolves by slug alone, so it can return another user's card when slugs collide.
      const fetchUrl = isOtherUser
        ? `${API_ENDPOINT}/admin/cards/${validUserId}/${slug}`
        : `${API_ENDPOINT}/my/cards/${slug}`;
      const res = await apiCall(fetchUrl);
      if (res.ok) {
        const json = await res.json();
        const defaultTemplate = getDefaultTemplate(settings);
        setData({ 
          ...defaultTemplate, 
          ...json,
          // Enforce default_organisation from organization settings
          personal: {
            ...defaultTemplate.personal,
            ...json.personal,
            company: settings?.default_organisation || json.personal?.company || defaultTemplate.personal.company
          },
          links: json.links || [],
          privacy: json.privacy || defaultTemplate.privacy
        });
        // Track the owner so handleSave sends it to the correct user's card
        if (isOtherUser) {
          setTargetUserIdForNewCard(validUserId);
        } else {
          setTargetUserIdForNewCard(null);
        }
        setCurrentSlug(slug);
        setView('admin-editor');
        // Navigate to editor route only if not already there
        if (location.pathname !== `/people/edit/${slug}`) {
          navigate(`/people/edit/${slug}`);
        }
      } else {
        let errorMsg = 'Failed to load card';
        try {
          const errData = await res.json();
          errorMsg = errData.error || errorMsg;
        } catch {}
        showAlert(`${errorMsg} (${res.status})`, 'error');
      }
    } finally {
      editInProgressRef.current = false;
    }
  };

  const handleDelete = async (slug, userId) => {
    showConfirm(
      `Are you sure you want to delete ${slug}?`,
      async () => {
        const validUserId = userId && typeof userId === 'string' && userId.trim() ? userId : null;
        const isOtherUser = validUserId !== null && validUserId !== currentUserId;
        const deleteUrl = isOtherUser
          ? `${API_ENDPOINT}/cards/${slug}?userId=${encodeURIComponent(validUserId)}`
          : `${API_ENDPOINT}/cards/${slug}`;
        const res = await apiCall(deleteUrl, {
          method: 'DELETE'
        });
        if (res.ok) {
          showAlert('Card deleted successfully', 'success', '', () => {
            fetchCardList();
          });
        } else {
          showAlert('Failed to delete card', 'error');
        }
      },
      'Delete Card',
      'Delete',
      'Cancel'
    );
  };

  const handleSave = async () => {
    const performSave = async () => {
      setIsSaving(true);
      const startTime = Date.now();
      try {
        // Include userId in request body if creating card for another user
        const body = { ...data };
        if (targetUserIdForNewCard) {
          body.userId = targetUserIdForNewCard;
        }

        const res = await apiCall(`${API_ENDPOINT}/cards/${currentSlug}`, {
          method: 'POST',
          body: JSON.stringify(body)
        });

        // Ensure at least 500ms has passed
        const elapsedTime = Date.now() - startTime;
        if (elapsedTime < 500) {
          await new Promise(resolve => setTimeout(resolve, 500 - elapsedTime));
        }

        if (res.ok) {
          // Keep targetUserIdForNewCard set for the rest of this editor session so a
          // second save (e.g. after uploading an image) still targets the same user.
          // The value is reset on the next editor entry (handleEdit / handleCreateCardConfirm).
          setIsSuccess(true);
          fetchCardList();
          setTimeout(() => setIsSuccess(false), 2000);
        } else {
          showAlert('Save failed', 'error');
        }
      } finally {
        setIsSaving(false);
      }
    };

    const email = (data.contact?.email || '').trim().toLowerCase();
    if (email && cardList.length > 0) {
      // Only check against actual cards (those with slugs) - this excludes user entries without cards
      // Also exclude the current card being edited
      const duplicates = cardList.filter(c => 
        c.slug && // Must be an actual card
        c.email && // Must have a contact email
        c.email === email && // Must match the email being saved
        c.slug !== currentSlug // Must not be the current card being edited
      );
      if (duplicates.length > 0) {
        showConfirm(
          `Another card already uses this email address (${email}). Would you like to save anyway?`,
          performSave,
          'Email already in use',
          'Save anyway',
          'Cancel'
        );
        return;
      }
    }

    await performSave();
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setIsRegistering(true);
    try {
      const qs = new URLSearchParams(window.location.search);
      const selectedPlan = qs.get('plan') || '';
      const selectedCycle = qs.get('cycle') === 'yearly' ? 'yearly' : 'monthly';
      const token = csrfToken || await fetchCsrfToken();
      const res = await fetch(`${API_ENDPOINT}/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'X-CSRF-Token': token } : {}),
        },
        credentials: 'include',
        body: JSON.stringify({ ...registerData, selectedPlan }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || json.errors?.[0]?.msg || 'Kayıt sırasında bir hata oluştu.');
        return;
      }
      setIsAuthenticated(true);
      setUserRole(json.role || 'owner');
      setCurrentUserId(json.userId || null);
      setRegisterData({ organisationName: '', email: '', password: '' });
      if (selectedPlan === 'enterprise') {
        navigate(`/settings?checkout=enterprise&cycle=yearly`);
      } else {
        navigate('/people');
      }
    } catch (err) {
      setError('Sunucuya bağlanılamadı. Lütfen tekrar deneyin.');
    } finally {
      setIsRegistering(false);
    }
  };

  // Always use Routes for proper URL handling
  // Admin routes must be defined before /:slug to prevent matching
  // All admin views are consolidated here to avoid duplication
  const renderAdminViews = () => (
    <>
      {view === 'team-directory' && customOrg?.orgSlug && (
        <TeamDirectoryView orgSlug={customOrg.orgSlug} onNavigate={navigate} isCustomDomain={true} />
      )}
      {view === 'landing' && (
        <LandingPage
          lang={lang}
          onChangeLang={handleChangeLang}
          darkMode={darkMode}
          toggleDarkMode={toggleDarkMode}
          isAuthenticated={isAuthenticated}
          onRegister={() => navigate('/register')}
          onLogin={() => navigate('/login')}
          onHowItWorks={() => navigate('/nasil-calisir')}
          onDashboard={() => navigate(isSuperAdmin && userRole === 'super_admin' ? '/super-admin' : '/people')}
          onSelectPlan={(planKey, cycle) => {
            if (isAuthenticated) {
              navigate(planKey === 'enterprise' ? '/settings?checkout=enterprise&cycle=yearly' : (isSuperAdmin && userRole === 'super_admin' ? '/super-admin' : '/people'));
            } else if (planKey !== 'enterprise') {
              navigate('/register');
            } else {
              navigate('/register?plan=enterprise&cycle=yearly');
            }
          }}
        />
      )}
      {view === 'how-it-works' && (
        <HowItWorksPage
          lang={lang}
          onChangeLang={handleChangeLang}
          darkMode={darkMode}
          toggleDarkMode={toggleDarkMode}
          isAuthenticated={isAuthenticated}
          onHome={() => navigate('/')}
          onRegister={() => navigate('/register')}
          onLogin={() => navigate('/login')}
          onDashboard={() => navigate(isSuperAdmin && userRole === 'super_admin' ? '/super-admin' : '/people')}
        />
      )}
      {view === 'admin-register' && (
        <>
          <div className="min-h-screen bg-main dark:bg-main-dark bg-main-texture flex items-center justify-center p-4">
            <div className="bg-card dark:bg-card-dark max-w-md w-full rounded-page shadow-2xl border border-border dark:border-border-dark p-8 relative z-10">
              <div className="flex items-center justify-between mb-6">
                <button
                  type="button"
                  onClick={() => navigate('/')}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-muted dark:text-text-muted-dark hover:text-action transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> {t.register.backHome}
                </button>
                <LanguageSwitcher lang={lang} onChangeLang={handleChangeLang} />
              </div>
              <div className="text-center mb-7">
                <div className="w-16 h-16 bg-gradient-to-br from-[#F43F7A] to-[#7C3AED] rounded-2xl flex items-center justify-center mx-auto mb-4 text-white shadow-lg shadow-[#F43F7A]/25"><User className="w-8 h-8" /></div>
                <h1 className="text-2xl font-extrabold text-text-primary dark:text-text-primary-dark">{t.register.title}</h1>
                <p className="text-sm text-text-muted dark:text-text-muted-dark mt-1.5">{t.register.subtitle}</p>
                {(() => {
                  const p = new URLSearchParams(window.location.search).get('plan');
                  if (p === 'enterprise') {
                    return (
                      <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-action/10 text-action text-xs font-extrabold">
                        Seçilen Paket: Kurumsal — Yıllık ₺5.000 (Kayıt sonrası ödeme ile aktifleşir)
                      </div>
                    );
                  }
                  return null;
                })()}
              </div>
              <form onSubmit={handleRegister} className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-text-primary dark:text-text-secondary-dark mb-1.5">{t.register.orgLabel}</label>
                  <input
                    type="text"
                    value={registerData.organisationName}
                    onChange={e => setRegisterData({ ...registerData, organisationName: e.target.value })}
                    placeholder={t.register.orgPlaceholder}
                    className="w-full px-5 py-3 rounded-input border border-input-border dark:border-input-border-dark bg-input-bg dark:bg-input-bg-dark text-text-primary dark:text-text-primary-dark focus:outline-none focus:ring-2 focus:ring-focus-ring dark:focus:ring-focus-ring-dark"
                    required
                    autoFocus
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-text-primary dark:text-text-secondary-dark mb-1.5">{t.register.emailLabel}</label>
                  <input
                    type="email"
                    value={registerData.email}
                    onChange={e => setRegisterData({ ...registerData, email: e.target.value })}
                    placeholder={t.register.emailPlaceholder}
                    className="w-full px-5 py-3 rounded-input border border-input-border dark:border-input-border-dark bg-input-bg dark:bg-input-bg-dark text-text-primary dark:text-text-primary-dark focus:outline-none focus:ring-2 focus:ring-focus-ring dark:focus:ring-focus-ring-dark"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-text-primary dark:text-text-secondary-dark mb-1.5">{t.register.passwordLabel}</label>
                  <input
                    type="password"
                    value={registerData.password}
                    onChange={e => setRegisterData({ ...registerData, password: e.target.value })}
                    placeholder={t.register.passwordPlaceholder}
                    className="w-full px-5 py-3 rounded-input border border-input-border dark:border-input-border-dark bg-input-bg dark:bg-input-bg-dark text-text-primary dark:text-text-primary-dark focus:outline-none focus:ring-2 focus:ring-focus-ring dark:focus:ring-focus-ring-dark"
                    required
                    minLength={8}
                  />
                </div>
                {error && <div className="flex items-center gap-2 text-error-text dark:text-error-text-dark text-sm">{error}</div>}
                <button
                  type="submit"
                  disabled={isRegistering}
                  className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#F43F7A] to-[#EC4899] text-white font-bold shadow-lg shadow-[#F43F7A]/25 hover:opacity-95 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {isRegistering && <RefreshCw className="w-4 h-4 animate-spin" />}
                  {isRegistering ? t.register.submitting : t.register.submit}
                </button>
              </form>
              <div className="my-4 flex items-center gap-3 text-xs text-text-muted">
                <div className="h-px flex-1 bg-border dark:bg-border-dark" />
                <span>veya</span>
                <div className="h-px flex-1 bg-border dark:bg-border-dark" />
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!authProviders.googleEnabled) {
                    setError('Google ile giriş henüz aktif değil. Süper Admin -> Ödeme, SMTP & Google ayarlarından Client ID & Secret girildiğinde aktifleşir.');
                    return;
                  }
                  const qs = new URLSearchParams(window.location.search);
                  const plan = qs.get('plan') || '';
                  const cycle = qs.get('cycle') || '';
                  window.location.href = `${API_ENDPOINT}/auth/google${plan ? `?plan=${encodeURIComponent(plan)}&cycle=${encodeURIComponent(cycle)}` : ''}`;
                }}
                className={`w-full py-3 px-4 rounded-full border border-border dark:border-border-dark bg-surface dark:bg-surface-dark text-sm font-bold flex items-center justify-center gap-2.5 transition-all ${authProviders.googleEnabled ? 'hover:border-action text-text-primary dark:text-text-primary-dark' : 'opacity-75 text-text-secondary'}`}
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
                  <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
                  <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
                  <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
                </svg>
                <span>Google ile Devam Et</span>
                {!authProviders.googleEnabled && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-border dark:bg-border-dark text-text-muted">Pasif</span>
                )}
              </button>
              <div className="text-center mt-5 text-sm text-text-muted dark:text-text-muted-dark">
                {t.register.hasAccount}{' '}
                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  className="font-bold text-[#F43F7A] hover:underline"
                >
                  {t.register.loginLink}
                </button>
              </div>
              <div className="text-center mt-6 group relative z-10">
                <div className="flex justify-center">
                  <img src="/graphics/Kardly_Logo.svg" alt="Kardly.site" className="h-9 w-auto dark:hidden kardly-logo" />
                  <img src="/graphics/Kardly_Logo_DarkBg.svg" alt="Kardly.site" className="h-9 w-auto hidden dark:block kardly-logo" />
                </div>
              </div>
            </div>
          </div>
          <VersionBadge />
          <Modal isOpen={modal.isOpen} onClose={closeModal} type={modal.type} title={modal.title} message={modal.message} onConfirm={modal.onConfirm} confirmText={modal.confirmText} cancelText={modal.cancelText} />
        </>
      )}
      {view === 'loading' && (
        <>
          <div className="h-screen flex items-center justify-center text-text-muted-subtle dark:text-text-muted-dark bg-main dark:bg-main-dark bg-main-texture">Yükleniyor...</div>
          <Modal isOpen={modal.isOpen} onClose={closeModal} type={modal.type} title={modal.title} message={modal.message} onConfirm={modal.onConfirm} confirmText={modal.confirmText} cancelText={modal.cancelText} />
        </>
      )}
      {view === '404' && (
        <>
          <div className="h-screen flex flex-col items-center justify-center bg-main dark:bg-main-dark bg-main-texture">
            <h1 className="text-4xl font-bold text-text-primary dark:text-text-primary-dark mb-2">404</h1>
            <p className="text-text-muted dark:text-text-muted-dark">Kartvizit bulunamadı.</p>
          </div>
          <Modal isOpen={modal.isOpen} onClose={closeModal} type={modal.type} title={modal.title} message={modal.message} onConfirm={modal.onConfirm} confirmText={modal.confirmText} cancelText={modal.cancelText} />
        </>
      )}
      {view === 'setup-wizard' && (
        <>
          <div className="min-h-screen bg-main dark:bg-main-dark bg-main-texture flex items-center justify-center p-4">
            <div className="bg-card dark:bg-card-dark max-w-md w-full rounded-page shadow-2xl border border-border dark:border-border-dark p-8 relative z-10">
              <div className="flex items-center justify-between mb-6">
                <button
                  type="button"
                  onClick={() => navigate('/')}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-muted dark:text-text-muted-dark hover:text-action transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> {t.setup.backHome}
                </button>
                <LanguageSwitcher lang={lang} onChangeLang={handleChangeLang} />
              </div>
              <div className="text-center mb-8">
                <div className="w-16 h-16 bg-gradient-to-br from-[#F43F7A] to-[#7C3AED] rounded-2xl flex items-center justify-center mx-auto mb-4 text-white shadow-lg shadow-[#F43F7A]/25"><Settings className="w-8 h-8" /></div>
                <h1 className="text-2xl font-extrabold text-text-primary dark:text-text-primary-dark">{t.setup.title}</h1>
                <p className="text-sm text-text-muted dark:text-text-muted-dark mt-2">{t.setup.subtitle}</p>
              </div>
              <form onSubmit={handleSetup} className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-text-primary dark:text-text-secondary-dark mb-1.5">{t.setup.orgLabel}</label>
                  <input 
                    type="text" 
                    value={setupData.organisationName} 
                    onChange={e => setSetupData({ ...setupData, organisationName: e.target.value })} 
                    placeholder={t.setup.orgPlaceholder}
                    className="w-full px-5 py-3 rounded-input border border-input-border dark:border-input-border-dark bg-input-bg dark:bg-input-bg-dark text-text-primary dark:text-text-primary-dark focus:outline-none focus:ring-2 focus:ring-focus-ring dark:focus:ring-focus-ring-dark" 
                    required 
                    autoFocus 
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-text-primary dark:text-text-secondary-dark mb-1.5">{t.setup.emailLabel}</label>
                  <input 
                    type="email" 
                    value={setupData.adminEmail} 
                    onChange={e => setSetupData({ ...setupData, adminEmail: e.target.value })} 
                    placeholder={t.setup.emailPlaceholder}
                    className="w-full px-5 py-3 rounded-input border border-input-border dark:border-input-border-dark bg-input-bg dark:bg-input-bg-dark text-text-primary dark:text-text-primary-dark focus:outline-none focus:ring-2 focus:ring-focus-ring dark:focus:ring-focus-ring-dark" 
                    required 
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-text-primary dark:text-text-secondary-dark mb-1.5">{t.setup.passwordLabel}</label>
                  <input 
                    type="password" 
                    value={setupData.adminPassword} 
                    onChange={e => setSetupData({ ...setupData, adminPassword: e.target.value })} 
                    placeholder={t.setup.passwordPlaceholder}
                    className="w-full px-5 py-3 rounded-input border border-input-border dark:border-input-border-dark bg-input-bg dark:bg-input-bg-dark text-text-primary dark:text-text-primary-dark focus:outline-none focus:ring-2 focus:ring-focus-ring dark:focus:ring-focus-ring-dark" 
                    required 
                    minLength={8}
                  />
                </div>
                {error && <div className="flex items-center gap-2 text-error-text dark:text-error-text-dark text-sm">{error}</div>}
                <button 
                  type="submit" 
                  disabled={isSettingUp}
                  className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#F43F7A] to-[#EC4899] text-white font-bold shadow-lg shadow-[#F43F7A]/25 hover:opacity-95 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {isSettingUp ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : isSuccessSetup ? (
                    <Check className="w-4 h-4 text-white" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  {isSettingUp ? t.setup.submitting : t.setup.submit}
                </button>
              </form>
              <div className="text-center mt-auto pt-8 pb-0 group relative z-10" style={{ boxSizing: 'content-box' }}>
                <div className="flex justify-center">
                  <img src="/graphics/Kardly_Logo.svg" alt="Kardly.site" className="h-9 w-auto dark:hidden kardly-logo" />
                  <img src="/graphics/Kardly_Logo_DarkBg.svg" alt="Kardly.site" className="h-9 w-auto hidden dark:block kardly-logo" />
                </div>
              </div>
            </div>
          </div>
          <VersionBadge />
          <Modal isOpen={modal.isOpen} onClose={closeModal} type={modal.type} title={modal.title} message={modal.message} onConfirm={modal.onConfirm} confirmText={modal.confirmText} cancelText={modal.cancelText} />
        </>
      )}
      {view === 'admin-login' && (
        <>
          <div className="min-h-screen bg-main dark:bg-main-dark bg-main-texture flex items-center justify-center p-4">
            <div className="bg-card dark:bg-card-dark max-w-sm w-full rounded-page shadow-2xl border border-border dark:border-border-dark p-8 relative z-10">
              <div className="flex items-center justify-between mb-6">
                <button
                  type="button"
                  onClick={() => navigate('/')}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-muted dark:text-text-muted-dark hover:text-action transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> {t.login.backHome}
                </button>
                <LanguageSwitcher lang={lang} onChangeLang={handleChangeLang} />
              </div>
              <div className="text-center mb-8">
                <div className="w-16 h-16 bg-gradient-to-br from-[#161B3D] to-[#7C3AED] rounded-2xl flex items-center justify-center mx-auto mb-4 text-white shadow-lg shadow-[#7C3AED]/25"><Lock className="w-8 h-8" /></div>
                <h1 className="text-2xl font-extrabold text-text-primary dark:text-text-primary-dark">{t.login.title}</h1>
                <p className="text-xs text-text-muted dark:text-text-muted-dark mt-1">{t.login.subtitle}</p>
              </div>
              <form onSubmit={handleLogin} className="space-y-4">
                <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder={t.login.emailPlaceholder} className="w-full px-5 py-3 rounded-input border border-input-border dark:border-input-border-dark bg-input-bg dark:bg-input-bg-dark text-text-primary dark:text-text-primary-dark focus:outline-none focus:ring-2 focus:ring-focus-ring dark:focus:ring-focus-ring-dark" autoFocus />
                <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder={t.login.passwordPlaceholder} className="w-full px-5 py-3 rounded-input border border-input-border dark:border-input-border-dark bg-input-bg dark:bg-input-bg-dark text-text-primary dark:text-text-primary-dark focus:outline-none focus:ring-2 focus:ring-focus-ring dark:focus:ring-focus-ring-dark" />
                {error && <div className="flex items-center gap-2 text-error-text dark:text-error-text-dark text-sm">{error}</div>}
                <button type="submit" className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#F43F7A] to-[#EC4899] text-white font-bold shadow-lg shadow-[#F43F7A]/25 hover:opacity-95 transition-all">{t.login.submit}</button>
              </form>
              <div className="my-4 flex items-center gap-3 text-xs text-text-muted">
                <div className="h-px flex-1 bg-border dark:bg-border-dark" />
                <span>veya</span>
                <div className="h-px flex-1 bg-border dark:bg-border-dark" />
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!authProviders.googleEnabled) {
                    setError('Google ile giriş henüz aktif değil. Süper Admin -> Ödeme, SMTP & Google ayarlarından Client ID & Secret girildiğinde aktifleşir.');
                    return;
                  }
                  window.location.href = `${API_ENDPOINT}/auth/google`;
                }}
                className={`w-full py-3 px-4 rounded-full border border-border dark:border-border-dark bg-surface dark:bg-surface-dark text-sm font-bold flex items-center justify-center gap-2.5 transition-all ${authProviders.googleEnabled ? 'hover:border-action text-text-primary dark:text-text-primary-dark' : 'opacity-75 text-text-secondary'}`}
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
                  <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
                  <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
                  <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
                </svg>
                <span>Google ile Giriş Yap</span>
                {!authProviders.googleEnabled && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-border dark:bg-border-dark text-text-muted">Pasif</span>
                )}
              </button>
              <div className="text-center mt-4 space-y-2">
                <button
                  type="button"
                  onClick={() => navigate('/forgot-password')}
                  className="text-sm text-text-secondary dark:text-text-secondary-dark hover:text-action underline block mx-auto"
                >
                  {t.login.forgot}
                </button>
                <div className="text-sm text-text-muted dark:text-text-muted-dark pt-1">
                  {t.login.noAccount}{' '}
                  <button
                    type="button"
                    onClick={() => navigate('/register')}
                    className="font-bold text-[#F43F7A] hover:underline"
                  >
                    {t.login.registerLink}
                  </button>
                </div>
              </div>
              <div className="text-center mt-8 group relative z-10">
                <div className="flex justify-center">
                  <img src="/graphics/Kardly_Logo.svg" alt="Kardly.site" className="h-9 w-auto dark:hidden kardly-logo" />
                  <img src="/graphics/Kardly_Logo_DarkBg.svg" alt="Kardly.site" className="h-9 w-auto hidden dark:block kardly-logo" />
                </div>
              </div>
            </div>
          </div>
          <VersionBadge />
          <Modal isOpen={modal.isOpen} onClose={closeModal} type={modal.type} title={modal.title} message={modal.message} onConfirm={modal.onConfirm} confirmText={modal.confirmText} cancelText={modal.cancelText} />
        </>
      )}
      {view === 'admin-forgot-password' && (
        <>
          <ForgotPasswordView apiCall={apiCall} showAlert={showAlert} />
          <Modal isOpen={modal.isOpen} onClose={closeModal} type={modal.type} title={modal.title} message={modal.message} onConfirm={modal.onConfirm} confirmText={modal.confirmText} cancelText={modal.cancelText} />
        </>
      )}
      {view === 'admin-reset-password' && (
        <ResetPasswordView apiCall={apiCall} showAlert={showAlert} />
      )}
      {view === 'admin-verify-email' && (
        <VerifyEmailView apiCall={apiCall} />
      )}
      {view === 'account-settings' && (
        <>
          <AccountSettingsView
            apiCall={apiCall}
            csrfReady={csrfStatus === 'ready' && Boolean(csrfToken)}
            csrfStatus={csrfStatus}
            onRetryCsrf={fetchCsrfToken}
            onBack={() => { navigate('/people'); fetchCardList(); }}
            showAlert={showAlert}
          />
          <Modal isOpen={modal.isOpen} onClose={closeModal} type={modal.type} title={modal.title} message={modal.message} onConfirm={modal.onConfirm} confirmText={modal.confirmText} cancelText={modal.cancelText} />
        </>
      )}
      {view === 'admin-dashboard' && (() => {
        const groupedUsers = groupCardsByUser(cardList);
        const totalCards = cardList.filter(c => c.slug).length;
        const totalUsers = groupedUsers.length;
        const totalLeadsCount = cardList.reduce((sum, c) => sum + (c.leadsCount || 0), 0);
        const searchTerm = dashboardSearch.trim().toLowerCase();

        const getPreferredCardPath = (card) => (
          card.orgSlug && card.slug
            ? `/${card.orgSlug}/${card.slug}`
            : (card.slug ? `/${card.slug}` : `/${card.shortCode}`)
        );

        const handleCopyCardLink = async (card) => {
          const path = getPreferredCardPath(card);
          const fullUrl = `${window.location.origin}${path}`;
          await copyTextToClipboard(fullUrl);
          setCopiedCardSlug(card.slug);
          setTimeout(() => setCopiedCardSlug(prev => (prev === card.slug ? null : prev)), 1800);
        };

        return (
        <>
          <div className="min-h-screen bg-main dark:bg-main-dark bg-main-texture flex flex-col">
            {/* Modern Sticky Top Bar (Mobile-First) */}
            <header className="sticky top-0 z-30 backdrop-blur-xl bg-card/85 dark:bg-card-dark/85 border-b border-border/70 dark:border-border-dark">
              <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                  <button type="button" onClick={() => navigate('/')} className="shrink-0">
                    <img src="/graphics/Kardly_Logo.svg" alt="Kardly.site" className="h-7 sm:h-8 w-auto dark:hidden" />
                    <img src="/graphics/Kardly_Logo_DarkBg.svg" alt="Kardly.site" className="h-7 sm:h-8 w-auto hidden dark:block" />
                  </button>
                  {settings?.default_organisation && (
                    <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-surface dark:bg-surface-dark text-text-secondary dark:text-text-secondary-dark truncate max-w-[180px]">
                      {settings.default_organisation}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1 sm:gap-2 shrink-0">
                  <LanguageSwitcher lang={lang} onChangeLang={handleChangeLang} className="mr-0.5 sm:mr-1 scale-90 sm:scale-100 origin-right" />
                  {isSuperAdmin && (
                    <button
                      onClick={() => navigate('/super-admin')}
                      className="hidden sm:flex px-3 py-2 rounded-full text-xs sm:text-sm font-bold bg-gradient-to-r from-[#F43F7A] to-[#7C3AED] text-white shadow-sm hover:opacity-90 transition-opacity items-center gap-1.5 whitespace-nowrap"
                    >
                      <ShieldCheck className="w-4 h-4" />
                      <span>{t.admin.superAdmin}</span>
                    </button>
                  )}
                  {userRole === 'owner' && (
                    <button
                      onClick={() => navigate('/settings')}
                      className="hidden sm:flex px-3 py-2 rounded-full text-xs sm:text-sm font-semibold text-text-secondary dark:text-text-secondary-dark hover:bg-surface dark:hover:bg-surface-dark transition-colors items-center gap-1.5 whitespace-nowrap"
                    >
                      <Settings className="w-4 h-4" />
                      <span>{t.admin.orgSettings}</span>
                    </button>
                  )}
                  {userRole === 'owner' && (
                    <button
                      onClick={() => navigate('/users')}
                      className="hidden sm:flex px-3 py-2 rounded-full text-xs sm:text-sm font-semibold text-text-secondary dark:text-text-secondary-dark hover:bg-surface dark:hover:bg-surface-dark transition-colors items-center gap-1.5 whitespace-nowrap"
                    >
                      <Users className="w-4 h-4" />
                      <span>{t.admin.team}</span>
                    </button>
                  )}
                  <button
                    onClick={() => navigate('/account')}
                    className="hidden sm:inline-flex px-2 sm:px-3 py-1.5 sm:py-2 rounded-full text-[11px] sm:text-sm font-semibold text-text-secondary dark:text-text-secondary-dark hover:bg-surface dark:hover:bg-surface-dark transition-colors whitespace-nowrap"
                  >
                    {t.admin.account}
                  </button>
                  <button
                    onClick={toggleDarkMode}
                    className="p-1.5 sm:p-2 rounded-full text-text-muted dark:text-text-muted-dark hover:bg-surface dark:hover:bg-surface-dark transition-colors"
                    aria-label="Theme"
                  >
                    {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                  </button>
                  <button
                    onClick={handleLogout}
                    className="px-2 sm:px-3 py-1.5 sm:py-2 rounded-full text-[11px] sm:text-sm font-semibold text-error-text dark:text-error-text-dark hover:bg-error-bg dark:hover:bg-error-bg-dark transition-colors whitespace-nowrap"
                  >
                    {t.admin.logout}
                  </button>
                </div>
              </div>
            </header>

            <main className="max-w-7xl mx-auto w-full px-3 sm:px-6 lg:px-8 py-4 sm:py-10 pb-24 sm:pb-10 flex-1 relative z-10 space-y-5 sm:space-y-7 min-w-0">
              {/* Mobile App Home Launcher (< 640px when mobileMenuOpen === true) */}
              <div className={mobileMenuOpen ? 'sm:hidden space-y-4' : 'hidden'}>
                <div className="min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h1 className="text-xl font-extrabold text-text-primary dark:text-text-primary-dark tracking-tight">
                      {t.admin.panelTitle}
                    </h1>
                    <span className="px-2.5 py-0.5 rounded-full bg-surface dark:bg-surface-dark border border-border dark:border-border-dark text-[11px] font-bold text-text-secondary truncate max-w-[140px]">
                      {settings?.default_organisation || 'Kardly.site'}
                    </span>
                  </div>
                  <p className="text-xs text-text-muted dark:text-text-muted-dark mt-0.5">
                    {t.admin.panelSubtitle}
                  </p>
                  {settings?.org_slug && (
                    <div className="mt-2">
                      <a
                        href={`/${settings.org_slug}/kurum`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-action/10 text-action text-[11px] font-extrabold hover:bg-action hover:text-white transition-colors max-w-full"
                      >
                        <Globe className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{t.admin.viewMiniSite} (/{settings.org_slug}/kurum)</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    </div>
                  )}
                </div>

                {/* Compact Mobile Quick Stats */}
                <div className="grid grid-cols-2 gap-2">
                  <div className="p-3 rounded-2xl bg-card dark:bg-card-dark ring-1 ring-black/[0.06] dark:ring-white/[0.08] shadow-sm">
                    <div className="text-[11px] font-semibold text-text-muted dark:text-text-muted-dark">
                      {userRole === 'owner' ? t.admin.totalCards : t.admin.myCardLabel}
                    </div>
                    <div className="text-xl font-extrabold text-text-primary dark:text-text-primary-dark mt-0.5">{totalCards}</div>
                  </div>
                  {userRole === 'owner' ? (
                    <div className="p-3 rounded-2xl bg-card dark:bg-card-dark ring-1 ring-black/[0.06] dark:ring-white/[0.08] shadow-sm">
                      <div className="text-[11px] font-semibold text-text-muted dark:text-text-muted-dark">{t.admin.teamMembers}</div>
                      <div className="text-xl font-extrabold text-text-primary dark:text-text-primary-dark mt-0.5">{totalUsers}</div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => { setDashboardTab('leads'); setMobileMenuOpen(false); window.scrollTo(0, 0); }}
                      className="p-3 rounded-2xl bg-card dark:bg-card-dark ring-1 ring-black/[0.06] dark:ring-white/[0.08] shadow-sm text-left hover:ring-action transition-all"
                    >
                      <div className="text-[11px] font-semibold text-text-muted dark:text-text-muted-dark">{t.admin.collectedLeads}</div>
                      <div className="text-xl font-extrabold text-rose-600 dark:text-rose-400 mt-0.5">{totalLeadsCount}</div>
                    </button>
                  )}
                </div>

                {/* Mobile Colorful Square App Launcher Grid */}
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'cards', label: t.admin.tabs.cards, Icon: Users, grad: 'from-rose-500 to-pink-600 shadow-rose-500/25', action: () => { setDashboardTab('cards'); setMobileMenuOpen(false); window.scrollTo(0, 0); } },
                    { id: 'leads', label: t.admin.tabs.leads, Icon: Sparkles, grad: 'from-violet-600 to-indigo-600 shadow-violet-500/25', action: () => { setDashboardTab('leads'); setMobileMenuOpen(false); window.scrollTo(0, 0); } },
                    { id: 'analytics', label: t.admin.tabs.analytics, Icon: BarChart3, grad: 'from-sky-500 to-blue-600 shadow-sky-500/25', action: () => { setDashboardTab('analytics'); setMobileMenuOpen(false); window.scrollTo(0, 0); } },
                    ...(userRole === 'owner'
                      ? [
                          { id: 'branches', label: t.admin.tabs.branches, Icon: MapPin, grad: 'from-emerald-500 to-teal-600 shadow-emerald-500/25', action: () => { setDashboardTab('branches'); setMobileMenuOpen(false); window.scrollTo(0, 0); } },
                          { id: 'bulk', label: t.admin.tabs.bulk, Icon: QrCode, grad: 'from-amber-500 to-orange-600 shadow-amber-500/25', action: () => { setDashboardTab('bulk'); setMobileMenuOpen(false); window.scrollTo(0, 0); } },
                          { id: 'settings', label: t.admin.orgSettings, Icon: Settings, grad: 'from-fuchsia-600 to-purple-700 shadow-fuchsia-500/25', action: () => { navigate('/settings'); window.scrollTo(0, 0); } },
                          { id: 'users', label: t.admin.team, Icon: Building2, grad: 'from-cyan-500 to-teal-600 shadow-cyan-500/25', action: () => { navigate('/users'); window.scrollTo(0, 0); } },
                        ]
                      : []),
                    ...(isSuperAdmin
                      ? [
                          { id: 'super-admin', label: 'Super Admin', Icon: ShieldCheck, grad: 'from-slate-800 to-slate-950 shadow-slate-800/25', action: () => { navigate('/super-admin'); window.scrollTo(0, 0); } },
                        ]
                      : []),
                    ...(userRole === 'owner'
                      ? [
                          { id: 'new-card', label: t.admin.newCardShort, Icon: Plus, grad: 'from-pink-600 to-rose-700 shadow-pink-500/25', action: () => setCreateCardModal({ isOpen: true, slug: '', userId: currentUserId }) },
                        ]
                      : []),
                    { id: 'account', label: t.admin.accountSettings, Icon: User, grad: 'from-slate-600 to-slate-800 shadow-slate-500/25', action: () => { navigate('/account'); window.scrollTo(0, 0); } },
                  ].map(({ id: tileId, label, Icon, grad, action }) => (
                    <button
                      key={tileId}
                      type="button"
                      onClick={action}
                      className={`aspect-square rounded-2xl bg-gradient-to-br ${grad} text-white p-1.5 flex flex-col items-center justify-center gap-1 shadow-md transition-all active:scale-95`}
                    >
                      <span className="w-9 h-9 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center shrink-0">
                        <Icon className="w-4 h-4" />
                      </span>
                      <span className="text-[10px] font-extrabold leading-tight text-center truncate max-w-full px-0.5">{label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Mobile Opened Sub-Page Back Header (< 640px when mobileMenuOpen === false) */}
              <div className={!mobileMenuOpen ? 'sm:hidden space-y-3' : 'hidden'}>
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => { setMobileMenuOpen(true); window.scrollTo(0, 0); }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-card dark:bg-card-dark border border-border dark:border-border-dark text-xs font-extrabold text-text-primary dark:text-text-primary-dark shadow-sm"
                  >
                    <ArrowLeft className="w-3.5 h-3.5 text-action" />
                    <span>{t.admin.mainMenu}</span>
                  </button>
                  <span className="text-sm font-extrabold text-text-primary dark:text-text-primary-dark truncate">
                    {t.admin.tabs[dashboardTab] || t.admin.tabs.cards}
                  </span>
                </div>
                {dashboardTab === 'cards' && (
                  <div className="flex items-center gap-2">
                    <input
                      type="search"
                      value={dashboardSearch}
                      onChange={(e) => setDashboardSearch(e.target.value)}
                      placeholder={t.admin.searchPlaceholder}
                      className="flex-1 min-w-0 px-3.5 py-2 rounded-full bg-card dark:bg-card-dark ring-1 ring-black/[0.08] dark:ring-white/[0.1] text-xs text-text-primary dark:text-text-primary-dark placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-action"
                    />
                    {userRole === 'owner' && (
                      <button
                        type="button"
                        onClick={() => setCreateCardModal({ isOpen: true, slug: '', userId: currentUserId })}
                        className="px-3.5 py-2 rounded-full bg-action text-white font-bold text-xs flex items-center gap-1 shadow-md whitespace-nowrap shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" /> {t.admin.newCardShort}
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Desktop Overview & Action Bar */}
              <div className="hidden sm:flex flex-col md:flex-row md:items-end justify-between gap-4 min-w-0">
                <div className="min-w-0">
                  <h1 className="text-3xl font-extrabold text-text-primary dark:text-text-primary-dark tracking-tight">
                    {userRole === 'owner' ? t.admin.cards : t.admin.myCardPanel}
                  </h1>
                  <p className="text-sm text-text-muted dark:text-text-muted-dark mt-1">
                    {userRole === 'owner' ? t.admin.ownerSubtitle : t.admin.memberSubtitle}
                  </p>
                  {settings?.org_slug && (
                    <div className="mt-2 flex flex-wrap items-center gap-2 max-w-full">
                      <a
                        href={`/${settings.org_slug}/kurum`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-action/10 text-action text-xs font-extrabold hover:bg-action hover:text-white transition-colors max-w-full"
                      >
                        <Globe className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{t.admin.viewMiniSite} (/{settings.org_slug}/kurum)</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    </div>
                  )}
                </div>

                <div className="flex flex-row items-center gap-2.5">
                  <input
                    type="search"
                    value={dashboardSearch}
                    onChange={(e) => setDashboardSearch(e.target.value)}
                    placeholder={t.admin.searchPlaceholder}
                    className="px-4 py-2.5 rounded-full bg-card dark:bg-card-dark ring-1 ring-black/[0.08] dark:ring-white/[0.1] text-sm text-text-primary dark:text-text-primary-dark placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-action w-64"
                  />
                  {userRole === 'owner' && (
                    <button
                      onClick={() => setCreateCardModal({ isOpen: true, slug: '', userId: currentUserId })}
                      className="px-5 py-2.5 rounded-full bg-action dark:bg-action-dark text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-action/25 hover:bg-action-hover dark:hover:bg-action-hover-dark transition-all whitespace-nowrap"
                    >
                      <Plus className="w-4 h-4" /> {t.admin.newCard}
                    </button>
                  )}
                </div>
              </div>

              {/* Enterprise Navigation Tabs (Desktop & Tablet) */}
              <div className="hidden sm:flex flex-wrap items-center gap-2 p-1.5 rounded-2xl bg-card dark:bg-card-dark ring-1 ring-black/[0.06] dark:ring-white/[0.08] overflow-x-auto">
                {[
                  { id: 'cards', label: t.admin.tabs.cards, Icon: Users },
                  { id: 'leads', label: t.admin.tabs.leads, Icon: Sparkles },
                  { id: 'analytics', label: t.admin.tabs.analytics, Icon: BarChart3 },
                  ...(userRole === 'owner'
                    ? [
                        { id: 'branches', label: t.admin.tabs.branches, Icon: MapPin },
                        { id: 'bulk', label: t.admin.tabs.bulk, Icon: QrCode },
                      ]
                    : []),
                ].map(({ id: tabId, label, Icon }) => {
                  const isActive = dashboardTab === tabId;
                  return (
                    <button
                      key={tabId}
                      type="button"
                      onClick={() => setDashboardTab(tabId)}
                      className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-all whitespace-nowrap ${
                        isActive
                          ? 'bg-action text-white shadow-sm'
                          : 'text-text-secondary dark:text-text-secondary-dark hover:bg-surface dark:hover:bg-surface-dark'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Active Page Content (on mobile, only shown AFTER selecting a page from the launcher so it opens right at the top!) */}
              <div className={mobileMenuOpen ? 'hidden sm:block space-y-6' : 'space-y-6'}>
              {dashboardTab !== 'cards' ? (
                <AdminEnterpriseHub
                  activeSection={dashboardTab}
                  apiCall={apiCall}
                  userRole={userRole}
                  showAlert={showAlert}
                  onCardsChanged={fetchCardList}
                  cardList={cardList}
                  orgName={settings?.default_organisation || ''}
                />
              ) : (
                <>
                  {/* Compact Stats Strip (Desktop; mobile shows stats on launcher home) */}
                  <div className="hidden sm:grid sm:grid-cols-3 gap-3">
                    <div className="p-4 rounded-2xl bg-card dark:bg-card-dark ring-1 ring-black/[0.06] dark:ring-white/[0.08] shadow-sm">
                      <div className="text-xs font-semibold text-text-muted dark:text-text-muted-dark">
                        {userRole === 'owner' ? t.admin.totalCards : t.admin.myCardLabel}
                      </div>
                      <div className="text-2xl font-extrabold text-text-primary dark:text-text-primary-dark mt-1">{totalCards}</div>
                    </div>
                    {userRole === 'owner' ? (
                      <div className="p-4 rounded-2xl bg-card dark:bg-card-dark ring-1 ring-black/[0.06] dark:ring-white/[0.08] shadow-sm">
                        <div className="text-xs font-semibold text-text-muted dark:text-text-muted-dark">{t.admin.teamMembers}</div>
                        <div className="text-2xl font-extrabold text-text-primary dark:text-text-primary-dark mt-1">{totalUsers}</div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setDashboardTab('leads')}
                        className="p-4 rounded-2xl bg-card dark:bg-card-dark ring-1 ring-black/[0.06] dark:ring-white/[0.08] shadow-sm text-left hover:ring-action transition-all"
                      >
                        <div className="text-xs font-semibold text-text-muted dark:text-text-muted-dark">{t.admin.collectedLeads}</div>
                        <div className="text-2xl font-extrabold text-rose-600 dark:text-rose-400 mt-1">{totalLeadsCount}</div>
                      </button>
                    )}
                    <div className="col-span-2 sm:col-span-1 p-4 rounded-2xl bg-card dark:bg-card-dark ring-1 ring-black/[0.06] dark:ring-white/[0.08] shadow-sm">
                      <div className="text-xs font-semibold text-text-muted dark:text-text-muted-dark">{t.admin.activeOrg}</div>
                      <div className="text-lg font-extrabold text-text-primary dark:text-text-primary-dark mt-1 truncate">
                        {settings?.default_organisation || 'Kardly.site'}
                      </div>
                    </div>
                  </div>

                  {/* Branch-Grouped or Unified Organization Card Grid (No confusing per-user row hierarchy) */}
                  {(() => {
                    const allValidCards = cardList.filter(c => c.slug);
                    const branchMap = new Map(dashboardBranches.map(b => [String(b.id), b]));
                    const orgUsersList = groupedUsers
                      .filter(u => u.userId)
                      .map(u => ({ userId: u.userId, userEmail: u.userEmail, userRole: u.userRole }));
                    const usersWithoutCards = userRole === 'owner'
                      ? groupedUsers.filter(u => !u.cards.some(c => c.slug))
                      : [];
                    const pendingInvites = userRole === 'owner'
                      ? dashboardInvitations.filter(inv => !inv.accepted_at && ['pending', 'sent', 'failed'].includes(inv.status))
                      : [];

                    const matchesSearch = (c) => {
                      if (!searchTerm) return true;
                      const bName = c.branchId ? (branchMap.get(String(c.branchId))?.name || '') : '';
                      return `${c.name || ''} ${c.title || ''} ${c.slug || ''} ${c.shortCode || ''} ${c.email || ''} ${c.userEmail || ''} ${bName}`
                        .toLowerCase()
                        .includes(searchTerm);
                    };

                    const searchedCards = allValidCards.filter(matchesSearch);
                    const hasBranches = userRole === 'owner' && dashboardBranches.length > 0;

                    const getCardAccountState = (card) => {
                      const cardEmail = (card.email || '').trim().toLowerCase();
                      const ownerEmail = (card.userEmail || '').trim().toLowerCase();
                      const pendingInv = cardEmail
                        ? pendingInvites.find(inv => (inv.email || '').toLowerCase() === cardEmail)
                        : null;
                      if (pendingInv) {
                        return {
                          kind: 'invited',
                          label: `Davet Bekliyor (${cardEmail})`,
                          pillClass: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300',
                          actionLabel: 'Davet / Hesap',
                        };
                      }
                      if (card.userId === currentUserId) {
                        if (cardEmail && ownerEmail && cardEmail !== ownerEmail) {
                          return {
                            kind: 'unassigned',
                            label: `Giriş Hesabı Yok (${cardEmail})`,
                            pillClass: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300',
                            actionLabel: 'Hesap / Davet Ver',
                          };
                        }
                        return {
                          kind: 'owner',
                          label: `Yönetici: ${card.userEmail || ''}`,
                          pillClass: 'bg-action/10 text-action dark:bg-action/20',
                          actionLabel: 'Devret / Şube',
                        };
                      }
                      if (cardEmail && ownerEmail && cardEmail !== ownerEmail) {
                        return {
                          kind: 'mismatch',
                          label: `${card.userEmail} hesabında görünüyor`,
                          pillClass: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300',
                          actionLabel: 'Çalışana Taşı',
                        };
                      }
                      return {
                        kind: 'member',
                        label: `Panel Girişi: ${card.userEmail || 'Üye'}`,
                        pillClass: 'bg-sky-100 text-sky-800 dark:bg-sky-900/30 dark:text-sky-300',
                        actionLabel: 'Hesap / Şube',
                      };
                    };

                    const renderCardTile = (card) => {
                      const publicHref = getPreferredCardPath(card);
                      const fullPublicUrl = typeof window !== 'undefined' ? `${window.location.origin}${publicHref}` : publicHref;
                      const cardBranch = card.branchId ? branchMap.get(String(card.branchId)) : null;
                      const accState = userRole === 'owner' ? getCardAccountState(card) : null;

                      return (
                        <div
                          key={`${card.userId || 'u'}-${card.slug}`}
                          className="group rounded-2xl bg-card dark:bg-card-dark ring-1 ring-black/[0.06] dark:ring-white/[0.08] shadow-sm hover:shadow-xl hover:-translate-y-0.5 transition-all p-5 flex flex-col justify-between gap-4"
                        >
                          <div className="flex items-start gap-3.5 relative">
                            <div className="w-16 h-16 rounded-2xl bg-surface dark:bg-surface-dark overflow-hidden ring-2 ring-black/[0.05] dark:ring-white/[0.08] shrink-0">
                              {card.avatar ? (
                                <img src={card.avatar} className="w-full h-full object-cover" alt={card.name} />
                              ) : (
                                <User className="w-full h-full p-4 text-text-muted-subtle dark:text-text-muted-dark" />
                              )}
                            </div>
                            <div className="flex-1 min-w-0 pr-7">
                              <h3 className="font-extrabold text-base text-text-primary dark:text-text-primary-dark truncate">
                                {card.name || card.slug}
                              </h3>
                              {card.title && (
                                <p className="text-xs font-semibold text-action dark:text-action-dark truncate mt-0.5">
                                  {card.title}
                                </p>
                              )}
                              <div className="mt-2 flex items-center gap-1.5">
                                <span
                                  title={fullPublicUrl}
                                  className="text-[11px] font-mono text-text-muted dark:text-text-muted-dark bg-surface dark:bg-surface-dark px-2 py-0.5 rounded-md truncate"
                                >
                                  {fullPublicUrl}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleCopyCardLink(card)}
                                  title={t.admin.copyUrlTitle}
                                  className="p-1 rounded-md text-text-muted hover:text-action hover:bg-surface dark:hover:bg-surface-dark transition-colors shrink-0"
                                >
                                  {copiedCardSlug === card.slug ? (
                                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                                  ) : (
                                    <Copy className="w-3.5 h-3.5" />
                                  )}
                                </button>
                              </div>
                              {card.shortCode && (
                                <div className="mt-1 text-[10px] font-mono text-text-muted-subtle dark:text-text-muted-dark">
                                  {t.admin.shortQrPrefix}: /{card.shortCode}
                                </div>
                              )}
                              <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[10px] font-bold">
                                <span className={`px-2 py-0.5 rounded-full ${
                                  card.status === 'suspended'
                                    ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300'
                                    : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300'
                                }`}>
                                  {card.status === 'suspended' ? t.admin.suspendedStatus : t.admin.activeStatus}
                                </span>
                                {cardBranch && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                                    <MapPin className="w-2.5 h-2.5" /> {cardBranch.name}
                                  </span>
                                )}
                                {typeof card.viewsCount === 'number' && (
                                  <span className="px-2 py-0.5 rounded-full bg-surface dark:bg-surface-dark text-text-muted">
                                    {card.viewsCount} {t.admin.viewsSuffix}
                                  </span>
                                )}
                                {card.leadsCount > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => { setDashboardTab('leads'); setMobileMenuOpen(false); }}
                                    className="px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-900/30 text-rose-700 dark:text-rose-300 hover:opacity-80"
                                  >
                                    {card.leadsCount} {t.admin.leadUnit}
                                  </button>
                                )}
                              </div>
                              {accState && (
                                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold truncate max-w-full ${accState.pillClass}`}>
                                    {accState.label}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => setAssignModalCard(card)}
                                    className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-surface dark:bg-surface-dark hover:bg-action hover:text-white text-text-secondary dark:text-text-secondary-dark border border-border dark:border-border-dark transition-colors"
                                  >
                                    {accState.actionLabel}
                                  </button>
                                </div>
                              )}
                            </div>
                            {userRole === 'owner' && (
                              <button
                                type="button"
                                onClick={(e) => { e.stopPropagation(); handleDelete(card.slug, card.userId); }}
                                title={t.admin.deleteTitle}
                                className="absolute top-0 right-0 p-1.5 text-text-muted-subtle hover:text-error-text hover:bg-error-bg dark:hover:bg-error-bg-dark rounded-full transition-colors"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>

                          <div className={`grid ${userRole === 'owner' ? 'grid-cols-3' : 'grid-cols-2'} gap-2 pt-3 border-t border-border-subtle dark:border-border-dark`}>
                            <a
                              href={publicHref}
                              target="_blank"
                              rel="noreferrer"
                              className="py-2.5 px-2.5 rounded-xl text-xs font-bold bg-surface dark:bg-surface-dark text-text-primary dark:text-text-primary-dark hover:opacity-85 flex items-center justify-center gap-1 transition-all"
                            >
                              <ExternalLink className="w-3.5 h-3.5" /> {t.admin.open}
                            </a>
                            <button
                              type="button"
                              onClick={() => handleEdit(card.slug, card.userId)}
                              className="py-2.5 px-2.5 rounded-xl text-xs font-bold bg-action dark:bg-action-dark text-white hover:bg-action-hover dark:hover:bg-action-hover-dark flex items-center justify-center gap-1 shadow-sm transition-all"
                            >
                              <Edit3 className="w-3.5 h-3.5" /> {t.admin.edit}
                            </button>
                            {userRole === 'owner' && (
                              <button
                                type="button"
                                onClick={() => setStatusModalCard(card)}
                                className="py-2.5 px-2 rounded-xl text-xs font-bold bg-surface dark:bg-surface-dark text-text-secondary dark:text-text-secondary-dark hover:text-action flex items-center justify-center gap-1 transition-all"
                                title={t.admin.statusBtn}
                              >
                                <ShieldAlert className="w-3.5 h-3.5" /> {t.admin.statusBtn}
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    };

                    const branchSections = hasBranches
                      ? [
                          ...dashboardBranches.map((b) => ({
                            key: String(b.id),
                            branchId: String(b.id),
                            title: b.name,
                            meta: [b.address, b.phone].filter(Boolean).join(' · '),
                            cards: searchedCards.filter(c => String(c.branchId || '') === String(b.id)),
                          })),
                          {
                            key: 'unassigned',
                            branchId: '',
                            title: t.admin.unassignedTitle,
                            meta: t.admin.unassignedSubtitle,
                            cards: searchedCards.filter(c => !c.branchId || !branchMap.has(String(c.branchId))),
                          },
                        ].filter(sec => selectedBranchFilter === 'all' ? (sec.key !== 'unassigned' || sec.cards.length > 0) : sec.key === selectedBranchFilter)
                      : [];

                    return (
                      <div className="space-y-7">
                        {hasBranches && (
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setSelectedBranchFilter('all')}
                              className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold border transition-all ${
                                selectedBranchFilter === 'all'
                                  ? 'bg-action text-white border-action shadow-sm'
                                  : 'bg-card dark:bg-card-dark border-border dark:border-border-dark text-text-secondary hover:border-action/50'
                              }`}
                            >
                              {t.admin.allFilter} ({searchedCards.length})
                            </button>
                            {dashboardBranches.map((b) => {
                              const cnt = searchedCards.filter(c => String(c.branchId || '') === String(b.id)).length;
                              return (
                                <button
                                  key={b.id}
                                  type="button"
                                  onClick={() => setSelectedBranchFilter(String(b.id))}
                                  className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold border inline-flex items-center gap-1 transition-all ${
                                    selectedBranchFilter === String(b.id)
                                      ? 'bg-action text-white border-action shadow-sm'
                                      : 'bg-card dark:bg-card-dark border-border dark:border-border-dark text-text-secondary hover:border-action/50'
                                  }`}
                                >
                                  <MapPin className="w-3 h-3" /> {b.name} ({cnt})
                                </button>
                              );
                            })}
                            {searchedCards.some(c => !c.branchId || !branchMap.has(String(c.branchId))) && (
                              <button
                                type="button"
                                onClick={() => setSelectedBranchFilter('unassigned')}
                                className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold border transition-all ${
                                  selectedBranchFilter === 'unassigned'
                                    ? 'bg-action text-white border-action shadow-sm'
                                    : 'bg-card dark:bg-card-dark border-border dark:border-border-dark text-text-secondary hover:border-action/50'
                                }`}
                              >
                                {t.admin.unassignedTitle} ({searchedCards.filter(c => !c.branchId || !branchMap.has(String(c.branchId))).length})
                              </button>
                            )}
                          </div>
                        )}

                        {hasBranches ? (
                          branchSections.map((sec) => (
                            <section key={sec.key} className="space-y-4">
                              <div className="flex flex-wrap items-center justify-between gap-2.5 px-4 py-3 rounded-2xl bg-card/90 dark:bg-card-dark/90 ring-1 ring-black/[0.06] dark:ring-white/[0.08]">
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <span className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
                                    <MapPin className="w-4 h-4" />
                                  </span>
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-2">
                                      <h3 className="font-extrabold text-sm text-text-primary dark:text-text-primary-dark truncate">
                                        {sec.title}
                                      </h3>
                                      <span className="px-2 py-0.5 rounded-full bg-surface dark:bg-surface-dark text-[11px] font-bold text-text-muted">
                                        {sec.cards.length} {t.admin.branchMetaCards}
                                      </span>
                                    </div>
                                    {sec.meta && (
                                      <p className="text-[11px] text-text-muted truncate">{sec.meta}</p>
                                    )}
                                  </div>
                                </div>
                                {userRole === 'owner' && (
                                  <button
                                    type="button"
                                    onClick={() => setCreateCardModal({ isOpen: true, slug: '', userId: currentUserId, branchId: sec.branchId })}
                                    className="px-3.5 py-1.5 rounded-full bg-action/10 hover:bg-action text-action hover:text-white text-xs font-extrabold inline-flex items-center gap-1 transition-colors"
                                  >
                                    <Plus className="w-3.5 h-3.5" /> {t.admin.addCardToBranch}
                                  </button>
                                )}
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                {sec.cards.map(renderCardTile)}
                                {sec.cards.length === 0 && (
                                  <div className="col-span-full py-8 text-center text-xs text-text-muted bg-card/50 dark:bg-card-dark/40 rounded-2xl border border-dashed border-border dark:border-border-dark">
                                    Bu şubeye bağlı kartvizit henüz yok.
                                  </div>
                                )}
                              </div>
                            </section>
                          ))
                        ) : (
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                            {searchedCards.map(renderCardTile)}
                            {userRole === 'owner' && (
                              <button
                                type="button"
                                onClick={() => setCreateCardModal({ isOpen: true, slug: '', userId: currentUserId, branchId: '' })}
                                className="min-h-[156px] rounded-2xl border-2 border-dashed border-border dark:border-border-dark hover:border-action bg-card/40 dark:bg-card-dark/40 hover:bg-card dark:hover:bg-card-dark transition-all flex flex-col items-center justify-center gap-2 text-text-muted hover:text-action p-5"
                              >
                                <span className="w-10 h-10 rounded-full bg-surface dark:bg-surface-dark flex items-center justify-center">
                                  <Plus className="w-5 h-5" />
                                </span>
                                <span className="text-xs font-bold">Yeni Kartvizit Ekle</span>
                              </button>
                            )}
                          </div>
                        )}

                        {allValidCards.length === 0 && (
                          <div className="py-16 text-center text-text-muted dark:text-text-muted-dark bg-card dark:bg-card-dark rounded-3xl border-2 border-dashed border-border dark:border-border-dark px-6">
                            {userRole === 'owner' ? (
                              <>Henüz kartvizit yok. Başlamak için <strong>"Yeni Kartvizit"</strong> butonuna tıklayın.</>
                            ) : (
                              <>Henüz size atanmış bir kartvizit yok. Kurum yöneticiniz sizin için bir kartvizit oluşturduğunda burada görünecektir.</>
                            )}
                          </div>
                        )}

                        {userRole === 'owner' && (usersWithoutCards.length > 0 || pendingInvites.length > 0) && (
                          <div className="p-4 rounded-2xl bg-card/90 dark:bg-card-dark/90 ring-1 ring-black/[0.06] dark:ring-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="text-xs text-text-secondary dark:text-text-secondary-dark space-y-0.5">
                              <div className="font-extrabold text-text-primary dark:text-text-primary-dark">
                                Ekip Üyeleri &amp; Davet Durumu
                              </div>
                              <div>
                                {usersWithoutCards.length > 0 && (
                                  <span>Kartviziti henüz olmayan <b>{usersWithoutCards.length}</b> kayıtlı üye ({usersWithoutCards.map(u => u.userEmail).join(', ')})</span>
                                )}
                                {usersWithoutCards.length > 0 && pendingInvites.length > 0 && <span> · </span>}
                                {pendingInvites.length > 0 && (
                                  <span>Bekleyen <b>{pendingInvites.length}</b> davetiye</span>
                                )}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => navigate('/users')}
                              className="px-4 py-2 rounded-full bg-surface dark:bg-surface-dark hover:bg-action hover:text-white text-xs font-bold text-text-primary dark:text-text-primary-dark transition-colors whitespace-nowrap shrink-0"
                            >
                              Ekip &amp; Davetleri Yönet →
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })()}
              </>
              )}
              </div>
            </main>
          </div>
          <QuickStatusModal
            card={statusModalCard}
            allCards={cardList}
            isOpen={Boolean(statusModalCard)}
            onClose={() => setStatusModalCard(null)}
            apiCall={apiCall}
            onUpdated={fetchCardList}
            showAlert={showAlert}
          />
          {/* Modals */}
          {actionSelectionModal.isOpen && (
            <div className="fixed inset-0 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4 z-50">
              <div className="bg-card dark:bg-card-dark rounded-card shadow-2xl border border-border dark:border-border-dark max-w-md w-full p-6">
                <h3 className="text-lg font-extrabold text-text-primary dark:text-text-primary-dark mb-4">Ne yapmak istersiniz?</h3>
                <div className="space-y-3">
                  <button
                    onClick={() => {
                      setActionSelectionModal({ isOpen: false });
                      setShowInviteModal(true);
                    }}
                    className="w-full px-4 py-3 bg-action dark:bg-action-dark text-white rounded-full font-bold hover:bg-action-hover dark:hover:bg-action-hover-dark flex items-center justify-center gap-2"
                  >
                    <Users className="w-4 h-4" /> Ekip Üyesi Davet Et
                  </button>
                  <button
                    onClick={() => {
                      setActionSelectionModal({ isOpen: false });
                      setShowCreateUserModal(true);
                    }}
                    className="w-full px-4 py-3 bg-confirm dark:bg-confirm-dark text-confirm-text dark:text-confirm-text-dark rounded-button font-medium hover:bg-confirm-hover dark:hover:bg-confirm-hover-dark flex items-center justify-center gap-2"
                  >
                    <User className="w-4 h-4" /> Kullanıcı Oluştur
                  </button>
                </div>
                <button
                  onClick={() => setActionSelectionModal({ isOpen: false })}
                  className="w-full mt-4 px-4 py-2 bg-surface dark:bg-surface-dark text-text-primary dark:text-text-secondary-dark rounded-button font-medium hover:bg-surface dark:hover:bg-surface-dark"
                >
                  İptal
                </button>
              </div>
            </div>
          )}
          {/* Invite User Modal */}
          {showInviteModal && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
              <div className="bg-card dark:bg-card-dark rounded-card shadow-xl max-w-md w-full p-6">
                <h3 className="text-lg font-bold text-text-primary dark:text-text-primary-dark mb-4">Ekip Üyesi Davet Et</h3>
                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-medium text-text-primary dark:text-text-secondary-dark mb-2 block">E-posta Adresi</label>
                    <input
                      type="email"
                      value={newInvitation.email}
                      onChange={(e) => setNewInvitation({ ...newInvitation, email: e.target.value })}
                      className="w-full px-4 py-2.5 rounded-input border border-border dark:border-border-dark bg-input-bg dark:bg-input-bg-dark text-text-primary dark:text-text-primary-dark focus:outline-none focus:ring-2 focus:ring-2 focus:ring-focus-ring dark:focus:ring-focus-ring-dark focus:border-action dark:focus:border-action-dark"
                      placeholder="ornek@sirketiniz.com"
                    />
                    <p className="text-xs text-text-muted dark:text-text-muted-dark mt-1">Bu adrese katılım daveti gönderilecektir</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-text-primary dark:text-text-secondary-dark mb-2 block">Rol</label>
                    <select
                      value={newInvitation.role}
                      onChange={(e) => setNewInvitation({ ...newInvitation, role: e.target.value })}
                      className="w-full px-4 py-2.5 rounded-input border border-border dark:border-border-dark bg-input-bg dark:bg-input-bg-dark text-text-primary dark:text-text-primary-dark focus:outline-none focus:ring-2 focus:ring-2 focus:ring-focus-ring dark:focus:ring-focus-ring-dark focus:border-action dark:focus:border-action-dark"
                    >
                      <option value="member">Üye</option>
                      <option value="owner">Yönetici</option>
                    </select>
                  </div>
                </div>
                <div className="flex gap-3 mt-6">
                  <button
                    onClick={() => {
                      setShowInviteModal(false);
                      setNewInvitation({ email: '', role: 'member' });
                    }}
                    className="flex-1 px-4 py-2.5 bg-surface dark:bg-surface-dark text-text-primary dark:text-text-secondary-dark rounded-button font-medium hover:bg-surface dark:hover:bg-surface-dark"
                  >
                    İptal
                  </button>
                  <button
                    onClick={handleSendInvitation}
                    disabled={isSavingUser}
                    className="flex-1 px-4 py-2.5 bg-action dark:bg-action-dark text-white rounded-button font-bold hover:bg-action-hover dark:hover:bg-action-hover-dark disabled:opacity-50"
                  >
                    {isSavingUser ? 'Gönderiliyor...' : 'Davet Gönder'}
                  </button>
                </div>
              </div>
            </div>
          )}
          {/* Create User Modal */}
          {showCreateUserModal && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
              <div className="bg-card dark:bg-card-dark rounded-card shadow-xl max-w-md w-full p-6">
                <h3 className="text-lg font-bold text-text-primary dark:text-text-primary-dark mb-4">Yeni Kullanıcı Oluştur</h3>
                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-medium text-text-primary dark:text-text-secondary-dark mb-2 block">Email</label>
                    <input
                      type="email"
                      value={newUser.email}
                      onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                      className="w-full px-4 py-2.5 rounded-input border border-border dark:border-border-dark bg-input-bg dark:bg-input-bg-dark text-text-primary dark:text-text-primary-dark focus:outline-none focus:ring-2 focus:ring-2 focus:ring-focus-ring dark:focus:ring-focus-ring-dark focus:border-action dark:focus:border-action-dark"
                      placeholder="user@example.com"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-text-primary dark:text-text-secondary-dark mb-2 block">Şifre</label>
                    <input
                      type="password"
                      value={newUser.password}
                      onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                      className="w-full px-4 py-2.5 rounded-input border border-border dark:border-border-dark bg-input-bg dark:bg-input-bg-dark text-text-primary dark:text-text-primary-dark focus:outline-none focus:ring-2 focus:ring-2 focus:ring-focus-ring dark:focus:ring-focus-ring-dark focus:border-action dark:focus:border-action-dark"
                      placeholder="En az 8 karakter"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-text-primary dark:text-text-secondary-dark mb-2 block">Rol</label>
                    <select
                      value={newUser.role}
                      onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}
                      className="w-full px-4 py-2.5 rounded-input border border-border dark:border-border-dark bg-input-bg dark:bg-input-bg-dark text-text-primary dark:text-text-primary-dark focus:outline-none focus:ring-2 focus:ring-2 focus:ring-focus-ring dark:focus:ring-focus-ring-dark focus:border-action dark:focus:border-action-dark"
                    >
                      <option value="member">Üye</option>
                      <option value="owner">Yönetici</option>
                    </select>
                  </div>
                </div>
                <div className="flex gap-3 mt-6">
                    <button
                      onClick={() => {
                        setShowCreateUserModal(false);
                        setNewUser({ email: '', password: '', role: 'member' });
                      }}
                      className="flex-1 px-4 py-2.5 bg-surface dark:bg-surface-dark text-text-primary dark:text-text-secondary-dark rounded-button font-medium hover:bg-surface dark:hover:bg-surface-dark"
                    >
                      İptal
                    </button>
                    <button
                      onClick={handleCreateUser}
                      disabled={isSavingUser}
                      className="flex-1 px-4 py-2.5 bg-action dark:bg-action-dark text-white rounded-button font-bold hover:bg-action-hover dark:hover:bg-action-hover-dark disabled:opacity-50"
                    >
                      {isSavingUser ? 'Oluşturuluyor...' : 'Kullanıcı Oluştur'}
                    </button>
                </div>
              </div>
            </div>
          )}
          <VersionBadge />
          <Modal isOpen={modal.isOpen} onClose={closeModal} type={modal.type} title={modal.title} message={modal.message} onConfirm={modal.onConfirm} confirmText={modal.confirmText} cancelText={modal.cancelText} />
          <CreateCardWizardModal
            isOpen={createCardModal.isOpen}
            onClose={handleCreateCardCancel}
            apiCall={apiCall}
            orgSlug={settings?.org_slug || cardList?.[0]?.orgSlug || 'firma'}
            orgName={settings?.default_organisation || ''}
            branches={dashboardBranches}
            orgUsers={groupedUsers.filter(u => u.userId).map(u => ({ userId: u.userId, userEmail: u.userEmail, userRole: u.userRole }))}
            currentUserId={currentUserId}
            defaultBranchId={createCardModal.branchId || ''}
            defaultTemplateFn={() => getDefaultTemplate(settings)}
            cardList={cardList}
            showAlert={showAlert}
            onCreated={(newSlug, targetUid, openEditor) => {
              fetchCardList();
              refreshDashboardMeta();
              if (openEditor && newSlug) {
                handleEdit(newSlug, targetUid);
              }
            }}
          />
          <CardAssignModal
            card={assignModalCard}
            onClose={() => setAssignModalCard(null)}
            apiCall={apiCall}
            orgUsers={groupedUsers.filter(u => u.userId).map(u => ({ userId: u.userId, userEmail: u.userEmail, userRole: u.userRole }))}
            branches={dashboardBranches}
            orgName={settings?.default_organisation || ''}
            orgSlug={settings?.org_slug || cardList?.[0]?.orgSlug || ''}
            onAssigned={() => {
              fetchCardList();
              refreshDashboardMeta();
            }}
          />
        </>
        );
      })()}
      {view === 'member-empty' && (
        <>
          <div className="min-h-screen bg-main dark:bg-main-dark bg-main-texture flex items-center justify-center p-6">
            <div className="bg-card dark:bg-card-dark rounded-card shadow-lg max-w-md w-full p-8 text-center">
              <div className="w-16 h-16 bg-link-bg dark:bg-link-bg-dark rounded-full flex items-center justify-center mx-auto mb-4">
                <User className="w-8 h-8 text-action dark:text-action-dark" />
              </div>
              <h2 className="text-xl font-bold text-text-primary dark:text-text-primary-dark mb-2">Henüz size atanmış bir kartvizit yok</h2>
              <p className="text-text-secondary dark:text-text-muted-dark mb-6">Kurum yöneticiniz sizin için bir dijital kartvizit oluşturduğunda buradan bilgilerinizi düzenleyebilir ve gelen lead’lerinizi takip edebilirsiniz.</p>
              <button
                onClick={() => navigate('/people?tab=leads')}
                className="w-full px-4 py-3 bg-action dark:bg-action-dark text-white rounded-button font-bold hover:bg-action-hover dark:hover:bg-action-hover-dark flex items-center justify-center gap-2"
              >
                <Sparkles className="w-4 h-4" /> Lead Panelimi Aç
              </button>
              <button
                onClick={() => navigate('/account')}
                className="w-full mt-3 px-4 py-2 bg-surface dark:bg-surface-dark text-text-primary dark:text-text-secondary-dark rounded-button font-medium hover:bg-surface dark:hover:bg-surface-dark"
              >
                Hesap Ayarları
              </button>
              <button
                onClick={handleLogout}
                className="w-full mt-3 px-4 py-2 bg-surface dark:bg-surface-dark text-text-primary dark:text-text-secondary-dark rounded-button font-medium hover:bg-surface dark:hover:bg-surface-dark"
              >
                Çıkış Yap
              </button>
            </div>
          </div>
          <Modal 
            isOpen={createCardModal.isOpen} 
            onClose={handleCreateCardCancel} 
            type="info" 
            title="Yeni Kartvizit Oluştur" 
            message="Yeni kartvizit için kısa bir URL girin (örn. 'ahmet-yilmaz'):"
            inputLabel="Kartvizit URL"
            inputPlaceholder="ahmet-yilmaz"
            urlPreviewPrefix={`${typeof window !== 'undefined' ? window.location.origin : 'https://kardly.site'}/${settings?.org_slug || cardList?.[0]?.orgSlug || 'firma'}/`}
            inputValue={createCardModal.slug}
            onInputChange={(value) => setCreateCardModal(prev => ({ ...prev, slug: value }))}
            onConfirm={handleCreateCardConfirm}
            confirmText="Oluştur"
            cancelText="İptal"
          />
          <Modal isOpen={modal.isOpen} onClose={closeModal} type={modal.type} title={modal.title} message={modal.message} onConfirm={modal.onConfirm} confirmText={modal.confirmText} cancelText={modal.cancelText} />
        </>
      )}
      {view === 'admin-editor' && (
        <>
          <EditorView 
            data={data} 
            setData={setData} 
            onBack={() => { setDashboardTab('cards'); navigate('/people'); fetchCardList(); }} 
            onOpenPanelTab={(tab) => { setDashboardTab(tab); setMobileMenuOpen(false); navigate('/people'); fetchCardList(); }}
            onSave={handleSave}
            slug={currentSlug}
            settings={settings}
            csrfToken={csrfToken}
            apiCall={apiCall}
            userRole={userRole}
            cardList={cardList}
            showAlert={showAlert}
            darkMode={darkMode}
            toggleDarkMode={toggleDarkMode}
            isSaving={isSaving}
            isSuccess={isSuccess}
            onLogout={userRole === 'member' ? handleLogout : undefined}
            onAccount={() => navigate('/account')}
          />
          <VersionBadge />
          <Modal isOpen={modal.isOpen} onClose={closeModal} type={modal.type} title={modal.title} message={modal.message} onConfirm={modal.onConfirm} confirmText={modal.confirmText} cancelText={modal.cancelText} />
        </>
      )}
      {view === 'admin-settings' && (
        <>
          <SettingsView
            settings={settings}
            setSettings={setSettings}
            apiCall={apiCall}
            csrfToken={csrfToken}
            onBack={() => { navigate('/people'); fetchCardList(); }}
            onSave={async () => {
              await fetchSettings();
              fetchCardList();
            }}
            onRefreshSettings={fetchSettings}
            showAlert={showAlert}
            showConfirm={showConfirm}
          />
          <Modal isOpen={modal.isOpen} onClose={closeModal} type={modal.type} title={modal.title} message={modal.message} onConfirm={modal.onConfirm} confirmText={modal.confirmText} cancelText={modal.cancelText} />
        </>
      )}
      {view === 'super-admin' && (
        <>
          <SuperAdminPanel
            apiCall={apiCall}
            showAlert={showAlert}
            onNavigate={navigate}
            onLogout={handleLogout}
            currentUserEmail={currentUserEmail}
            hasOrganisation={userRole !== 'super_admin'}
          />
          <Modal isOpen={modal.isOpen} onClose={closeModal} type={modal.type} title={modal.title} message={modal.message} onConfirm={modal.onConfirm} confirmText={modal.confirmText} cancelText={modal.cancelText} />
        </>
      )}
      {view === 'user-management' && (
        <>
          <UserManagementView
            apiCall={apiCall}
            userRole={userRole}
            onBack={() => { navigate('/people'); fetchCardList(); }}
            showAlert={showAlert}
            showConfirm={showConfirm}
          />
          <Modal isOpen={modal.isOpen} onClose={closeModal} type={modal.type} title={modal.title} message={modal.message} onConfirm={modal.onConfirm} confirmText={modal.confirmText} cancelText={modal.cancelText} />
        </>
      )}
    </>
  );

  return (
    <LangContext.Provider value={{ lang, setLang: handleChangeLang }}>
      <DemoModeBanner />
      <Routes>
        {/* Admin routes - must come before public routes to prevent matching */}
        <Route path="/login" element={renderAdminViews()} />
        <Route path="/register" element={renderAdminViews()} />
        <Route path="/setup" element={renderAdminViews()} />
        <Route path="/forgot-password" element={renderAdminViews()} />
        <Route path="/reset-password/:token" element={renderAdminViews()} />
        <Route path="/verify-email/:token" element={renderAdminViews()} />
        <Route path="/account" element={renderAdminViews()} />
        <Route path="/people/edit/:slug" element={renderAdminViews()} />
        <Route path="/people" element={renderAdminViews()} />
        <Route path="/settings" element={renderAdminViews()} />
        <Route path="/super-admin" element={renderAdminViews()} />
        <Route path="/users" element={renderAdminViews()} />
        <Route path="/cards" element={renderAdminViews()} />
        <Route path="/nasil-calisir" element={renderAdminViews()} />
        <Route path="/how-it-works" element={renderAdminViews()} />
        <Route path="/" element={renderAdminViews()} />
        {/* Invitation acceptance route - must come before public card routes */}
        <Route path="/invite/:token" element={
          <InvitationAcceptance
            apiCall={apiCall}
            showAlert={showAlert}
            API_ENDPOINT={API_ENDPOINT}
          />
        } />
        {/* Custom-domain corporate mini-site aliases */}
        {customOrg?.orgSlug && (
          <>
            <Route path="/kurum" element={<TeamDirectoryView orgSlug={customOrg.orgSlug} onNavigate={navigate} isCustomDomain={true} />} />
            <Route path="/ekip" element={<TeamDirectoryView orgSlug={customOrg.orgSlug} onNavigate={navigate} isCustomDomain={true} />} />
          </>
        )}
        {/* Public corporate mini-site & team directory - must come before orgSlug/cardSlug */}
        <Route path="/:orgSlug/kurum" element={<TeamDirectoryRoute customOrg={customOrg} />} />
        <Route path="/:orgSlug/ekip" element={<TeamDirectoryRoute customOrg={customOrg} />} />
        {/* Public card routes - org-scoped must come before single slug */}
        <Route path="/:orgSlug/:cardSlug" element={
          <PublicCardRoute 
            view={view}
            isPublicLoading={isPublicLoading}
            error={error}
            data={data}
            settings={settings}
            customOrg={customOrg}
            darkMode={darkMode}
            toggleDarkMode={toggleDarkMode}
            showAlert={showAlert}
            fetchCardByOrgAndSlug={fetchCardByOrgAndSlug}
            fetchCardByShortCode={fetchCardByShortCode}
            fetchPublicCard={fetchPublicCard}
            globalDeferredPrompt={globalDeferredPrompt}
            clearGlobalDeferredPrompt={() => {
              if (typeof window !== 'undefined') window.__kardlyDeferredPrompt = null;
              setGlobalDeferredPrompt(null);
            }}
            onGlobalPwaInstalled={() => setGlobalIsPwaInstalled(true)}
          />
        } />
        {/* Public card route - matches short code or legacy slug (or org slug on custom domain) */}
        <Route path="/:slug" element={
          <PublicCardRoute 
            view={view}
            isPublicLoading={isPublicLoading}
            error={error}
            data={data}
            settings={settings}
            customOrg={customOrg}
            darkMode={darkMode}
            toggleDarkMode={toggleDarkMode}
            showAlert={showAlert}
            fetchCardByOrgAndSlug={fetchCardByOrgAndSlug}
            fetchCardByShortCode={fetchCardByShortCode}
            fetchPublicCard={fetchPublicCard}
            globalDeferredPrompt={globalDeferredPrompt}
            clearGlobalDeferredPrompt={() => {
              if (typeof window !== 'undefined') window.__kardlyDeferredPrompt = null;
              setGlobalDeferredPrompt(null);
            }}
            onGlobalPwaInstalled={() => setGlobalIsPwaInstalled(true)}
          />
        } />
        {/* Catch-all for other routes */}
        <Route path="*" element={renderAdminViews()} />
      </Routes>
      {/* Native Mobile App Bottom Navigation Bar (Authenticated Panels) */}
      {isAuthenticated && ['admin-dashboard', 'admin-settings', 'admin-users', 'account-settings', 'admin-super'].includes(view) && (
        <div className="sm:hidden fixed bottom-0 inset-x-0 z-40">
          <nav
            aria-label="Mobil Uygulama Menüsü"
            className="w-full bg-card/95 dark:bg-card-dark/95 backdrop-blur-xl border-t border-border dark:border-border-dark px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_-6px_rgba(17,22,51,0.12)]"
          >
            <div className={`grid ${userRole === 'owner' ? 'grid-cols-5' : 'grid-cols-4'} gap-1`}>
              {[
                { id: 'home', label: t.admin.mainMenu, Icon: LayoutGrid, active: view === 'admin-dashboard' && mobileMenuOpen, onClick: () => { setMobileMenuOpen(true); navigate('/people'); window.scrollTo(0, 0); } },
                { id: 'cards', label: t.admin.tabs.cards, Icon: Users, active: view === 'admin-dashboard' && !mobileMenuOpen && dashboardTab === 'cards', onClick: () => { setDashboardTab('cards'); setMobileMenuOpen(false); navigate('/people'); window.scrollTo(0, 0); } },
                { id: 'leads', label: 'Lead', Icon: Sparkles, active: view === 'admin-dashboard' && !mobileMenuOpen && dashboardTab === 'leads', onClick: () => { setDashboardTab('leads'); setMobileMenuOpen(false); navigate('/people'); window.scrollTo(0, 0); } },
                ...(userRole === 'owner'
                  ? [{ id: 'settings', label: t.settings.saveMobile === 'Save' ? 'Settings' : (lang === 'de' ? 'Einstellungen' : 'Ayarlar'), Icon: Settings, active: view === 'admin-settings', onClick: () => { navigate('/settings'); window.scrollTo(0, 0); } }]
                  : []),
                { id: 'account', label: t.admin.account, Icon: User, active: view === 'account-settings', onClick: () => { navigate('/account'); window.scrollTo(0, 0); } },
              ].map(({ id: navId, label, Icon, active, onClick }) => (
                <button
                  key={navId}
                  type="button"
                  onClick={onClick}
                  className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-2xl transition-all active:scale-95 ${
                    active
                      ? 'text-action bg-action/10 font-extrabold'
                      : 'text-text-muted dark:text-text-muted-dark font-semibold'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="text-[10px] leading-tight truncate max-w-full">{label}</span>
                </button>
              ))}
            </div>
          </nav>
        </div>
      )}
      <MobilePwaInstallModal
        deferredPrompt={globalDeferredPrompt}
        clearDeferredPrompt={() => setGlobalDeferredPrompt(null)}
        isPwaInstalled={globalIsPwaInstalled}
      />
    </LangContext.Provider>
  );
}

function TeamDirectoryRoute({ customOrg }) {
  const { orgSlug } = useParams();
  const navigate = useNavigate();
  return <TeamDirectoryView orgSlug={orgSlug} onNavigate={navigate} isCustomDomain={Boolean(customOrg?.orgSlug && customOrg.orgSlug === orgSlug)} />;
}

function PublicCardRoute({ view, isPublicLoading, error, data, settings, customOrg, darkMode, toggleDarkMode, showAlert, fetchCardByOrgAndSlug, fetchCardByShortCode, fetchPublicCard, globalDeferredPrompt, clearGlobalDeferredPrompt, onGlobalPwaInstalled }) {
  const params = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  
  
  // Track the last fetched pathname + customOrg key to prevent duplicate fetches
  const lastFetchedPathRef = useRef(null);
  
  // Apply app theme variant class to body for CSS overrides (swiish|minimal|custom)
  // This ensures the theme is applied to public cards the same way as admin views
  useEffect(() => {
    const variant = settings?.theme_variant || 'kardly';
    document.body.classList.remove('theme-swiish', 'theme-kardly', 'theme-indigo', 'theme-sunset', 'theme-minimal', 'theme-custom');
    document.body.classList.add(`theme-${variant}`);
    applyThemeCssVars(variant);
  }, [settings]);
  
  // Fetch the card when the route changes
  useEffect(() => {
    const path = location.pathname;
    const fetchKey = `${path}::${customOrg?.orgSlug || ''}`;
    
    // Single guard: skip if we've already fetched for this exact pathname + org context
    if (lastFetchedPathRef.current === fetchKey) {
      return;
    }
    
    // Parse route to determine fetch strategy
    const pathParts = path.substring(1).split('/').filter(p => p);
    const isShortCode = pathParts.length === 1 && /^[a-zA-Z0-9]{7}$/.test(pathParts[0]) && pathParts[0] !== 'account';
    const isOrgScoped = pathParts.length === 2 && pathParts[0] && pathParts[1] && !path.startsWith('/reset-password/') && !path.startsWith('/verify-email/');
    const isLegacy = pathParts.length === 1 && !isShortCode;
    
    // Mark this path as being fetched BEFORE calling fetch (prevents race conditions)
    lastFetchedPathRef.current = fetchKey;
    
    // Fetch based on route type
    if (isShortCode && fetchCardByShortCode) {
      fetchCardByShortCode(pathParts[0]);
    } else if (isOrgScoped && fetchCardByOrgAndSlug) {
      fetchCardByOrgAndSlug(pathParts[0], pathParts[1]);
    } else if (isLegacy && customOrg?.orgSlug && fetchCardByOrgAndSlug) {
      fetchCardByOrgAndSlug(customOrg.orgSlug, pathParts[0]);
    } else if (isLegacy && fetchPublicCard) {
      fetchPublicCard(pathParts[0]);
    } else {
      console.error('[PublicCardRoute] No valid fetch strategy for path:', path);
      // Reset ref if we can't fetch (allows retry on next render if functions become available)
      lastFetchedPathRef.current = null;
    }
  }, [location.pathname, customOrg?.orgSlug, fetchCardByOrgAndSlug, fetchCardByShortCode, fetchPublicCard]);
  
  // Show loading state while fetching card
  const pathParts = location.pathname.substring(1).split('/').filter(p => p);
  const hasPublicRouteParams = params.slug || params.cardSlug || params.orgSlug || pathParts.length > 0;
  
  if (isPublicLoading || ((view === 'loading' || view === 'public-loading') && hasPublicRouteParams)) {
    return (
      <div className="min-h-screen bg-main dark:bg-main-dark bg-main-texture flex justify-center items-center">
        <div className="text-text-muted-subtle dark:text-text-muted-dark">Yükleniyor...</div>
      </div>
    );
  }
  
  // Show 404 if card not found
  if (view === '404') {
    return (
      <div className="min-h-screen bg-main dark:bg-main-dark bg-main-texture flex justify-center items-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-text-primary dark:text-text-primary-dark mb-2">Kartvizit Bulunamadı</h1>
          <p className="text-text-secondary dark:text-text-muted-dark">{error === 'Card not found' ? 'Aradığınız kartvizit bulunamadı.' : (error || 'Aradığınız kartvizit bulunamadı.')}</p>
        </div>
      </div>
    );
  }
  
  // Show card when loaded
  if (view === 'public-card' && data && data.personal) {
    if (data.status === 'suspended') {
      return <SuspendedCardView data={data} settings={settings} onNavigate={navigate} />;
    }
    return (
      <div className="min-h-screen bg-main dark:bg-main-dark bg-main-texture flex justify-center items-start lg:items-center p-0 lg:p-8">
        <div className="w-full max-w-md bg-card dark:bg-card-dark min-h-screen lg:min-h-0 lg:h-auto lg:rounded-page shadow-2xl overflow-hidden relative animate-in fade-in duration-500 flex flex-col">
          <div className="flex-1">
            <CardDisplay
              data={data}
              settings={settings}
              darkMode={darkMode}
              toggleDarkMode={toggleDarkMode}
              showAlert={showAlert}
              isPublicView={true}
              publicSlug={params.cardSlug || params.slug || pathParts[pathParts.length - 1] || ''}
              globalDeferredPrompt={globalDeferredPrompt}
              clearGlobalDeferredPrompt={clearGlobalDeferredPrompt}
              onGlobalPwaInstalled={onGlobalPwaInstalled}
            />
          </div>
        </div>
      </div>
    );
  }
  
  // Default: show loading (shouldn't reach here, but safety net)
  return (
    <div className="min-h-screen bg-main dark:bg-main-dark bg-main-texture flex justify_center items-center">
      <div className="text-text-muted-subtle dark:text-text-muted-dark">Yükleniyor...</div>
    </div>
  );
}

function CardDisplay({ data, settings, darkMode, toggleDarkMode, showAlert, isPublicView = false, publicSlug = '', globalDeferredPrompt = null, clearGlobalDeferredPrompt = null, onGlobalPwaInstalled = null }) {
  const { lang, setLang } = useLang();
  const tPub = TRANSLATIONS[lang]?.publicCard || TRANSLATIONS.tr.publicCard;
  const { personal = {}, contact = {}, social = {}, images = {}, theme = { color: 'indigo' }, links = [], privacy = {}, sendDetails = {} } = data;
  const themeColor = settings?.theme_colors?.find(c => c.name === theme.color);
  const [showQR, setShowQR] = useState(false);
  const [bioExpanded, setBioExpanded] = useState(false);
  const [classicInlineQrUrl, setClassicInlineQrUrl] = useState('');
  const [qrMode, setQrMode] = useState(() => {
    if (typeof navigator !== 'undefined') {
      return navigator.onLine ? 'simple' : 'rich';
    }
    return 'simple';
  });
  const [qrSimpleDataUrl, setQrSimpleDataUrl] = useState('');
  const [qrRichDataUrl, setQrRichDataUrl] = useState('');
  const [offlineQrPayload, setOfflineQrPayload] = useState(null);
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [qrError, setQrError] = useState(null);
  const [contactRevealed, setContactRevealed] = useState(false);
  const [showSendOptions, setShowSendOptions] = useState(false);
  const [showLeadModal, setShowLeadModal] = useState(false);
  const [showScannerFromCard, setShowScannerFromCard] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isPwaInstalled, setIsPwaInstalled] = useState(false);

  const trackCardEvent = useCallback((eventType, meta = '') => {
    if (!isPublicView) return;
    const pathParts = typeof window !== 'undefined' ? window.location.pathname.substring(1).split('/').filter(Boolean) : [];
    const shortCodeMatch = pathParts.length === 1 && /^[a-zA-Z0-9]{7}$/.test(pathParts[0]) ? pathParts[0] : '';
    const slugParam = publicSlug || (pathParts.length >= 2 ? pathParts[1] : (!shortCodeMatch ? pathParts[0] : ''));
    const orgParam = data._orgSlug || (pathParts.length >= 2 ? pathParts[0] : '');
    fetch('/api/analytics/event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        eventType,
        slug: slugParam,
        shortCode: data._shortCode || shortCodeMatch,
        orgSlug: orgParam,
        meta,
      }),
    }).catch(() => {});
  }, [isPublicView, publicSlug, data._orgSlug, data._shortCode]);

  useEffect(() => {
    if (!isPublicView) return;
    trackCardEvent('view');
    if (typeof window !== 'undefined') {
      const sp = new URLSearchParams(window.location.search);
      if (sp.get('src') === 'qr') {
        trackCardEvent('qr_scan');
      }
    }
  }, [isPublicView, trackCardEvent]);
  
  // Lead capture deep links, using the card owner's contact details
  const ownerPhone = contact.phone || '';
  const ownerEmail = contact.email || '';
  // Extract digits only from E.164 format (e.g., +447779331447 -> 447779331447)
  // This works for both E.164 (+44...) and legacy formats
  const ownerPhoneDigits = ownerPhone.replace(/\D/g, '');

  const whatsappLink = ownerPhoneDigits && ownerPhoneDigits.length >= 8
    ? `https://wa.me/${ownerPhoneDigits}?text=${encodeURIComponent(
        'Merhaba, Kardly.site kartvizitinizi inceledim. İletişim bilgilerimi paylaşmak isterim:\nAd Soyad: ...\nTelefon: ...'
      )}`
    : null;

  const emailLink = ownerEmail
    ? `mailto:${ownerEmail}?subject=${encodeURIComponent(
        'İletişim Bilgilerim (Kardly.site)'
      )}&body=${encodeURIComponent(
        'Merhaba, Kardly.site kartvizitinizi inceledim.\nAd Soyad: ...\nTelefon: ...\nE-posta: ...'
      )}`
    : null;

  const dropCallLink = ownerPhone ? `tel:${ownerPhone}` : null;

  // "Bilgilerini Gönder" visibility, gated by per-card master + per-channel toggles.
  // Use `!== false` so cards saved before this feature existed keep their current
  // (fully enabled) behaviour.
  const sendDetailsEnabled = sendDetails.enabled !== false;
  const showWhatsappOption = sendDetailsEnabled && sendDetails.whatsapp !== false && !!whatsappLink;
  const showEmailSendOption = sendDetailsEnabled && sendDetails.email !== false && !!emailLink;
  const showDropCallOption = sendDetailsEnabled && sendDetails.call !== false && !!dropCallLink;
  const showSendDetailsBlock = showWhatsappOption || showEmailSendOption || showDropCallOption;

  // Helper functions for obfuscation
  const obfuscateContact = (value) => {
    if (!value) return '';
    return btoa(value);
  };
  
  const deobfuscateContact = (obfuscated) => {
    if (!obfuscated) return '';
    try {
      return atob(obfuscated);
    } catch (e) {
      return '';
    }
  };
  
  // Apply app theme variant class to body for CSS overrides (swiish|minimal|custom)
  // This ensures the theme is applied when CardDisplay renders (both in editor preview and public view)
  useEffect(() => {
    const variant = settings?.theme_variant || 'kardly';
    document.body.classList.remove('theme-swiish', 'theme-kardly', 'theme-indigo', 'theme-sunset', 'theme-minimal', 'theme-custom');
    document.body.classList.add(`theme-${variant}`);
    applyThemeCssVars(variant);
  }, [settings]);

  // Collapse the send-options panel if the block becomes hidden (e.g. while editing
  // toggles live in the editor preview) so it never opens onto an empty panel.
  useEffect(() => {
    if (!showSendDetailsBlock && showSendOptions) {
      setShowSendOptions(false);
    }
  }, [showSendDetailsBlock, showSendOptions]);
  
  // UPDATED: Set Title
  useEffect(() => {
    const firstName = sanitizeText(personal.firstName || '');
    const lastName = sanitizeText(personal.lastName || '');
    if (firstName || lastName) {
      document.title = `${firstName} ${lastName}`;
    }
  }, [personal]);

  // Dynamic per-card manifest link (supports both /{orgSlug}/{cardSlug} and /{shortCode|slug})
  useEffect(() => {
    if (!isPublicView || typeof window === 'undefined' || typeof document === 'undefined') return;
    const path = window.location.pathname || '';
    const parts = path.replace(/^\/+|\/+$/g, '').split('/').filter(Boolean);
    const reserved = ['admin', 'login', 'register', 'setup', 'people', 'users', 'settings', 'account', 'super-admin', 'forgot-password', 'reset-password', 'verify-email', 'invite', 'cards', 'nasil-calisir', 'how-it-works'];
    let dynamicHref = null;
    if (parts.length === 1 && !reserved.includes(parts[0])) {
      dynamicHref = `/manifest/${parts[0]}.json`;
    } else if (parts.length === 2 && !reserved.includes(parts[0]) && parts[1] !== 'kurum' && parts[1] !== 'ekip') {
      dynamicHref = `/manifest/${parts[0]}/${parts[1]}.json`;
    }
    if (!dynamicHref) return;

    const head = document.head;
    let link = document.querySelector('link[rel="manifest"]');

    if (!link) {
      link = document.createElement('link');
      link.setAttribute('rel', 'manifest');
      head.appendChild(link);
    }

    if (link.getAttribute('href') !== dynamicHref) {
      link.setAttribute('href', dynamicHref);
    }
  }, [isPublicView, publicSlug]);

  // Keep MobilePwaInstallModal synced with this specific employee card identity
  useEffect(() => {
    if (!isPublicView || typeof window === 'undefined') return;
    const fullName = sanitizeText(`${personal.firstName || ''} ${personal.lastName || ''}`).trim();
    const cardContextDetail = fullName
      ? {
          cardName: fullName,
          cardTitle: sanitizeText(personal.title || ''),
          cardCompany: sanitizeText(personal.company || data?._orgBrand?.companyName || ''),
          cardAvatar: images?.avatar || data?._orgBrand?.logoUrl || '',
        }
      : null;
    window.__kardlyCardPwaContext = cardContextDetail;
    window.dispatchEvent(new CustomEvent('kardly-card-pwa-context', { detail: cardContextDetail }));
    return () => {
      window.__kardlyCardPwaContext = null;
      window.dispatchEvent(new CustomEvent('kardly-card-pwa-context', { detail: null }));
    };
  }, [isPublicView, personal, images, data]);

  // Handle PWA install prompt (keep button visible until actually installed)
  useEffect(() => {
    const handleBeforeInstall = (e) => {
      e.preventDefault();
      if (typeof window !== 'undefined') window.__kardlyDeferredPrompt = e;
      setDeferredPrompt(e);
    };

    const handlePromptReady = () => {
      if (typeof window !== 'undefined' && window.__kardlyDeferredPrompt) {
        setDeferredPrompt(window.__kardlyDeferredPrompt);
      }
    };

    const handleAppInstalled = () => {
      if (typeof window !== 'undefined') window.__kardlyDeferredPrompt = null;
      setIsPwaInstalled(true);
      setDeferredPrompt(null);
      if (onGlobalPwaInstalled) onGlobalPwaInstalled();
    };

    const checkStandalone = () => {
      const isStandalone =
        window.matchMedia('(display-mode: standalone)').matches ||
        window.navigator.standalone === true;
      if (isStandalone) {
        setIsPwaInstalled(true);
      }
    };

    checkStandalone();
    if (typeof window !== 'undefined' && window.__kardlyDeferredPrompt) {
      setDeferredPrompt(window.__kardlyDeferredPrompt);
    }

    // Set up event listeners
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('kardly-install-prompt-ready', handlePromptReady);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('kardly-install-prompt-ready', handlePromptReady);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, [onGlobalPwaInstalled]);

  const shouldShowInstallButton = isPublicView || !isPwaInstalled;

  // Track online/offline status for UI
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Handle robots meta tag
  useEffect(() => {
    if (privacy.blockRobots) {
      let metaRobots = document.querySelector('meta[name="robots"]');
      if (!metaRobots) {
        metaRobots = document.createElement('meta');
        metaRobots.setAttribute('name', 'robots');
        document.head.appendChild(metaRobots);
      }
      metaRobots.setAttribute('content', 'noindex, nofollow');
    } else {
      const metaRobots = document.querySelector('meta[name="robots"]');
      if (metaRobots) {
        metaRobots.remove();
      }
    }
    
    // Cleanup on unmount
    return () => {
      const metaRobots = document.querySelector('meta[name="robots"]');
      if (metaRobots) {
        metaRobots.remove();
      }
    };
  }, [privacy.blockRobots]);

  // Fetch QR code when modal opens; also cache rich payload for offline use
  useEffect(() => {
    if (!showQR) return;

    setQrError(null);

    // Get short code and readable URL for QR generation
    const pathParts = typeof window !== 'undefined' ? window.location.pathname.substring(1).split('/').filter(p => p) : [];
    const isShortCodeRoute = pathParts.length === 1 && /^[a-zA-Z0-9]{7}$/.test(pathParts[0]);
    const shortCode = data._shortCode || (isShortCodeRoute ? pathParts[0] : null);
    const qrOrgSlug = data._orgSlug || data._orgBrand?.orgSlug || settings?.org_slug || (pathParts.length >= 2 ? pathParts[0] : '');
    const qrCardSlug = data._slug || publicSlug || (pathParts.length >= 2 ? pathParts[1] : (!isShortCodeRoute && pathParts[0] ? pathParts[0] : ''));
    const customDomainHost = String(data._orgBrand?.customDomain || settings?.custom_domain || '').toLowerCase();
    const isCustomHost = Boolean(typeof window !== 'undefined' && customDomainHost && window.location.hostname.toLowerCase() === customDomainHost);
    const qrReadableUrl = (typeof window !== 'undefined' && qrCardSlug)
      ? (isCustomHost ? `${window.location.origin}/${qrCardSlug}` : (qrOrgSlug ? `${window.location.origin}/${qrOrgSlug}/${qrCardSlug}` : `${window.location.origin}/${qrCardSlug}`))
      : '';
    
    // Prefer shortCode for server lookup (always unique even across orgs); server returns readable QR URL
    const qrIdentifier = shortCode || qrCardSlug || (pathParts.length > 0 ? pathParts[pathParts.length - 1] : '');
    
    const payload = buildQrPayload(qrReadableUrl || shortCode, { personal, contact, social, images, theme });
    // Always cache latest rich payload for offline use
    saveQrPayloadToStorage(payload);

    // Online check – if offline, try to use cached payload instead of hitting API
    const isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;

    if (!isOnline) {
      // In offline mode, only rich mode can leverage cached payload;
      // simple (link-only) QR is effectively online-only unless previously loaded.
      if (qrMode === 'rich') {
        const cached = loadQrPayloadFromStorage();
        if (cached) {
          setOfflineQrPayload(cached);
        }
      }
      return;
    }

    if (qrMode === 'simple' && !qrSimpleDataUrl) {
      fetch(`${API_ENDPOINT}/qr/${qrIdentifier}`, {
        method: 'GET',
        credentials: 'include'
      })
        .then(res => {
          if (!res.ok) {
            throw new Error(`QR request failed: ${res.status}`);
          }
          return res.json();
        })
        .then(data => {
          if (data?.qrCode) {
            setQrSimpleDataUrl(data.qrCode);
          }
        })
        .catch(err => {
          console.error('Failed to fetch simple QR code:', err);
          setQrError('Unable to load link-only QR right now. Please try again in a moment.');
        });
    } else if (qrMode === 'rich' && !qrRichDataUrl) {
      fetch(`${API_ENDPOINT}/qr/${qrIdentifier}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ payload })
      })
        .then(res => {
          if (!res.ok) {
            throw new Error(`QR request failed: ${res.status}`);
          }
          return res.json();
        })
        .then(data => {
          if (data?.qrCode) {
            setQrRichDataUrl(data.qrCode);
          }
          saveQrPayloadToStorage(payload);
          setOfflineQrPayload(payload);
        })
        .catch(err => {
          console.error('Failed to fetch rich QR code:', err);
          const cached = loadQrPayloadFromStorage();
          if (cached) {
            setOfflineQrPayload(cached);
          }
          setQrError('Unable to load full-details QR right now. Your last saved details are still available offline.');
        });
    }
  }, [showQR, qrMode, qrSimpleDataUrl, qrRichDataUrl, personal, contact, social, images, theme, data, publicSlug, settings?.org_slug, settings?.custom_domain]);

  const generateVCard = () => {
    trackCardEvent('vcard');
    const firstName = sanitizeText(personal.firstName || '');
    const lastName = sanitizeText(personal.lastName || '');
    const company = sanitizeText(personal.company || '');
    const title = sanitizeText(personal.title || '');
    const phone = sanitizeText(contact.phone || '');
    const email = sanitizeText(contact.email || '');
    const website = sanitizeText(contact.website || '');
    const bio = sanitizeText(personal.bio || '');
    
    const vcard = `BEGIN:VCARD
VERSION:3.0
FN:${firstName} ${lastName}
N:${lastName};${firstName};;;
ORG:${company}
TITLE:${title}
TEL;TYPE=CELL:${phone}
EMAIL;TYPE=WORK:${email}
URL:${website}
NOTE:${bio}
END:VCARD`;
    const blob = new Blob([vcard], { type: 'text/vcard' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${firstName}_${lastName}.vcf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const currentQrDataUrl = qrMode === 'simple' ? qrSimpleDataUrl : qrRichDataUrl;

  // Extract short code & pretty readable URL for display
  const pathParts = typeof window !== 'undefined' ? window.location.pathname.substring(1).split('/').filter(p => p) : [];
  const isShortCodeRoute = pathParts.length === 1 && /^[a-zA-Z0-9]{7}$/.test(pathParts[0]);
  const shortCode = data._shortCode || (isShortCodeRoute ? pathParts[0] : null);
  const shortUrl = shortCode && typeof window !== 'undefined' ? `${window.location.origin}/${shortCode}` : '';
  const qrOrgSlug = data._orgSlug || data._orgBrand?.orgSlug || settings?.org_slug || (pathParts.length >= 2 ? pathParts[0] : '');
  const qrCardSlug = data._slug || publicSlug || (pathParts.length >= 2 ? pathParts[1] : (!isShortCodeRoute && pathParts[0] ? pathParts[0] : ''));
  const customDomainHost = String(data._orgBrand?.customDomain || settings?.custom_domain || '').toLowerCase();
  const isCustomHost = Boolean(typeof window !== 'undefined' && customDomainHost && window.location.hostname.toLowerCase() === customDomainHost);
  const prettyCardUrl = (typeof window !== 'undefined' && qrCardSlug)
    ? (isCustomHost ? `${window.location.origin}/${qrCardSlug}` : (qrOrgSlug ? `${window.location.origin}/${qrOrgSlug}/${qrCardSlug}` : `${window.location.origin}/${qrCardSlug}`))
    : '';
  const cardName = `${personal.firstName || ''} ${personal.lastName || ''}`.trim();
  const company = personal.company || '';

  // If QR is shown, render only the QR view (full screen, independent of card)
  if (showQR) {
    return (
      <div className="fixed inset-0 bg-card dark:bg-card-dark flex flex-col text-center overflow-hidden lg:rounded-[22px] z-50 min-h-screen lg:min-h-0 lg:h-auto">
        {/* QR Code section at top */}
        <div className="flex flex-col items-center justify-start pt-8 px-4 pb-8 lg:pt-8 lg:flex-shrink-0">
          <div className="w-[90%]">
            <div className="w-full bg-input-bg dark:bg-input-bg-dark p-3 rounded-input border-thick border-border-subtle dark:border-border-dark flex items-center justify-center overflow-hidden">
              {currentQrDataUrl ? (
                <img src={currentQrDataUrl} className="w-full aspect-square mix-blend-multiply dark:mix-blend-normal" alt="QR code" />
              ) : qrMode === 'rich' && offlineQrPayload ? (
                <div className="w-full aspect-square flex flex-col items-center justify-center text-text-muted-subtle dark:text-text-secondary-dark text-xs space-y-1">
                  <span>{isOnline ? 'Saved details' : 'Offline mode'}</span>
                  <span className="text-[10px] opacity-80 px-1">
                    This code includes your kayıtlı Kardly.site bilgilerinizi and a link to your card when scanned with an online device.
                  </span>
                </div>
              ) : (!isOnline && qrMode === 'simple' && !qrSimpleDataUrl) ? (
                <div className="w-full aspect-square flex flex-col items-center justify-center text-text-muted-subtle dark:text-text-secondary-dark text-xs text-center space-y-1">
                  <span>Link-only QR is available when you&apos;re online.</span>
                  <span className="text-[10px] opacity-80 px-1">
                    Switch to \"Full details\" to use your saved offline code.
                  </span>
                </div>
              ) : (
                <div className="w-full aspect-square flex items-center justify-center text-text-muted-subtle dark:text-text-muted-dark text-xs text-center">
                  {isOnline
                    ? (qrError || 'Loading your QR code...')
                    : 'Connect once to generate and save your QR code for offline use.'}
                </div>
              )}
            </div>
          </div>

          {/* Card information display */}
          <div className="mt-6 space-y-2 px-4">
            {cardName && (
              <h2 className="text-xl font-bold text-text-primary dark:text-text-primary-dark">{cardName}</h2>
            )}
            {company && (
              <div className="text-text-muted dark:text-text-muted-dark text-sm">{company}</div>
            )}
            {prettyCardUrl && (
              <div className="text-action dark:text-action-dark text-xs font-mono font-bold break-all">
                {prettyCardUrl}
              </div>
            )}
            {shortUrl && shortUrl !== prettyCardUrl && (
              <div className="text-text-muted-subtle dark:text-text-secondary-dark text-[11px] font-mono break-all">
                Kısa URL: {shortUrl}
              </div>
            )}
          </div>

          {/* Offline note */}
          {!isOnline && offlineQrPayload && (
            <p className="text-xs text-text-muted dark:text-text-muted-dark mt-4 px-4">
              Using last saved QR details (offline). The code includes your contact info and a link to your Swiish card.
            </p>
          )}
        </div>

        {/* Controls and logo section at bottom */}
        <div className="mt-auto pb-4 px-4 space-y-3 lg:pb-4 lg:pt-4 lg:flex-shrink-0">
          {/* Toggle buttons */}
          <div className="flex w-full items-center justify-center gap-1 bg-surface dark:bg-surface-dark rounded-full p-1 text-[11px] max-w-md mx-auto">
            <button
              type="button"
              onClick={() => setQrMode('simple')}
              className={`flex-1 px-2.5 py-1 rounded-full font-medium transition-colors ${
                qrMode === 'simple'
                  ? 'bg-card dark:bg-main-dark text-text-primary dark:text-text-primary-dark shadow-sm'
                  : 'text-text-muted dark:text-text-secondary-dark'
              }`}
            >
              Sadece Link
            </button>
            <button
              type="button"
              onClick={() => setQrMode('rich')}
              className={`flex-1 px-2.5 py-1 rounded-full font-medium transition-colors ${
                qrMode === 'rich'
                  ? 'bg-card dark:bg-main-dark text-text-primary dark:text-text-primary-dark shadow-sm'
                  : 'text-text-muted dark:text-text-secondary-dark'
              }`}
            >
              Tam Rehber (vCard)
            </button>
          </div>

          {/* Close button */}
          <button onClick={() => setShowQR(false)} className="w-full max-w-md mx-auto py-3 bg-surface dark:bg-surface-dark text-text-primary dark:text-text-primary-dark font-bold rounded-input hover:bg-surface dark:hover:bg-surface-dark text-sm transition-colors">Kapat</button>

          {/* Kardly.site logo */}
          <div className="bg-card dark:bg-card-dark text-center space-y-2 mt-[24px] mb-[12px]">
            <div className="flex justify-center py-4">
              <img src="/graphics/Kardly_Logo.svg" alt="Kardly.site" className="h-6 w-auto dark:hidden kardly-logo" />
              <img src="/graphics/Kardly_Logo_DarkBg.svg" alt="Kardly.site" className="h-6 w-auto hidden dark:block kardly-logo" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Otherwise, render the normal card view
  const cardAccent = themeColor?.buttonStyle || getButtonColor(theme.color, settings) || '#F43F7A';
  const cardGradient = getThemeGradient(theme.color, settings);
  const cardStyleId = settings?.default_card_style || theme?.style || 'wave';

  const handleInstallAppClick = async () => {
    const promptToUse = deferredPrompt || globalDeferredPrompt || (typeof window !== 'undefined' ? window.__kardlyDeferredPrompt : null);
    const fullName = sanitizeText(`${personal.firstName || ''} ${personal.lastName || ''}`).trim();
    const cardPwaDetail = {
      cardName: fullName || sanitizeText(personal.company || data?._orgBrand?.companyName || 'Kartvizit'),
      cardTitle: sanitizeText(personal.title || ''),
      cardCompany: sanitizeText(personal.company || data?._orgBrand?.companyName || ''),
      cardAvatar: images?.avatar || data?._orgBrand?.logoUrl || '',
    };

    if (promptToUse) {
      try {
        await promptToUse.prompt();
        const { outcome } = await promptToUse.userChoice;
        if (outcome === 'accepted') {
          setIsPwaInstalled(true);
          if (onGlobalPwaInstalled) onGlobalPwaInstalled();
        }
      } catch (e) {
        window.dispatchEvent(new CustomEvent('kardly-open-pwa-modal', { detail: cardPwaDetail }));
      } finally {
        setDeferredPrompt(null);
        if (clearGlobalDeferredPrompt) clearGlobalDeferredPrompt();
        if (typeof window !== 'undefined') window.__kardlyDeferredPrompt = null;
      }
      return;
    }

    const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
    if (isStandalone && !isPublicView) {
      if (typeof showAlert === 'function') {
        showAlert('Bu kartvizit zaten cihazınıza uygulama olarak yüklü.', 'info', 'Zaten Yüklü');
      }
      setIsPwaInstalled(true);
      return;
    }

    window.dispatchEvent(new CustomEvent('kardly-open-pwa-modal', { detail: { ...cardPwaDetail, explicitOpen: true } }));
  };

  const activeSlugForScan = data?._slug || publicSlug || '';
  const employeeScannerBar = isPublicView && data?._viewerCanScan ? (
    <div className="flex items-center justify-center gap-2 mb-3">
      <button
        type="button"
        onClick={() => setShowScannerFromCard(true)}
        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[11px] font-bold bg-action/10 text-action hover:bg-action hover:text-white ring-1 ring-action/20 transition-all"
      >
        <Camera className="w-3.5 h-3.5" />
        <span>Kart Tara (OCR)</span>
      </button>
      <a
        href="/people"
        className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full text-[11px] font-semibold bg-surface/80 dark:bg-white/[0.06] text-text-secondary dark:text-slate-300 ring-1 ring-black/[0.06] dark:ring-white/10 hover:text-action transition-all"
      >
        <span>Panelim</span>
        <ExternalLink className="w-3 h-3 opacity-70" />
      </a>
    </div>
  ) : null;

  const employeeScannerModal = isPublicView && data?._viewerCanScan ? (
    <CardScannerLeadModal
      isOpen={showScannerFromCard}
      onClose={() => setShowScannerFromCard(false)}
      defaultSlug={activeSlugForScan}
      cardList={[
        {
          slug: activeSlugForScan,
          shortCode: data?._shortCode || '',
          orgSlug: data?._orgSlug || data?._orgBrand?.orgSlug || '',
          name: sanitizeText(`${personal.firstName || ''} ${personal.lastName || ''}`).trim() || activeSlugForScan,
          status: 'active',
        },
      ]}
      showAlert={showAlert}
    />
  ) : null;

  if (['wave', 'vip', 'bento', 'creator', 'editorial'].includes(cardStyleId)) {
    const socialItems = [
      { url: contact.website, Icon: Globe, label: 'Web' },
      { url: social.linkedin, Icon: LinkedinIcon, label: 'LinkedIn' },
      { url: social.twitter, Icon: TwitterIcon, label: 'X' },
      { url: social.instagram, Icon: InstagramIcon, label: 'Instagram' },
      { url: social.github, Icon: GithubIcon, label: 'GitHub' },
      { url: social.matrix, Icon: MatrixIcon, label: 'Matrix' },
    ].filter((s) => Boolean(s.url));

    return (
      <>
        <RichCardLayout
          styleId={cardStyleId}
          data={data}
          publicSlug={publicSlug}
          settings={settings}
          cardAccent={cardAccent}
          cardGradient={cardGradient}
          darkMode={darkMode}
          toggleDarkMode={toggleDarkMode}
          setShowQR={setShowQR}
          shouldShowInstallButton={shouldShowInstallButton}
          onInstallClick={handleInstallAppClick}
          isOnline={isOnline}
          offlineQrPayload={offlineQrPayload}
          generateVCard={generateVCard}
          contactRevealed={contactRevealed}
          setContactRevealed={setContactRevealed}
          showSendDetailsBlock={showSendDetailsBlock}
          showSendOptions={showSendOptions}
          setShowSendOptions={setShowSendOptions}
          showWhatsappOption={showWhatsappOption}
          showEmailSendOption={showEmailSendOption}
          showDropCallOption={showDropCallOption}
          whatsappLink={whatsappLink}
          emailLink={emailLink}
          dropCallLink={dropCallLink}
          sanitizeText={sanitizeText}
          sanitizeHTML={sanitizeHTML}
          LinkGlyph={LinkGlyph}
          socialItems={socialItems}
          onOpenLeadForm={() => setShowLeadModal(true)}
          onOpenScanner={isPublicView && data?._viewerCanScan ? () => setShowScannerFromCard(true) : null}
          onTrackEvent={trackCardEvent}
        />
        {isPublicView && !data?._viewerCanScan && (
          <div className="pb-5 px-4 text-center">
            <a
              href={`/login?returnTo=${encodeURIComponent(typeof window !== 'undefined' ? window.location.pathname : '/')}`}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-surface/90 dark:bg-white/[0.06] ring-1 ring-black/[0.08] dark:ring-white/10 text-[11px] font-bold text-text-secondary dark:text-slate-300 hover:text-action hover:ring-action/30 transition-all"
            >
              <Camera className="w-3.5 h-3.5 text-action" />
              <span>Kart Sahibi Girişi (Kart Tara OCR / Düzenle)</span>
            </a>
          </div>
        )}
        <LeadCaptureModal
          isOpen={showLeadModal}
          onClose={() => setShowLeadModal(false)}
          cardOwnerName={cardName || publicSlug || 'Ekip Üyesi'}
          companyName={settings?.default_organisation || company}
          slug={publicSlug || pathParts[pathParts.length - 1] || ''}
          shortCode={shortCode}
          orgSlug={data._orgSlug || ''}
          accentColor={cardAccent}
          whatsappLink={whatsappLink}
          kvkkEnabled={data._orgBrand?.kvkkEnabled ?? settings?.kvkk_enabled ?? true}
          kvkkText={data._orgBrand?.kvkkText || settings?.kvkk_text || ''}
        />
        {employeeScannerModal}
      </>
    );
  }

  const fallbackLogo = settings?.company_logo_url || data?._orgBrand?.companyLogoUrl || '';
  const fallbackOrgSlug = data?._orgSlug || data?._orgBrand?.orgSlug || '';
  const fallbackMiniSiteHref = (fallbackOrgSlug && data?._orgBrand?.miniSiteEnabled !== false) ? `/${fallbackOrgSlug}/kurum` : '';
  const fallbackBanner = images.banner || settings?.default_cover_url || data?._orgBrand?.defaultCoverUrl || '';
  const classicMandatoryLinks = Array.isArray(settings?.mandatory_links) && settings.mandatory_links.length > 0
    ? settings.mandatory_links
    : (Array.isArray(data?._orgBrand?.mandatoryLinks) ? data._orgBrand.mandatoryLinks : []);
  const classicAllLinks = [
    ...links,
    ...classicMandatoryLinks.filter((m) => m.url && !links.some((l) => l.url === m.url)).map((m, i) => ({ ...m, id: m.id || `org-${i}`, _isCorporate: true }))
  ];
  const classicMergedData = mergeCardBusinessData(data, settings);
  const classicPlainBio = sanitizeText(String(personal.bio || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
  const classicNeedsBioToggle = classicPlainBio.length > 140;
  const classicClampedBio = classicNeedsBioToggle && !bioExpanded
    ? `${classicPlainBio.slice(0, 140).replace(/\s+\S*$/, '')}...`
    : classicPlainBio;
  const classicQrTarget = prettyCardUrl ? `${prettyCardUrl}?src=qr` : (shortUrl ? `${shortUrl}?src=qr` : '');

  useEffect(() => {
    if (!classicQrTarget) return;
    let cancelled = false;
    import('qrcode').then((QRCode) => {
      QRCode.toDataURL(classicQrTarget, { width: 160, margin: 1 }).then((url) => {
        if (!cancelled) setClassicInlineQrUrl(url);
      }).catch(() => {});
    }).catch(() => {});
    return () => { cancelled = true; };
  }, [classicQrTarget]);

  return (
    <div className="flex flex-col h-full bg-card dark:bg-card-dark">
      {/* Executive Hero Banner */}
      <div className="h-48 w-full relative bg-surface dark:bg-surface-dark overflow-hidden">
        {fallbackBanner ? (
          <img src={fallbackBanner} className="w-full h-full object-cover" alt="banner" />
        ) : (
          <div className="w-full h-full" style={{ background: cardGradient }} />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-black/25 pointer-events-none" />
        {(fallbackLogo || fallbackMiniSiteHref) && (() => {
          const displayCompany = personal.company || data?._orgBrand?.defaultOrganisation || '';
          if (!fallbackLogo && !displayCompany) return null;
          return fallbackMiniSiteHref ? (
            <a
              href={fallbackMiniSiteHref}
              title="Kurumsal Vitrin & Ekip Sayfasını Aç"
              className="absolute top-4 left-4 z-10 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/90 dark:bg-black/55 backdrop-blur-md shadow-sm max-w-[58%] hover:scale-[1.03] transition-transform"
            >
              {fallbackLogo ? (
                <img src={fallbackLogo} alt={displayCompany} className="h-5 w-auto max-w-[70px] object-contain" />
              ) : (
                <Building2 className="w-3.5 h-3.5 shrink-0 text-[#F43F7A]" />
              )}
              {displayCompany && <span className="text-[11px] font-extrabold text-[#111633] dark:text-white truncate">{displayCompany}</span>}
              <ExternalLink className="w-3 h-3 shrink-0 opacity-60 text-[#111633] dark:text-white" />
            </a>
          ) : (
            <div className="absolute top-4 left-4 z-10 inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-white/90 dark:bg-black/55 backdrop-blur-md shadow-sm max-w-[55%]">
              <img src={fallbackLogo} alt={displayCompany} className="h-5 w-auto max-w-[70px] object-contain" />
              {displayCompany && <span className="text-[10px] font-extrabold text-[#111633] dark:text-white truncate">{displayCompany}</span>}
            </div>
          );
        })()}

        {/* Frosted Glass Top Controls */}
        <div className="absolute top-4 right-4 flex items-center gap-1.5 z-10">
          <div className="inline-flex items-center rounded-full bg-black/35 backdrop-blur-md p-0.5 ring-1 ring-white/20">
            {['tr', 'en', 'de'].map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setLang(code)}
                className={`px-1.5 py-0.5 rounded-full text-[9px] font-extrabold uppercase transition-colors ${
                  lang === code ? 'bg-white text-slate-900 shadow-sm' : 'text-white/80 hover:text-white'
                }`}
              >
                {code}
              </button>
            ))}
          </div>
          <button onClick={toggleDarkMode} className="bg-black/35 hover:bg-black/55 backdrop-blur-md p-2 rounded-full text-white transition-all ring-1 ring-white/20 shadow-lg">
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <button onClick={() => setShowQR(true)} className="bg-black/35 hover:bg-black/55 backdrop-blur-md p-2 rounded-full text-white transition-all ring-1 ring-white/20 shadow-lg" aria-label="QR Kodu Göster" title="QR Kodu Göster">
            <Share2 className="w-4 h-4" />
          </button>
          {shouldShowInstallButton && (
            <button
              onClick={handleInstallAppClick}
              className="bg-black/35 hover:bg-black/55 backdrop-blur-md p-2 rounded-full text-white transition-all ring-1 ring-white/20 shadow-lg"
              aria-label="Kartviziti Uygulama (PWA/APK) Olarak Yükle"
              title="Kartviziti Uygulama (PWA/APK) Olarak Yükle"
            >
              <Download className="w-4 h-4" />
            </button>
          )}
          {!isOnline && offlineQrPayload && (
            <span className="hidden xs:inline-flex items-center px-3 py-1 rounded-full text-[10px] font-semibold bg-amber-500/90 text-white shadow-sm">
              Çevrimdışı QR hazır
            </span>
          )}
        </div>
      </div>

      {/* Centered Charismatic Identity Stage */}
      <div className="px-6 pb-8 -mt-14 relative flex-1 flex flex-col min-h-0">
        <div className="flex flex-col items-center text-center mb-6">
          <div
            className="w-28 h-28 min-h-[7rem] flex-shrink-0 rounded-full p-[3px] shadow-2xl mb-4"
            style={{ background: cardGradient }}
          >
            <div className="w-full h-full rounded-full overflow-hidden bg-card dark:bg-card-dark ring-4 ring-white dark:ring-card-dark">
              {images.avatar ? (
                <img src={images.avatar} className="w-full h-full object-cover" alt="avatar" />
              ) : (
                <div className="w-full h-full bg-surface dark:bg-surface-dark flex items-center justify-center text-text-muted-subtle dark:text-text-muted-dark">
                  <User className="w-11 h-11" />
                </div>
              )}
            </div>
          </div>

          <h1 className="text-2xl sm:text-[26px] font-extrabold text-text-primary dark:text-text-primary-dark tracking-tight leading-tight">
            {sanitizeText(`${personal.firstName || ''} ${personal.lastName || ''}`).trim() || 'İsimsiz'}
          </h1>

          {personal.title && (
            <div
              className="text-sm font-bold mt-1.5 px-3 py-0.5 rounded-full"
              style={{ color: cardAccent, backgroundColor: `${cardAccent}14` }}
            >
              {sanitizeText(personal.title)}
            </div>
          )}

          {(personal.company || personal.location) && (
            <div className="flex flex-wrap items-center justify-center gap-2 mt-3 text-xs font-medium text-text-muted dark:text-text-muted-dark">
              {personal.company && (
                fallbackMiniSiteHref ? (
                  <a
                    href={fallbackMiniSiteHref}
                    title="Kurumsal Sayfayı Aç"
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface/80 dark:bg-white/[0.05] ring-1 ring-black/[0.05] dark:ring-white/[0.08] hover:text-action transition-colors"
                  >
                    <Briefcase className="w-3.5 h-3.5 opacity-75" />
                    <span>{sanitizeText(personal.company)}</span>
                    <ExternalLink className="w-3 h-3 opacity-60" />
                  </a>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface/80 dark:bg-white/[0.05] ring-1 ring-black/[0.05] dark:ring-white/[0.08]">
                    <Briefcase className="w-3.5 h-3.5 opacity-75" />
                    <span>{sanitizeText(personal.company)}</span>
                  </span>
                )
              )}
              {personal.location && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface/80 dark:bg-white/[0.05] ring-1 ring-black/[0.05] dark:ring-white/[0.08]">
                  <MapPin className="w-3.5 h-3.5 opacity-75" />
                  <span>{sanitizeText(personal.location)}</span>
                </span>
              )}
            </div>
          )}

          {personal.bio && (
            classicNeedsBioToggle ? (
              <button
                type="button"
                onClick={() => setBioExpanded((v) => !v)}
                className="mt-4 max-w-xs text-center text-text-secondary dark:text-text-secondary-dark leading-relaxed text-[13px]"
              >
                {bioExpanded ? (
                  <span className="block" dangerouslySetInnerHTML={{ __html: sanitizeHTML(personal.bio) }} />
                ) : (
                  <span className="block">{classicClampedBio}</span>
                )}
                <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-extrabold text-action">
                  <span>{bioExpanded ? tPub.aboutShowLess : tPub.aboutReadMore}</span>
                  {bioExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                </span>
              </button>
            ) : (
              <p
                className="mt-4 text-text-secondary dark:text-text-secondary-dark leading-relaxed text-[13px] max-w-xs"
                dangerouslySetInnerHTML={{ __html: sanitizeHTML(personal.bio) }}
              />
            )
          )}
        </div>

        {/* Executive Action Dock (Symmetrical Colorful Tiles) */}
        {(() => {
          const requireInteraction = privacy.requireInteraction ?? true;
          const useObfuscation = privacy.clientSideObfuscation ?? false;
          const hasEmail = Boolean(contact.email);
          const hasPhone = Boolean(contact.phone);

          if (requireInteraction && !contactRevealed && (hasEmail || hasPhone)) {
            return (
              <div className="mb-4">
                <button
                  onClick={() => setContactRevealed(true)}
                  className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl font-bold text-sm bg-surface/90 dark:bg-white/[0.06] text-text-primary dark:text-text-primary-dark ring-1 ring-black/[0.06] dark:ring-white/[0.1] shadow-sm hover:shadow-md transition-all"
                >
                  <Eye className="w-4 h-4" style={{ color: cardAccent }} /> {tPub.showContact}
                </button>
              </div>
            );
          }

          const emailValue = hasEmail ? contact.email : '';
          const phoneValue = hasPhone ? contact.phone : '';
          const emailData = useObfuscation && emailValue ? obfuscateContact(emailValue) : '';
          const phoneData = useObfuscation && phoneValue ? obfuscateContact(phoneValue) : '';

          const actionTiles = [
            {
              id: 'save',
              label: tPub.saveContact,
              icon: Save,
              style: { background: cardGradient, boxShadow: `0 10px 22px -8px ${cardAccent}88` },
              onClick: generateVCard,
            },
            ...(showWhatsappOption ? [{
              id: 'wa',
              label: tPub.whatsapp,
              icon: MessageCircle,
              cls: 'bg-gradient-to-br from-emerald-500 to-teal-600 shadow-lg shadow-emerald-500/25',
              href: whatsappLink,
              external: true,
              onClick: () => trackCardEvent('whatsapp'),
            }] : []),
            ...(hasPhone ? [{
              id: 'call',
              label: tPub.call,
              icon: Phone,
              cls: 'bg-gradient-to-br from-blue-500 to-indigo-600 shadow-lg shadow-indigo-500/25',
              href: useObfuscation ? '#' : `tel:${phoneValue}`,
              dataAttr: useObfuscation ? { 'data-phone': phoneData } : {},
              onClick: (e) => {
                trackCardEvent('call');
                if (useObfuscation) {
                  e.preventDefault();
                  const actualPhone = deobfuscateContact(e.currentTarget.dataset.phone);
                  window.location.href = `tel:${actualPhone}`;
                }
              },
            }] : []),
            ...(hasEmail ? [{
              id: 'email',
              label: tPub.email,
              icon: Mail,
              cls: 'bg-gradient-to-br from-rose-500 to-pink-600 shadow-lg shadow-rose-500/25',
              href: useObfuscation ? '#' : `mailto:${emailValue}`,
              dataAttr: useObfuscation ? { 'data-email': emailData } : {},
              onClick: (e) => {
                trackCardEvent('email');
                if (useObfuscation) {
                  e.preventDefault();
                  const actualEmail = deobfuscateContact(e.currentTarget.dataset.email);
                  window.location.href = `mailto:${actualEmail}`;
                }
              },
            }] : []),
            {
              id: 'qr',
              label: tPub.qrCode,
              icon: QrCode,
              cls: 'bg-gradient-to-br from-amber-500 to-orange-600 shadow-lg shadow-amber-500/25',
              onClick: () => setShowQR(true),
            },
            ...(showSendDetailsBlock ? [{
              id: 'lead',
              label: tPub.leaveInfo,
              icon: Sparkles,
              cls: 'bg-gradient-to-br from-violet-600 to-fuchsia-600 shadow-lg shadow-violet-500/25',
              onClick: () => setShowLeadModal(true),
            }] : []),
          ];
          const { gridClass, getItemSpan } = getSymmetricalActionGrid(actionTiles.length);
          return (
            <div className={`grid ${gridClass} gap-2.5 mb-4`}>
              {actionTiles.map((act, idx) => {
                const IconComp = act.icon;
                const tileCls = `${getItemSpan(idx)} py-3 sm:py-3.5 px-2 flex flex-col items-center justify-center gap-1.5 rounded-2xl ${act.cls || ''} font-bold text-[11px] sm:text-xs text-white transition-all hover:-translate-y-0.5 active:scale-95 shadow-lg`;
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
                    onClick={act.onClick}
                    className={tileCls}
                    style={act.style}
                    {...(act.dataAttr || {})}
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
          );
        })()}

        {/* Bilgilerini Gönder CTA */}
        {showSendDetailsBlock && (
          <div className="mb-7">
            <button
              type="button"
              onClick={() => setShowSendOptions(open => !open)}
              className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl font-bold text-xs bg-[#111633] dark:bg-white text-white dark:text-[#111633] shadow-md hover:opacity-95 hover:-translate-y-0.5 active:scale-[0.98] transition-all"
            >
              <MessageCircle className="w-4 h-4" />
              <span>{tPub.sendDetails}</span>
            </button>

            {showSendOptions && (
              <div className="mt-2.5 space-y-2 rounded-2xl bg-surface/80 dark:bg-white/[0.04] ring-1 ring-black/[0.06] dark:ring-white/[0.08] p-3 text-left">
                <button
                  type="button"
                  onClick={() => setShowLeadModal(true)}
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-xs text-white shadow-md hover:opacity-95 transition-all"
                  style={{ background: cardGradient }}
                >
                  <Sparkles className="w-4 h-4" />
                  İletişim Formunu Doldur (Firmaya Kaydet)
                </button>
                {showWhatsappOption && (
                  <a
                    href={whatsappLink}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => trackCardEvent('whatsapp')}
                    className="w-full flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-xs bg-gradient-to-r from-emerald-500 to-emerald-600 text-white shadow-md shadow-emerald-500/20 hover:opacity-95 transition-all"
                  >
                    <MessageCircle className="w-4 h-4" />
                    WhatsApp ile Numaranı Gönder
                  </a>
                )}

                {showEmailSendOption && (
                  <a
                    href={emailLink}
                    onClick={() => trackCardEvent('email')}
                    className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl font-bold text-xs bg-white dark:bg-white/[0.06] text-text-primary dark:text-text-primary-dark ring-1 ring-black/[0.06] dark:ring-white/[0.08] hover:shadow-sm transition-all"
                  >
                    <Mail className="w-4 h-4" style={{ color: cardAccent }} />
                    E-posta ile Bilgilerini Gönder
                  </a>
                )}

                {showDropCallOption && (
                  <a
                    href={dropCallLink}
                    onClick={() => trackCardEvent('call')}
                    className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl font-bold text-xs bg-white dark:bg-white/[0.06] text-text-primary dark:text-text-primary-dark ring-1 ring-black/[0.06] dark:ring-white/[0.08] hover:shadow-sm transition-all"
                  >
                    <Phone className="w-4 h-4" style={{ color: cardAccent }} />
                    Çağrı Bırak (Numaranı İlet)
                  </a>
                )}

                <p className="pt-1 text-[11px] text-text-muted dark:text-text-muted-dark text-center">
                  Bilgileriniz kurum CRM havuzuna güvenle kaydedilir.
                </p>
              </div>
            )}
          </div>
        )}

        {/* Sleek 2-Column Smart-Icon Bento Links */}
        {classicAllLinks.length > 0 && (
          <div className="space-y-2.5 mb-7">
            <div className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-text-muted dark:text-text-muted-dark px-1 inline-flex items-center gap-1.5">
              <Rocket className="w-3 h-3 text-action" />
              <span>{tPub.projectsAndLinks}</span>
            </div>
            <div className={`grid ${classicAllLinks.length === 1 ? 'grid-cols-1' : 'grid-cols-2'} gap-2.5`}>
              {classicAllLinks.map((link, idx) => {
                let host = '';
                try { host = new URL(link.url).hostname.replace(/^www\./, ''); } catch (e) {}
                const visual = resolveSmartLinkVisual(link.url, link.title, idx);
                const isOddLast = classicAllLinks.length > 1 && classicAllLinks.length % 2 === 1 && idx === classicAllLinks.length - 1;
                return (
                  <a
                    key={link.id || idx}
                    href={link.url}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => trackCardEvent('link_click', link.title)}
                    className={`${isOddLast ? 'col-span-2 ' : ''}group p-3 rounded-2xl bg-white dark:bg-white/[0.04] ring-1 ring-black/[0.06] dark:ring-white/[0.08] shadow-sm hover:shadow-md hover:-translate-y-0.5 active:scale-[0.98] transition-all flex flex-col justify-between gap-2 text-left`}
                  >
                    <div className="flex items-center justify-between gap-1.5 w-full">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className={`w-8 h-8 rounded-xl bg-gradient-to-br ${visual.grad} text-white flex items-center justify-center shrink-0 shadow-sm transition-transform group-hover:scale-105`}>
                          {link.iconUrl ? (
                            <LinkGlyph link={link} className="w-4 h-4" />
                          ) : (
                            visual.renderIcon('w-4 h-4')
                          )}
                        </span>
                        {link._isCorporate && (
                          <span className="px-1.5 py-0.5 rounded-full text-[8px] font-extrabold uppercase bg-action/10 text-action shrink-0">
                            {tPub.corpBadge}
                          </span>
                        )}
                      </div>
                      <ArrowUpRight className="w-3.5 h-3.5 text-text-muted opacity-50 group-hover:opacity-100 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </div>
                    <div className="min-w-0 w-full">
                      <div className="font-extrabold text-xs text-text-primary dark:text-text-primary-dark leading-snug group-hover:text-action transition-colors">
                        {sanitizeText(link.title || host || '')}
                      </div>
                      {host && (
                        <div className="text-[10px] font-semibold text-text-muted dark:text-text-muted-dark truncate mt-0.5">
                          {host}
                        </div>
                      )}
                    </div>
                  </a>
                );
              })}
            </div>
          </div>
        )}

        {/* Embedded Scannable QR Strip */}
        <button
          type="button"
          onClick={() => setShowQR(true)}
          className="w-full mb-6 rounded-2xl p-3 bg-white dark:bg-white/[0.04] ring-1 ring-black/[0.06] dark:ring-white/[0.08] shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all flex items-center justify-between gap-3 text-left"
        >
          <div className="flex items-center gap-3 min-w-0">
            {classicInlineQrUrl ? (
              <img src={classicInlineQrUrl} alt="QR" className="w-16 h-16 rounded-xl bg-white p-1 shadow-sm shrink-0" />
            ) : (
              <span className="w-14 h-14 rounded-xl bg-surface dark:bg-white/10 flex items-center justify-center shrink-0">
                <QrCode className="w-8 h-8 opacity-75" />
              </span>
            )}
            <div className="min-w-0">
              <div className="text-xs font-extrabold text-text-primary dark:text-white leading-tight">{tPub.scanQr}</div>
              <div className="text-[11px] text-text-muted dark:text-text-muted-dark mt-0.5">{tPub.savePhone}</div>
            </div>
          </div>
          <span
            className="px-3 py-1.5 rounded-full text-[11px] font-extrabold text-white shrink-0 inline-flex items-center gap-1 shadow-sm"
            style={{ background: cardGradient }}
          >
            <Share2 className="w-3 h-3" />
            <span>{tPub.qrCode}</span>
          </span>
        </button>

        <TurkeyBusinessCardBlocks
          data={classicMergedData}
          accentColor={cardAccent}
          onTrackEvent={trackCardEvent}
        />

        {/* Symmetrical Circular Social Icon Dock */}
        {(() => {
          const classicSocials = [
            { url: contact.website, Icon: Globe, label: 'Web', grad: 'from-violet-600 to-indigo-600' },
            { url: social.linkedin, Icon: LinkedinIcon, label: 'LinkedIn', grad: 'from-sky-500 to-blue-700' },
            { url: social.twitter, Icon: TwitterIcon, label: 'X', grad: 'from-zinc-800 to-black' },
            { url: social.instagram, Icon: InstagramIcon, label: 'Instagram', grad: 'from-pink-500 via-rose-500 to-amber-500' },
            { url: social.github, Icon: GithubIcon, label: 'GitHub', grad: 'from-slate-700 to-slate-900' },
            { url: social.matrix, Icon: MatrixIcon, label: 'Matrix', grad: 'from-emerald-500 to-teal-600' },
          ].filter((s) => Boolean(s.url));
          if (classicSocials.length === 0) return null;
          return (
            <div className="space-y-2.5 mb-7">
              <div className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-center text-text-muted dark:text-text-muted-dark">
                {tPub.socialChannels}
              </div>
              <div className={`grid ${getSocialRowGridClass(classicSocials.length)} gap-2.5 mx-auto`}>
                {classicSocials.map(({ url, Icon, label, grad }) => (
                  <a
                    key={label}
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                    title={label}
                    className="flex flex-col items-center gap-1 group"
                  >
                    <div className={`w-11 h-11 rounded-full bg-gradient-to-br ${grad} text-white flex items-center justify-center shadow-md transition-all group-hover:-translate-y-0.5 active:scale-95`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-[10px] font-bold text-text-muted dark:text-text-muted-dark truncate max-w-[64px]">
                      {label}
                    </span>
                  </a>
                ))}
              </div>
            </div>
          );
        })()}

        {/* Minimal Employee Action Pills + Corporate Showcase Shortcut + Brand Footer */}
        <div className="pt-4 pb-2 text-center mt-auto space-y-2.5">
          {employeeScannerBar}
          <div className="flex flex-wrap items-center justify-center gap-2">
            {fallbackMiniSiteHref && (
              <a
                href={fallbackMiniSiteHref}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white dark:bg-white/[0.06] ring-1 ring-black/[0.06] dark:ring-white/10 text-[11px] font-extrabold text-text-primary dark:text-white hover:text-action transition-all shadow-sm"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                <span>{tPub.corporateShowcase}</span>
                <ArrowUpRight className="w-3 h-3 opacity-70" />
              </a>
            )}
            <div className="inline-flex items-center justify-center px-3.5 py-1.5 rounded-full bg-surface/70 dark:bg-white/[0.04] ring-1 ring-black/[0.04] dark:ring-white/[0.06]">
              <img src="/graphics/Kardly_Logo.svg" alt="Kardly.site" className="h-5 w-auto dark:hidden kardly-logo" />
              <img src="/graphics/Kardly_Logo_DarkBg.svg" alt="Kardly.site" className="h-5 w-auto hidden dark:block kardly-logo" />
            </div>
          </div>
          {isPublicView && !data?._viewerCanScan && (
            <div>
              <a
                href={`/login?returnTo=${encodeURIComponent(typeof window !== 'undefined' ? window.location.pathname : '/')}`}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-surface/90 dark:bg-white/[0.06] ring-1 ring-black/[0.08] dark:ring-white/10 text-[11px] font-bold text-text-secondary dark:text-slate-300 hover:text-action hover:ring-action/30 transition-all"
              >
                <Camera className="w-3.5 h-3.5 text-action" />
                <span>Kart Sahibi Girişi (Kart Tara OCR / Düzenle)</span>
              </a>
            </div>
          )}
        </div>
      </div>
      <LeadCaptureModal
        isOpen={showLeadModal}
        onClose={() => setShowLeadModal(false)}
        cardOwnerName={cardName || publicSlug || 'Ekip Üyesi'}
        companyName={settings?.default_organisation || company}
        slug={publicSlug || pathParts[pathParts.length - 1] || ''}
        shortCode={shortCode}
        orgSlug={data._orgSlug || ''}
        accentColor={cardAccent}
        whatsappLink={whatsappLink}
        kvkkEnabled={data._orgBrand?.kvkkEnabled ?? settings?.kvkk_enabled ?? true}
        kvkkText={data._orgBrand?.kvkkText || settings?.kvkk_text || ''}
      />
      {employeeScannerModal}
    </div>
  );
}

function SortableLinkItem({ link, children }) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: link.id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition
  };
  return children({ setNodeRef, style, attributes, listeners });
}

function EditorView({ data, setData, onBack, onOpenPanelTab, onSave, slug, settings, csrfToken, apiCall, userRole, cardList = [], showAlert, darkMode, toggleDarkMode, isSaving, isSuccess, onLogout, onAccount }) {
  const { lang, setLang } = useLang();
  const tEd = TRANSLATIONS[lang]?.editor || TRANSLATIONS.tr.editor;
  const [activeTab, setActiveTab] = useState('details');
  const [isUploading, setIsUploading] = useState(false);
  const [orgBranches, setOrgBranches] = useState([]);
  const matchingCardLeadsCount = (cardList || []).find(c => c.slug === slug)?.leadsCount || 0;

  useEffect(() => {
    fetch(`${API_ENDPOINT}/admin/branches`, { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : []))
      .then((list) => { if (Array.isArray(list)) setOrgBranches(list); })
      .catch(() => {});
  }, []);
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 5 }
    })
  );
  
  const handleInputChange = (section, field, value) => {
    setData(prev => ({ ...prev, [section]: { ...prev[section], [field]: value } }));
  };

  const uploadImageFile = async (file, purpose) => {
    const formData = new FormData();
    formData.append('file', file);
    if (purpose) formData.append('purpose', purpose);
    const res = await fetch(`${API_ENDPOINT}/upload`, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'X-CSRF-Token': csrfToken
      },
      body: formData
    });
    if (!res.ok) throw new Error('Upload failed');
    const { url } = await res.json();
    return url;
  };

  const handleImageUpload = async (type, e) => {
    const file = e.target.files[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const url = await uploadImageFile(file);
      setData(prev => ({ ...prev, images: { ...prev.images, [type]: url } }));
    } catch (error) {
      if (showAlert) showAlert('Upload failed', 'error');
    } finally {
      setIsUploading(false);
      e.target.value = '';
    }
  };

  const handleLinkIconUpload = async (id, e) => {
    const file = e.target.files[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const url = await uploadImageFile(file, 'link-icon');
      updateLink(id, 'iconUrl', url);
    } catch (error) {
      if (showAlert) showAlert('Upload failed', 'error');
    } finally {
      setIsUploading(false);
      e.target.value = '';
    }
  };

  const addLink = () => {
    const newLink = { id: Date.now(), title: '', url: '', icon: 'link' };
    setData(prev => ({ ...prev, links: [...prev.links, newLink] }));
  };
  const removeLink = (id) => {
    setData(prev => ({ ...prev, links: prev.links.filter(l => l.id !== id) }));
  };
  const updateLink = (id, field, value) => {
    const patch = typeof field === 'object' ? field : { [field]: value };
    setData(prev => ({ ...prev, links: prev.links.map(l => l.id === id ? { ...l, ...patch } : l) }));
  };

  const reorderLinks = (oldIndex, newIndex) => {
    if (oldIndex === newIndex) return;
    setData(prev => ({ ...prev, links: arrayMove(prev.links, oldIndex, newIndex) }));
  };

  const moveLinkUp = (index) => {
    if (index <= 0) return;
    reorderLinks(index, index - 1);
  };

  const moveLinkDown = (index) => {
    if (index >= data.links.length - 1) return;
    reorderLinks(index, index + 1);
  };

  const handleDragEnd = (event) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = data.links.findIndex(link => link.id === active.id);
    const newIndex = data.links.findIndex(link => link.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;
    reorderLinks(oldIndex, newIndex);
  };

  const resolvedEditorOrgSlug = settings?.org_slug || (cardList || []).find(c => c.slug === slug)?.orgSlug || cardList?.[0]?.orgSlug || '';
  const editorCardPath = slug ? (resolvedEditorOrgSlug ? `/${resolvedEditorOrgSlug}/${slug}` : `/${slug}`) : '';

  return (
    <div className="min-h-screen bg-main dark:bg-main-dark bg-main-texture flex flex-col lg:flex-row">
      <div className="w-full lg:w-1/2 bg-card dark:bg-card-dark border-r border-border dark:border-border-dark h-auto lg:h-screen overflow-y-auto flex flex-col">
        <div className="px-3.5 py-3 sm:px-5 sm:py-4 border-b border-border-subtle dark:border-border-dark flex items-center justify-between gap-2 bg-card dark:bg-card-dark sticky top-0 z-10">
          <div className="flex items-center gap-2 min-w-0 flex-1">
             <button
               type="button"
               onClick={onBack}
               title="Yönetim Paneline Dön"
               className="inline-flex items-center gap-1 px-2.5 py-1.5 shrink-0 bg-surface dark:bg-surface-dark hover:opacity-85 rounded-full text-xs font-bold text-text-primary dark:text-text-primary-dark border border-border dark:border-border-dark transition-opacity"
             >
               <ArrowLeft className="w-3.5 h-3.5 text-action" />
               <span className="hidden sm:inline">Panelim</span>
             </button>
             <div className="min-w-0 flex-1">
               <h1 className="text-sm sm:text-base font-bold text-text-primary dark:text-text-primary-dark truncate">Düzenleniyor: {slug}</h1>
               {editorCardPath && (
                 <a
                   href={editorCardPath}
                   target="_blank"
                   rel="noopener noreferrer"
                   className="block text-[11px] font-mono text-action hover:underline truncate"
                 >
                   {typeof window !== 'undefined' ? window.location.origin : ''}{editorCardPath}
                 </a>
               )}
             </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <LanguageSwitcher lang={lang} onChangeLang={setLang} className="hidden sm:inline-flex scale-90 origin-right" />
            {onAccount && (
              <button
                onClick={onAccount}
                className="px-2.5 sm:px-3 py-1.5 rounded-full text-xs font-medium text-text-muted dark:text-text-muted-dark bg-card dark:bg-card-dark border border-border dark:border-border-dark hover:bg-surface dark:hover:bg-surface-dark transition-colors whitespace-nowrap"
              >
                {tEd.account}
              </button>
            )}
            {onLogout && (
              <button
                onClick={onLogout}
                className="px-2.5 sm:px-3 py-1.5 rounded-full text-xs font-medium text-text-muted dark:text-text-muted-dark bg-card dark:bg-card-dark border border-border dark:border-border-dark hover:bg-surface dark:hover:bg-surface-dark transition-colors whitespace-nowrap"
              >
                {tEd.logout}
              </button>
            )}
            <button
              onClick={onSave}
              disabled={isSaving}
              className="px-3 sm:px-4 py-1.5 bg-confirm dark:bg-confirm-dark text-confirm-text dark:text-confirm-text-dark rounded-full text-xs font-bold flex items-center gap-1.5 hover:bg-confirm-hover dark:hover:bg-confirm-hover-dark transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              {isSaving ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : isSuccess ? (
                <Check className="w-4 h-4 text-green-500" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              {isSaving ? tEd.saving : isSuccess ? tEd.saved : tEd.save}
            </button>
          </div>
        </div>

        <div className="flex-1 p-4 sm:p-6 space-y-6 sm:space-y-8 min-w-0">
            <div className="flex flex-wrap gap-1.5 p-1.5 bg-surface dark:bg-surface-dark rounded-input mb-6">
              {[
                {id:'details',label:tEd.tabs.details},
                {id:'business',label:tEd.tabs.business},
                {id:'links',label:tEd.tabs.links},
                {id:'images',label:tEd.tabs.images},
                {id:'sharing',label:tEd.tabs.sharing},
                {id:'privacy',label:tEd.tabs.privacy},
                {id:'leads',label:tEd.tabs.leads, badge: matchingCardLeadsCount}
              ].map(({id: tab, label, badge}) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  className={`py-2 px-3 text-xs sm:text-sm font-semibold rounded-button transition-all whitespace-nowrap inline-flex items-center justify-center gap-1.5 ${
                    activeTab === tab
                      ? 'bg-card dark:bg-card-dark shadow text-text-primary dark:text-text-primary-dark'
                      : tab === 'leads'
                        ? 'text-action dark:text-action-dark bg-action/10 hover:bg-action/15'
                        : 'text-text-muted dark:text-text-muted-dark hover:text-text-primary dark:hover:text-text-primary-dark'
                  }`}
                >
                  <span>{label}</span>
                  {badge > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-500 text-white leading-none">
                      {badge}
                    </span>
                  )}
                </button>
              ))}
           </div>

           {activeTab === 'leads' && apiCall && (
             <div className="space-y-4">
               {onOpenPanelTab && (
                 <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-2xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark">
                   <span className="text-xs text-text-secondary dark:text-text-secondary-dark font-medium">
                     Tüm istatistik ve tam ekran görünüm için:
                   </span>
                   <div className="flex items-center gap-2">
                     <button
                       type="button"
                       onClick={() => onOpenPanelTab('leads')}
                       className="px-3 py-1.5 rounded-full bg-card dark:bg-card-dark border border-border dark:border-border-dark text-xs font-bold text-text-primary dark:text-text-primary-dark hover:border-action transition-colors"
                     >
                       Tam Ekran Lead Paneli
                     </button>
                     <button
                       type="button"
                       onClick={() => onOpenPanelTab('analytics')}
                       className="px-3 py-1.5 rounded-full bg-action/10 text-action text-xs font-bold hover:bg-action hover:text-white transition-colors"
                     >
                       Analitik
                     </button>
                   </div>
                 </div>
               )}
               <AdminEnterpriseHub
                 activeSection="leads"
                 compact={true}
                 defaultLeadSlug={slug}
                 apiCall={apiCall}
                 userRole={userRole}
                 showAlert={showAlert}
                 cardList={cardList}
                 orgName={settings?.default_organisation || ''}
               />
             </div>
           )}

           {activeTab === 'business' && (
             <TurkeyBusinessEditor
               data={data}
               setData={setData}
               slug={slug}
               settings={settings}
             />
           )}

           {activeTab === 'details' && (
             <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input label="Ad" value={data.personal.firstName} onChange={v => handleInputChange('personal', 'firstName', v)} />
                  <Input label="Soyad" value={data.personal.lastName} onChange={v => handleInputChange('personal', 'lastName', v)} />
                  <Input label="Unvan / Görev" value={data.personal.title} onChange={v => handleInputChange('personal', 'title', v)} />
                  <div className="space-y-1">
                    <label className="text-sm font-medium text-text-primary dark:text-text-secondary-dark">Kurum / Şirket</label>
                    <div className="relative">
                      <input 
                        type="text" 
                        value={settings?.default_organisation || data.personal.company || ''} 
                        disabled
                        className="w-full px-4 py-2.5 rounded-input border border-border dark:border-border-dark bg-surface dark:bg-surface-dark text-text-secondary dark:text-text-muted-dark cursor-not-allowed" 
                        placeholder="Kurum / Şirket Adı"
                      />
                      <div className="absolute inset-0 flex items-center justify-end pr-3 pointer-events-none">
                        <Lock className="w-4 h-4 text-text-muted-subtle dark:text-text-muted-dark" />
                      </div>
                    </div>
                    <p className="text-xs text-text-muted dark:text-text-muted-dark mt-1">Kurum adı yönetici tarafından Kurum & Tema ayarlarından belirlenir</p>
                  </div>
                </div>
                <Input label="Konum (Şehir / İlçe)" value={data.personal.location} onChange={v => handleInputChange('personal', 'location', v)} />
                {orgBranches.length > 0 && (
                  <div className="space-y-1">
                    <label className="text-sm font-medium text-text-primary dark:text-text-secondary-dark">Şube / Departman Profili</label>
                    <select
                      value={data.branchId || ''}
                      onChange={(e) => setData(prev => ({ ...prev, branchId: e.target.value ? parseInt(e.target.value, 10) : null }))}
                      className="w-full px-4 py-2.5 rounded-input border border-border dark:border-border-dark bg-input-bg dark:bg-input-bg-dark text-text-primary dark:text-text-primary-dark text-sm"
                    >
                      <option value="">Şube Bağlantısı Yok</option>
                      {orgBranches.map((b) => (
                        <option key={b.id} value={b.id}>{b.name}</option>
                      ))}
                    </select>
                    <p className="text-xs text-text-muted dark:text-text-muted-dark">
                      Seçilen şubenin harita adresi ve mağaza linkleri kartvizite otomatik miras alınır.
                    </p>
                  </div>
                )}
                <TextArea label="Hakkında / Biyografi" value={data.personal.bio} onChange={v => handleInputChange('personal', 'bio', v)} />
                <div className="h-px bg-surface dark:bg-surface-dark" />
                <div className="space-y-4">
                  <Input icon={Mail} placeholder="E-posta adresi" value={data.contact.email} onChange={v => handleInputChange('contact', 'email', v)} type="email" />
                  <div className="space-y-1">
                    <PhoneInput
                      international
                      defaultCountry="TR"
                      value={data.contact.phone || ''}
                      onChange={(value) => handleInputChange('contact', 'phone', value || '')}
                      placeholder="+90 532 000 00 00"
                      flags={flags}
                    />
                  </div>
                  <Input icon={Globe} placeholder="Web Sitesi (https://...)" value={data.contact.website} onChange={v => handleInputChange('contact', 'website', v)} type="url" />
                  <Input icon={LinkedinIcon} placeholder="LinkedIn" value={data.social.linkedin} onChange={v => handleInputChange('social', 'linkedin', v)} type="url" />
                  <Input icon={TwitterIcon} placeholder="Twitter / X" value={data.social.twitter} onChange={v => handleInputChange('social', 'twitter', v)} type="url" />
                  <Input icon={InstagramIcon} placeholder="Instagram" value={data.social.instagram} onChange={v => handleInputChange('social', 'instagram', v)} type="url" />
                  <Input icon={GithubIcon} placeholder="Github" value={data.social.github} onChange={v => handleInputChange('social', 'github', v)} type="url" />
                  <Input icon={MatrixIcon} placeholder="Matrix Bağlantısı" value={data.social.matrix || ''} onChange={v => handleInputChange('social', 'matrix', v)} type="url" />
                </div>
             </div>
           )}

           {activeTab === 'links' && (
             <div className="space-y-6">
                <div className="flex justify-between items-center">
                    <h3 className="text-sm font-medium text-text-primary dark:text-text-secondary-dark">Özel Bağlantılar</h3>
                    {settings?.allow_links_customisation !== false ? (
                      <button onClick={addLink} className="text-sm font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 flex items-center gap-1"><Plus className="w-4 h-4" /> Bağlantı Ekle</button>
                    ) : (
                      <div className="flex items-center gap-2 text-text-muted dark:text-text-muted-dark">
                        <Lock className="w-4 h-4" />
                        <span className="text-sm">Kilitli</span>
                      </div>
                    )}
                </div>
                {settings?.allow_links_customisation === false ? (
                  <LockedOption message="Kurum yöneticiniz özel bağlantıları kapattı. Etkinleştirmek için yöneticinizle iletişime geçin.">
                    <div className="space-y-4">
                      {data.links.map((link, index) => (
                        <div key={link.id} className="bg-surface dark:bg-surface-dark p-4 rounded-input border border-border dark:border-border-dark">
                          <div className="grid gap-3">
                            <div className="flex gap-3 items-center">
                              <div className="w-10 h-10 rounded-container bg-card dark:bg-surface-dark border border-border dark:border-border-dark flex items-center justify-center shrink-0 overflow-hidden">
                                <LinkGlyph link={link} />
                              </div>
                              <input type="text" value={link.title} disabled className="flex-1 bg-card dark:bg-surface-dark border border-border dark:border-border-dark text-text-muted dark:text-text-muted-dark rounded-input px-3 py-2 text-sm cursor-not-allowed" />
                            </div>
                            <input type="text" value={link.url} disabled className="w-full bg-card dark:bg-surface-dark border border-border dark:border-border-dark text-text-muted dark:text-text-muted-dark rounded-input px-3 py-2 text-sm cursor-not-allowed" />
                          </div>
                        </div>
                      ))}
                      {data.links.length === 0 && (
                        <div className="text-center py-8 text-text-muted-subtle dark:text-text-muted-dark text-sm border-thick border-dashed border-border dark:border-border-dark rounded-input">
                          Henüz özel bağlantı eklenmedi.
                        </div>
                      )}
                    </div>
                  </LockedOption>
                ) : (
                <div className="space-y-4">
                    {isUploading && <div className="text-sm text-indigo-600 dark:text-indigo-400 animate-pulse">Görsel yükleniyor...</div>}
                    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                      <SortableContext items={data.links.map(link => link.id)} strategy={verticalListSortingStrategy}>
                        {data.links.map((link, index) => (
                          <SortableLinkItem key={link.id} link={link}>
                            {({ setNodeRef, style, attributes, listeners }) => (
                              <div
                                ref={setNodeRef}
                                style={style}
                                className="bg-surface dark:bg-surface-dark p-4 rounded-input border border-border dark:border-border-dark relative"
                              >
                                <div className="absolute top-2 left-2 flex items-center gap-2">
                                  <button
                                    type="button"
                                    className="p-1 rounded-button border border-border dark:border-border-dark bg-card dark:bg-surface-dark text-text-muted dark:text-text-muted-dark hover:border-action-dark hover:text-action-dark dark:hover:border-action dark:hover:text-action"
                                    {...attributes}
                                    {...listeners}
                                    aria-label="Drag to reorder"
                                  >
                                    <GripVertical className="w-4 h-4" />
                                  </button>
                                </div>
                                <div className="absolute top-2 right-10 flex gap-1">
                                  <button
                                    type="button"
                                    onClick={() => moveLinkUp(index)}
                                    disabled={index === 0}
                                    className={`p-1 rounded-button border border-border dark:border-border-dark bg-card dark:bg-surface-dark text-text-muted dark:text-text-muted-dark hover:border-action-dark hover:text-action-dark dark:hover:border-action dark:hover:text-action disabled:opacity-40 disabled:cursor-not-allowed`}
                                    aria-label="Move link up"
                                  >
                                    <ChevronUp className="w-4 h-4" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => moveLinkDown(index)}
                                    disabled={index === data.links.length - 1}
                                    className={`p-1 rounded-button border border-border dark:border-border-dark bg-card dark:bg-surface-dark text-text-muted dark:text-text-muted-dark hover:border-action-dark hover:text-action-dark dark:hover:border-action dark:hover:text-action disabled:opacity-40 disabled:cursor-not-allowed`}
                                    aria-label="Move link down"
                                  >
                                    <ChevronDown className="w-4 h-4" />
                                  </button>
                                </div>
                                <button onClick={() => removeLink(link.id)} className="absolute top-2 right-2 text-text-muted-subtle dark:text-text-muted-dark hover:text-error-text dark:hover:text-error-text-dark hover:bg-error-bg dark:hover:bg-error-bg-dark rounded-full p-1 transition-colors" aria-label="Remove link">
                                  <X className="w-4 h-4"/>
                                </button>
                                <div className="grid gap-3 pt-6">
                                  <div className="flex gap-3 items-center">
                                    <label
                                      htmlFor={`link-icon-upload-${link.id}`}
                                      className="w-10 h-10 rounded-container bg-card dark:bg-surface-dark border border-border dark:border-border-dark flex items-center justify-center shrink-0 overflow-hidden cursor-pointer hover:border-action dark:hover:border-action-dark"
                                      title="Özel ikon yükle"
                                    >
                                      <LinkGlyph link={link} />
                                    </label>
                                    <input 
                                      type="text" 
                                      placeholder="Bağlantı Başlığı (örn. Kataloğu İndir)"
                                      value={link.title}
                                      onChange={(e) => updateLink(link.id, 'title', e.target.value)}
                                      className="flex-1 bg-card dark:bg-surface-dark border border-border dark:border-border-dark text-text-primary dark:text-text-primary-dark rounded-input px-3 py-2 text-sm focus:outline-none focus:border-action dark:focus:border-action-dark"
                                    />
                                  </div>
                                  <input 
                                    type="text" 
                                    placeholder="https://..."
                                    value={link.url}
                                    onChange={(e) => updateLink(link.id, 'url', e.target.value)}
                                    className="w-full bg-card dark:bg-surface-dark border border-border dark:border-border-dark text-text-primary dark:text-text-primary-dark rounded-input px-3 py-2 text-sm focus:outline-none focus:border-action dark:focus:border-action-dark"
                                  />
                                  <input
                                    id={`link-icon-upload-${link.id}`}
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp,image/gif"
                                    onChange={(e) => handleLinkIconUpload(link.id, e)}
                                    className="hidden"
                                  />
                                  <div className="flex gap-2 overflow-x-auto pb-2 pt-1 no-scrollbar">
                                    <label
                                      htmlFor={`link-icon-upload-${link.id}`}
                                      className={`p-2 rounded-button border flex-shrink-0 cursor-pointer transition-all ${link.iconUrl ? 'bg-indigo-50 dark:bg-indigo-900/30 border-indigo-500 dark:border-indigo-400 text-indigo-600 dark:text-indigo-300' : 'bg-card dark:bg-surface-dark border-border dark:border-border-dark text-text-muted-subtle dark:text-text-muted-dark hover:border-border dark:hover:border-border-dark'}`}
                                      title="Özel ikon yükle"
                                    >
                                      <Upload className="w-4 h-4" />
                                    </label>
                                    {Object.keys(ICON_MAP).map(iconKey => (
                                      <button 
                                        key={iconKey}
                                        type="button"
                                        onClick={() => updateLink(link.id, { icon: iconKey, iconUrl: '' })}
                                        className={`p-2 rounded-button border flex-shrink-0 transition-all ${!link.iconUrl && link.icon === iconKey ? 'bg-indigo-50 dark:bg-indigo-900/30 border-indigo-500 dark:border-indigo-400 text-indigo-600 dark:text-indigo-300' : 'bg-card dark:bg-surface-dark border-border dark:border-border-dark text-text-muted-subtle dark:text-text-muted-dark hover:border-border dark:hover:border-border-dark'}`}
                                        title={iconKey}
                                      >
                                        {React.createElement(ICON_MAP[iconKey], { className: "w-4 h-4" })}
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              </div>
                            )}
                          </SortableLinkItem>
                        ))}
                      </SortableContext>
                    </DndContext>
                    {data.links.length === 0 && (
                        <div className="text-center py-8 text-text-muted-subtle dark:text-text-muted-dark text-sm border-thick border-dashed border-border dark:border-border-dark rounded-input">
                            Henüz özel bağlantı eklenmedi.
                        </div>
                    )}
                </div>
                )}
             </div>
           )}

           {activeTab === 'images' && (
              <div className="space-y-8">
                {settings?.allow_image_customisation === false ? (
                  <LockedOption message="Kurum yöneticiniz özel görsel yüklemeyi kapattı. Etkinleştirmek için yöneticinizle iletişime geçin.">
                    <div className="space-y-8">
                      <ImageUpload label="Profil Fotoğrafı" image={data.images.avatar} onUpload={() => {}} onRemove={() => {}} disabled={true} />
                      <ImageUpload label="Üst Kapak Görseli" image={data.images.banner} onUpload={() => {}} onRemove={() => {}} isBanner disabled={true} />
                    </div>
                  </LockedOption>
                ) : (
                  <>
                    {isUploading && <div className="text-center text-sm text-indigo-600 dark:text-indigo-400 animate-pulse">Görsel yükleniyor...</div>}
                    <ImageUpload label="Profil Fotoğrafı" image={data.images.avatar} onUpload={e => handleImageUpload('avatar', e)} onRemove={() => handleInputChange('images', 'avatar', null)} />
                    <ImageUpload label="Üst Kapak Görseli" image={data.images.banner} onUpload={e => handleImageUpload('banner', e)} onRemove={() => handleInputChange('images', 'banner', null)} isBanner />
                  </>
                )}
              </div>
           )}

            {activeTab === 'style' && (
               <div className="space-y-7">
                 <CardStyleSelector
                   selectedStyle={data.theme?.style || 'modern'}
                   onSelect={(styleId) => handleInputChange('theme', 'style', styleId)}
                 />

                 <div className="h-px bg-surface dark:bg-surface-dark" />

                 <div className="space-y-3">
                   <div>
                     <h3 className="text-sm font-bold text-text-primary dark:text-text-primary-dark">Kartvizit Vurgu Rengi</h3>
                     <p className="text-xs text-text-muted dark:text-text-muted-dark mt-0.5">Kapak gradyanı, butonlar ve ikonların rengini belirleyin.</p>
                   </div>
                   {settings?.allow_theme_customisation === false ? (
                     <LockedOption message="Kurum yöneticiniz renk değişimini kilitledi. Kartınız kurumun varsayılan rengini kullanacaktır.">
                       <div className="flex flex-wrap gap-4">
                         {(settings?.theme_colors || []).map(color => (
                           <div 
                            key={color.name} 
                            className={`w-12 h-12 rounded-full relative ${data.theme.color === color.name ? 'ring-4 ring-slate-200 scale-110' : ''}`}
                            style={{ background: color.gradientStyle || 'linear-gradient(135deg, #4f46e5, #7c3aed)' }}
                          >
                            {data.theme.color === color.name && <Check className="w-5 h-5 text-white absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-10" />}
                          </div>
                         ))}
                       </div>
                     </LockedOption>
                   ) : (
                     <div className="flex flex-wrap gap-4">
                       {(settings?.theme_colors || []).map(color => (
                         <button 
                          key={color.name} 
                          onClick={() => handleInputChange('theme', 'color', color.name)} 
                          className={`w-12 h-12 rounded-full relative hover:scale-110 transition-transform ${data.theme.color === color.name ? 'ring-4 ring-action/40 scale-110' : ''}`}
                          style={{ background: color.gradientStyle || 'linear-gradient(135deg, #4f46e5, #7c3aed)' }}
                        >
                          {data.theme.color === color.name && <Check className="w-5 h-5 text-white absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-10" />}
                        </button>
                       ))}
                     </div>
                   )}
                 </div>
               </div>
            )}

            {activeTab === 'sharing' && (
              <div className="space-y-6">
                {settings?.allow_send_details_customisation === false ? (
                  <LockedOption message="Kurum yöneticiniz iletişim paylaşım ayarlarını kapattı. Bu ayar kurumunuz tarafından yönetilmektedir.">
                    <SendDetailsToggles data={data} onChange={() => {}} />
                  </LockedOption>
                ) : (
                  <SendDetailsToggles
                    data={data}
                    onChange={(field, checked) => handleInputChange('sendDetails', field, checked)}
                  />
                )}
              </div>
            )}

            {activeTab === 'privacy' && (
              <div className="space-y-6">
                {settings?.allow_privacy_customisation === false ? (
                  <LockedOption message="Kurum yöneticiniz gizlilik ayarlarını kapattı. Gizlilik ayarları kurumunuz tarafından yönetilmektedir.">
                    <div className="space-y-6">
                      <Toggle
                        label="Etkileşim Zorunluluğu"
                        description="E-posta ve telefon bilgisini görmek için kullanıcının butona tıklamasını zorunlu kılar. Basit botların iletişim bilgilerini sayfa yüklenirken okumasını engeller."
                        checked={data.privacy?.requireInteraction ?? true}
                        onChange={() => {}}
                      />
                      <div className="h-px bg-border-subtle" />
                      <Toggle
                        label="İstemci Taraflı Gizleme"
                        description="Veri kazımayı zorlaştırmak için e-posta ve telefon bilgisini HTML içinde kodlar."
                        checked={data.privacy?.clientSideObfuscation ?? false}
                        onChange={() => {}}
                      />
                      <div className="h-px bg-border-subtle" />
                      <Toggle
                        label="Arama Motorlarını Engelle"
                        description="Arama motorlarının bu kartviziti indekslemesini önlemek için meta robots etiketi ekler."
                        checked={data.privacy?.blockRobots ?? false}
                        onChange={() => {}}
                      />
                    </div>
                  </LockedOption>
                ) : (
                  <div className="space-y-6">
                    <Toggle
                      label="Etkileşim Zorunluluğu"
                      description="E-posta ve telefon bilgisini görmek için kullanıcının butona tıklamasını zorunlu kılar. Basit botların iletişim bilgilerini sayfa yüklenirken okumasını engeller."
                      checked={data.privacy?.requireInteraction ?? true}
                      onChange={(checked) => handleInputChange('privacy', 'requireInteraction', checked)}
                    />
                    <div className="h-px bg-border-subtle" />
                    <Toggle
                      label="İstemci Taraflı Gizleme"
                      description="Veri kazımayı zorlaştırmak için e-posta ve telefon bilgisini HTML içinde kodlar."
                      checked={data.privacy?.clientSideObfuscation ?? false}
                      onChange={(checked) => handleInputChange('privacy', 'clientSideObfuscation', checked)}
                    />
                    <div className="h-px bg-border-subtle" />
                    <Toggle
                      label="Arama Motorlarını Engelle"
                      description="Arama motorlarının bu kartviziti indekslemesini önlemek için meta robots etiketi ekler."
                      checked={data.privacy?.blockRobots ?? false}
                      onChange={(checked) => handleInputChange('privacy', 'blockRobots', checked)}
                    />
                  </div>
                )}
              </div>
            )}
        </div>
      </div>
      
      <div className="hidden lg:flex w-1/2 bg-border-subtle dark:bg-card-dark items-center justify-center p-10 relative">
          <div className="w-[375px] h-[750px] bg-card dark:bg-main-dark rounded-[3rem] shadow-2xl border-device border-text-primary dark:border-border-dark overflow-hidden relative">
            <CardDisplay data={data} settings={settings} darkMode={darkMode} toggleDarkMode={toggleDarkMode} />
          </div>
      </div>
      <div className="fixed bottom-4 right-4 z-10 text-center group">
        <div className="flex justify-center">
          <img src="/graphics/Kardly_Logo.svg" alt="Kardly.site" className="h-6 w-auto dark:hidden kardly-logo" />
          <img src="/graphics/Kardly_Logo_DarkBg.svg" alt="Kardly.site" className="h-6 w-auto hidden dark:block kardly-logo" />
        </div>
      </div>
    </div>
  );
}

function Input({ label, icon: Icon, value, onChange, type = "text", placeholder }) {
  return (
    <div className="space-y-1">
      {label && <label className="text-sm font-medium text-text-primary dark:text-text-secondary-dark">{label}</label>}
      <div className="relative">
        {Icon && <Icon className="absolute left-4 top-3 w-5 h-5 text-text-muted-subtle dark:text-text-muted-dark" />}
        <input type={type} value={value || ''} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className={`w-full ${Icon ? 'pl-11' : 'px-4'} py-2.5 rounded-input border border-border dark:border-border-dark bg-input-bg dark:bg-input-bg-dark text-text-primary dark:text-text-primary-dark placeholder:text-text-muted-subtle dark:placeholder:text-text-muted-dark focus:outline-none focus:ring-2 focus:ring-2 focus:ring-focus-ring dark:focus:ring-focus-ring-dark focus:border-action dark:focus:border-action-dark`} />
      </div>
    </div>
  );
}

function LockedOption({ message, children }) {
  return (
    <div className="relative">
      <div className="opacity-50 pointer-events-none">
        {children}
      </div>
      <div className="absolute inset-0 flex items-center justify-center bg-surface/80 dark:bg-card-dark/80 rounded-container border-thick border-dashed border-border dark:border-border-dark">
        <div className="bg-input-bg dark:bg-input-bg-dark rounded-container p-4 border border-border dark:border-border-dark shadow-lg max-w-sm mx-4">
          <div className="flex items-center gap-3 mb-2">
            <Lock className="w-5 h-5 text-text-muted dark:text-text-muted-dark" />
            <span className="text-sm font-semibold text-text-primary dark:text-text-secondary-dark">Kurum Tarafından Kilitli</span>
          </div>
          <p className="text-xs text-text-secondary dark:text-text-muted-dark">{message}</p>
        </div>
      </div>
    </div>
  );
}

function TextArea({ label, value, onChange }) {
  return (
    <div className="space-y-1">
      <label className="text-sm font-medium text-text-primary dark:text-text-secondary-dark">{label}</label>
      <textarea value={value || ''} onChange={(e) => onChange(e.target.value)} rows={3} className="w-full px-4 py-2.5 rounded-input border border-border dark:border-border-dark bg-input-bg dark:bg-input-bg-dark text-text-primary dark:text-text-primary-dark focus:outline-none focus:ring-2 focus:ring-2 focus:ring-focus-ring dark:focus:ring-focus-ring-dark focus:border-action dark:focus:border-action-dark resize-none" />
    </div>
  );
}

function Toggle({ label, description, checked, onChange }) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <label className="text-sm font-medium text-text-primary dark:text-text-secondary-dark">{label}</label>
          {description && <p className="text-xs text-text-muted dark:text-text-muted-dark mt-1">{description}</p>}
        </div>
        <button
          type="button"
          onClick={() => onChange(!checked)}
          className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-focus-ring dark:focus:ring-focus-ring-dark focus:ring-offset-2 ${
            checked ? 'bg-action dark:bg-action-dark' : 'bg-border dark:bg-surface-dark'
          }`}
        >
          <span
            className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
              checked ? 'translate-x-6' : 'translate-x-1'
            }`}
          />
        </button>
      </div>
    </div>
  );
}

function SendDetailsToggles({ data, onChange }) {
  const sendDetails = data.sendDetails || {};
  const masterEnabled = sendDetails.enabled ?? true;
  const hasPhone = !!(data.contact?.phone || '').trim();

  return (
    <div className="space-y-6">
      <Toggle
        label="Bilgilerini Gönder"
        description="Herkese açık kartvizitinizde ziyaretçilerin kendi iletişim bilgilerini size gönderebileceği bir buton gösterir."
        checked={masterEnabled}
        onChange={(checked) => onChange('enabled', checked)}
      />
      <div className="h-px bg-border-subtle" />
      <div className={`space-y-6 ${masterEnabled ? '' : 'opacity-50 pointer-events-none'}`}>
        <div>
          <Toggle
            label="WhatsApp"
            description="Ziyaretçilerin numaranıza önceden doldurulmuş mesajla WhatsApp başlatmasını sağlar. WhatsApp uyumlu bir telefon numarası gerektirir."
            checked={sendDetails.whatsapp ?? true}
            onChange={(checked) => onChange('whatsapp', checked)}
          />
          {!hasPhone && (
            <p className="text-xs text-text-muted dark:text-text-muted-dark mt-1">Bunu kullanmak için Bilgiler sekmesinden bir telefon numarası ekleyin.</p>
          )}
        </div>
        <div className="h-px bg-border-subtle" />
        <Toggle
          label="E-Posta"
          description="Ziyaretçilerin kendi e-posta uygulamalarından adresinize hazır mesajla e-posta göndermesini sağlar."
          checked={sendDetails.email ?? true}
          onChange={(checked) => onChange('email', checked)}
        />
        <div className="h-px bg-border-subtle" />
        <div>
          <Toggle
            label="Çağrı Bırak"
            description="Ziyaretçilerin numaranızı arayıp cevapsız çağrı kaydı bırakabilmesini sağlar."
            checked={sendDetails.call ?? true}
            onChange={(checked) => onChange('call', checked)}
          />
          {!hasPhone && (
            <p className="text-xs text-text-muted dark:text-text-muted-dark mt-1">Bunu kullanmak için Bilgiler sekmesinden bir telefon numarası ekleyin.</p>
          )}
        </div>
      </div>
    </div>
  );
}

function ImageUpload({ label, image, onUpload, onRemove, isBanner, disabled = false }) {
  return (
    <section>
      <h3 className="text-sm font-medium text-text-primary dark:text-text-secondary-dark mb-3">{label}</h3>
      <div className={`relative ${isBanner ? 'w-full h-32' : 'w-24 h-24'} rounded-input bg-surface dark:bg-surface-dark border-thick border-dashed border-border dark:border-border-dark flex items-center justify-center overflow-hidden group ${disabled ? 'opacity-50 cursor-not-allowed' : 'hover:border-border-dark dark:hover:border-border-dark'} transition-colors`}>
        {image ? <img src={image} className="w-full h-full object-cover" alt="upload" /> : <div className="text-center text-text-muted-subtle dark:text-text-muted-dark pointer-events-none"><Upload className="w-6 h-6 mx-auto mb-1" /><span className="text-xs">Yükle</span></div>}
        <input type="file" accept="image/*" onChange={onUpload} disabled={disabled} className="absolute inset-0 opacity-0 cursor-pointer appearance-none bg-transparent focus:outline-none disabled:cursor-not-allowed" />
      </div>
      {image && !disabled && <button onClick={onRemove} className="mt-2 text-sm text-red-500 dark:text-red-400 font-medium hover:text-red-600 dark:hover:text-red-300">Kaldır</button>}
    </section>
  );
}

function SocialIcon({ url, icon: Icon, label, themeColor }) {
  if (!url) return null;
  const accent = themeColor?.buttonStyle || themeColor?.textStyle || '#F43F7A';
  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      title={label}
      className="flex flex-col items-center gap-1.5 group"
    >
      <div
        className="w-12 h-12 rounded-2xl bg-white dark:bg-white/[0.05] ring-1 ring-black/[0.06] dark:ring-white/[0.09] shadow-sm flex items-center justify-center text-text-primary dark:text-text-primary-dark group-hover:-translate-y-0.5 group-hover:shadow-md transition-all"
        style={{ color: accent }}
      >
        <Icon className="w-5 h-5" />
      </div>
      <span className="text-[10px] font-bold tracking-wide text-text-muted dark:text-text-muted-dark">{label}</span>
    </a>
  );
}

// Color Selector Component
function ColorSelector({ selectedColor, onSelect, label, showAuto = false, autoLabel = "Auto (complementary)" }) {
  const colorGradients = {
    indigo: 'from-indigo-500 to-indigo-700',
    blue: 'from-blue-500 to-blue-700',
    rose: 'from-rose-500 to-rose-700',
    emerald: 'from-emerald-500 to-emerald-700',
    slate: 'from-slate-500 to-slate-700',
    purple: 'from-purple-500 to-purple-700',
    cyan: 'from-cyan-500 to-cyan-700',
    teal: 'from-teal-500 to-teal-700',
    orange: 'from-orange-500 to-orange-700',
    pink: 'from-pink-500 to-pink-700',
    violet: 'from-violet-500 to-violet-700',
    fuchsia: 'from-fuchsia-500 to-fuchsia-700',
    amber: 'from-amber-500 to-amber-700',
    lime: 'from-lime-500 to-lime-700',
    green: 'from-green-500 to-green-700',
    yellow: 'from-yellow-500 to-yellow-700',
    red: 'from-red-500 to-red-700'
  };

  return (
    <div>
      {label && <label className="text-sm font-medium text-text-primary dark:text-text-secondary-dark mb-2 block">{label}</label>}
      <div className="grid grid-cols-8 gap-2">
        {showAuto && (
          <button
            onClick={() => onSelect(null)}
            className={`w-10 h-10 rounded-full border-thick flex flex-col items-center justify-center text-[10px] font-medium transition-all ${
              selectedColor === null 
                ? 'border-indigo-500 dark:border-indigo-400 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 ring-2 ring-indigo-200 dark:ring-indigo-800' 
                : 'border-border dark:border-border-dark bg-surface dark:bg-surface-dark text-text-secondary dark:text-text-secondary-dark hover:border-border-dark dark:hover:border-border-dark'
            }`}
          >
            <span>Auto</span>
          </button>
        )}
        {TAILWIND_COLORS.map(color => (
          <button
            key={color}
            onClick={() => onSelect(color)}
            className={`w-10 h-10 rounded-full border-thick transition-all overflow-hidden ${
              selectedColor === color
                ? 'border-indigo-500 dark:border-indigo-400 ring-2 ring-indigo-200 dark:ring-indigo-800 scale-105'
                : 'border-border dark:border-border-dark hover:border-border-dark dark:hover:border-border-dark'
            }`}
            title={color.charAt(0).toUpperCase() + color.slice(1)}
          >
            <div className={`w-full h-full bg-gradient-to-br ${colorGradients[color] || 'from-gray-500 to-gray-700'}`} />
          </button>
        ))}
      </div>
    </div>
  );
}

function UserManagementView({ apiCall, userRole, onBack, showAlert, showConfirm }) {
  const [users, setUsers] = useState([]);
  const [invitations, setInvitations] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showCreateUserModal, setShowCreateUserModal] = useState(false);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [editingUserId, setEditingUserId] = useState(null);
  const [currentUserId, setCurrentUserId] = useState(null);
  
  const [newUser, setNewUser] = useState({ email: '', password: '', role: 'member' });
  const [newInvitation, setNewInvitation] = useState({ email: '', role: 'member' });
  const [isSaving, setIsSaving] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  // Set when an invitation was created but no email was sent, so the link can be copied
  const [createdInviteUrl, setCreatedInviteUrl] = useState(null);
  const [copiedInvitationId, setCopiedInvitationId] = useState(null);
  const [auditLogs, setAuditLogs] = useState([]);
  const [passwordResetTarget, setPasswordResetTarget] = useState(null);
  const [tempPasswordInput, setTempPasswordInput] = useState('');
  const [isResettingPassword, setIsResettingPassword] = useState(false);

  const fetchAuditLogs = async () => {
    try {
      const res = await apiCall(`${API_ENDPOINT}/admin/audit-logs`);
      if (res.ok) {
        const rows = await res.json();
        setAuditLogs(Array.isArray(rows) ? rows : []);
      }
    } catch (e) {}
  };

  useEffect(() => {
    fetchCurrentUser();
    fetchUsers();
    fetchInvitations();
    fetchAuditLogs();
  }, []);

  const handleResetUserPassword = async (e) => {
    e.preventDefault();
    if (!passwordResetTarget || tempPasswordInput.length < 8) {
      if (showAlert) showAlert('Yeni şifre en az 8 karakter olmalıdır.', 'error');
      return;
    }
    setIsResettingPassword(true);
    try {
      const res = await apiCall(`${API_ENDPOINT}/admin/users/${passwordResetTarget.id}/password`, {
        method: 'PATCH',
        body: JSON.stringify({ newPassword: tempPasswordInput }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        if (showAlert) showAlert(`${passwordResetTarget.email} için yeni geçici şifre atandı ve aktif oturumları kapatıldı.`, 'success');
        setPasswordResetTarget(null);
        setTempPasswordInput('');
        fetchAuditLogs();
      } else if (showAlert) {
        showAlert(json.error || 'Şifre güncellenemedi.', 'error');
      }
    } finally {
      setIsResettingPassword(false);
    }
  };

  const fetchCurrentUser = async () => {
    try {
      const res = await apiCall(`${API_ENDPOINT}/auth/me`);
      if (res.ok) {
        const userData = await res.json();
        setCurrentUserId(userData.id);
      }
    } catch (e) {
      console.error('Failed to fetch current user:', e);
    }
  };

  const fetchUsers = async () => {
    try {
      const res = await apiCall(`${API_ENDPOINT}/admin/users`);
      if (res.ok) {
        const data = await res.json();
        setUsers(data);
      } else {
        if (showAlert) showAlert('Failed to load users', 'error');
      }
    } catch (e) {
      console.error('Failed to fetch users:', e);
      if (showAlert) showAlert('Error loading users', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchInvitations = async () => {
    try {
      const res = await apiCall(`${API_ENDPOINT}/admin/invitations`);
      if (res.ok) {
        const data = await res.json();
        setInvitations(data.invitations);
      }
    } catch (e) {
      console.error('Failed to fetch invitations:', e);
    }
  };

  const handleCreateUser = async () => {
    if (!newUser.email || !newUser.password) {
      if (showAlert) showAlert('Email and password are required', 'error');
      return;
    }

    if (newUser.password.length < 8) {
      if (showAlert) showAlert('Password must be at least 8 characters long', 'error');
      return;
    }

    setIsSaving(true);
    try {
      const res = await apiCall(`${API_ENDPOINT}/admin/users`, {
        method: 'POST',
        body: JSON.stringify(newUser)
      });
      
      if (res.ok) {
        setIsSuccess(true);
        setTimeout(() => setIsSuccess(false), 2000);
        setShowCreateUserModal(false);
        setNewUser({ email: '', password: '', role: 'member' });
        fetchUsers();
      } else {
        // Try to parse error response
        let errorMessage = 'Failed to create user';
        try {
          const errorData = await res.json();
          errorMessage = errorData.error || errorData.message || errorMessage;
          console.error('User creation failed:', {
            status: res.status,
            statusText: res.statusText,
            error: errorData
          });
        } catch (parseError) {
          // Response is not JSON, use status text
          console.error('User creation failed - non-JSON response:', {
            status: res.status,
            statusText: res.statusText
          });
          errorMessage = `Failed to create user: ${res.status} ${res.statusText}`;
        }
        if (showAlert) showAlert(errorMessage, 'error');
      }
    } catch (e) {
      console.error('Error creating user:', e);
      const errorMessage = e.message || 'Error creating user. Please try again.';
      if (showAlert) showAlert(errorMessage, 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSendInvitation = async () => {
    if (!newInvitation.email) {
      if (showAlert) showAlert('Email is required', 'error');
      return;
    }

    setIsSaving(true);
    try {
      const res = await apiCall(`${API_ENDPOINT}/admin/invitations`, {
        method: 'POST',
        body: JSON.stringify(newInvitation)
      });
      if (res.ok) {
        const data = await res.json();
        setNewInvitation({ email: '', role: 'member' });

        if (data.status !== 'sent' && data.invitationUrl) {
          // Email was not sent or failed. Keep modal open with copyable invite URL.
          setCreatedInviteUrl(data.invitationUrl);
          if (showAlert) showAlert(data.warning || 'Davetiye oluşturuldu ancak e-posta gönderilemedi. Linki kopyalayıp paylaşabilirsiniz.', 'warning');
        } else {
          setIsSuccess(true);
          setTimeout(() => setIsSuccess(false), 2000);
          setShowInviteModal(false);
          if (data.status === 'failed' && showAlert) {
            showAlert('Davetiye oluşturuldu ancak e-posta gönderilemedi. Davetiyeler listesinden tekrar deneyebilirsiniz.', 'warning');
          }
        }

        // Reload invitations list
        fetchInvitations();
      } else {
        const errorData = await res.json().catch(() => ({}));
        if (showAlert) showAlert(errorData.error || 'Davetiye gönderilemedi.', 'error');
      }
    } catch (e) {
      if (showAlert) showAlert('Error sending invitation', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  // Copies an invitation link. Key is the invitation id, or 'new' for the just-created invitation.
  const handleCopyInviteLink = async (url, key) => {
    try {
      await copyTextToClipboard(url);
      setCopiedInvitationId(key);
      setTimeout(() => setCopiedInvitationId(null), 2000);
    } catch (e) {
      if (showAlert) showAlert('Could not copy the link. Select the link and copy it manually.', 'error');
    }
  };

  const handleUpdateRole = async (userId, newRole) => {
    try {
      const res = await apiCall(`${API_ENDPOINT}/admin/users/${userId}`, {
        method: 'PATCH',
        body: JSON.stringify({ role: newRole })
      });
      if (res.ok) {
        if (showAlert) showAlert('User role updated successfully', 'success');
        fetchUsers();
        setEditingUserId(null);
      } else {
        const errorData = await res.json().catch(() => ({}));
        if (showAlert) showAlert(errorData.error || 'Failed to update role', 'error');
      }
    } catch (e) {
      if (showAlert) showAlert('Error updating role', 'error');
    }
  };

  const handleRemoveUser = async (userId, userEmail) => {
    if (showConfirm) {
      showConfirm(
        `Are you sure you want to permanently delete ${userEmail}? This will delete the user and all their cards. This action cannot be undone.`,
        async () => {
          try {
            const res = await apiCall(`${API_ENDPOINT}/admin/users/${userId}`, {
              method: 'DELETE'
            });
            if (res.ok) {
              if (showAlert) showAlert('User deleted successfully', 'success');
              fetchUsers();
            } else {
              const errorData = await res.json().catch(() => ({}));
              if (showAlert) showAlert(errorData.error || 'Failed to delete user', 'error');
            }
          } catch (e) {
            if (showAlert) showAlert('Error deleting user', 'error');
          }
        },
        'Delete User',
        'Delete',
        'Cancel'
      );
    }
  };

  const handleRetryInvitation = async (invitationId) => {
    try {
      const res = await apiCall(`${API_ENDPOINT}/admin/invitations/${invitationId}/retry`, {
        method: 'POST'
      });
      if (res.ok) {
        const data = await res.json();
        if (showAlert) {
          showAlert(data.success ? 'Invitation email sent successfully' : 'Failed to send invitation email',
                    data.success ? 'success' : 'error');
        }
        fetchInvitations();
      }
    } catch (e) {
      if (showAlert) showAlert('Error retrying invitation', 'error');
    }
  };

  const handleDeleteInvitation = async (invitationId) => {
    if (showConfirm) {
      showConfirm(
        'Are you sure you want to delete this invitation?',
        async () => {
          try {
            const res = await apiCall(`${API_ENDPOINT}/admin/invitations/${invitationId}`, {
              method: 'DELETE'
            });
            if (res.ok) {
              if (showAlert) showAlert('Invitation deleted', 'success');
              fetchInvitations();
            }
          } catch (e) {
            if (showAlert) showAlert('Error deleting invitation', 'error');
          }
        },
        'Delete Invitation',
        'Delete',
        'Cancel'
      );
    }
  };

  if (userRole !== 'owner') {
    return (
      <div className="min-h-screen bg-main dark:bg-main-dark flex items-center justify-center p-6">
        <div className="bg-card dark:bg-card-dark rounded-card p-8 shadow-lg max-w-md w-full">
          <h2 className="text-xl font-bold text-text-primary dark:text-text-primary-dark mb-4">Access Denied</h2>
          <p className="text-text-secondary dark:text-text-muted-dark mb-6">You don't have permission to manage users.</p>
          <button onClick={onBack} className="px-4 py-2 bg-confirm dark:bg-confirm-dark text-confirm-text dark:text-confirm-text-dark rounded-full text-sm font-bold">
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-main dark:bg-main-dark bg-main-texture flex flex-col">
      <div className="w-full bg-card dark:bg-card-dark border-b border-border dark:border-border-dark">
        <div className="p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 max-w-6xl mx-auto">
          <div className="flex items-center gap-3 min-w-0">
            <button onClick={onBack} className="p-2 shrink-0 hover:bg-surface dark:hover:bg-surface-dark rounded-full text-text-muted dark:text-text-muted-dark">
              <ArrowLeft className="w-5 h-5"/>
            </button>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-bold text-text-primary dark:text-text-primary-dark truncate">Ekip Yönetimi</h1>
              <p className="text-xs sm:text-sm text-text-secondary dark:text-text-muted-dark truncate">Kurumunuzdaki kullanıcıları ve davetleri yönetin</p>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:flex gap-2 w-full sm:w-auto shrink-0">
            <button
              onClick={() => {
                setCreatedInviteUrl(null);
                setCopiedInvitationId(null);
                setShowInviteModal(true);
              }}
              className="px-3 sm:px-4 py-2 bg-action dark:bg-action-dark text-white rounded-full text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 hover:bg-action-hover dark:hover:bg-action-hover-dark whitespace-nowrap"
            >
              <Plus className="w-4 h-4 shrink-0" /> <span>Davet Et</span>
            </button>
            <button
              onClick={() => setShowCreateUserModal(true)}
              className="px-3 sm:px-4 py-2 bg-confirm dark:bg-confirm-dark text-confirm-text dark:text-confirm-text-dark rounded-full text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 hover:bg-confirm-hover dark:hover:bg-confirm-hover-dark whitespace-nowrap"
            >
              <Plus className="w-4 h-4 shrink-0" /> <span>Kullanıcı Ekle</span>
            </button>
          </div>
        </div>
      </div>

      <div className="flex-1 p-3 sm:p-6 pb-24 sm:pb-8 max-w-6xl mx-auto w-full min-w-0">
        {isLoading ? (
          <div className="text-center py-12">
            <div className="text-text-secondary dark:text-text-muted-dark">Kullanıcılar yükleniyor...</div>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="bg-card dark:bg-card-dark rounded-input shadow-sm border border-border dark:border-border-dark overflow-hidden">
              <div className="p-4 sm:p-6 border-b border-border dark:border-border-dark">
                <h2 className="text-base sm:text-lg font-semibold text-text-primary dark:text-text-primary-dark">Kurum Kullanıcıları</h2>
                <p className="text-xs sm:text-sm text-text-secondary dark:text-text-muted-dark mt-1">Kurumunuzda kayıtlı aktif ekip üyeleri</p>
              </div>
              <div className="divide-y divide-slate-200 dark:divide-slate-700">
                {users.length === 0 ? (
                  <div className="p-6 text-center text-text-muted dark:text-text-muted-dark">
                    Henüz kullanıcı bulunamadı
                  </div>
                ) : (
                  users.map((user) => {
                    const isCurrentUser = user.id === currentUserId;
                    return (
                      <div key={user.id} className="p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-surface dark:hover:bg-surface-dark/50 transition-colors">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start sm:items-center gap-3 min-w-0">
                            <div className="w-10 h-10 rounded-full bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center shrink-0">
                              <User className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="font-medium text-sm text-text-primary dark:text-text-primary-dark flex flex-wrap items-center gap-1.5 min-w-0">
                                <span className="break-all">{user.email}</span>
                                {isCurrentUser && (
                                  <span className="text-xs text-text-muted dark:text-text-muted-dark shrink-0">(Siz)</span>
                                )}
                              </div>
                              <div className="text-xs sm:text-sm text-text-muted dark:text-text-muted-dark flex flex-wrap items-center gap-2 mt-1">
                                {user.role === 'owner' ? (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-badge text-xs font-medium bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300">
                                    Yönetici
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-badge text-xs font-medium bg-surface dark:bg-surface-dark text-text-primary dark:text-text-secondary-dark">
                                    Üye
                                  </span>
                                )}
                                <span className={`inline-flex items-center px-2 py-0.5 rounded-badge text-[11px] font-bold ${
                                  user.email_verified ? 'bg-emerald-500/15 text-emerald-600' : 'bg-amber-500/15 text-amber-600'
                                }`}>
                                  {user.email_verified ? 'E-posta Onaylı' : 'Onaysız'}
                                </span>
                                {user.card_count !== undefined && (
                                  <span className="text-xs px-2 py-0.5 rounded-badge bg-surface dark:bg-surface-dark border border-border dark:border-border-dark font-semibold">
                                    {user.card_count} Kartvizit
                                  </span>
                                )}
                                <span>Katılım: {new Date(user.created_at).toLocaleDateString('tr-TR')}</span>
                              </div>
                            </div>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {isCurrentUser ? (
                            <span className="text-xs text-text-muted dark:text-text-muted-dark italic">Kendi hesabınız değiştirilemez</span>
                          ) : editingUserId === user.id ? (
                            <div className="flex items-center gap-2">
                              <select
                                value={user.role}
                                onChange={(e) => handleUpdateRole(user.id, e.target.value)}
                                className="px-3 py-1.5 text-sm rounded-input border border-border dark:border-border-dark bg-input-bg dark:bg-input-bg-dark text-text-primary dark:text-text-primary-dark"
                              >
                                <option value="member">Üye</option>
                                <option value="owner">Yönetici</option>
                              </select>
                              <button
                                onClick={() => setEditingUserId(null)}
                                className="px-3 py-1.5 text-sm bg-surface dark:bg-surface-dark text-text-primary dark:text-text-secondary-dark rounded-button hover:bg-surface dark:hover:bg-surface-dark"
                              >
                                İptal
                              </button>
                            </div>
                          ) : (
                            <>
                              <button
                                onClick={() => setEditingUserId(user.id)}
                                className="px-3 py-1.5 text-sm bg-surface dark:bg-surface-dark text-text-primary dark:text-text-secondary-dark rounded-button hover:bg-surface dark:hover:bg-surface-dark flex items-center gap-1"
                              >
                                <Edit3 className="w-3 h-3" /> Rol Değiştir
                              </button>
                              <button
                                onClick={() => {
                                  setPasswordResetTarget(user);
                                  setTempPasswordInput('');
                                }}
                                className="px-3 py-1.5 text-sm bg-surface dark:bg-surface-dark border border-border dark:border-border-dark text-text-primary dark:text-text-secondary-dark rounded-button hover:border-action flex items-center gap-1"
                              >
                                <Lock className="w-3 h-3" /> Şifre Ata
                              </button>
                              <button
                                onClick={() => handleRemoveUser(user.id, user.email)}
                                className="px-3 py-1.5 text-sm bg-error-bg dark:bg-error-bg-dark text-error dark:text-error-text-dark rounded-badge hover:bg-error-bg dark:hover:bg-error-bg-dark flex items-center gap-1"
                              >
                                <Trash2 className="w-3 h-3" /> Kaldır
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Pending Invitations Section */}
            <div className="bg-card dark:bg-card-dark rounded-input shadow-sm border border-border dark:border-border-dark overflow-hidden">
              <div className="p-6 border-b border-border dark:border-border-dark">
                <h2 className="text-lg font-semibold text-text-primary dark:text-text-primary-dark">Bekleyen Davetiyeler</h2>
                <p className="text-sm text-text-secondary dark:text-text-muted-dark mt-1">Gönderilmiş ancak henüz kabul edilmemiş davetler</p>
              </div>
              <div className="divide-y divide-slate-200 dark:divide-slate-700">
                {invitations.filter(inv => inv.status !== 'accepted' && !inv.accepted_at).length === 0 ? (
                  <div className="p-6 text-center text-text-muted dark:text-text-muted-dark">
                    Bekleyen davetiye yok
                  </div>
                ) : (
                  invitations.filter(inv => inv.status !== 'accepted' && !inv.accepted_at).map(inv => (
                    <div key={inv.id} className="p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-surface dark:hover:bg-surface-dark/50 transition-colors">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start sm:items-center gap-3 min-w-0">
                          <div className="w-10 h-10 rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center shrink-0">
                            <Mail className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="font-medium text-sm text-text-primary dark:text-text-primary-dark break-all">
                              {inv.email}
                            </div>
                            <div className="text-xs sm:text-sm text-text-muted dark:text-text-muted-dark flex flex-wrap items-center gap-2 mt-1">
                              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-badge text-xs font-medium ${
                                inv.status === 'sent' ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300' :
                                inv.status === 'failed' ? 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300' :
                                inv.status === 'pending' ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300' :
                                inv.status === 'expired' ? 'bg-gray-100 dark:bg-gray-900/30 text-gray-700 dark:text-gray-300' :
                                'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300'
                              }`}>
                                {inv.status === 'sent' && 'Gönderildi'}
                                {inv.status === 'failed' && 'Başarısız'}
                                {inv.status === 'pending' && 'Bekliyor'}
                                {inv.status === 'expired' && 'Süresi Doldu'}
                              </span>
                              {inv.role === 'owner' ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-badge text-xs font-medium bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300">
                                  Yönetici
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-badge text-xs font-medium bg-surface dark:bg-surface-dark text-text-primary dark:text-text-secondary-dark">
                                  Üye
                                </span>
                              )}
                              {inv.invited_by_email && (
                                <span className="text-xs break-all">davet eden: {inv.invited_by_email}</span>
                              )}
                              <span className="text-xs">• {new Date(inv.created_at).toLocaleDateString('tr-TR')}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {(inv.status === 'failed' || inv.status === 'pending') && (
                          <button
                            onClick={() => handleRetryInvitation(inv.id)}
                            className="px-3 py-1.5 text-sm bg-action dark:bg-action-dark text-white rounded-button hover:bg-action-hover dark:hover:bg-action-hover-dark flex items-center gap-1"
                            title="Daveti yeniden gönder"
                          >
                            <RefreshCw className="w-3 h-3" /> Tekrar Dene
                          </button>
                        )}
                        {inv.invitationUrl && (
                          <button
                            onClick={() => handleCopyInviteLink(inv.invitationUrl, inv.id)}
                            className="px-3 py-1.5 text-sm bg-surface dark:bg-surface-dark text-text-primary dark:text-text-secondary-dark rounded-badge hover:bg-surface dark:hover:bg-surface-dark flex items-center gap-1"
                            title="Davet linkini kopyala"
                          >
                            {copiedInvitationId === inv.id ? <><Check className="w-3 h-3" /> Kopyalandı</> : <><Copy className="w-3 h-3" /> Linki Kopyala</>}
                          </button>
                        )}
                        <button
                          onClick={() => handleDeleteInvitation(inv.id)}
                          className="px-3 py-1.5 text-sm bg-error-bg dark:bg-error-bg-dark text-error dark:text-error-text-dark rounded-badge hover:bg-error-bg dark:hover:bg-error-bg-dark flex items-center gap-1"
                          title="Daveti sil"
                        >
                          <Trash2 className="w-3 h-3" /> Sil
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Scoped Organization Security & Audit History */}
            <div className="bg-card dark:bg-card-dark rounded-input shadow-sm border border-border dark:border-border-dark overflow-hidden">
              <div className="p-4 sm:p-6 border-b border-border dark:border-border-dark flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-base sm:text-lg font-semibold text-text-primary dark:text-text-primary-dark flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-action" />
                    <span>Kurum Güvenlik &amp; İşlem Geçmişi</span>
                  </h2>
                  <p className="text-xs sm:text-sm text-text-secondary dark:text-text-muted-dark mt-0.5">
                    Kurumunuza ait kullanıcı, rol ve şifre değişikliklerinin denetim kayıtları
                  </p>
                </div>
                <button
                  type="button"
                  onClick={fetchAuditLogs}
                  className="px-3 py-1.5 rounded-xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark text-xs font-bold flex items-center gap-1 hover:border-action shrink-0"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Yenile
                </button>
              </div>
              <div className="divide-y divide-border dark:divide-border-dark max-h-72 overflow-y-auto">
                {auditLogs.length === 0 ? (
                  <div className="p-6 text-center text-xs text-text-muted dark:text-text-muted-dark">
                    Henüz denetim kaydı bulunmuyor.
                  </div>
                ) : (
                  auditLogs.slice(0, 25).map((logRow) => (
                    <div key={logRow.id} className="px-4 sm:px-6 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <span className="font-mono font-bold text-action">{logRow.event_type}</span>
                        <span className="text-text-muted mx-2">•</span>
                        <span className="text-text-secondary dark:text-text-secondary-dark">{logRow.actor_email || 'Sistem'}</span>
                        {logRow.details?.email && (
                          <span className="text-text-muted ml-2">({logRow.details.email})</span>
                        )}
                      </div>
                      <span className="text-[11px] text-text-muted whitespace-nowrap">
                        {new Date(logRow.created_at).toLocaleString('tr-TR')}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Owner Temporary Password Reset Modal */}
      {passwordResetTarget && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-card dark:bg-card-dark rounded-card shadow-xl max-w-md w-full p-6 space-y-4">
            <h3 className="text-lg font-bold text-text-primary dark:text-text-primary-dark">
              Geçici Şifre Ata — {passwordResetTarget.email}
            </h3>
            <p className="text-xs text-text-muted dark:text-text-muted-dark">
              Yeni şifre atandığında kullanıcının mevcut açık oturumları güvenlik nedeniyle anında sonlandırılır.
            </p>
            <form onSubmit={handleResetUserPassword} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-text-secondary dark:text-text-secondary-dark mb-1.5 block">
                  Yeni Şifre (En az 8 karakter)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={tempPasswordInput}
                    onChange={(e) => setTempPasswordInput(e.target.value)}
                    placeholder="En az 8 karakter..."
                    className="flex-1 px-3.5 py-2.5 rounded-input border border-border dark:border-border-dark bg-input-bg dark:bg-input-bg-dark text-sm font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#';
                      let pw = '';
                      for (let i = 0; i < 12; i += 1) {
                        pw += chars[Math.floor(Math.random() * chars.length)];
                      }
                      setTempPasswordInput(pw);
                    }}
                    className="px-3 py-2 rounded-input bg-surface dark:bg-surface-dark border border-border dark:border-border-dark text-xs font-bold hover:border-action shrink-0"
                  >
                    Oluştur
                  </button>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setPasswordResetTarget(null);
                    setTempPasswordInput('');
                  }}
                  className="px-4 py-2 rounded-button text-xs font-bold text-text-secondary"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  disabled={isResettingPassword || tempPasswordInput.length < 8}
                  className="px-5 py-2 rounded-button bg-action text-white text-xs font-bold disabled:opacity-50"
                >
                  {isResettingPassword ? 'Kaydediliyor...' : 'Şifreyi Güncelle'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create User Modal */}
      {showCreateUserModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-card dark:bg-card-dark rounded-card shadow-xl max-w-md w-full p-6">
            <h3 className="text-lg font-bold text-text-primary dark:text-text-primary-dark mb-4">Yeni Kullanıcı Oluştur</h3>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium text-text-primary dark:text-text-secondary-dark mb-2 block">E-posta</label>
                <input
                  type="email"
                  value={newUser.email}
                  onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-input border border-border dark:border-border-dark bg-input-bg dark:bg-input-bg-dark text-text-primary dark:text-text-primary-dark focus:outline-none focus:ring-2 focus:ring-2 focus:ring-focus-ring dark:focus:ring-focus-ring-dark focus:border-action dark:focus:border-action-dark"
                  placeholder="ornek@sirketiniz.com"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-text-primary dark:text-text-secondary-dark mb-2 block">Şifre</label>
                <input
                  type="password"
                  value={newUser.password}
                  onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-input border border-border dark:border-border-dark bg-input-bg dark:bg-input-bg-dark text-text-primary dark:text-text-primary-dark focus:outline-none focus:ring-2 focus:ring-2 focus:ring-focus-ring dark:focus:ring-focus-ring-dark focus:border-action dark:focus:border-action-dark"
                  placeholder="En az 8 karakter"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-text-primary dark:text-text-secondary-dark mb-2 block">Rol</label>
                <select
                  value={newUser.role}
                  onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-input border border-border dark:border-border-dark bg-input-bg dark:bg-input-bg-dark text-text-primary dark:text-text-primary-dark focus:outline-none focus:ring-2 focus:ring-2 focus:ring-focus-ring dark:focus:ring-focus-ring-dark focus:border-action dark:focus:border-action-dark"
                >
                  <option value="member">Üye</option>
                  <option value="owner">Yönetici</option>
                </select>
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => {
                  setShowCreateUserModal(false);
                  setNewUser({ email: '', password: '', role: 'member' });
                }}
                className="flex-1 px-4 py-2.5 bg-surface dark:bg-surface-dark text-text-primary dark:text-text-secondary-dark rounded-button font-medium hover:bg-surface dark:hover:bg-surface-dark"
              >
                İptal
              </button>
              <button
                onClick={handleCreateUser}
                disabled={isSaving}
                className="flex-1 px-4 py-2.5 bg-confirm dark:bg-confirm-dark text-confirm-text dark:text-confirm-text-dark rounded-button font-bold hover:bg-confirm-hover dark:hover:bg-confirm-hover-dark disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isSaving ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : isSuccess ? (
                  <Check className="w-4 h-4 text-green-500" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                {isSaving ? 'Oluşturuluyor...' : 'Kullanıcı Oluştur'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Invite User Modal */}
      {showInviteModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-card dark:bg-card-dark rounded-card shadow-xl max-w-md w-full p-6">
            <h3 className="text-lg font-bold text-text-primary dark:text-text-primary-dark mb-4">
              {createdInviteUrl ? 'Davet Bağlantısı Oluşturuldu' : 'Ekip Üyesi Davet Et'}
            </h3>
            {createdInviteUrl ? (
              <div className="space-y-4">
                <p className="text-sm text-text-secondary dark:text-text-secondary-dark">
                  E-posta gönderilmedi. Bu davet bağlantısını davet ettiğiniz kişiyle paylaşabilirsiniz (7 gün geçerlidir).
                </p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    readOnly
                    value={createdInviteUrl}
                    onFocus={(e) => e.target.select()}
                    className="flex-1 min-w-0 px-4 py-2.5 rounded-input border border-border dark:border-border-dark bg-input-bg dark:bg-input-bg-dark text-text-primary dark:text-text-primary-dark text-sm focus:outline-none focus:ring-2 focus:ring-focus-ring dark:focus:ring-focus-ring-dark"
                  />
                  <button
                    type="button"
                    onClick={() => handleCopyInviteLink(createdInviteUrl, 'new')}
                    className="px-4 py-2.5 bg-action dark:bg-action-dark text-white rounded-button font-medium hover:bg-action-hover dark:hover:bg-action-hover-dark flex items-center gap-1 flex-shrink-0"
                  >
                    {copiedInvitationId === 'new' ? <><Check className="w-4 h-4" /> Kopyalandı</> : <><Copy className="w-4 h-4" /> Kopyala</>}
                  </button>
                </div>
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(`Merhaba, Kardly.site dijital kartvizit ekibine katılmak için davet bağlantınız (7 gün geçerli):\n${createdInviteUrl}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold flex items-center justify-center gap-2 transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>WhatsApp ile Davet Gönder</span>
                </a>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-text-primary dark:text-text-secondary-dark mb-2 block">E-posta</label>
                  <input
                    type="email"
                    value={newInvitation.email}
                    onChange={(e) => setNewInvitation({ ...newInvitation, email: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-input border border-border dark:border-border-dark bg-input-bg dark:bg-input-bg-dark text-text-primary dark:text-text-primary-dark focus:outline-none focus:ring-2 focus:ring-2 focus:ring-focus-ring dark:focus:ring-focus-ring-dark focus:border-action dark:focus:border-action-dark"
                    placeholder="ornek@sirketiniz.com"
                  />
                  <p className="text-xs text-text-muted dark:text-text-muted-dark mt-1">Bu adrese katılım daveti gönderilecektir</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-text-primary dark:text-text-secondary-dark mb-2 block">Rol</label>
                  <select
                    value={newInvitation.role}
                    onChange={(e) => setNewInvitation({ ...newInvitation, role: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-input border border-border dark:border-border-dark bg-input-bg dark:bg-input-bg-dark text-text-primary dark:text-text-primary-dark focus:outline-none focus:ring-2 focus:ring-2 focus:ring-focus-ring dark:focus:ring-focus-ring-dark focus:border-action dark:focus:border-action-dark"
                  >
                    <option value="member">Üye</option>
                    <option value="owner">Yönetici</option>
                  </select>
                </div>
              </div>
            )}
            <div className="flex gap-3 mt-6">
              {createdInviteUrl ? (
                <button
                  onClick={() => {
                    setShowInviteModal(false);
                    setCreatedInviteUrl(null);
                    setCopiedInvitationId(null);
                  }}
                  className="flex-1 px-4 py-2.5 bg-action dark:bg-action-dark text-white rounded-button font-bold hover:bg-action-hover dark:hover:bg-action-hover-dark"
                >
                  Tamam
                </button>
              ) : (
                <>
                  <button
                    onClick={() => {
                      setShowInviteModal(false);
                      setNewInvitation({ email: '', role: 'member' });
                      setCreatedInviteUrl(null);
                    }}
                    className="flex-1 px-4 py-2.5 bg-surface dark:bg-surface-dark text-text-primary dark:text-text-secondary-dark rounded-button font-medium hover:bg-surface dark:hover:bg-surface-dark"
                  >
                    İptal
                  </button>
                  <button
                    onClick={handleSendInvitation}
                    disabled={isSaving || isSuccess}
                    className={`flex-1 px-4 py-2.5 rounded-button font-bold flex items-center justify-center gap-2 transition-all ${
                      isSuccess
                        ? 'bg-green-500 dark:bg-green-600 text-white hover:bg-green-600 dark:hover:bg-green-700'
                        : 'bg-action dark:bg-action-dark text-white hover:bg-action-hover dark:hover:bg-action-hover-dark disabled:opacity-50'
                    }`}
                  >
                    {isSaving ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        Gönderiliyor...
                      </>
                    ) : isSuccess ? (
                      <>
                        <Check className="w-4 h-4" />
                        Gönderildi!
                      </>
                    ) : (
                      <>
                        <Save className="w-4 h-4" />
                        Davet Gönder
                      </>
                    )}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function InvitationAcceptance({ apiCall, showAlert, API_ENDPOINT }) {
  const { token } = useParams();
  const navigate = useNavigate();
  const [invitation, setInvitation] = useState(null);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [passwordError, setPasswordError] = useState(null);
  const [hasAccepted, setHasAccepted] = useState(false);

  // Fetch invitation details on mount
  useEffect(() => {
    // Don't fetch if invitation has already been accepted
    if (hasAccepted) return;

    const fetchInvitation = async () => {
      try {
        const res = await apiCall(`${API_ENDPOINT}/invitations/${token}`, { method: 'GET' });
        if (res.ok) {
          const data = await res.json();
          setInvitation(data);
          setError(null);
        } else {
          const errorData = await res.json().catch(() => ({}));
          // If already accepted, treat as success and redirect
          if (errorData.error && errorData.error.includes('already been accepted')) {
            if (showAlert) showAlert('Welcome! Your account has been created.', 'success');
            setTimeout(() => navigate('/'), 500);
          } else {
            setError(errorData.error || 'Invitation not found or has expired');
            setInvitation(null);
          }
        }
      } catch (e) {
        setError('Error loading invitation');
        setInvitation(null);
      } finally {
        setIsLoading(false);
      }
    };

    if (token) {
      fetchInvitation();
    }
  }, [token, apiCall, API_ENDPOINT, hasAccepted, showAlert, navigate]);

  const validatePasswords = () => {
    setPasswordError(null);

    if (!password) {
      setPasswordError('Password is required');
      return false;
    }

    if (password.length < 8) {
      setPasswordError('Password must be at least 8 characters');
      return false;
    }

    if (password !== confirmPassword) {
      setPasswordError('Passwords do not match');
      return false;
    }

    return true;
  };

  const handleAcceptInvitation = async (e) => {
    e.preventDefault();

    if (!validatePasswords()) {
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await apiCall(`${API_ENDPOINT}/invitations/${token}/accept`, {
        method: 'POST',
        body: JSON.stringify({ password })
      });

      if (res.ok) {
        const data = await res.json();
        // Set flag immediately to prevent re-fetching during redirect window
        setHasAccepted(true);
        if (showAlert) showAlert('Welcome! Your account has been created.', 'success');
        // Redirect to dashboard
        setTimeout(() => navigate('/'), 1000);
      } else {
        const errorData = await res.json().catch(() => ({}));
        setPasswordError(errorData.error || 'Failed to accept invitation');
      }
    } catch (e) {
      setPasswordError('Error accepting invitation');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-bg dark:bg-bg-dark">
        <div className="text-center">
          <RefreshCw className="w-8 h-8 animate-spin text-action dark:text-action-dark mx-auto mb-4" />
          <p className="text-text-primary dark:text-text-primary-dark">Loading invitation...</p>
        </div>
      </div>
    );
  }

  if (error || !invitation) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-bg dark:bg-bg-dark p-4">
        <div className="max-w-md w-full bg-card dark:bg-card-dark rounded-card shadow-lg p-8 text-center">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h1 className="text-xl font-bold text-text-primary dark:text-text-primary-dark mb-2">Invitation Invalid</h1>
          <p className="text-text-secondary dark:text-text-secondary-dark mb-6">{error || 'This invitation link is not valid or has expired.'}</p>
          <button
            onClick={() => navigate('/')}
            className="w-full px-4 py-2.5 bg-action dark:bg-action-dark text-white rounded-button font-medium hover:bg-action-hover dark:hover:bg-action-hover-dark"
          >
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-bg dark:bg-bg-dark p-4">
      <div className="max-w-md w-full">
        <div className="bg-card dark:bg-card-dark rounded-card shadow-lg p-8 mb-4">
          <h1 className="text-2xl font-bold text-text-primary dark:text-text-primary-dark mb-2">Join {invitation.organisationName}</h1>
          <p className="text-text-secondary dark:text-text-secondary-dark mb-6">
            You've been invited to join as a <span className="font-semibold capitalize">{invitation.role}</span>
          </p>

          <form onSubmit={handleAcceptInvitation} className="space-y-4">
            {/* Email display */}
            <div>
              <label className="text-sm font-medium text-text-primary dark:text-text-secondary-dark block mb-2">Email</label>
              <input
                type="email"
                value={invitation.email}
                disabled
                className="w-full px-4 py-2.5 rounded-input border border-border dark:border-border-dark bg-surface dark:bg-surface-dark text-text-secondary dark:text-text-secondary-dark"
              />
            </div>

            {/* Password input */}
            <div>
              <label className="text-sm font-medium text-text-primary dark:text-text-secondary-dark block mb-2">Şifre</label>
              <input
                type="password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setPasswordError(null);
                }}
                placeholder="Enter password (min 8 characters)"
                className="w-full px-4 py-2.5 rounded-input border border-border dark:border-border-dark bg-input-bg dark:bg-input-bg-dark text-text-primary dark:text-text-primary-dark focus:outline-none focus:ring-2 focus:ring-focus-ring dark:focus:ring-focus-ring-dark focus:border-action dark:focus:border-action-dark"
              />
            </div>

            {/* Confirm password input */}
            <div>
              <label className="text-sm font-medium text-text-primary dark:text-text-secondary-dark block mb-2">Confirm Password</label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  setPasswordError(null);
                }}
                placeholder="Confirm password"
                className="w-full px-4 py-2.5 rounded-input border border-border dark:border-border-dark bg-input-bg dark:bg-input-bg-dark text-text-primary dark:text-text-primary-dark focus:outline-none focus:ring-2 focus:ring-focus-ring dark:focus:ring-focus-ring-dark focus:border-action dark:focus:border-action-dark"
              />
            </div>

            {/* Error message */}
            {passwordError && (
              <div className="p-3 bg-red-100 dark:bg-red-900/30 border border-red-300 dark:border-red-700 rounded-input text-red-700 dark:text-red-200 text-sm">
                {passwordError}
              </div>
            )}

            {/* Submit button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full px-4 py-2.5 bg-action dark:bg-action-dark text-white rounded-button font-bold hover:bg-action-hover dark:hover:bg-action-hover-dark disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {isSubmitting ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Creating Account...
                </>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  Accept Invitation
                </>
              )}
            </button>
          </form>

          <p className="text-xs text-text-muted dark:text-text-muted-dark text-center mt-4">
            By accepting this invitation, you agree to join the organization
          </p>
        </div>
      </div>
    </div>
  );
}

function ForgotPasswordView({ apiCall, showAlert }) {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [resultInfo, setResultInfo] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      const res = await apiCall(`${API_ENDPOINT}/auth/forgot-password`, {
        method: 'POST',
        body: JSON.stringify({ email: email.trim() })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setResultInfo(data);
      } else if (showAlert) {
        showAlert(data.error || 'Şifre sıfırlama talebi gönderilemedi.', 'error');
      }
    } catch (err) {
      if (showAlert) showAlert('Sunucuya bağlanırken hata oluştu.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-main dark:bg-main-dark bg-main-texture flex items-center justify-center p-4">
      <div className="bg-card dark:bg-card-dark max-w-sm w-full rounded-page shadow-2xl border border-border dark:border-border-dark p-8">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-action/10 rounded-2xl flex items-center justify-center mx-auto mb-4 text-action"><Lock className="w-8 h-8" /></div>
          <h1 className="text-2xl font-extrabold text-text-primary dark:text-text-primary-dark">Şifremi Unuttum</h1>
          <p className="text-xs text-text-muted dark:text-text-muted-dark mt-2">
            Kayıtlı e-posta adresinizi girin; şifre sıfırlama bağlantısını hemen iletelim.
          </p>
        </div>
        {resultInfo ? (
          <div className="space-y-4">
            <div className="flex items-start gap-2.5 text-xs text-text-secondary dark:text-text-secondary-dark bg-surface dark:bg-surface-dark border border-border dark:border-border-dark p-4 rounded-xl leading-relaxed">
              <Check className="w-4 h-4 mt-0.5 flex-shrink-0 text-emerald-500" />
              <span>
                {resultInfo.smtpConfigured === false
                  ? 'SMTP e-posta sunucusu henüz tanımlanmadığı için gerçek e-posta çıkışı yapılmadı. Süper Admin -> Ödeme, SMTP & Google bölümünden SMTP bilgilerinizi ekleyebilirsiniz.'
                  : (resultInfo.message || 'Bu e-posta ile kayıtlı bir hesabınız varsa şifre sıfırlama bağlantısı gönderildi. Bağlantı 1 saat geçerlidir.')}
              </span>
            </div>

            {resultInfo.devResetUrl && (
              <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-2 text-xs">
                <div className="font-extrabold text-amber-700 dark:text-amber-300">
                  Geliştirme Modu Şifre Sıfırlama Bağlantısı
                </div>
                <p className="text-[11px] text-text-muted">
                  Yerel test için aşağıdaki butondan doğrudan şifre belirleme sayfasına geçebilirsiniz:
                </p>
                <a
                  href={resultInfo.devResetUrl}
                  className="block w-full text-center py-2.5 px-3 rounded-xl bg-action text-white font-extrabold hover:opacity-95"
                >
                  Şifre Sıfırlama Sayfasını Aç
                </a>
              </div>
            )}

            <button
              type="button"
              onClick={() => navigate('/login')}
              className="w-full py-3.5 rounded-full bg-surface dark:bg-surface-dark border border-border dark:border-border-dark text-text-primary dark:text-text-primary-dark font-bold hover:border-action transition-colors text-sm"
            >
              Giriş Ekranına Dön
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="Kurumsal e-posta adresiniz"
              autoComplete="email"
              className="w-full px-5 py-3 rounded-input border border-border dark:border-border-dark bg-input-bg dark:bg-input-bg-dark text-text-primary dark:text-text-primary-dark focus:outline-none focus:ring-2 focus:ring-focus-ring dark:focus:ring-focus-ring-dark"
              required
              autoFocus
            />
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3.5 rounded-full bg-action text-white font-bold hover:opacity-95 shadow-lg transition-all disabled:opacity-50 flex items-center justify-center gap-2 text-sm"
            >
              {isSubmitting && <RefreshCw className="w-4 h-4 animate-spin" />}
              {isSubmitting ? 'Gönderiliyor...' : 'Sıfırlama Bağlantısı Gönder'}
            </button>
            <div className="text-center">
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="text-sm text-text-secondary dark:text-text-secondary-dark hover:text-action underline"
              >
                Giriş Ekranına Dön
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

function ResetPasswordView({ apiCall, showAlert }) {
  const navigate = useNavigate();
  const { token } = useParams();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!password) {
      setError('Yeni şifre zorunludur.');
      return;
    }
    if (password.length < 8) {
      setError('Şifre en az 8 karakter olmalıdır.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Şifreler birbiriyle eşleşmiyor.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await apiCall(`${API_ENDPOINT}/auth/reset-password`, {
        method: 'POST',
        body: JSON.stringify({ token, password })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setIsSuccess(true);
      } else {
        setError(data.error || 'Şifre sıfırlanamadı.');
      }
    } catch (err) {
      setError('Şifre sıfırlanırken hata oluştu.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-main dark:bg-main-dark bg-main-texture flex items-center justify-center p-4">
      <div className="bg-card dark:bg-card-dark max-w-sm w-full rounded-page shadow-2xl border border-border dark:border-border-dark p-8">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-action/10 rounded-2xl flex items-center justify-center mx-auto mb-4 text-action"><Lock className="w-8 h-8" /></div>
          <h1 className="text-2xl font-extrabold text-text-primary dark:text-text-primary-dark">Yeni Şifre Belirle</h1>
          <p className="text-xs text-text-muted dark:text-text-muted-dark mt-2">Hesabınız için en az 8 karakterli yeni bir şifre girin.</p>
        </div>
        {isSuccess ? (
          <div className="space-y-4">
            <div className="flex items-start gap-2 text-xs text-text-secondary dark:text-text-secondary-dark bg-surface dark:bg-surface-dark border border-border dark:border-border-dark p-4 rounded-xl">
              <Check className="w-4 h-4 mt-0.5 flex-shrink-0 text-emerald-500" />
              <span>Şifreniz başarıyla güncellendi! Artık yeni şifrenizle giriş yapabilirsiniz.</span>
            </div>
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="w-full py-3.5 rounded-full bg-action text-white font-bold hover:opacity-95 transition-colors text-sm"
            >
              Giriş Sayfasına Git
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <input
              type="password"
              value={password}
              onChange={e => { setPassword(e.target.value); setError(null); }}
              placeholder="Yeni şifre (en az 8 karakter)"
              autoComplete="new-password"
              className="w-full px-5 py-3 rounded-input border border-border dark:border-border-dark bg-input-bg dark:bg-input-bg-dark text-text-primary dark:text-text-primary-dark focus:outline-none focus:ring-2 focus:ring-focus-ring dark:focus:ring-focus-ring-dark"
              required
              minLength={8}
              autoFocus
            />
            <input
              type="password"
              value={confirmPassword}
              onChange={e => { setConfirmPassword(e.target.value); setError(null); }}
              placeholder="Yeni şifre (Tekrar)"
              autoComplete="new-password"
              className="w-full px-5 py-3 rounded-input border border-border dark:border-border-dark bg-input-bg dark:bg-input-bg-dark text-text-primary dark:text-text-primary-dark focus:outline-none focus:ring-2 focus:ring-focus-ring dark:focus:ring-focus-ring-dark"
              required
              minLength={8}
            />
            {error && <div className="flex items-center gap-2 text-error-text dark:text-error-text-dark text-sm"><AlertCircle className="w-4 h-4" />{error}</div>}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3.5 rounded-full bg-action text-white font-bold hover:opacity-95 shadow-lg transition-all disabled:opacity-50 flex items-center justify-center gap-2 text-sm"
            >
              {isSubmitting && <RefreshCw className="w-4 h-4 animate-spin" />}
              {isSubmitting ? 'Güncelleniyor...' : 'Şifreyi Güncelle'}
            </button>
            <div className="text-center">
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="text-sm text-text-secondary dark:text-text-secondary-dark hover:text-action underline"
              >
                Giriş Ekranına Dön
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

function VerifyEmailView({ apiCall }) {
  const navigate = useNavigate();
  const { token } = useParams();
  const [status, setStatus] = useState('verifying');
  const [message, setMessage] = useState('Verifying your email address...');

  useEffect(() => {
    let cancelled = false;

    const verify = async () => {
      try {
        const res = await apiCall(`${API_ENDPOINT}/auth/verify-email/${encodeURIComponent(token)}`);
        const data = await res.json().catch(() => ({}));
        if (cancelled) return;
        if (res.ok) {
          setStatus('success');
          setMessage(data.message || 'Email verified successfully');
        } else {
          setStatus('error');
          setMessage(data.error || 'Verification failed');
        }
      } catch (err) {
        if (!cancelled) {
          setStatus('error');
          setMessage('Error verifying email address');
        }
      }
    };

    verify();
    return () => { cancelled = true; };
  }, [token]);

  return (
    <div className="min-h-screen bg-surface dark:bg-main-dark flex items-center justify-center p-4">
      <div className="bg-card dark:bg-card-dark max-w-sm w-full rounded-page shadow-xl p-8 text-center">
        <div className="w-16 h-16 bg-indigo-100 dark:bg-indigo-900/30 rounded-full flex items-center justify-center mx-auto mb-4 text-indigo-600 dark:text-indigo-400">
          {status === 'verifying' ? <RefreshCw className="w-8 h-8 animate-spin" /> : status === 'success' ? <Check className="w-8 h-8" /> : <AlertCircle className="w-8 h-8" />}
        </div>
        <h1 className="text-2xl font-bold text-text-primary dark:text-text-primary-dark mb-2">
          {status === 'success' ? 'Email Verified' : status === 'error' ? 'Verification Failed' : 'Verify Email'}
        </h1>
        <p className={`text-sm mb-6 ${status === 'error' ? 'text-error-text dark:text-error-text-dark' : 'text-text-muted dark:text-text-muted-dark'}`}>{message}</p>
        <button
          type="button"
          onClick={() => navigate('/login')}
          className="w-full py-3.5 rounded-full bg-confirm dark:bg-confirm-dark text-confirm-text dark:text-confirm-text-dark font-bold hover:bg-confirm-hover dark:hover:bg-confirm-hover-dark transition-colors"
        >
          Go to Login
        </button>
      </div>
    </div>
  );
}

function AccountSettingsView({ apiCall, csrfReady, csrfStatus, onRetryCsrf, onBack, showAlert }) {
  const { lang } = useLang();
  const tBackup = TRANSLATIONS[lang]?.backup || TRANSLATIONS.tr.backup;
  const [email, setEmail] = useState('');
  const [emailVerified, setEmailVerified] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState(null);
  const [isSavingPassword, setIsSavingPassword] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [resendMessage, setResendMessage] = useState(null);
  const [isBackingUp, setIsBackingUp] = useState(false);

  const handleDownloadPersonalBackup = async () => {
    if (isBackingUp) return;
    setIsBackingUp(true);
    try {
      await downloadAuthorizedBackup({
        endpoint: `${API_ENDPOINT}/account/backup`,
        fallbackFilename: `kardly-kisisel-yedek-${new Date().toISOString().slice(0, 10)}.json`,
        apiCall,
        showAlert,
        successMessage: tBackup.successMsg,
        errorMessage: tBackup.errorMsg,
      });
    } finally {
      setIsBackingUp(false);
    }
  };

  useEffect(() => {
    let cancelled = false;

    const loadAccount = async () => {
      try {
        const res = await apiCall(`${API_ENDPOINT}/auth/me`);
        if (res.ok) {
          const data = await res.json();
          if (cancelled) return;
          setEmail(data.email || '');
          setEmailVerified(Boolean(data.emailVerified));
        }
      } catch (err) {
        console.error('Failed to load account details:', err);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    loadAccount();
    return () => { cancelled = true; };
  }, []);

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!csrfReady || isSavingPassword) return;
    setPasswordError(null);

    if (!currentPassword) {
      setPasswordError('Current password is required');
      return;
    }
    if (newPassword.length < 8) {
      setPasswordError('New password must be at least 8 characters');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('Passwords do not match');
      return;
    }

    setIsSavingPassword(true);
    try {
      const res = await apiCall(`${API_ENDPOINT}/auth/change-password`, {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        if (showAlert) showAlert(data.message || 'Password changed successfully', 'success');
      } else {
        setPasswordError(data.error || 'Failed to change password');
      }
    } catch (err) {
      setPasswordError('Error changing password');
    } finally {
      setIsSavingPassword(false);
    }
  };

  const handleResendVerification = async () => {
    if (!csrfReady || isResending) return;
    setIsResending(true);
    setResendMessage(null);
    try {
      const res = await apiCall(`${API_ENDPOINT}/auth/send-verification`, {
        method: 'POST'
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setResendMessage({ type: 'success', text: data.message || 'Verification email sent' });
      } else {
        setResendMessage({ type: 'error', text: data.error || 'Failed to send verification email' });
      }
    } catch (err) {
      setResendMessage({ type: 'error', text: 'Error sending verification email' });
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className="min-h-screen bg-main dark:bg-main-dark bg-main-texture flex flex-col">
      <div className="p-4 sm:p-6 border-b border-border-subtle dark:border-border-dark flex items-center gap-3 bg-card dark:bg-card-dark">
        <button onClick={onBack} className="p-2 hover:bg-surface dark:hover:bg-surface-dark rounded-full text-text-muted dark:text-text-muted-dark shrink-0">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-lg sm:text-xl font-bold text-text-primary dark:text-text-primary-dark truncate">Hesap Ayarları</h1>
      </div>

      <div className="flex-1 p-4 sm:p-6 pb-24 sm:pb-10">
        <div className="max-w-lg mx-auto space-y-6">
          {!csrfReady && (
            <div
              role={csrfStatus === 'error' ? 'alert' : 'status'}
              className="bg-card dark:bg-card-dark rounded-card p-4 border border-border dark:border-border-dark text-sm text-text-secondary dark:text-text-secondary-dark"
            >
              {csrfStatus === 'error' ? (
                <>
                  <p>Unable to load the security token. Retry before making changes.</p>
                  <button type="button" onClick={onRetryCsrf} className="mt-2 font-medium underline">
                    Retry loading security token
                  </button>
                </>
              ) : (
                <p>Loading security token...</p>
              )}
            </div>
          )}
          {/* Email / verification */}
          <div className="bg-card dark:bg-card-dark rounded-card p-6 border border-border dark:border-border-dark shadow-sm">
            <h2 className="text-base font-semibold text-text-primary dark:text-text-primary-dark mb-4 flex items-center gap-2"><Mail className="w-4 h-4" /> Email Address</h2>
            {isLoading ? (
              <p className="text-sm text-text-muted dark:text-text-muted-dark">Yükleniyor...</p>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-text-primary dark:text-text-primary-dark break-all">{email || 'Not available'}</span>
                  {emailVerified === true && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-badge text-xs font-medium bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300">
                      <Check className="w-3 h-3" /> Verified
                    </span>
                  )}
                  {emailVerified === false && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-badge text-xs font-medium bg-surface dark:bg-surface-dark text-text-secondary dark:text-text-secondary-dark">Not verified</span>
                  )}
                </div>
                {emailVerified === false && (
                  <div>
                    <button
                      type="button"
                      onClick={handleResendVerification}
                      disabled={isResending || !csrfReady}
                      className="px-4 py-2 rounded-button text-sm font-medium bg-card dark:bg-card-dark border border-border dark:border-border-dark hover:bg-surface dark:hover:bg-surface-dark text-text-primary dark:text-text-primary-dark transition-colors disabled:opacity-50 flex items-center gap-2"
                    >
                      {isResending && <RefreshCw className="w-4 h-4 animate-spin" />}
                      {isResending ? 'Sending...' : 'Resend Verification Email'}
                    </button>
                    {resendMessage && (
                      <p className={`text-sm mt-2 ${resendMessage.type === 'error' ? 'text-error-text dark:text-error-text-dark' : 'text-text-secondary dark:text-text-secondary-dark'}`}>{resendMessage.text}</p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Change password */}
          <div className="bg-card dark:bg-card-dark rounded-card p-6 border border-border dark:border-border-dark shadow-sm">
            <h2 className="text-base font-semibold text-text-primary dark:text-text-primary-dark mb-4 flex items-center gap-2"><Lock className="w-4 h-4" /> Change Password</h2>
            <form onSubmit={handleChangePassword} className="space-y-4">
              <input
                type="password"
                value={currentPassword}
                onChange={e => { setCurrentPassword(e.target.value); setPasswordError(null); }}
                placeholder="Mevcut şifre"
                autoComplete="current-password"
                className="w-full px-5 py-3 rounded-input border border-border dark:border-border-dark bg-input-bg dark:bg-input-bg-dark text-text-primary dark:text-text-primary-dark focus:outline-none focus:ring-2 focus:ring-focus-ring dark:focus:ring-focus-ring-dark"
                required
              />
              <input
                type="password"
                value={newPassword}
                onChange={e => { setNewPassword(e.target.value); setPasswordError(null); }}
                placeholder="Yeni şifre (en az 8 karakter)"
                autoComplete="new-password"
                className="w-full px-5 py-3 rounded-input border border-border dark:border-border-dark bg-input-bg dark:bg-input-bg-dark text-text-primary dark:text-text-primary-dark focus:outline-none focus:ring-2 focus:ring-focus-ring dark:focus:ring-focus-ring-dark"
                required
                minLength={8}
              />
              <input
                type="password"
                value={confirmPassword}
                onChange={e => { setConfirmPassword(e.target.value); setPasswordError(null); }}
                placeholder="Yeni şifre (Tekrar)"
                autoComplete="new-password"
                className="w-full px-5 py-3 rounded-input border border-border dark:border-border-dark bg-input-bg dark:bg-input-bg-dark text-text-primary dark:text-text-primary-dark focus:outline-none focus:ring-2 focus:ring-focus-ring dark:focus:ring-focus-ring-dark"
                required
                minLength={8}
              />
              {passwordError && <div className="flex items-center gap-2 text-error-text dark:text-error-text-dark text-sm"><AlertCircle className="w-4 h-4" />{passwordError}</div>}
              <button
                type="submit"
                disabled={isSavingPassword || !csrfReady}
                className="px-5 py-2 bg-confirm dark:bg-confirm-dark text-confirm-text dark:text-confirm-text-dark rounded-full text-sm font-bold flex items-center gap-2 hover:bg-confirm-hover dark:hover:bg-confirm-hover-dark transition-colors disabled:opacity-50"
              >
                {isSavingPassword && <RefreshCw className="w-4 h-4 animate-spin" />}
                {isSavingPassword ? 'Kaydediliyor...' : 'Şifre Değiştir'}
              </button>
            </form>
          </div>

          <div className="bg-card dark:bg-card-dark rounded-section ring-1 ring-black/[0.06] dark:ring-white/[0.08] p-6">
            <h2 className="text-lg font-bold text-text-primary dark:text-text-primary-dark mb-1 flex items-center gap-2">
              <Download className="w-5 h-5 text-action" />
              {tBackup.personalTitle}
            </h2>
            <p className="text-sm text-text-muted dark:text-text-muted-dark mb-4">
              {tBackup.personalDesc}
            </p>
            <button
              type="button"
              onClick={handleDownloadPersonalBackup}
              disabled={isBackingUp}
              className="px-5 py-2.5 bg-surface dark:bg-surface-dark border border-border dark:border-border-dark hover:border-action text-text-primary dark:text-text-primary-dark rounded-full text-sm font-bold flex items-center gap-2 transition-colors disabled:opacity-50"
            >
              {isBackingUp ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4 text-action" />}
              {isBackingUp ? tBackup.downloading : tBackup.personalBtn}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function SettingsView({ settings, setSettings, onBack, onSave, onRefreshSettings, apiCall, csrfToken, showAlert, showConfirm }) {
  const { lang, setLang } = useLang();
  const tSet = TRANSLATIONS[lang]?.settings || TRANSLATIONS.tr.settings;
  const qs = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : new URLSearchParams();
  const initialCheckoutPlan = qs.get('checkout') || null;
  const initialCheckoutCycle = qs.get('cycle') === 'yearly' ? 'yearly' : 'monthly';
  // Initialize local settings with extracted base colors from existing data
  const initializeColorData = (colors) => {
    return colors.map(color => {
      let hexBase, baseColor, colorType;
      
      // Determine if this is a standard color (has Tailwind gradient or baseColor) or custom hex
      const hasValidTailwindGradient = color.gradient && typeof color.gradient === 'string' && color.gradient.startsWith('from-');
      const hasHexBase = color.hexBase && typeof color.hexBase === 'string' && color.hexBase.startsWith('#');
      
      if (hasValidTailwindGradient) {
        // Convert from Tailwind gradient to hex
        const extracted = extractBaseColorFromGradient(color.gradient);
        if (extracted) {
          baseColor = extracted.baseColor;
          hexBase = getTailwindColorHex(extracted.baseColor, 600); // Always use shade 600
          colorType = 'standard';
        } else {
          // Fallback if extraction fails
          baseColor = color.baseColor || 'indigo';
          hexBase = hasHexBase ? color.hexBase : getTailwindColorHex(baseColor, 600);
          colorType = color.colorType === 'custom' ? 'custom' : 'standard';
        }
      } else if (hasHexBase) {
        // Has hexBase - determine if standard or custom
        if (color.baseColor && color.colorType !== 'custom') {
          // Standard color with hexBase
          baseColor = color.baseColor;
          hexBase = color.hexBase;
          colorType = 'standard';
        } else {
          // Custom hex color
          baseColor = null;
          hexBase = color.hexBase;
          colorType = 'custom';
        }
      } else if (color.gradientStyle) {
        // Has gradientStyle but no hexBase - extract from gradientStyle or use default
        baseColor = null;
        hexBase = '#4f46e5'; // Default
        colorType = 'custom';
      } else {
        // Fallback - treat as standard with default
        baseColor = color.baseColor || 'indigo';
        hexBase = getTailwindColorHex(baseColor, 600);
        colorType = color.colorType === 'custom' ? 'custom' : 'standard';
      }
      
      // Always auto-generate complementary secondary color
      const complementaryColor = baseColor ? getComplementaryColor(baseColor) : null;
      const hexSecondary = color.hexSecondary || (complementaryColor ? getTailwindColorHex(complementaryColor, 600) : hexBase);
      
      // Generate all inline styles
      const gradientStyle = `linear-gradient(135deg, ${hexBase}, ${hexSecondary})`;
      const buttonStyle = hexBase;
      const linkStyle = hexBase;
      const textStyle = hexBase;
      
      // Build clean hex-only color object
      return {
        name: color.name,
        colorType: colorType,
        baseColor: baseColor, // null for custom, Tailwind name for standard
        hexBase: hexBase,
        hexSecondary: hexSecondary,
        gradientStyle: gradientStyle,
        buttonStyle: buttonStyle,
        linkStyle: linkStyle,
        textStyle: textStyle
      };
    });
  };

  const [localSettings, setLocalSettings] = useState({
    ...settings,
    theme_colors: initializeColorData(settings.theme_colors || []),
    theme_variant: settings.theme_variant || 'kardly',
    default_card_style: settings.default_card_style || 'wave',
    company_logo_url: settings.company_logo_url || '',
    default_cover_url: settings.default_cover_url || '',
    mandatory_links: Array.isArray(settings.mandatory_links) ? settings.mandatory_links : [],
    local_platforms: settings.local_platforms && typeof settings.local_platforms === 'object' ? settings.local_platforms : {},
    lead_webhook_url: settings.lead_webhook_url || '',
    notify_leads_email: settings.notify_leads_email !== false,
    kvkk_enabled: settings.kvkk_enabled !== false,
    kvkk_text: settings.kvkk_text || 'Kişisel verilerimin, 6698 sayılı KVKK kapsamında iletişim ve teklif/bilgilendirme süreçlerinin yürütülmesi amacıyla işlenmesini kabul ediyorum.',
    allow_theme_customisation: settings.allow_theme_customisation !== undefined ? Boolean(settings.allow_theme_customisation) : true,
    enable_team_directory: Boolean(settings.enable_team_directory),
    custom_domain: settings.custom_domain || '',
    plan: settings.plan || 'enterprise',
    allow_image_customisation: settings.allow_image_customisation !== undefined ? Boolean(settings.allow_image_customisation) : true,
    allow_links_customisation: settings.allow_links_customisation !== undefined ? Boolean(settings.allow_links_customisation) : true,
    allow_privacy_customisation: settings.allow_privacy_customisation !== undefined ? Boolean(settings.allow_privacy_customisation) : true,
    allow_send_details_customisation: settings.allow_send_details_customisation !== undefined ? Boolean(settings.allow_send_details_customisation) : true
  });
  const [isUploadingBrandAsset, setIsUploadingBrandAsset] = useState(false);
  const [editingColorIndex, setEditingColorIndex] = useState(null);
  const [previewColorIndex, setPreviewColorIndex] = useState(0);
  const [isSaving, setIsSaving] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [showWebhookGuide, setShowWebhookGuide] = useState(false);
  const [webhookGuideTab, setWebhookGuideTab] = useState('sheets');
  const [copiedWebhookSnippet, setCopiedWebhookSnippet] = useState(false);
  const [domainStatus, setDomainStatus] = useState(null);
  const [isCheckingDomain, setIsCheckingDomain] = useState(false);

  const handleCheckDomain = async () => {
    const clean = (localSettings.custom_domain || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
    if (!clean) {
      if (showAlert) showAlert(tSet.alerts.checkDomainFirst, 'error');
      return;
    }
    setIsCheckingDomain(true);
    setDomainStatus(null);
    try {
      const r = await apiCall(`${API_ENDPOINT}/admin/domain-status?domain=${encodeURIComponent(clean)}`);
      const json = await r.json().catch(() => ({}));
      if (!r.ok) {
        setDomainStatus({ dnsVerified: false, status: 'error', message: json.error || tSet.alerts.domainCheckFail });
      } else {
        setDomainStatus(json);
      }
    } catch {
      setDomainStatus({ dnsVerified: false, status: 'error', message: tSet.alerts.domainVerifyError });
    } finally {
      setIsCheckingDomain(false);
    }
  };
  const [settingsTab, setSettingsTab] = useState(() => {
    const tabParam = qs.get('tab');
    if (['brand', 'permissions', 'integrations', 'billing'].includes(tabParam)) return tabParam;
    return initialCheckoutPlan ? 'billing' : 'brand';
  });
  const [applyToExistingCards, setApplyToExistingCards] = useState(true);

  const applyThemePreset = (variant) => {
    setEditingColorIndex(null);
    setPreviewColorIndex(0);
    const preset = THEME_PRESETS?.[variant];
    setLocalSettings(prev => ({
      ...prev,
      theme_variant: variant,
      theme_colors: preset ? initializeColorData(preset) : prev.theme_colors
    }));
  };

  // Re-initialize when settings prop changes
  useEffect(() => {
    const normalizedColors = initializeColorData(settings.theme_colors || []);
    setLocalSettings({
      ...settings,
      theme_colors: normalizedColors,
      theme_variant: settings.theme_variant || 'kardly',
      default_card_style: settings.default_card_style || 'wave',
      company_logo_url: settings.company_logo_url || '',
      default_cover_url: settings.default_cover_url || '',
      mandatory_links: Array.isArray(settings.mandatory_links) ? settings.mandatory_links : [],
      local_platforms: settings.local_platforms && typeof settings.local_platforms === 'object' ? settings.local_platforms : {},
      lead_webhook_url: settings.lead_webhook_url || '',
      notify_leads_email: settings.notify_leads_email !== false,
      kvkk_enabled: settings.kvkk_enabled !== false,
      kvkk_text: settings.kvkk_text || 'Kişisel verilerimin, 6698 sayılı KVKK kapsamında iletişim ve teklif/bilgilendirme süreçlerinin yürütülmesi amacıyla işlenmesini kabul ediyorum.',
      enable_team_directory: Boolean(settings.enable_team_directory),
      mini_site_enabled: settings.mini_site_enabled !== false,
      mini_site_tagline: settings.mini_site_tagline || '',
      mini_site_about: settings.mini_site_about || '',
      mini_site_highlights: Array.isArray(settings.mini_site_highlights) ? settings.mini_site_highlights : [],
      mini_site_phone: settings.mini_site_phone || '',
      mini_site_whatsapp: settings.mini_site_whatsapp || '',
      mini_site_email: settings.mini_site_email || '',
      mini_site_website: settings.mini_site_website || '',
      mini_site_catalog_url: settings.mini_site_catalog_url || '',
      mini_site_booking_url: settings.mini_site_booking_url || '',
      mini_site_services: Array.isArray(settings.mini_site_services) ? settings.mini_site_services : [],
      mini_site_socials: settings.mini_site_socials && typeof settings.mini_site_socials === 'object' ? settings.mini_site_socials : {},
      custom_domain: settings.custom_domain || '',
      plan: settings.plan || 'enterprise',
      allow_theme_customisation: settings.allow_theme_customisation !== undefined ? Boolean(settings.allow_theme_customisation) : true,
      allow_image_customisation: settings.allow_image_customisation !== undefined ? Boolean(settings.allow_image_customisation) : true,
      allow_links_customisation: settings.allow_links_customisation !== undefined ? Boolean(settings.allow_links_customisation) : true,
      allow_privacy_customisation: settings.allow_privacy_customisation !== undefined ? Boolean(settings.allow_privacy_customisation) : true,
      allow_send_details_customisation: settings.allow_send_details_customisation !== undefined ? Boolean(settings.allow_send_details_customisation) : true
    });
    setPreviewColorIndex(0);
  }, [settings]);

  // Apply app theme variant class to body for live CSS preview
  useEffect(() => {
    const variant = localSettings.theme_variant || settings.theme_variant || 'kardly';
    document.body.classList.remove('theme-swiish', 'theme-kardly', 'theme-indigo', 'theme-sunset', 'theme-minimal', 'theme-custom');
    document.body.classList.add(`theme-${variant}`);
    applyThemeCssVars(variant);
  }, [localSettings.theme_variant, settings.theme_variant]);

  const handleSave = async () => {
    setIsSaving(true);
    const startTime = Date.now();
    try {
      const colorsToSave = localSettings.theme_colors.map(color => {
        const hexBase = color.hexBase || '#F43F7A';
        const hexSecondary = color.hexSecondary || hexBase;
        return {
          name: color.name || 'renk',
          colorType: color.colorType || 'standard',
          baseColor: color.baseColor || null,
          hexBase,
          hexSecondary,
          gradientStyle: color.gradientStyle || `linear-gradient(135deg, ${hexBase}, ${hexSecondary})`,
          buttonStyle: color.buttonStyle || hexBase,
          linkStyle: color.linkStyle || hexBase,
          textStyle: color.textStyle || hexBase
        };
      });

      const res = await apiCall(`${API_ENDPOINT}/admin/settings`, {
        method: 'POST',
        body: JSON.stringify({
          default_organisation: localSettings.default_organisation,
          theme_colors: colorsToSave,
          theme_variant: localSettings.theme_variant || 'kardly',
          default_card_style: localSettings.default_card_style || 'wave',
          company_logo_url: localSettings.company_logo_url || '',
          default_cover_url: localSettings.default_cover_url || '',
          mandatory_links: Array.isArray(localSettings.mandatory_links) ? localSettings.mandatory_links : [],
          local_platforms: localSettings.local_platforms && typeof localSettings.local_platforms === 'object' ? localSettings.local_platforms : {},
          lead_webhook_url: localSettings.lead_webhook_url || '',
          notify_leads_email: localSettings.notify_leads_email !== false,
          kvkk_enabled: localSettings.kvkk_enabled !== false,
          kvkk_text: localSettings.kvkk_text || '',
          enable_team_directory: Boolean(localSettings.enable_team_directory),
          mini_site_enabled: localSettings.mini_site_enabled !== false,
          mini_site_tagline: localSettings.mini_site_tagline || '',
          mini_site_about: localSettings.mini_site_about || '',
          mini_site_highlights: Array.isArray(localSettings.mini_site_highlights) ? localSettings.mini_site_highlights : [],
          mini_site_phone: localSettings.mini_site_phone || '',
          mini_site_whatsapp: localSettings.mini_site_whatsapp || '',
          mini_site_email: localSettings.mini_site_email || '',
          mini_site_website: localSettings.mini_site_website || '',
          mini_site_catalog_url: localSettings.mini_site_catalog_url || '',
          mini_site_booking_url: localSettings.mini_site_booking_url || '',
          mini_site_services: Array.isArray(localSettings.mini_site_services) ? localSettings.mini_site_services : [],
          mini_site_socials: localSettings.mini_site_socials || {},
          custom_domain: localSettings.custom_domain || '',
          plan: localSettings.plan || 'enterprise',
          apply_to_existing_cards: applyToExistingCards,
          primary_color_name: activePreviewColor?.name || colorsToSave[0]?.name || 'rose',
          allow_theme_customisation: Boolean(localSettings.allow_theme_customisation),
          allow_image_customisation: Boolean(localSettings.allow_image_customisation),
          allow_links_customisation: Boolean(localSettings.allow_links_customisation),
          allow_privacy_customisation: Boolean(localSettings.allow_privacy_customisation),
          allow_send_details_customisation: Boolean(localSettings.allow_send_details_customisation)
        })
      });

      const elapsedTime = Date.now() - startTime;
      if (elapsedTime < 400) {
        await new Promise(resolve => setTimeout(resolve, 400 - elapsedTime));
      }

      if (res.ok) {
        setIsSuccess(true);
        setTimeout(() => setIsSuccess(false), 2000);
        await onSave();
      } else {
        const errorData = await res.json().catch(() => ({}));
        console.error('Save failed:', errorData);
        if (showAlert) showAlert(errorData.error || tSet.alerts.saveError, 'error');
      }
    } catch (e) {
      if (showAlert) showAlert(tSet.alerts.saveGenericError, 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const addColor = () => {
    const newColor = {
      name: `renk-${localSettings.theme_colors.length + 1}`,
      colorType: 'custom',
      baseColor: null,
      hexBase: '#F43F7A',
      hexSecondary: '#7C3AED',
      gradientStyle: 'linear-gradient(135deg, #F43F7A, #7C3AED)',
      buttonStyle: '#F43F7A',
      linkStyle: '#F43F7A',
      textStyle: '#F43F7A'
    };
    setLocalSettings(prev => {
      const newColors = [...prev.theme_colors, newColor];
      setEditingColorIndex(newColors.length - 1);
      setPreviewColorIndex(newColors.length - 1);
      return {
        ...prev,
        theme_colors: newColors
      };
    });
  };

  const updateColor = (colorIndex, field, value) => {
    setPreviewColorIndex(colorIndex);
    setLocalSettings(prev => {
      const updated = prev.theme_colors.map((c, idx) => {
        if (idx === colorIndex) {
          const updatedColor = { ...c, [field]: value };
          let currentColorType = updatedColor.colorType || c.colorType || 'standard';

          if (field === 'colorType') {
            if (value === 'standard') {
              updatedColor.baseColor = c.baseColor || 'rose';
              updatedColor.hexBase = getTailwindColorHex(updatedColor.baseColor, 600);
              const comp = getComplementaryColor(updatedColor.baseColor);
              updatedColor.hexSecondary = comp ? getTailwindColorHex(comp, 600) : updatedColor.hexBase;
            } else if (value === 'custom') {
              updatedColor.baseColor = null;
            }
          }

          if (currentColorType === 'standard' && field === 'baseColor') {
            updatedColor.hexBase = getTailwindColorHex(value, 600);
            const comp = getComplementaryColor(value);
            updatedColor.hexSecondary = comp ? getTailwindColorHex(comp, 600) : updatedColor.hexBase;
          }

          if (field === 'hexBase') {
            currentColorType = 'custom';
            updatedColor.colorType = 'custom';
            updatedColor.baseColor = null;
          }

          if (field === 'hexSecondary') {
            currentColorType = 'custom';
            updatedColor.colorType = 'custom';
            updatedColor.baseColor = null;
            updatedColor.hexSecondary = value || updatedColor.hexBase || c.hexBase || '#F43F7A';
          }

          const hexBase = updatedColor.hexBase || c.hexBase || '#F43F7A';
          const hexSecondary = updatedColor.hexSecondary || hexBase;

          updatedColor.hexBase = hexBase;
          updatedColor.hexSecondary = hexSecondary;
          updatedColor.gradientStyle = `linear-gradient(135deg, ${hexBase}, ${hexSecondary})`;
          updatedColor.buttonStyle = hexBase;
          updatedColor.linkStyle = hexBase;
          updatedColor.textStyle = hexBase;

          return updatedColor;
        }
        return c;
      });
      return { ...prev, theme_colors: updated };
    });
  };

  const removeColor = (colorIndex) => {
    if (localSettings.theme_colors.length <= 1) {
      if (showAlert) showAlert(tSet.alerts.minOneColor, 'error');
      return;
    }
    const colorName = localSettings.theme_colors[colorIndex]?.name;
    if (showConfirm) {
      showConfirm(
        `"${colorName}" ${tSet.alerts.deleteColorConfirm}`,
        () => {
          setLocalSettings(prev => ({
            ...prev,
            theme_colors: prev.theme_colors.filter((c, idx) => idx !== colorIndex)
          }));
          if (editingColorIndex === colorIndex) {
            setEditingColorIndex(null);
          } else if (editingColorIndex !== null && editingColorIndex > colorIndex) {
            setEditingColorIndex(editingColorIndex - 1);
          }
          setPreviewColorIndex(0);
        },
        tSet.alerts.deleteColorTitle,
        tSet.alerts.deleteBtn,
        tSet.alerts.cancelBtn
      );
    }
  };

  const activePreviewColor =
    (editingColorIndex !== null && localSettings.theme_colors?.[editingColorIndex]) ||
    localSettings.theme_colors?.[previewColorIndex] ||
    localSettings.theme_colors?.[0] || {
      name: 'Kardly',
      hexBase: '#F43F7A',
      hexSecondary: '#7C3AED',
      gradientStyle: 'linear-gradient(135deg, #F43F7A, #7C3AED)',
      buttonStyle: '#F43F7A',
      linkStyle: '#F43F7A',
      textStyle: '#F43F7A',
    };

  const showLivePreview = settingsTab === 'brand' || settingsTab === 'permissions';

  return (
    <div className="min-h-screen bg-main dark:bg-main-dark bg-main-texture flex flex-col">
      {/* Unified Sticky Workspace Header */}
      <header className="sticky top-0 z-30 bg-card/95 dark:bg-card-dark/95 backdrop-blur-xl border-b border-border dark:border-border-dark">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-3 sm:py-4 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <button
                type="button"
                onClick={onBack}
                className="w-9 h-9 rounded-full bg-surface dark:bg-surface-dark border border-border dark:border-border-dark flex items-center justify-center text-text-secondary hover:border-action transition-colors shrink-0"
                title={tSet.backToPanel}
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <div className="min-w-0 flex-1">
                <h1 className="text-base sm:text-xl font-extrabold text-text-primary dark:text-text-primary-dark truncate">
                  {tSet.title}
                </h1>
                <p className="hidden sm:block text-xs text-text-muted dark:text-text-muted-dark truncate">
                  {tSet.subtitle}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <LanguageSwitcher lang={lang} onChangeLang={setLang} className="scale-90 sm:scale-100 origin-right" />
              <button
                onClick={handleSave}
                disabled={isSaving}
                className="px-3.5 sm:px-5 py-2 sm:py-2.5 bg-action dark:bg-action-dark text-white rounded-full text-xs sm:text-sm font-bold flex items-center gap-1.5 hover:bg-action-hover shadow-md transition-all disabled:opacity-50 shrink-0"
              >
                {isSaving ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : isSuccess ? (
                  <Check className="w-4 h-4 text-white" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                <span className="sm:hidden">{isSaving ? tSet.saving : isSuccess ? tSet.savedMobile : tSet.saveMobile}</span>
                <span className="hidden sm:inline">{isSaving ? tSet.saving : isSuccess ? tSet.saved : tSet.saveBtn}</span>
              </button>
            </div>
          </div>

          {/* Mobile App Colorful Grid Tabs (< 640px) — zero clipping, all 5 tabs visible */}
          <nav className="grid grid-cols-3 gap-1.5 sm:hidden">
            {[
              { id: 'brand', label: tSet.tabs.brandShort, icon: Building2, grad: 'from-rose-500 to-pink-600' },
              { id: 'minisite', label: tSet.tabs.minisiteShort, icon: Globe, grad: 'from-violet-600 to-indigo-600' },
              { id: 'permissions', label: tSet.tabs.permissionsShort, icon: ShieldCheck, grad: 'from-sky-500 to-blue-600' },
              { id: 'integrations', label: tSet.tabs.integrationsShort, icon: Sparkles, grad: 'from-emerald-500 to-teal-600' },
              { id: 'billing', label: tSet.tabs.billingShort, icon: CreditCard, grad: 'from-amber-500 to-orange-600' },
            ].map((tabItem) => {
              const Icon = tabItem.icon;
              const active = settingsTab === tabItem.id;
              return (
                <button
                  key={tabItem.id}
                  type="button"
                  onClick={() => setSettingsTab(tabItem.id)}
                  className={`py-2 px-1.5 rounded-xl text-[11px] font-extrabold flex items-center justify-center gap-1 transition-all ${
                    active
                      ? `bg-gradient-to-r ${tabItem.grad} text-white shadow-sm`
                      : 'bg-surface dark:bg-surface-dark text-text-secondary dark:text-text-secondary-dark border border-border dark:border-border-dark'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{tabItem.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Desktop Navigation Pills */}
          <nav className="hidden sm:flex items-center gap-2 overflow-x-auto scrollbar-hide pb-0.5">
            {[
              { id: 'brand', label: tSet.tabs.brand, icon: Building2 },
              { id: 'minisite', label: tSet.tabs.minisite, icon: Globe },
              { id: 'permissions', label: tSet.tabs.permissions, icon: ShieldCheck },
              { id: 'integrations', label: tSet.tabs.integrations, icon: Sparkles },
              { id: 'billing', label: tSet.tabs.billing, icon: CreditCard },
            ].map((tabItem) => {
              const Icon = tabItem.icon;
              const active = settingsTab === tabItem.id;
              return (
                <button
                  key={tabItem.id}
                  type="button"
                  onClick={() => setSettingsTab(tabItem.id)}
                  className={`px-4 py-2 rounded-full text-xs font-extrabold inline-flex items-center gap-2 whitespace-nowrap transition-all border ${
                    active
                      ? 'bg-action text-white border-action shadow-sm'
                      : 'bg-surface dark:bg-surface-dark text-text-secondary dark:text-text-secondary-dark border-border dark:border-border-dark hover:border-action/50'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tabItem.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Content Container */}
      <div className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-7 pb-24 sm:pb-10 min-w-0">
        <div className={showLivePreview ? 'grid grid-cols-1 lg:grid-cols-12 gap-8 items-start' : 'max-w-5xl mx-auto space-y-6'}>
          {/* Left Settings Column */}
          <div className={showLivePreview ? 'lg:col-span-7 space-y-6' : 'space-y-6'}>

            {/* TAB 1: MARKA & TASARIM */}
            {settingsTab === 'brand' && (
              <>
                {/* Card 1: Kurumsal Kimlik */}
                <section className="bg-card dark:bg-card-dark rounded-2xl border border-border dark:border-border-dark p-6 shadow-sm space-y-5">
                  <div>
                    <h2 className="text-base font-extrabold text-text-primary dark:text-text-primary-dark flex items-center gap-2">
                      <Building2 className="w-4 h-4 text-action" />
                      <span>{tSet.brand.identityTitle}</span>
                    </h2>
                    <p className="text-xs text-text-muted dark:text-text-muted-dark mt-0.5">
                      {tSet.brand.identitySubtitle}
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-text-secondary dark:text-text-secondary-dark mb-1.5">
                      {tSet.brand.orgNameLabel}
                    </label>
                    <input
                      type="text"
                      value={localSettings.default_organisation || ''}
                      onChange={(e) => setLocalSettings(prev => ({ ...prev, default_organisation: e.target.value }))}
                      className="w-full px-4 py-2.5 rounded-xl border border-border dark:border-border-dark bg-surface dark:bg-surface-dark text-sm font-medium text-text-primary dark:text-text-primary-dark focus:outline-none focus:ring-2 focus:ring-focus-ring"
                      placeholder={tSet.brand.orgNamePlaceholder}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                    {/* Company Logo */}
                    <div className="p-4 rounded-xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark space-y-2.5">
                      <div className="text-xs font-bold text-text-primary dark:text-text-primary-dark">{tSet.brand.logoLabel}</div>
                      {localSettings.company_logo_url ? (
                        <div className="flex items-center justify-between gap-2">
                          <img src={localSettings.company_logo_url} alt="Logo" className="h-10 max-w-[130px] object-contain rounded" />
                          <button
                            type="button"
                            onClick={() => setLocalSettings(prev => ({ ...prev, company_logo_url: '' }))}
                            className="text-xs text-rose-500 font-bold hover:underline"
                          >
                            {tSet.brand.removeBtn}
                          </button>
                        </div>
                      ) : (
                        <label className="flex items-center justify-center gap-2 py-3 px-3 rounded-xl border border-dashed border-border dark:border-border-dark hover:border-action cursor-pointer text-xs font-bold bg-card dark:bg-card-dark transition-colors">
                          <Upload className="w-3.5 h-3.5 text-action" />
                          <span>{isUploadingBrandAsset ? tSet.brand.uploading : tSet.brand.uploadLogoBtn}</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              setIsUploadingBrandAsset(true);
                              try {
                                const fd = new FormData();
                                fd.append('file', file);
                                fd.append('purpose', 'company-logo');
                                const r = await apiCall(`${API_ENDPOINT}/upload`, { method: 'POST', body: fd });
                                if (r.ok) {
                                  const { url } = await r.json();
                                  setLocalSettings(prev => ({ ...prev, company_logo_url: url }));
                                } else {
                                  if (showAlert) showAlert(tSet.alerts.logoUploadFail, 'error');
                                }
                              } finally {
                                setIsUploadingBrandAsset(false);
                                e.target.value = '';
                              }
                            }}
                          />
                        </label>
                      )}
                    </div>

                    {/* Default Corporate Cover */}
                    <div className="p-4 rounded-xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark space-y-2.5">
                      <div className="text-xs font-bold text-text-primary dark:text-text-primary-dark">{tSet.brand.coverLabel}</div>
                      {localSettings.default_cover_url ? (
                        <div className="flex items-center justify-between gap-2">
                          <img src={localSettings.default_cover_url} alt={tSet.brand.coverLabel} className="h-10 w-24 object-cover rounded" />
                          <button
                            type="button"
                            onClick={() => setLocalSettings(prev => ({ ...prev, default_cover_url: '' }))}
                            className="text-xs text-rose-500 font-bold hover:underline"
                          >
                            {tSet.brand.removeBtn}
                          </button>
                        </div>
                      ) : (
                        <label className="flex items-center justify-center gap-2 py-3 px-3 rounded-xl border border-dashed border-border dark:border-border-dark hover:border-action cursor-pointer text-xs font-bold bg-card dark:bg-card-dark transition-colors">
                          <Upload className="w-3.5 h-3.5 text-action" />
                          <span>{isUploadingBrandAsset ? tSet.brand.uploading : tSet.brand.uploadCoverBtn}</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              setIsUploadingBrandAsset(true);
                              try {
                                const fd = new FormData();
                                fd.append('file', file);
                                fd.append('purpose', 'company-cover');
                                const r = await apiCall(`${API_ENDPOINT}/upload`, { method: 'POST', body: fd });
                                if (r.ok) {
                                  const { url } = await r.json();
                                  setLocalSettings(prev => ({ ...prev, default_cover_url: url }));
                                } else {
                                  if (showAlert) showAlert(tSet.alerts.coverUploadFail, 'error');
                                }
                              } finally {
                                setIsUploadingBrandAsset(false);
                                e.target.value = '';
                              }
                            }}
                          />
                        </label>
                      )}
                    </div>
                  </div>

                  {/* Mandatory Links */}
                  <div className="pt-4 border-t border-border dark:border-border-dark space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-text-primary dark:text-text-primary-dark">
                        {tSet.brand.mandatoryLinksLabel}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setLocalSettings(prev => ({
                            ...prev,
                            mandatory_links: [...(prev.mandatory_links || []), { id: Date.now(), title: '', url: '', icon: 'globe' }],
                          }))
                        }
                        className="px-3 py-1.5 rounded-full bg-action/10 text-action text-xs font-bold inline-flex items-center gap-1 hover:bg-action/20 transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" /> {tSet.brand.addLinkBtn}
                      </button>
                    </div>
                    {(localSettings.mandatory_links || []).length === 0 ? (
                      <p className="text-xs text-text-muted dark:text-text-muted-dark">
                        {tSet.brand.noMandatoryLinks}
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {(localSettings.mandatory_links || []).map((ml, idx) => (
                          <div key={ml.id || idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center bg-surface dark:bg-surface-dark p-2.5 rounded-xl border border-border dark:border-border-dark">
                            <input
                              type="text"
                              value={ml.title}
                              onChange={(e) =>
                                setLocalSettings(prev => ({
                                  ...prev,
                                  mandatory_links: prev.mandatory_links.map((item, i) => i === idx ? { ...item, title: e.target.value } : item),
                                }))
                              }
                              placeholder={tSet.brand.linkTitlePlaceholder}
                              className="sm:col-span-5 px-3 py-2 rounded-lg bg-card dark:bg-card-dark border border-border dark:border-border-dark text-xs"
                            />
                            <input
                              type="url"
                              value={ml.url}
                              onChange={(e) =>
                                setLocalSettings(prev => ({
                                  ...prev,
                                  mandatory_links: prev.mandatory_links.map((item, i) => i === idx ? { ...item, url: e.target.value } : item),
                                }))
                              }
                              placeholder={tSet.brand.linkUrlPlaceholder}
                              className="sm:col-span-6 px-3 py-2 rounded-lg bg-card dark:bg-card-dark border border-border dark:border-border-dark text-xs"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setLocalSettings(prev => ({
                                  ...prev,
                                  mandatory_links: prev.mandatory_links.filter((_, i) => i !== idx),
                                }))
                              }
                              className="sm:col-span-1 p-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/20 rounded-lg justify-self-end"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </section>

                {/* Card 1.5: Yerel Mağaza & Pazaryeri Linkleri */}
                <section className="bg-card dark:bg-card-dark rounded-2xl border border-border dark:border-border-dark p-6 shadow-sm space-y-4">
                  <div>
                    <h2 className="text-base font-extrabold text-text-primary dark:text-text-primary-dark flex items-center gap-2">
                      <ShoppingCart className="w-4 h-4 text-action" />
                      <span>{tSet.brand.localStoresTitle}</span>
                    </h2>
                    <p className="text-xs text-text-muted dark:text-text-muted-dark mt-0.5">
                      {tSet.brand.localStoresSubtitle}
                    </p>
                  </div>
                  <div className="space-y-2.5">
                    {LOCAL_PLATFORMS.map((p) => (
                      <div key={p.key} className="flex items-center gap-3">
                        <span
                          className="w-10 h-10 rounded-xl flex items-center justify-center text-xs font-extrabold shrink-0 shadow-sm"
                          style={{ backgroundColor: p.bg, color: p.fg }}
                        >
                          {p.short}
                        </span>
                        <input
                          type="url"
                          value={(localSettings.local_platforms && localSettings.local_platforms[p.key]) || ''}
                          onChange={(e) =>
                            setLocalSettings(prev => ({
                              ...prev,
                              local_platforms: {
                                ...(prev.local_platforms || {}),
                                [p.key]: e.target.value,
                              },
                            }))
                          }
                          placeholder={`${p.name} — ${p.placeholder}`}
                          className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark text-sm text-text-primary dark:text-text-primary-dark focus:outline-none focus:ring-2 focus:ring-focus-ring"
                        />
                      </div>
                    ))}
                  </div>
                </section>

                {/* Card 2: Panel Teması & Kartvizit Şablonu */}
                <section className="bg-card dark:bg-card-dark rounded-2xl border border-border dark:border-border-dark p-6 shadow-sm space-y-5">
                  <div>
                    <h2 className="text-base font-extrabold text-text-primary dark:text-text-primary-dark">
                      {tSet.brand.themeTitle}
                    </h2>
                    <p className="text-xs text-text-muted dark:text-text-muted-dark mt-0.5">
                      {tSet.brand.themeSubtitle}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {[
                      { id: 'kardly', title: 'Kardly', dot: '#F43F7A' },
                      { id: 'indigo', title: 'Indigo', dot: '#4F46E5' },
                      { id: 'sunset', title: 'Sunset', dot: '#F59E0B' },
                      { id: 'emerald', title: tSet.brand.presetEmerald, dot: '#059669' },
                      { id: 'obsidian', title: tSet.brand.presetObsidian, dot: '#B45309' },
                      { id: 'minimal', title: 'Minimal', dot: '#171717' },
                    ].map(opt => {
                      const isSelected = (localSettings.theme_variant || 'kardly') === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => applyThemePreset(opt.id)}
                          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-bold border transition-all ${
                            isSelected
                              ? 'border-action bg-action/10 text-text-primary dark:text-text-primary-dark shadow-sm'
                              : 'border-border dark:border-border-dark bg-surface dark:bg-surface-dark text-text-secondary hover:border-action/50'
                          }`}
                        >
                          <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: opt.dot }} />
                          <span>{opt.title}</span>
                          {isSelected && <Check className="w-3.5 h-3.5 text-action" />}
                        </button>
                      );
                    })}
                  </div>

                  <div className="pt-4 border-t border-border dark:border-border-dark space-y-4">
                    <CardStyleSelector
                      selectedStyle={localSettings.default_card_style || 'wave'}
                      onSelect={(styleId) => setLocalSettings(prev => ({ ...prev, default_card_style: styleId }))}
                    />
                    <div className="pt-3 border-t border-border dark:border-border-dark">
                      <Toggle
                        label={tSet.brand.applyAllLabel}
                        description={tSet.brand.applyAllDesc}
                        checked={applyToExistingCards}
                        onChange={setApplyToExistingCards}
                      />
                    </div>
                  </div>
                </section>

                {/* Card 3: Kartvizit Renk Paletleri */}
                <section className="bg-card dark:bg-card-dark rounded-2xl border border-border dark:border-border-dark p-6 shadow-sm space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h2 className="text-base font-extrabold text-text-primary dark:text-text-primary-dark">
                        {tSet.brand.palettesTitle}
                      </h2>
                      <p className="text-xs text-text-muted dark:text-text-muted-dark mt-0.5">
                        {tSet.brand.palettesSubtitle}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={addColor}
                      className="text-xs font-bold text-action flex items-center gap-1.5 px-3.5 py-2 bg-action/10 rounded-full hover:bg-action/20 transition-colors shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" /> {tSet.brand.addColorBtn}
                    </button>
                  </div>

                  <div className="space-y-3">
                    {localSettings.theme_colors?.map((color, index) => (
                      <div
                        key={index}
                        onClick={() => setPreviewColorIndex(index)}
                        className={`p-4 rounded-xl border transition-all cursor-pointer ${
                          previewColorIndex === index
                            ? 'border-action bg-surface dark:bg-surface-dark'
                            : 'border-border dark:border-border-dark bg-surface/50 dark:bg-surface-dark/40'
                        }`}
                      >
                        {editingColorIndex === index ? (
                          <div className="space-y-4" onClick={(e) => e.stopPropagation()}>
                            <div className="flex justify-between items-center">
                              <h4 className="font-bold text-sm text-text-primary dark:text-text-primary-dark">{tSet.brand.editingPrefix}: {color.name}</h4>
                              <div className="flex gap-2">
                                <button
                                  type="button"
                                  onClick={() => setEditingColorIndex(null)}
                                  className="px-3 py-1 text-xs font-bold bg-action text-white rounded-full hover:opacity-90"
                                >
                                  {tSet.brand.doneBtn}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => removeColor(index)}
                                  className="px-3 py-1 text-xs font-bold bg-error-bg dark:bg-error-bg-dark text-error-text dark:text-error-text-dark border border-error-border dark:border-error-border-dark rounded-full"
                                >
                                  {tSet.brand.deleteBtn}
                                </button>
                              </div>
                            </div>

                            <Input
                              label={tSet.brand.colorNameLabel}
                              value={color.name}
                              onChange={(v) => updateColor(index, 'name', v)}
                            />

                            <div>
                              <label className="text-xs font-semibold text-text-primary dark:text-text-secondary-dark mb-2 block">{tSet.brand.colorTypeLabel}</label>
                              <div className="flex gap-2">
                                <button
                                  type="button"
                                  onClick={() => updateColor(index, 'colorType', 'standard')}
                                  className={`flex-1 px-3 py-2 text-xs font-bold rounded-full border transition-all ${
                                    (color.colorType || 'standard') === 'standard'
                                      ? 'bg-action text-white border-action'
                                      : 'bg-card dark:bg-surface-dark border-border dark:border-border-dark text-text-secondary dark:text-text-secondary-dark'
                                  }`}
                                >
                                  {tSet.brand.presetPaletteBtn}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => updateColor(index, 'colorType', 'custom')}
                                  className={`flex-1 px-3 py-2 text-xs font-bold rounded-full border transition-all ${
                                    color.colorType === 'custom'
                                      ? 'bg-action text-white border-action'
                                      : 'bg-card dark:bg-surface-dark border-border dark:border-border-dark text-text-secondary dark:text-text-secondary-dark'
                                  }`}
                                >
                                  {tSet.brand.customHexBtn}
                                </button>
                              </div>
                            </div>

                            {(color.colorType || 'standard') === 'standard' ? (
                              <>
                                <ColorSelector
                                  label={tSet.brand.mainColorLabel}
                                  selectedColor={color.baseColor || 'rose'}
                                  onSelect={(selected) => updateColor(index, 'baseColor', selected)}
                                />
                                <p className="text-xs text-text-muted dark:text-text-muted-dark">{tSet.brand.autoComplementaryHint}</p>
                              </>
                            ) : (
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                  <label className="text-xs font-semibold text-text-primary dark:text-text-secondary-dark mb-1.5 block">{tSet.brand.primaryHexLabel}</label>
                                  <div className="flex gap-2 items-center">
                                    <input
                                      type="color"
                                      value={/^#[0-9A-Fa-f]{6}$/.test(color.hexBase || '') ? color.hexBase : '#F43F7A'}
                                      onChange={(e) => updateColor(index, 'hexBase', e.target.value)}
                                      className="w-12 h-10 rounded-input border border-border dark:border-border-dark cursor-pointer bg-transparent"
                                    />
                                    <input
                                      type="text"
                                      value={color.hexBase || '#F43F7A'}
                                      onChange={(e) => updateColor(index, 'hexBase', e.target.value)}
                                      placeholder="#F43F7A"
                                      className="flex-1 px-3 py-2 rounded-input border border-input-border dark:border-input-border-dark bg-input-bg dark:bg-input-bg-dark text-text-primary dark:text-text-primary-dark font-mono text-xs"
                                    />
                                  </div>
                                </div>

                                <div>
                                  <label className="text-xs font-semibold text-text-primary dark:text-text-secondary-dark mb-1.5 block">{tSet.brand.secondaryHexLabel}</label>
                                  <div className="flex gap-2 items-center">
                                    <input
                                      type="color"
                                      value={/^#[0-9A-Fa-f]{6}$/.test(color.hexSecondary || '') ? color.hexSecondary : '#7C3AED'}
                                      onChange={(e) => updateColor(index, 'hexSecondary', e.target.value)}
                                      className="w-12 h-10 rounded-input border border-border dark:border-border-dark cursor-pointer bg-transparent"
                                    />
                                    <input
                                      type="text"
                                      value={color.hexSecondary || ''}
                                      onChange={(e) => updateColor(index, 'hexSecondary', e.target.value)}
                                      placeholder="#7C3AED"
                                      className="flex-1 px-3 py-2 rounded-input border border-input-border dark:border-input-border-dark bg-input-bg dark:bg-input-bg-dark text-text-primary dark:text-text-primary-dark font-mono text-xs"
                                    />
                                  </div>
                                </div>
                              </div>
                            )}

                            <div>
                              <label className="text-xs font-semibold text-text-primary dark:text-text-secondary-dark mb-1.5 block">{tSet.brand.gradientPreviewLabel}</label>
                              <div
                                className="w-full h-12 rounded-container shadow-inner"
                                style={{ background: color.gradientStyle || 'linear-gradient(135deg, #F43F7A, #7C3AED)' }}
                              />
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-3">
                              <div
                                className="w-10 h-10 rounded-full shadow-sm border-2 border-white dark:border-card-dark shrink-0"
                                style={{ background: color.gradientStyle || 'linear-gradient(135deg, #F43F7A, #7C3AED)' }}
                              />
                              <div>
                                <div className="font-bold text-sm text-text-primary dark:text-text-primary-dark">
                                  {color.name || (color.baseColor ? color.baseColor.charAt(0).toUpperCase() + color.baseColor.slice(1) : tSet.brand.defaultColorName)}
                                </div>
                                <div className="text-xs text-text-muted dark:text-text-muted-dark font-mono">
                                  {color.hexBase || '#F43F7A'} → {color.hexSecondary || color.hexBase || '#7C3AED'}
                                </div>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={(e) => { e.stopPropagation(); setPreviewColorIndex(index); setEditingColorIndex(index); }}
                              className="px-3 py-1.5 text-xs font-bold bg-card dark:bg-card-dark border border-border dark:border-border-dark rounded-full hover:border-action flex items-center gap-1 text-text-primary dark:text-text-primary-dark transition-colors"
                            >
                              <Edit3 className="w-3.5 h-3.5" /> {tSet.brand.editBtn}
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              </>
            )}

            {/* TAB 2: YETKİLER & EKİP DİZİNİ */}
            {settingsTab === 'permissions' && (
              <>
                <section className="bg-card dark:bg-card-dark rounded-2xl border border-border dark:border-border-dark p-6 shadow-sm space-y-5">
                  <div>
                    <h2 className="text-base font-extrabold text-text-primary dark:text-text-primary-dark flex items-center gap-2">
                      <Globe className="w-4 h-4 text-action" />
                      <span>{tSet.permissions.dirTitle}</span>
                    </h2>
                    <p className="text-xs text-text-muted dark:text-text-muted-dark mt-0.5">
                      {tSet.permissions.dirSubtitle}
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark">
                    <label className="flex items-start gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(localSettings.enable_team_directory)}
                        onChange={(e) => setLocalSettings(prev => ({ ...prev, enable_team_directory: e.target.checked }))}
                        className="mt-0.5 w-4 h-4 text-action rounded focus:ring-action"
                      />
                      <div>
                        <div className="text-sm font-bold text-text-primary dark:text-text-primary-dark">
                          {tSet.permissions.dirEnableLabel} (/{settings?.org_slug || 'firma'}/ekip)
                        </div>
                        <div className="text-xs text-text-muted dark:text-text-muted-dark mt-0.5">
                          {tSet.permissions.dirEnableDesc}
                        </div>
                      </div>
                    </label>
                    {settings?.org_slug && (
                      <a
                        href={`/${settings.org_slug}/ekip`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3.5 py-2 rounded-xl bg-action/10 text-action text-xs font-bold hover:bg-action/20 whitespace-nowrap text-center"
                      >
                        {tSet.permissions.openDirBtn}
                      </a>
                    )}
                  </div>

                  <div className="space-y-3">
                    <label className="block text-xs font-bold text-text-secondary dark:text-text-secondary-dark">
                      {tSet.permissions.customDomainLabel}
                    </label>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={localSettings.custom_domain || ''}
                        onChange={(e) => {
                          setLocalSettings(prev => ({ ...prev, custom_domain: e.target.value }));
                          if (domainStatus) setDomainStatus(null);
                        }}
                        placeholder={tSet.permissions.customDomainPlaceholder}
                        className="flex-1 min-w-0 px-4 py-2.5 bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-xl text-sm text-text-primary dark:text-text-primary-dark"
                      />
                      <button
                        type="button"
                        onClick={handleCheckDomain}
                        disabled={isCheckingDomain}
                        className="px-4 py-2.5 rounded-xl bg-action/10 hover:bg-action/20 text-action text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-60 shrink-0"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${isCheckingDomain ? 'animate-spin' : ''}`} />
                        <span>{isCheckingDomain ? tSet.permissions.checkingBtn : tSet.permissions.verifyDnsBtn}</span>
                      </button>
                    </div>

                    {domainStatus && (
                      <div className={`p-3 rounded-xl border text-xs flex items-start gap-2 ${
                        domainStatus.dnsVerified
                          ? 'bg-emerald-50/80 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                          : 'bg-amber-50/80 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200'
                      }`}>
                        {domainStatus.dnsVerified ? (
                          <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                        ) : (
                          <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                        )}
                        <div className="space-y-1">
                          <div className="font-bold">
                            {lang === 'tr'
                              ? domainStatus.message
                              : domainStatus.dnsVerified
                              ? `${tSet.permissions.dnsVerifiedMsg} (${domainStatus.domain || ''})`
                              : domainStatus.status === 'error'
                              ? domainStatus.message
                              : tSet.permissions.dnsUnconfiguredMsg}
                          </div>
                          {domainStatus.dnsVerified && (
                            <div className="text-[11px] opacity-85">
                              {tSet.permissions.sslNote}
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    <div className="p-3.5 rounded-xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark space-y-2.5">
                      <div className="text-[11px] font-bold text-text-primary dark:text-text-primary-dark">
                        {tSet.permissions.dnsGuideTitle}
                      </div>
                      <div className="grid grid-cols-3 gap-2 text-[11px] font-mono bg-card dark:bg-card-dark p-2.5 rounded-lg border border-border/70 dark:border-border-dark">
                        <div>
                          <span className="text-[10px] font-sans uppercase text-text-muted block">{tSet.permissions.dnsTypeLabel}</span>
                          <span className="font-bold text-action">CNAME</span>
                        </div>
                        <div className="min-w-0">
                          <span className="text-[10px] font-sans uppercase text-text-muted block">{tSet.permissions.dnsHostLabel}</span>
                          <span className="font-bold truncate block">
                            {(() => {
                              const cleaned = (localSettings.custom_domain || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
                              const parts = cleaned.split('.').filter(Boolean);
                              return parts.length >= 3 ? parts.slice(0, parts.length - 2).join('.') : (parts[0] || (lang === 'tr' ? 'kart' : lang === 'de' ? 'karte' : 'card'));
                            })()}
                          </span>
                        </div>
                        <div className="min-w-0">
                          <span className="text-[10px] font-sans uppercase text-text-muted block">{tSet.permissions.dnsTargetLabel}</span>
                          <span className="font-bold truncate block">kardly.site</span>
                        </div>
                      </div>
                      {(() => {
                        const cleanPreview = (localSettings.custom_domain || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
                        if (!cleanPreview) return null;
                        return (
                          <div className="text-[11px] text-text-muted dark:text-text-muted-dark space-y-1 pt-0.5">
                            <div>
                              <span className="font-bold text-text-secondary dark:text-text-secondary-dark">{tSet.permissions.dnsMiniSitePreview}</span>{' '}
                              <code className="text-action">https://{cleanPreview}</code>
                            </div>
                            <div>
                              <span className="font-bold text-text-secondary dark:text-text-secondary-dark">{tSet.permissions.dnsCardPreview}</span>{' '}
                              <code className="text-action">https://{cleanPreview}/{tSet.permissions.dnsSampleSlug}</code>
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                  </div>
                </section>

                <section className="bg-card dark:bg-card-dark rounded-2xl border border-border dark:border-border-dark p-6 shadow-sm space-y-4">
                  <div>
                    <h2 className="text-base font-extrabold text-text-primary dark:text-text-primary-dark flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-action" />
                      <span>{tSet.permissions.locksTitle}</span>
                    </h2>
                    <p className="text-xs text-text-muted dark:text-text-muted-dark mt-0.5">
                      {tSet.permissions.locksSubtitle}
                    </p>
                  </div>

                  <div className="divide-y divide-border dark:divide-border-dark">
                    <div className="py-3.5 first:pt-1">
                      <Toggle
                        label={tSet.permissions.lockThemeLabel}
                        description={tSet.permissions.lockThemeDesc}
                        checked={localSettings.allow_theme_customisation === true}
                        onChange={(checked) => setLocalSettings(prev => ({ ...prev, allow_theme_customisation: checked }))}
                      />
                    </div>
                    <div className="py-3.5">
                      <Toggle
                        label={tSet.permissions.lockImageLabel}
                        description={tSet.permissions.lockImageDesc}
                        checked={localSettings.allow_image_customisation === true}
                        onChange={(checked) => setLocalSettings(prev => ({ ...prev, allow_image_customisation: checked }))}
                      />
                    </div>
                    <div className="py-3.5">
                      <Toggle
                        label={tSet.permissions.lockLinksLabel}
                        description={tSet.permissions.lockLinksDesc}
                        checked={localSettings.allow_links_customisation === true}
                        onChange={(checked) => setLocalSettings(prev => ({ ...prev, allow_links_customisation: checked }))}
                      />
                    </div>
                    <div className="py-3.5">
                      <Toggle
                        label={tSet.permissions.lockPrivacyLabel}
                        description={tSet.permissions.lockPrivacyDesc}
                        checked={localSettings.allow_privacy_customisation === true}
                        onChange={(checked) => setLocalSettings(prev => ({ ...prev, allow_privacy_customisation: checked }))}
                      />
                    </div>
                    <div className="py-3.5 last:pb-1">
                      <Toggle
                        label={tSet.permissions.lockSendDetailsLabel}
                        description={tSet.permissions.lockSendDetailsDesc}
                        checked={localSettings.allow_send_details_customisation === true}
                        onChange={(checked) => setLocalSettings(prev => ({ ...prev, allow_send_details_customisation: checked }))}
                      />
                    </div>
                  </div>
                </section>

                <OrgBackupCard apiCall={apiCall} showAlert={showAlert} />
              </>
            )}

            {/* TAB 3: CRM & BİLDİRİMLER */}
            {settingsTab === 'integrations' && (
              <>
              <section className="bg-card dark:bg-card-dark rounded-2xl border border-border dark:border-border-dark p-6 shadow-sm space-y-5">
                <div>
                  <h2 className="text-base font-extrabold text-text-primary dark:text-text-primary-dark flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-action" />
                    <span>{tSet.integrations.crmTitle}</span>
                  </h2>
                  <p className="text-xs text-text-muted dark:text-text-muted-dark mt-0.5">
                    {tSet.integrations.crmSubtitle}
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark">
                  <Toggle
                    label={tSet.integrations.notifyEmailLabel}
                    description={tSet.integrations.notifyEmailDesc}
                    checked={localSettings.notify_leads_email !== false}
                    onChange={(checked) => setLocalSettings(prev => ({ ...prev, notify_leads_email: checked }))}
                  />
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-bold text-text-primary dark:text-text-primary-dark">
                    {tSet.integrations.webhookLabel}
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <input
                      type="url"
                      value={localSettings.lead_webhook_url || ''}
                      onChange={(e) => setLocalSettings(prev => ({ ...prev, lead_webhook_url: e.target.value }))}
                      placeholder={tSet.integrations.webhookPlaceholder}
                      className="flex-1 px-4 py-2.5 rounded-xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark text-sm"
                    />
                    <button
                      type="button"
                      disabled={!localSettings.lead_webhook_url?.trim()}
                      onClick={async () => {
                        try {
                          const res = await apiCall(`${API_ENDPOINT}/admin/settings/test-webhook`, {
                            method: 'POST',
                            body: JSON.stringify({ webhookUrl: localSettings.lead_webhook_url.trim() }),
                          });
                          const json = await res.json();
                          if (res.ok && json.success) {
                            if (showAlert) showAlert(tSet.alerts.webhookTestOk, 'success');
                          } else {
                            if (showAlert) showAlert(json.error || `HTTP ${json.status || res.status}`, 'error');
                          }
                        } catch (e) {
                          if (showAlert) showAlert(tSet.alerts.webhookTestFail, 'error');
                        }
                      }}
                      className="px-5 py-2.5 rounded-xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark text-xs font-extrabold hover:border-action disabled:opacity-40 whitespace-nowrap"
                    >
                      {tSet.integrations.webhookTestBtn}
                    </button>
                  </div>
                  <p className="text-[11px] text-text-muted dark:text-text-muted-dark">
                    {tSet.integrations.webhookHintBefore} <strong>{tSet.integrations.webhookHintBold}</strong> {tSet.integrations.webhookHintAfter}
                  </p>

                  {/* 3 Dakikada Google Sheets / CRM Rehberi */}
                  <div className="mt-3 rounded-2xl border border-emerald-500/25 bg-emerald-50/50 dark:bg-emerald-500/5 overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setShowWebhookGuide((prev) => !prev)}
                      className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-emerald-500/10 transition-colors"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-extrabold shrink-0">
                          {tSet.integrations.guideBadge}
                        </span>
                        <span className="text-xs font-extrabold text-text-primary dark:text-text-primary-dark truncate">
                          {tSet.integrations.guideTitle}
                        </span>
                      </div>
                      {showWebhookGuide ? (
                        <ChevronUp className="w-4 h-4 text-text-muted shrink-0" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-text-muted shrink-0" />
                      )}
                    </button>

                    {showWebhookGuide && (
                      <div className="px-4 pb-4 pt-2 border-t border-emerald-500/20 space-y-3.5 text-xs">
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => setWebhookGuideTab('sheets')}
                            className={`px-3 py-1.5 rounded-xl font-bold transition-colors ${
                              webhookGuideTab === 'sheets'
                                ? 'bg-emerald-600 text-white'
                                : 'bg-white dark:bg-card-dark border border-border dark:border-border-dark text-text-secondary dark:text-text-secondary-dark'
                            }`}
                          >
                            {tSet.integrations.guideSheetsTab}
                          </button>
                          <button
                            type="button"
                            onClick={() => setWebhookGuideTab('crm')}
                            className={`px-3 py-1.5 rounded-xl font-bold transition-colors ${
                              webhookGuideTab === 'crm'
                                ? 'bg-action text-white'
                                : 'bg-white dark:bg-card-dark border border-border dark:border-border-dark text-text-secondary dark:text-text-secondary-dark'
                            }`}
                          >
                            {tSet.integrations.guideCrmTab}
                          </button>
                        </div>

                        {webhookGuideTab === 'sheets' ? (
                          <div className="space-y-3">
                            <p className="text-[11px] text-text-secondary dark:text-text-secondary-dark leading-relaxed">
                              {tSet.integrations.guideSheetsIntroBefore} <strong>{tSet.integrations.guideSheetsIntroBold}</strong> {tSet.integrations.guideSheetsIntroAfter}
                            </p>
                            <ol className="list-decimal list-inside space-y-1 text-[11px] text-text-primary dark:text-text-primary-dark">
                              <li>{tSet.integrations.step1Before} <strong>{tSet.integrations.step1Bold1}</strong> {tSet.integrations.step1Mid} <strong>{tSet.integrations.step1Bold2}</strong>{tSet.integrations.step1After}</li>
                              <li>{tSet.integrations.step2}</li>
                              <li>{tSet.integrations.step3Before} <strong>{tSet.integrations.step3Bold}</strong> {tSet.integrations.step3After}</li>
                            </ol>

                            {(() => {
                              const appsScriptCode = `function doPost(e) {\n  var ss = SpreadsheetApp.getActiveSpreadsheet();\n  var sheet = ss.getSheets()[0];\n  if (sheet.getLastRow() === 0) {\n    sheet.appendRow([\n      'Date', 'Event', 'Organization', 'Owner', 'Card URL',\n      'Visitor Name', 'Company', 'Title', 'Phone', 'Email', 'Notes'\n    ]);\n  }\n  var payload = JSON.parse((e && e.postData && e.postData.contents) || '{}');\n  if (payload.event === 'webhook.test') {\n    return ContentService\n      .createTextOutput(JSON.stringify({ ok: true, message: 'Test OK' }))\n      .setMimeType(ContentService.MimeType.JSON);\n  }\n  var lead = payload.lead || {};\n  sheet.appendRow([\n    payload.timestamp || new Date().toISOString(),\n    payload.event || 'lead.created',\n    payload.organisation || '',\n    payload.cardOwnerName || '',\n    payload.cardSlug ? ('https://kardly.site/' + payload.cardSlug) : '',\n    lead.visitorName || '',\n    lead.visitorCompany || '',\n    lead.visitorTitle || '',\n    lead.visitorPhone || '',\n    lead.visitorEmail || '',\n    lead.notes || ''\n  ]);\n  return ContentService\n    .createTextOutput(JSON.stringify({ ok: true }))\n    .setMimeType(ContentService.MimeType.JSON);\n}`;
                              return (
                                <div className="relative">
                                  <div className="flex items-center justify-between px-3 py-2 rounded-t-xl bg-slate-900 text-slate-200 text-[11px] font-bold">
                                    <span>Code.gs — Google Apps Script</span>
                                    <button
                                      type="button"
                                      onClick={async () => {
                                        try {
                                          await navigator.clipboard.writeText(appsScriptCode);
                                          setCopiedWebhookSnippet(true);
                                          setTimeout(() => setCopiedWebhookSnippet(false), 2000);
                                          if (showAlert) showAlert(tSet.alerts.webhookCodeCopied, 'success');
                                        } catch {
                                          if (showAlert) showAlert(tSet.alerts.webhookCopyFail, 'error');
                                        }
                                      }}
                                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-extrabold transition-colors"
                                    >
                                      {copiedWebhookSnippet ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                                      {copiedWebhookSnippet ? tSet.integrations.copiedCode : tSet.integrations.copyCode}
                                    </button>
                                  </div>
                                  <pre className="p-3 rounded-b-xl bg-slate-950 text-emerald-300 text-[11px] font-mono overflow-x-auto max-h-56 leading-relaxed">
                                    {appsScriptCode}
                                  </pre>
                                </div>
                              );
                            })()}
                          </div>
                        ) : (
                          <div className="space-y-2.5">
                            <p className="text-[11px] text-text-secondary dark:text-text-secondary-dark leading-relaxed">
                              {tSet.integrations.crmIntroBefore} <strong>{tSet.integrations.crmIntroBold}</strong> {tSet.integrations.crmIntroAfter}
                            </p>
                            {(() => {
                              const samplePayload = JSON.stringify({
                                event: 'lead.created',
                                timestamp: '2026-12-06T09:30:00.000Z',
                                organisation: localSettings.default_organisation || tSet.preview.defaultOrg,
                                cardSlug: 'sales-rep',
                                cardOwnerName: 'Adem Bal',
                                lead: {
                                  id: 42,
                                  visitorName: 'Mehmet Kaya',
                                  visitorCompany: 'ABC Technology Inc.',
                                  visitorTitle: 'Procurement Manager',
                                  visitorPhone: '+905321112233',
                                  visitorEmail: 'mehmet@abc.com',
                                  notes: 'Requested corporate quote',
                                  kvkkAccepted: true,
                                },
                              }, null, 2);
                              return (
                                <pre className="p-3 rounded-xl bg-slate-950 text-sky-300 text-[11px] font-mono overflow-x-auto max-h-56 leading-relaxed">
                                  {samplePayload}
                                </pre>
                              );
                            })()}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </section>

              {/* KVKK Aydınlatma & Açık Rıza Ayarları */}
              <section className="bg-card dark:bg-card-dark rounded-2xl border border-border dark:border-border-dark p-6 shadow-sm space-y-5">
                <div>
                  <h2 className="text-base font-extrabold text-text-primary dark:text-text-primary-dark flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-500" />
                    <span>{tSet.integrations.kvkkTitle}</span>
                  </h2>
                  <p className="text-xs text-text-muted dark:text-text-muted-dark mt-0.5">
                    {tSet.integrations.kvkkSubtitle}
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark">
                  <Toggle
                    label={tSet.integrations.kvkkToggleLabel}
                    description={tSet.integrations.kvkkToggleDesc}
                    checked={localSettings.kvkk_enabled !== false}
                    onChange={(checked) => setLocalSettings(prev => ({ ...prev, kvkk_enabled: checked }))}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-text-primary dark:text-text-primary-dark mb-1.5">
                    {tSet.integrations.kvkkTextLabel}
                  </label>
                  <textarea
                    rows={3}
                    value={localSettings.kvkk_text || ''}
                    onChange={(e) => setLocalSettings(prev => ({ ...prev, kvkk_text: e.target.value }))}
                    placeholder={tSet.integrations.kvkkDefaultText}
                    className="w-full px-4 py-2.5 rounded-xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark text-sm"
                  />
                </div>
              </section>
              </>
            )}

            {/* TAB 4: ABONELİK & KOTA */}
            {settingsTab === 'billing' && (
              <SubscriptionSettingsSection
                settings={settings}
                apiCall={apiCall}
                showAlert={showAlert}
                onPlanChanged={() => {
                  if (onRefreshSettings) onRefreshSettings();
                }}
                initialCheckoutPlan={initialCheckoutPlan}
                initialCheckoutCycle={initialCheckoutCycle}
              />
            )}

            {/* TAB 5: KURUMSAL MİNİ SİTE (VİTRİN & EKİP PORTALI) */}
            {settingsTab === 'minisite' && (
              <>
                <section className="bg-card dark:bg-card-dark rounded-2xl border border-border dark:border-border-dark p-6 shadow-sm space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h2 className="text-base font-extrabold text-text-primary dark:text-text-primary-dark flex items-center gap-2">
                        <Globe className="w-4 h-4 text-action" />
                        <span>{tSet.minisite.title}</span>
                      </h2>
                      <p className="text-xs text-text-muted dark:text-text-muted-dark mt-0.5">
                        {tSet.minisite.subtitle}
                      </p>
                    </div>
                    {localSettings.org_slug && (
                      <a
                        href={`/${localSettings.org_slug}/kurum`}
                        target="_blank"
                        rel="noreferrer"
                        className="px-4 py-2 rounded-full bg-gradient-to-r from-[#F43F7A] to-[#7C3AED] text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm hover:opacity-90 shrink-0 self-start"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>{tSet.minisite.viewLiveBtn} (/{localSettings.org_slug}/kurum)</span>
                      </a>
                    )}
                  </div>

                  <div className="p-4 rounded-xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark">
                    <Toggle
                      label={tSet.minisite.enableLabel}
                      description={tSet.minisite.enableDesc}
                      checked={localSettings.mini_site_enabled !== false}
                      onChange={(checked) => setLocalSettings(prev => ({ ...prev, mini_site_enabled: checked, enable_team_directory: checked ? true : prev.enable_team_directory }))}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-text-secondary dark:text-text-secondary-dark mb-1.5">
                        {tSet.minisite.taglineLabel}
                      </label>
                      <input
                        type="text"
                        value={localSettings.mini_site_tagline || ''}
                        onChange={(e) => setLocalSettings(prev => ({ ...prev, mini_site_tagline: e.target.value }))}
                        placeholder={tSet.minisite.taglinePlaceholder}
                        className="w-full px-4 py-2.5 rounded-xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark text-sm"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-text-secondary dark:text-text-secondary-dark mb-1.5">
                        {tSet.minisite.aboutLabel}
                      </label>
                      <textarea
                        rows={3}
                        value={localSettings.mini_site_about || ''}
                        onChange={(e) => setLocalSettings(prev => ({ ...prev, mini_site_about: e.target.value }))}
                        placeholder={tSet.minisite.aboutPlaceholder}
                        className="w-full px-4 py-2.5 rounded-xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark text-sm"
                      />
                    </div>
                  </div>
                </section>

                {/* Kurumsal Hızlı İletişim & Bağlantılar */}
                <section className="bg-card dark:bg-card-dark rounded-2xl border border-border dark:border-border-dark p-6 shadow-sm space-y-4">
                  <div>
                    <h3 className="text-sm font-extrabold text-text-primary dark:text-text-primary-dark">
                      {tSet.minisite.contactTitle}
                    </h3>
                    <p className="text-xs text-text-muted mt-0.5">
                      {tSet.minisite.contactSubtitle}
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold mb-1">{tSet.minisite.whatsappLabel}</label>
                      <input
                        type="text"
                        value={localSettings.mini_site_whatsapp || ''}
                        onChange={(e) => setLocalSettings(prev => ({ ...prev, mini_site_whatsapp: e.target.value }))}
                        placeholder={tSet.minisite.whatsappPlaceholder}
                        className="w-full px-3.5 py-2 rounded-xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold mb-1">{tSet.minisite.phoneLabel}</label>
                      <input
                        type="text"
                        value={localSettings.mini_site_phone || ''}
                        onChange={(e) => setLocalSettings(prev => ({ ...prev, mini_site_phone: e.target.value }))}
                        placeholder={tSet.minisite.phonePlaceholder}
                        className="w-full px-3.5 py-2 rounded-xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold mb-1">{tSet.minisite.emailLabel}</label>
                      <input
                        type="email"
                        value={localSettings.mini_site_email || ''}
                        onChange={(e) => setLocalSettings(prev => ({ ...prev, mini_site_email: e.target.value }))}
                        placeholder={tSet.minisite.emailPlaceholder}
                        className="w-full px-3.5 py-2 rounded-xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold mb-1">{tSet.minisite.websiteLabel}</label>
                      <input
                        type="url"
                        value={localSettings.mini_site_website || ''}
                        onChange={(e) => setLocalSettings(prev => ({ ...prev, mini_site_website: e.target.value }))}
                        placeholder={tSet.minisite.websitePlaceholder}
                        className="w-full px-3.5 py-2 rounded-xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold mb-1">{tSet.minisite.catalogLabel}</label>
                      <input
                        type="url"
                        value={localSettings.mini_site_catalog_url || ''}
                        onChange={(e) => setLocalSettings(prev => ({ ...prev, mini_site_catalog_url: e.target.value }))}
                        placeholder={tSet.minisite.catalogPlaceholder}
                        className="w-full px-3.5 py-2 rounded-xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold mb-1">{tSet.minisite.bookingLabel}</label>
                      <input
                        type="url"
                        value={localSettings.mini_site_booking_url || ''}
                        onChange={(e) => setLocalSettings(prev => ({ ...prev, mini_site_booking_url: e.target.value }))}
                        placeholder={tSet.minisite.bookingPlaceholder}
                        className="w-full px-3.5 py-2 rounded-xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark text-sm"
                      />
                    </div>
                  </div>
                </section>

                {/* İstatistik / Güven Rozetleri */}
                <section className="bg-card dark:bg-card-dark rounded-2xl border border-border dark:border-border-dark p-6 shadow-sm space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-extrabold text-text-primary dark:text-text-primary-dark">{tSet.minisite.highlightsTitle}</h3>
                      <p className="text-xs text-text-muted mt-0.5">{tSet.minisite.highlightsSubtitle}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setLocalSettings(prev => ({
                        ...prev,
                        mini_site_highlights: [...(prev.mini_site_highlights || []), { value: '', label: '' }].slice(0, 6)
                      }))}
                      className="px-3.5 py-1.5 rounded-full bg-action/10 text-action text-xs font-extrabold inline-flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" /> {tSet.minisite.addBadgeBtn}
                    </button>
                  </div>
                  <div className="space-y-2">
                    {(localSettings.mini_site_highlights || []).map((hl, idx) => (
                      <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center p-2.5 rounded-xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark">
                        <input
                          type="text"
                          value={hl.value || ''}
                          onChange={(e) => setLocalSettings(prev => ({
                            ...prev,
                            mini_site_highlights: prev.mini_site_highlights.map((item, i) => i === idx ? { ...item, value: e.target.value } : item)
                          }))}
                          placeholder={tSet.minisite.highlightValuePlaceholder}
                          className="sm:col-span-4 px-3 py-2 rounded-lg bg-card dark:bg-card-dark border border-border dark:border-border-dark text-xs font-bold"
                        />
                        <input
                          type="text"
                          value={hl.label || ''}
                          onChange={(e) => setLocalSettings(prev => ({
                            ...prev,
                            mini_site_highlights: prev.mini_site_highlights.map((item, i) => i === idx ? { ...item, label: e.target.value } : item)
                          }))}
                          placeholder={tSet.minisite.highlightLabelPlaceholder}
                          className="sm:col-span-7 px-3 py-2 rounded-lg bg-card dark:bg-card-dark border border-border dark:border-border-dark text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => setLocalSettings(prev => ({
                            ...prev,
                            mini_site_highlights: prev.mini_site_highlights.filter((_, i) => i !== idx)
                          }))}
                          className="sm:col-span-1 p-2 rounded-lg text-rose-500 hover:bg-rose-500/10 flex items-center justify-center"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </section>

                {/* Hizmetler & Ürün Vitrin Kartları */}
                <section className="bg-card dark:bg-card-dark rounded-2xl border border-border dark:border-border-dark p-6 shadow-sm space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-extrabold text-text-primary dark:text-text-primary-dark">{tSet.minisite.servicesTitle}</h3>
                      <p className="text-xs text-text-muted mt-0.5">{tSet.minisite.servicesSubtitle}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setLocalSettings(prev => ({
                        ...prev,
                        mini_site_services: [...(prev.mini_site_services || []), { id: `svc-${Date.now()}`, title: '', badge: '', description: '', url: '' }].slice(0, 12)
                      }))}
                      className="px-3.5 py-1.5 rounded-full bg-action/10 text-action text-xs font-extrabold inline-flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" /> {tSet.minisite.addServiceBtn}
                    </button>
                  </div>
                  <div className="space-y-3">
                    {(localSettings.mini_site_services || []).map((svc, idx) => (
                      <div key={svc.id || idx} className="p-4 rounded-xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-extrabold text-action">{tSet.minisite.serviceCardPrefix} #{idx + 1}</span>
                          <button
                            type="button"
                            onClick={() => setLocalSettings(prev => ({
                              ...prev,
                              mini_site_services: prev.mini_site_services.filter((_, i) => i !== idx)
                            }))}
                            className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <input
                            type="text"
                            value={svc.title || ''}
                            onChange={(e) => setLocalSettings(prev => ({
                              ...prev,
                              mini_site_services: prev.mini_site_services.map((item, i) => i === idx ? { ...item, title: e.target.value } : item)
                            }))}
                            placeholder={tSet.minisite.serviceTitlePlaceholder}
                            className="px-3 py-2 rounded-lg bg-card dark:bg-card-dark border border-border dark:border-border-dark text-xs font-bold"
                          />
                          <input
                            type="text"
                            value={svc.badge || ''}
                            onChange={(e) => setLocalSettings(prev => ({
                              ...prev,
                              mini_site_services: prev.mini_site_services.map((item, i) => i === idx ? { ...item, badge: e.target.value } : item)
                            }))}
                            placeholder={tSet.minisite.serviceBadgePlaceholder}
                            className="px-3 py-2 rounded-lg bg-card dark:bg-card-dark border border-border dark:border-border-dark text-xs"
                          />
                        </div>
                        <textarea
                          rows={2}
                          value={svc.description || ''}
                          onChange={(e) => setLocalSettings(prev => ({
                            ...prev,
                            mini_site_services: prev.mini_site_services.map((item, i) => i === idx ? { ...item, description: e.target.value } : item)
                          }))}
                          placeholder={tSet.minisite.serviceDescPlaceholder}
                          className="w-full px-3 py-2 rounded-lg bg-card dark:bg-card-dark border border-border dark:border-border-dark text-xs"
                        />
                        <input
                          type="url"
                          value={svc.url || ''}
                          onChange={(e) => setLocalSettings(prev => ({
                            ...prev,
                            mini_site_services: prev.mini_site_services.map((item, i) => i === idx ? { ...item, url: e.target.value } : item)
                          }))}
                          placeholder={tSet.minisite.serviceUrlPlaceholder}
                          className="w-full px-3 py-2 rounded-lg bg-card dark:bg-card-dark border border-border dark:border-border-dark text-xs"
                        />
                      </div>
                    ))}
                  </div>
                </section>

                {/* Kurumsal Sosyal Medya */}
                <section className="bg-card dark:bg-card-dark rounded-2xl border border-border dark:border-border-dark p-6 shadow-sm space-y-3">
                  <h3 className="text-sm font-extrabold text-text-primary dark:text-text-primary-dark">{tSet.minisite.socialsTitle}</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {[
                      { key: 'instagram', label: 'Instagram URL' },
                      { key: 'linkedin', label: 'LinkedIn URL' },
                      { key: 'youtube', label: 'YouTube URL' },
                      { key: 'facebook', label: 'Facebook URL' },
                      { key: 'x', label: 'X / Twitter URL' },
                    ].map(({ key, label }) => (
                      <div key={key}>
                        <label className="block text-xs font-bold mb-1">{label}</label>
                        <input
                          type="url"
                          value={(localSettings.mini_site_socials && localSettings.mini_site_socials[key]) || ''}
                          onChange={(e) => setLocalSettings(prev => ({
                            ...prev,
                            mini_site_socials: { ...(prev.mini_site_socials || {}), [key]: e.target.value }
                          }))}
                          placeholder={`https://${key}.com/...`}
                          className="w-full px-3.5 py-2 rounded-xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark text-xs"
                        />
                      </div>
                    ))}
                  </div>
                </section>
              </>
            )}
          </div>

          {/* Right Sticky Live Card Preview (Only for Brand & Permissions tabs) */}
          {showLivePreview && (
            <div className="hidden lg:block lg:col-span-5 sticky top-32">
              <div className="rounded-3xl bg-card/60 dark:bg-card-dark/60 border border-border dark:border-border-dark p-6 flex flex-col items-center space-y-4">
                <div className="w-full max-w-[350px] flex items-center justify-between px-1">
                  <span className="text-[11px] font-extrabold uppercase tracking-widest text-text-muted dark:text-text-muted-dark">
                    {tSet.preview.liveTitle}
                  </span>
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-surface dark:bg-surface-dark border border-border dark:border-border-dark text-text-primary dark:text-text-primary-dark">
                    {activePreviewColor.name}
                  </span>
                </div>

                <div className="w-full max-w-[350px] rounded-[32px] overflow-hidden shadow-2xl border-4 border-[#111633]/10 dark:border-white/10 max-h-[68vh] overflow-y-auto scrollbar-hide">
                  {['wave', 'vip', 'bento', 'creator', 'editorial'].includes(localSettings.default_card_style || 'wave') ? (
                    <RichCardLayout
                      styleId={localSettings.default_card_style || 'wave'}
                      settings={localSettings}
                      data={{
                        personal: {
                          firstName: 'Lara',
                          lastName: 'Yıldız',
                          title: tSet.preview.role,
                          company: localSettings.default_organisation || tSet.preview.defaultOrg,
                          location: tSet.preview.location,
                          bio: tSet.preview.bio,
                        },
                        contact: { email: 'lara@kardly.site', phone: '+905320000000', website: 'https://kardly.site' },
                        images: { avatar: '/demo/avatar-2.jpg', banner: null },
                        links: localSettings.allow_links_customisation
                          ? [
                              { id: 1, title: tSet.preview.linkWebsite, url: 'https://kardly.site', icon: 'globe' },
                              { id: 2, title: tSet.preview.linkPortfolio, url: 'https://kardly.site', icon: 'link' },
                            ]
                          : [],
                        privacy: { requireInteraction: false },
                        _orgBrand: { localPlatforms: localSettings.local_platforms || {} },
                      }}
                      cardAccent={activePreviewColor.buttonStyle || '#F43F7A'}
                      cardGradient={activePreviewColor.gradientStyle || 'linear-gradient(135deg, #F43F7A, #7C3AED)'}
                      darkMode={document.documentElement.classList.contains('dark')}
                      toggleDarkMode={() => {}}
                      setShowQR={() => {}}
                      shouldShowInstallButton={false}
                      onInstallClick={() => {}}
                      isOnline={true}
                      offlineQrPayload={null}
                      generateVCard={() => {}}
                      contactRevealed={true}
                      setContactRevealed={() => {}}
                      showSendDetailsBlock={localSettings.allow_send_details_customisation}
                      showSendOptions={false}
                      setShowSendOptions={() => {}}
                      showWhatsappOption={true}
                      showEmailSendOption={true}
                      showDropCallOption={true}
                      whatsappLink="https://wa.me/905320000000"
                      emailLink="mailto:lara@kardly.site"
                      dropCallLink="tel:+905320000000"
                      sanitizeText={(v) => v || ''}
                      sanitizeHTML={(v) => v || ''}
                      LinkGlyph={LinkGlyph}
                      socialItems={[
                        { url: 'https://kardly.site', Icon: Globe, label: 'Web' },
                        { url: 'https://linkedin.com', Icon: LinkedinIcon, label: 'LinkedIn' },
                        { url: 'https://instagram.com', Icon: InstagramIcon, label: 'Instagram' },
                      ]}
                    />
                  ) : (
                    <div className="bg-card dark:bg-card-dark rounded-card overflow-hidden transition-all">
                      <div
                        className="h-28 relative p-4 flex items-start justify-between transition-all"
                        style={{ background: activePreviewColor.gradientStyle || 'linear-gradient(135deg, #F43F7A, #7C3AED)' }}
                      >
                        <span className="px-3 py-1 rounded-full bg-black/25 backdrop-blur-md text-white text-[11px] font-bold">
                          Kardly.site
                        </span>
                      </div>
                      <div className="px-6 pb-6 -mt-12 relative text-center">
                        <div className="w-24 h-24 mx-auto rounded-full border-avatar border-white dark:border-card-dark shadow-xl overflow-hidden bg-surface dark:bg-surface-dark mb-3">
                          <img src="/demo/avatar-2.jpg" alt={tSet.preview.previewAlt} className="w-full h-full object-cover" />
                        </div>
                        <h3 className="text-2xl font-extrabold text-text-primary dark:text-text-primary-dark tracking-tight">Lara Yıldız</h3>
                        <div className="text-sm font-bold mt-1" style={{ color: activePreviewColor.textStyle || '#F43F7A' }}>{tSet.preview.role}</div>
                        <div className="text-xs text-text-muted dark:text-text-muted-dark mt-1">{localSettings.default_organisation || tSet.preview.defaultOrg}</div>
                        <div className="space-y-2.5 mt-5">
                          <div className="w-full py-3 rounded-2xl font-bold text-sm text-white shadow-lg" style={{ background: activePreviewColor.gradientStyle || '#F43F7A' }}>
                            {tSet.preview.addContactBtn}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Quick Color Switcher */}
                {localSettings.theme_colors?.length > 0 && (
                  <div className="flex flex-wrap items-center justify-center gap-2 bg-card dark:bg-card-dark px-4 py-2.5 rounded-full border border-border dark:border-border-dark shadow-sm">
                    {localSettings.theme_colors.map((c, idx) => (
                      <button
                        key={idx}
                        type="button"
                        title={c.name}
                        onClick={() => setPreviewColorIndex(idx)}
                        className={`w-6 h-6 rounded-full transition-transform ${
                          previewColorIndex === idx ? 'scale-110 ring-2 ring-offset-2 ring-action dark:ring-offset-card-dark' : 'opacity-80 hover:opacity-100'
                        }`}
                        style={{ background: c.gradientStyle || c.hexBase || '#F43F7A' }}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
