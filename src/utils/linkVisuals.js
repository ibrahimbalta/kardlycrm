import React from 'react';
import {
  Briefcase, Calendar, Compass, FileText, Globe, Layers, MapPin, Rocket, ShoppingBag, Sparkles
} from 'lucide-react';
import { siX, siInstagram, siYoutube, siFacebook, siGithub, siTiktok, siWhatsapp, siTelegram } from 'simple-icons';

export const LINKEDIN_SVG_PATH = 'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z';

export const SOCIAL_SVG_PATHS = {
  instagram: siInstagram.path,
  linkedin: LINKEDIN_SVG_PATH,
  youtube: siYoutube.path,
  facebook: siFacebook.path,
  x: siX.path,
};

export function SvgBrandIcon({ path, className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d={path} />
    </svg>
  );
}

const BRAND_ICON_MATCHERS = [
  { match: /instagram\.com/i, path: siInstagram.path, grad: 'from-pink-500 via-rose-500 to-amber-500' },
  { match: /linkedin\.com/i, path: LINKEDIN_SVG_PATH, grad: 'from-sky-500 to-blue-700' },
  { match: /(youtube\.com|youtu\.be)/i, path: siYoutube.path, grad: 'from-red-500 to-rose-700' },
  { match: /(facebook\.com|fb\.com)/i, path: siFacebook.path, grad: 'from-blue-500 to-indigo-700' },
  { match: /(twitter\.com|x\.com)/i, path: siX.path, grad: 'from-zinc-800 to-black' },
  { match: /github\.com/i, path: siGithub.path, grad: 'from-slate-700 to-zinc-900' },
  { match: /tiktok\.com/i, path: siTiktok.path, grad: 'from-zinc-900 via-rose-600 to-cyan-500' },
  { match: /(wa\.me|whatsapp\.com)/i, path: siWhatsapp.path, grad: 'from-emerald-500 to-teal-600' },
  { match: /(t\.me|telegram\.)/i, path: siTelegram.path, grad: 'from-sky-400 to-blue-600' },
];

const LINK_CARD_FALLBACK_VISUALS = [
  { icon: Rocket, grad: 'from-rose-500 to-pink-600' },
  { icon: Layers, grad: 'from-violet-600 to-indigo-600' },
  { icon: Sparkles, grad: 'from-emerald-500 to-teal-600' },
  { icon: Compass, grad: 'from-amber-500 to-orange-600' },
  { icon: Briefcase, grad: 'from-sky-500 to-blue-600' },
  { icon: Globe, grad: 'from-fuchsia-600 to-purple-700' },
];

/**
 * Resolves a colorful gradient and brand/contextual icon for a link card.
 */
export function resolveSmartLinkVisual(url = '', title = '', idx = 0) {
  const rawUrl = String(url || '');
  const rawTitle = String(title || '').toLowerCase();
  const brand = BRAND_ICON_MATCHERS.find((b) => b.match.test(rawUrl));
  if (brand) {
    return { grad: brand.grad, renderIcon: (cls) => <SvgBrandIcon path={brand.path} className={cls} /> };
  }
  if (/(\.pdf|katalog|bro[sş][uü]r|menu|men[uü])/i.test(`${rawUrl} ${rawTitle}`)) {
    return { grad: 'from-amber-500 to-orange-600', renderIcon: (cls) => <FileText className={cls} /> };
  }
  if (/(ma[gğ]aza|shop|store|market|sat[iı][sş]|fiyat)/i.test(`${rawUrl} ${rawTitle}`)) {
    return { grad: 'from-emerald-500 to-teal-600', renderIcon: (cls) => <ShoppingBag className={cls} /> };
  }
  if (/(randevu|booking|cal\.com|calendly|takvim|meeting)/i.test(`${rawUrl} ${rawTitle}`)) {
    return { grad: 'from-cyan-500 to-sky-600', renderIcon: (cls) => <Calendar className={cls} /> };
  }
  if (/(maps\.|goo\.gl\/maps|konum|adres|harita)/i.test(`${rawUrl} ${rawTitle}`)) {
    return { grad: 'from-rose-500 to-red-600', renderIcon: (cls) => <MapPin className={cls} /> };
  }
  const preset = LINK_CARD_FALLBACK_VISUALS[idx % LINK_CARD_FALLBACK_VISUALS.length];
  const IconComp = preset.icon;
  return { grad: preset.grad, renderIcon: (cls) => <IconComp className={cls} /> };
}

/**
 * Computes symmetrical Tailwind grid classes for 1-6 action tiles without orphan holes.
 */
export function getSymmetricalActionGrid(count, desktopSingleRow = false) {
  if (desktopSingleRow) {
    const gridClass = {
      1: 'grid-cols-1 sm:grid-cols-1',
      2: 'grid-cols-2 sm:grid-cols-2',
      3: 'grid-cols-3 sm:grid-cols-3',
      4: 'grid-cols-2 sm:grid-cols-4',
      5: 'grid-cols-6 sm:grid-cols-5',
      6: 'grid-cols-3 sm:grid-cols-6',
    }[count] || 'grid-cols-3 sm:grid-cols-6';
    return {
      gridClass,
      getItemSpan: (idx) => (count === 5 ? (idx < 3 ? 'col-span-2 sm:col-span-1' : 'col-span-3 sm:col-span-1') : ''),
    };
  }
  const gridClass = {
    1: 'grid-cols-1',
    2: 'grid-cols-2',
    3: 'grid-cols-3',
    4: 'grid-cols-2',
    5: 'grid-cols-6',
    6: 'grid-cols-3',
  }[count] || 'grid-cols-3';
  return {
    gridClass,
    getItemSpan: (idx) => (count === 5 ? (idx < 3 ? 'col-span-2' : 'col-span-3') : ''),
  };
}

/**
 * Returns centered symmetrical grid classes for social icon docks (1-6 items).
 */
export function getSocialRowGridClass(count) {
  return {
    1: 'grid-cols-1 max-w-[96px]',
    2: 'grid-cols-2 max-w-[190px]',
    3: 'grid-cols-3 max-w-[270px]',
    4: 'grid-cols-4 max-w-[340px]',
    5: 'grid-cols-5 max-w-sm',
    6: 'grid-cols-3 sm:grid-cols-6 max-w-md',
  }[count] || 'grid-cols-4 sm:grid-cols-5 max-w-sm';
}
