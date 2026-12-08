// Default SaaS subscription plans catalog (synced dynamically with /api/plans)
// 2-tier model: Ekip (Completely Free) & Kurumsal (₺5.000 / Year)
export const DEFAULT_PLANS = [
  {
    plan_key: 'team',
    name_tr: 'Ekip',
    name_en: 'Team',
    name_de: 'Team',
    badge_tr: 'Tamamen Ücretsiz',
    badge_en: 'Completely Free',
    badge_de: 'Komplett Kostenlos',
    description_tr: 'Bireyler, saha ekipleri ve şirketler için tüm dijital kartvizit, QR, PWA ve Mini-CRM özellikleri ücretsiz.',
    description_en: 'Full digital business card, QR, PWA and Mini-CRM features free for individuals and teams.',
    description_de: 'Alle digitalen Visitenkarten-, QR-, PWA- und Mini-CRM-Funktionen kostenlos für Teams.',
    price_monthly: 0,
    price_yearly: 0,
    max_cards: 50,
    max_branches: 10,
    is_popular: true,
    is_active: true,
    sort_order: 1,
    features_tr: [
      '50 çalışan kartviziti & 10 şube tanımı ücretsiz',
      'Kurumsal mini-site & ekip dizini (/{firma}/kurum)',
      'Lead havuzu, CRM webhook & kağıt kartvizit OCR tarama',
      'Offline vCard QR, PWA/APK kurulumu & e-posta imzası',
      '6 kurumsal kart şablonu & 1920x1080 toplantı arka planı',
    ],
    features_en: [
      'Up to 50 employee cards & 10 branches free',
      'Corporate mini-site & team directory (/{org}/kurum)',
      'Lead pool, CRM webhook & paper card OCR scanner',
      'Offline vCard QR, PWA install & HTML email signature',
      '6 corporate card templates & 1920x1080 meeting backgrounds',
    ],
    features_de: [
      'Bis zu 50 Karten & 10 Standorte kostenlos',
      'Corporate Mini-Site & Team-Verzeichnis (/{org}/kurum)',
      'Lead-Pool, CRM-Webhook & Visitenkarten-OCR-Scanner',
      'Offline-vCard-QR, PWA-Installation & E-Mail-Signatur',
      '6 Corporate-Designs & 1920x1080 Meeting-Hintergründe',
    ],
  },
  {
    plan_key: 'enterprise',
    name_tr: 'Kurumsal',
    name_en: 'Enterprise',
    name_de: 'Enterprise',
    badge_tr: 'Yıllık Sabit Fiyat',
    badge_en: 'Annual Plan',
    badge_de: 'Jahrespaket',
    description_tr: 'Büyük şirketler için sınırsız ekip/şube kotası, özel kurumsal alan adı ve öncelikli destek.',
    description_en: 'Unlimited team/branch quotas, custom corporate domain and priority support for enterprises.',
    description_de: 'Unbegrenzte Kontingente, eigene Domain und Prioritäts-Support für Unternehmen.',
    price_monthly: 5000,
    price_yearly: 5000,
    max_cards: 9999,
    max_branches: 999,
    is_popular: false,
    is_active: true,
    sort_order: 2,
    features_tr: [
      'Sınırsız çalışan kartviziti & sınırsız şube yönetimi',
      'Özel kurumsal alan adı (CNAME) desteği',
      'CSV ile toplu ekip ekleme & otomatik davet',
      'İşten ayrılan personel kart devri (Offboarding)',
      'Merkezi marka kilidi & öncelikli kurumsal destek',
    ],
    features_en: [
      'Unlimited employee cards & unlimited branches',
      'Custom corporate domain (CNAME) support',
      'CSV bulk team import & automated invites',
      'Employee offboarding & card handover redirect',
      'Central brand lock & priority enterprise SLA',
    ],
    features_de: [
      'Unbegrenzte Mitarbeiterkarten & Standorte',
      'Eigene Unternehmensdomain (CNAME)',
      'CSV-Massenimport & automatische Einladungen',
      'Offboarding-Weiterleitung bei Personalwechsel',
      'Zentraler Markenschutz & Prioritäts-Support',
    ],
  },
];

export function formatTry(amount, lang = 'tr') {
  const num = Number(amount || 0);
  if (num === 0) {
    if (lang === 'en') return 'Free';
    if (lang === 'de') return 'Kostenlos';
    return 'Ücretsiz';
  }
  const locale = lang === 'en' ? 'en-US' : lang === 'de' ? 'de-DE' : 'tr-TR';
  return `₺${num.toLocaleString(locale)}`;
}

export function localizePlan(plan, lang = 'tr') {
  if (!plan) return null;
  const fallback = DEFAULT_PLANS.find((p) => p.plan_key === plan.plan_key) || {};
  const suffix = lang === 'en' ? 'en' : lang === 'de' ? 'de' : 'tr';
  return {
    name: plan[`name_${suffix}`] || fallback[`name_${suffix}`] || plan.name_tr || fallback.name_tr || plan.plan_key,
    badge: plan[`badge_${suffix}`] || fallback[`badge_${suffix}`] || plan.badge_tr || fallback.badge_tr || '',
    description: plan[`description_${suffix}`] || fallback[`description_${suffix}`] || plan.description_tr || fallback.description_tr || '',
    features: (Array.isArray(plan[`features_${suffix}`]) && plan[`features_${suffix}`].length > 0)
      ? plan[`features_${suffix}`]
      : (Array.isArray(fallback[`features_${suffix}`]) && fallback[`features_${suffix}`].length > 0)
      ? fallback[`features_${suffix}`]
      : (Array.isArray(plan.features_tr) ? plan.features_tr : (fallback.features_tr || [])),
  };
}
