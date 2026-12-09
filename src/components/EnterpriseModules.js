import React, { useState, useEffect, useCallback } from 'react';
import ReactDOM from 'react-dom';
import {
  Users, BarChart3, MapPin, Upload, QrCode, Download, Search,
  Check, X, Trash2, Printer, Phone, Mail, Building2, ArrowRight, ArrowUpRight,
  ShieldAlert, RefreshCw, Plus, Edit3, FileSpreadsheet, ExternalLink,
  CheckCircle2, Sparkles, MessageCircle, Eye, EyeOff, UserCheck, Camera, User, ShieldCheck, Calendar, Save,
  Globe, Share2, FileText, ChevronDown, ChevronUp, Zap, Briefcase, Image as ImageIcon, Lock, Key, Copy, Store,
  Rocket, Layers, ShoppingBag, Compass
} from 'lucide-react';
import { siX, siInstagram, siYoutube, siFacebook, siGithub, siTiktok, siWhatsapp, siTelegram } from 'simple-icons';
import { LOCAL_PLATFORMS } from './TurkeyBusinessModules';
import { TRANSLATIONS, useLang } from '../i18n';

const LINKEDIN_SVG_PATH = 'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z';

const SOCIAL_SVG_PATHS = {
  instagram: siInstagram.path,
  linkedin: LINKEDIN_SVG_PATH,
  youtube: siYoutube.path,
  facebook: siFacebook.path,
  x: siX.path,
};

function SvgBrandIcon({ path, className = 'w-5 h-5' }) {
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
 * Resolves a colorful gradient and brand/semantic icon for a corporate link card.
 */
function resolveSmartLinkVisual(url = '', title = '', idx = 0) {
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

/* ==========================================================================
   1. VISITOR LEAD CAPTURE MODAL (Public Card -> POST /api/leads)
   ========================================================================== */
export function LeadCaptureModal({
  isOpen,
  onClose,
  cardOwnerName,
  companyName,
  slug,
  shortCode,
  orgSlug,
  corporateLead = false,
  accentColor = '#F43F7A',
  whatsappLink,
  kvkkEnabled = true,
  kvkkText = '',
}) {
  const [form, setForm] = useState({
    visitorName: '',
    visitorCompany: '',
    visitorTitle: '',
    visitorPhone: '',
    visitorEmail: '',
    notes: '',
  });
  const [kvkkAccepted, setKvkkAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const defaultKvkkText = kvkkText || `${companyName || 'Firma'} tarafından iletişim bilgilerimin 6698 sayılı KVKK kapsamında teklif ve bilgilendirme amacıyla işlenmesini kabul ediyorum.`;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.visitorName.trim() || form.visitorName.trim().length < 2) {
      setError('Lütfen adınızı ve soyadınızı girin.');
      return;
    }
    if (kvkkEnabled && !kvkkAccepted) {
      setError('Lütfen devam etmek için KVKK aydınlatma ve açık rıza onay kutusunu işaretleyin.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          kvkkAccepted: kvkkEnabled ? kvkkAccepted : true,
          slug,
          shortCode,
          orgSlug,
          corporateLead,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Bilgileriniz gönderilemedi.');
      } else {
        setSubmitted(true);
      }
    } catch (err) {
      setError('Bağlantı hatası. Lütfen tekrar deneyin.');
    } finally {
      setSubmitting(false);
    }
  };

  const resetAndClose = () => {
    setSubmitted(false);
    setError('');
    setKvkkAccepted(false);
    setForm({
      visitorName: '',
      visitorCompany: '',
      visitorTitle: '',
      visitorPhone: '',
      visitorEmail: '',
      notes: '',
    });
    onClose();
  };

  const modalContent = (
    <div className="fixed inset-0 z-[9995] flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-md">
      <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-3xl bg-white dark:bg-[#141936] border border-border dark:border-border-dark shadow-2xl">
        <div
          className="px-6 py-4 text-white flex items-center justify-between"
          style={{ backgroundColor: accentColor }}
        >
          <div>
            <h3 className="font-extrabold text-base">İletişim Bilgilerini Paylaş</h3>
            <p className="text-xs text-white/85">
              {cardOwnerName} ({companyName || 'Kurumsal Ekip'}) ile tanışın
            </p>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            className="w-8 h-8 rounded-full bg-black/20 hover:bg-black/30 flex items-center justify-center"
            aria-label="Kapat"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6">
          {submitted ? (
            <div className="text-center space-y-4 py-3">
              <div className="w-14 h-14 mx-auto rounded-full bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div>
                <h4 className="font-extrabold text-lg text-text-primary dark:text-text-primary-dark">
                  Bilgileriniz Kaydedildi!
                </h4>
                <p className="text-sm text-text-muted dark:text-text-muted-dark mt-1">
                  {cardOwnerName} en kısa sürede sizinle iletişime geçecektir.
                </p>
              </div>
              <div className="flex flex-col gap-2 pt-2">
                {whatsappLink && (
                  <a
                    href={whatsappLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-3 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center justify-center gap-2"
                  >
                    <MessageCircle className="w-4 h-4" /> WhatsApp’tan da Yaz
                  </a>
                )}
                <button
                  type="button"
                  onClick={resetAndClose}
                  className="w-full py-2.5 rounded-full bg-surface dark:bg-surface-dark text-text-primary dark:text-text-primary-dark font-bold text-sm"
                >
                  Karta Dön
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3">
              {error && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400 text-xs font-semibold">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-text-secondary dark:text-text-secondary-dark mb-1">
                  Adınız Soyadınız *
                </label>
                <input
                  type="text"
                  required
                  value={form.visitorName}
                  onChange={(e) => setForm((p) => ({ ...p, visitorName: e.target.value }))}
                  placeholder="Örn. Ahmet Yılmaz"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-input-bg dark:bg-input-bg-dark border border-border dark:border-border-dark text-sm text-text-primary dark:text-text-primary-dark focus:outline-none focus:ring-2 focus:ring-action"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-text-secondary dark:text-text-secondary-dark mb-1">
                    Firma / Kurum
                  </label>
                  <input
                    type="text"
                    value={form.visitorCompany}
                    onChange={(e) => setForm((p) => ({ ...p, visitorCompany: e.target.value }))}
                    placeholder="Örn. Atlas Lojistik"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-input-bg dark:bg-input-bg-dark border border-border dark:border-border-dark text-sm text-text-primary dark:text-text-primary-dark focus:outline-none focus:ring-2 focus:ring-action"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-text-secondary dark:text-text-secondary-dark mb-1">
                    Unvan
                  </label>
                  <input
                    type="text"
                    value={form.visitorTitle}
                    onChange={(e) => setForm((p) => ({ ...p, visitorTitle: e.target.value }))}
                    placeholder="Örn. Satın Alma Md."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-input-bg dark:bg-input-bg-dark border border-border dark:border-border-dark text-sm text-text-primary dark:text-text-primary-dark focus:outline-none focus:ring-2 focus:ring-action"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-text-secondary dark:text-text-secondary-dark mb-1">
                    Telefon
                  </label>
                  <input
                    type="tel"
                    value={form.visitorPhone}
                    onChange={(e) => setForm((p) => ({ ...p, visitorPhone: e.target.value }))}
                    placeholder="+90 5XX XXX XX XX"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-input-bg dark:bg-input-bg-dark border border-border dark:border-border-dark text-sm text-text-primary dark:text-text-primary-dark focus:outline-none focus:ring-2 focus:ring-action"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-text-secondary dark:text-text-secondary-dark mb-1">
                    E-Posta
                  </label>
                  <input
                    type="email"
                    value={form.visitorEmail}
                    onChange={(e) => setForm((p) => ({ ...p, visitorEmail: e.target.value }))}
                    placeholder="ad@firma.com"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-input-bg dark:bg-input-bg-dark border border-border dark:border-border-dark text-sm text-text-primary dark:text-text-primary-dark focus:outline-none focus:ring-2 focus:ring-action"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-text-secondary dark:text-text-secondary-dark mb-1">
                  Not / Görüşme Konusu
                </label>
                <textarea
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                  placeholder="Fuar görüşmesi, teklif talebi vb."
                  className="w-full px-3.5 py-2 rounded-xl bg-input-bg dark:bg-input-bg-dark border border-border dark:border-border-dark text-sm text-text-primary dark:text-text-primary-dark focus:outline-none focus:ring-2 focus:ring-action"
                />
              </div>

              {kvkkEnabled && (
                <label className="flex items-start gap-2.5 p-3 rounded-xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark cursor-pointer text-[11px] leading-relaxed text-text-secondary dark:text-text-secondary-dark">
                  <input
                    type="checkbox"
                    checked={kvkkAccepted}
                    onChange={(e) => setKvkkAccepted(e.target.checked)}
                    className="mt-0.5 w-4 h-4 text-action rounded shrink-0"
                  />
                  <span>
                    <strong className="text-text-primary dark:text-text-primary-dark">KVKK Onayı:</strong> {defaultKvkkText}
                  </span>
                </label>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-full font-bold text-sm text-white shadow-lg transition-opacity hover:opacity-90 disabled:opacity-50"
                style={{ backgroundColor: accentColor }}
              >
                {submitting ? 'Gönderiliyor...' : 'Bilgilerimi Firmaya Gönder'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );

  if (typeof document !== 'undefined') {
    return ReactDOM.createPortal(modalContent, document.body);
  }
  return modalContent;
}

/* ==========================================================================
   2. SUSPENDED / OFFBOARDING REDIRECT VIEW
   ========================================================================== */
export function SuspendedCardView({ data, settings, onNavigate }) {
  const company = data?.personal?.company || settings?.default_organisation || 'Kurumsal Ekip';
  const logoUrl = settings?.company_logo_url || data?._orgBrand?.companyLogoUrl || '';
  const off = data?.offboarding || {};
  const redirectType = off.redirectType || 'message';
  const orgSlug = data?._orgSlug || '';
  const redirectPath = off.redirectSlug
    ? (orgSlug ? `/${orgSlug}/${off.redirectSlug}` : `/${off.redirectSlug}`)
    : null;

  return (
    <div className="min-h-screen bg-main dark:bg-main-dark flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-3xl bg-card dark:bg-card-dark border border-border dark:border-border-dark shadow-2xl p-8 text-center space-y-5">
        {logoUrl ? (
          <img src={logoUrl} alt={company} className="h-14 mx-auto object-contain rounded-xl" />
        ) : (
          <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 flex items-center justify-center">
            <ShieldAlert className="w-7 h-7" />
          </div>
        )}

        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-300 text-xs font-bold">
            <span>{company} · Kurumsal Bilgilendirme</span>
          </div>
          <h1 className="text-xl font-extrabold text-text-primary dark:text-text-primary-dark">
            Bu Dijital Kartvizit Devredildi
          </h1>
          <p className="text-sm text-text-muted dark:text-text-muted-dark leading-relaxed">
            {off.redirectMessage ||
              `${data?.personal?.firstName || 'İlgili'} ${data?.personal?.lastName || 'temsilcimiz'} şu anda bu pozisyonda görev almamaktadır. Talepleriniz için kurumumuzun güncel yetkilisine ulaşabilirsiniz.`}
          </p>
        </div>

        <div className="space-y-2.5 pt-2">
          {redirectType === 'card' && redirectPath && (
            <button
              type="button"
              onClick={() => onNavigate(redirectPath)}
              className="w-full py-3.5 rounded-full bg-action hover:bg-action-hover text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-action/20"
            >
              <span>Yeni Yetkili Temsilciye Geç</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
          {off.contactPhone && (
            <a
              href={`tel:${off.contactPhone}`}
              className="w-full py-3 rounded-full bg-surface dark:bg-surface-dark border border-border dark:border-border-dark text-text-primary dark:text-text-primary-dark font-bold text-sm flex items-center justify-center gap-2"
            >
              <Phone className="w-4 h-4 text-action" /> {off.contactPhone}
            </a>
          )}
          {off.contactEmail && (
            <a
              href={`mailto:${off.contactEmail}`}
              className="w-full py-3 rounded-full bg-surface dark:bg-surface-dark border border-border dark:border-border-dark text-text-primary dark:text-text-primary-dark font-bold text-sm flex items-center justify-center gap-2"
            >
              <Mail className="w-4 h-4 text-action" /> {off.contactEmail}
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

/* ==========================================================================
   3. QUICK OFFBOARDING / STATUS MODAL (In /people Dashboard)
   ========================================================================== */
export function QuickStatusModal({ card, allCards = [], isOpen, onClose, apiCall, onUpdated, showAlert }) {
  const [status, setStatus] = useState(card?.status === 'suspended' ? 'suspended' : 'active');
  const [redirectType, setRedirectType] = useState('card');
  const [redirectSlug, setRedirectSlug] = useState('');
  const [redirectMessage, setRedirectMessage] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (card) {
      setStatus(card.status === 'suspended' ? 'suspended' : 'active');
    }
  }, [card]);

  if (!isOpen || !card) return null;

  const peerCards = allCards.filter((c) => c.slug && c.slug !== card.slug && c.status !== 'suspended');

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await apiCall(`/api/admin/cards/${card.userId}/${card.slug}/status`, {
        method: 'PATCH',
        body: JSON.stringify({
          status,
          offboarding: {
            redirectType,
            redirectSlug,
            redirectMessage,
            contactPhone,
            contactEmail,
          },
        }),
      });
      if (!res.ok) throw new Error('Durum güncellenemedi');
      if (showAlert) showAlert(status === 'suspended' ? 'Kartvizit askıya alındı ve devir ayarlandı.' : 'Kartvizit tekrar aktifleştirildi.', 'success');
      if (onUpdated) onUpdated();
      onClose();
    } catch (err) {
      if (showAlert) showAlert(err.message || 'Bir hata oluştu', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-3xl bg-card dark:bg-card-dark border border-border dark:border-border-dark shadow-2xl p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-extrabold text-text-primary dark:text-text-primary-dark">
              Kart Durumu & Devir (Offboarding)
            </h3>
            <p className="text-xs text-text-muted dark:text-text-muted-dark mt-0.5">
              {card.name || card.slug} (/{card.slug})
            </p>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-full hover:bg-surface dark:hover:bg-surface-dark">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => setStatus('active')}
            className={`p-3 rounded-2xl border-2 text-left transition-all ${
              status === 'active' ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-900/20' : 'border-border dark:border-border-dark'
            }`}
          >
            <div className="font-bold text-sm text-emerald-700 dark:text-emerald-300">Aktif Yayında</div>
            <div className="text-[11px] text-text-muted dark:text-text-muted-dark mt-0.5">Kartvizit normal görünür</div>
          </button>
          <button
            type="button"
            onClick={() => setStatus('suspended')}
            className={`p-3 rounded-2xl border-2 text-left transition-all ${
              status === 'suspended' ? 'border-amber-500 bg-amber-50/70 dark:bg-amber-900/20' : 'border-border dark:border-border-dark'
            }`}
          >
            <div className="font-bold text-sm text-amber-700 dark:text-amber-300">Askıya Al / Devret</div>
            <div className="text-[11px] text-text-muted dark:text-text-muted-dark mt-0.5">NFC/QR boşa düşmez</div>
          </button>
        </div>

        {status === 'suspended' && (
          <div className="space-y-3 p-4 rounded-2xl bg-surface/70 dark:bg-surface-dark/50 border border-border-subtle dark:border-border-dark">
            <div>
              <label className="block text-xs font-bold text-text-secondary dark:text-text-secondary-dark mb-1">
                Yönlendirme Tipi
              </label>
              <select
                value={redirectType}
                onChange={(e) => setRedirectType(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-card dark:bg-card-dark border border-border dark:border-border-dark text-xs font-semibold"
              >
                <option value="card">Başka Çalışan Kartına Yönlendir</option>
                <option value="message">Kurumsal Bilgi & Santral Göster</option>
              </select>
            </div>

            {redirectType === 'card' && (
              <div>
                <label className="block text-xs font-bold text-text-secondary dark:text-text-secondary-dark mb-1">
                  Yeni Yetkili Kartı
                </label>
                <select
                  value={redirectSlug}
                  onChange={(e) => setRedirectSlug(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-card dark:bg-card-dark border border-border dark:border-border-dark text-xs font-semibold"
                >
                  <option value="">— Kart Seçin —</option>
                  {peerCards.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.name || c.slug} ({c.title || c.slug})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-text-secondary dark:text-text-secondary-dark mb-1">
                Ziyaretçi Mesajı (Opsiyonel)
              </label>
              <textarea
                rows={2}
                value={redirectMessage}
                onChange={(e) => setRedirectMessage(e.target.value)}
                placeholder="Örn. Bölge satış talepleriniz için yeni temsilcimizle görüşebilirsiniz."
                className="w-full px-3 py-2 rounded-xl bg-card dark:bg-card-dark border border-border dark:border-border-dark text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="Santral Tel (+90...)"
                className="px-3 py-2 rounded-xl bg-card dark:bg-card-dark border border-border dark:border-border-dark text-xs"
              />
              <input
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                placeholder="info@firma.com"
                className="px-3 py-2 rounded-xl bg-card dark:bg-card-dark border border-border dark:border-border-dark text-xs"
              />
            </div>
          </div>
        )}

        <div className="flex gap-2 justify-end pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-full bg-surface dark:bg-surface-dark text-xs font-bold"
          >
            İptal
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="px-5 py-2 rounded-full bg-action text-white text-xs font-bold hover:opacity-90 disabled:opacity-50"
          >
            {saving ? 'Kaydediliyor...' : 'Kaydet'}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ==========================================================================
   3b. PAPER CARD TEXT/PHOTO SCANNER -> LEAD CAPTURE MODAL
   ========================================================================== */
function parseBusinessCardText(rawText = '') {
  const cleanLineNoise = (l) => String(l || '')
    .replace(/^[^A-Za-z0-9ÇĞİÖŞÜçğıöşü+(@]+/, '')
    .replace(/[|_~`^*]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const lines = String(rawText || '')
    .split(/\r?\n/)
    .map(cleanLineNoise)
    .filter((l) => {
      const alphaNum = l.replace(/[^A-Za-z0-9ÇĞİÖŞÜçğıöşü]/g, '');
      return l.length >= 2 && alphaNum.length >= 2;
    });

  const normalizedForContact = lines.join('\n');
  const emailMatch = normalizedForContact.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
  const urlMatch = normalizedForContact.match(/(?:https?:\/\/|www\.)[^\s,;]+/i);

  const phoneCandidates = [];
  for (const line of lines) {
    const isFax = /\b(faks|fax)\b/i.test(line);
    const cleanedDigitsLine = line.replace(/(\d)[Oo](?=\d)/g, '$10').replace(/(\d)[Il](?=\d)/g, '$11');
    const matches = cleanedDigitsLine.match(/(?:\+?90\s*)?(?:\(?0?\d{3}\)?[\s.-]*\d{3}[\s.-]*\d{2}[\s.-]*\d{2}|\+?\d[\d\s\-().]{7,}\d)/g) || [];
    for (const m of matches) {
      const digits = m.replace(/\D/g, '');
      if (digits.length >= 10 && digits.length <= 15) {
        phoneCandidates.push({
          value: m.replace(/\s+/g, ' ').trim(),
          digits,
          isMobile: /^(90)?0?5\d{9}$/.test(digits),
          isFax,
        });
      }
    }
  }
  const bestPhoneObj =
    phoneCandidates.find((p) => !p.isFax && p.isMobile) ||
    phoneCandidates.find((p) => !p.isFax) ||
    phoneCandidates[0];
  const bestPhone = bestPhoneObj?.value || '';

  const isTitleLine = (l) => /\b(müdür|müdürü|direktör|direktörü|uzman|uzmanı|yönetici|kurucu|ortak|ceo|cto|cfo|coo|vp|manager|director|head|engineer|developer|designer|mimar|avukat|doktor|dr\.|danışman|temsilci|koordinatör|başkan|genel|yetkili|satış|pazarlama|teknik|sorumlu)\b/i.test(l);
  const isCompanyLine = (l) => /\b(a\.?ş\.?|ltd\.?|şti\.?|inc\.?|llc|corp|holding|grup|group|teknoloji|lojistik|inşaat|ajans|bilişim|danışmanlık|mühendislik|sanayi|ticaret|güvenlik|sistemleri|kamera|elektrik|elektronik|otomotiv|yapı|mimarlık|sağlık|gıda|tekstil|enerji|medya|turizm|sigorta|gayrimenkul|emlak|hizmetleri)\b/i.test(l);
  const isAddressLine = (l) => /\b(mah\.?|mahalle|mahallesi|cad\.?|cadde|caddesi|sok\.?|sokak|no:|kat:|daire|bulvar|bulvarı|ilçe|adres|istanbul|ankara|izmir|bursa|antalya|adana|konya|gaziantep|türkiye|turkey)\b/i.test(l) || /\b\d{5}\b/.test(l);
  const isContactMetaLine = (l) => /^(tel|gsm|cep|mob|mobil|faks|fax|e-?posta|e-?mail|mail|web)\b[:\s]/i.test(l);
  const isProbablePersonName = (l) => {
    if (/\d/.test(l) || isCompanyLine(l) || isTitleLine(l) || isAddressLine(l)) return false;
    const words = l.split(/\s+/).filter(Boolean);
    return words.length >= 2 && words.length <= 4 && words.every((w) => /^[A-Za-zÇĞİÖŞÜçğıöşü.\-']{2,}$/.test(w));
  };

  const candidateLines = lines.filter((line) => {
    if (emailMatch && line.toLowerCase().includes(emailMatch[0].toLowerCase())) return false;
    if (bestPhone && line.includes(bestPhone)) return false;
    if (urlMatch && line.toLowerCase().includes(urlMatch[0].toLowerCase())) return false;
    if (/^\+?\d[\d\s\-().]+$/.test(line)) return false;
    if (/^[A-ZÇĞİÖŞÜ]{1,2}$/.test(line)) return false;
    if (isAddressLine(line) || isContactMetaLine(line)) return false;
    return true;
  });

  let visitorTitle = candidateLines.find(isTitleLine) || '';
  let visitorCompany = candidateLines.find((l) => l !== visitorTitle && isCompanyLine(l)) || '';
  const remaining = candidateLines.filter((l) => l !== visitorTitle && l !== visitorCompany);

  let visitorName = remaining.find(isProbablePersonName) || remaining.find((l) => l.length >= 4 && !/^[A-ZÇĞİÖŞÜ\s!]{12,}$/.test(l)) || remaining[0] || '';
  if (!visitorTitle) {
    visitorTitle = remaining.find((l) => l !== visitorName) || '';
  }
  if (!visitorCompany) {
    visitorCompany = remaining.find((l) => l !== visitorName && l !== visitorTitle) || '';
  }

  if (!visitorCompany) {
    const domainSrc = (emailMatch?.[0]?.split('@')[1] || urlMatch?.[0] || '').toLowerCase().replace(/^https?:\/\/(www\.)?/, '').split('/')[0];
    const genericMail = ['gmail.com', 'hotmail.com', 'outlook.com', 'yahoo.com', 'icloud.com', 'yandex.com'].includes(domainSrc);
    if (domainSrc && !genericMail) {
      const base = domainSrc.split('.')[0];
      if (base && base.length >= 2) {
        visitorCompany = base.charAt(0).toUpperCase() + base.slice(1);
      }
    }
  }

  return {
    visitorName,
    visitorTitle,
    visitorCompany,
    visitorEmail: emailMatch ? emailMatch[0] : '',
    visitorPhone: bestPhone,
    notes: rawText.trim().slice(0, 400),
  };
}

function optimizeImageFileForOcr(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Görsel okunamadı'));
    reader.onload = () => {
      const rawUrl = String(reader.result || '');
      const img = new window.Image();
      img.onerror = () => resolve(rawUrl);
      img.onload = () => {
        const maxDim = 2200;
        let w = img.naturalWidth || img.width;
        let h = img.naturalHeight || img.height;
        if (w <= maxDim && h <= maxDim && file.size <= 1.8 * 1024 * 1024) {
          resolve(rawUrl);
          return;
        }
        const scale = Math.min(1, maxDim / Math.max(w, h));
        const targetW = Math.max(1, Math.round(w * scale));
        const targetH = Math.max(1, Math.round(h * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, targetW, targetH);
        resolve(canvas.toDataURL('image/jpeg', 0.94));
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}

export function CardScannerLeadModal({ isOpen, onClose, cardList = [], defaultSlug = '', onSaved, showAlert, apiCall }) {
  const activeCards = cardList.filter((c) => c.slug && c.status !== 'suspended');
  const [selectedSlug, setSelectedSlug] = useState(defaultSlug || activeCards[0]?.slug || '');
  const [rawText, setRawText] = useState('');
  const [showRawText, setShowRawText] = useState(false);
  const [previewImg, setPreviewImg] = useState('');
  const [ocrLoading, setOcrLoading] = useState(false);
  const [ocrStatusMsg, setOcrStatusMsg] = useState('');
  const [ocrStatusKind, setOcrStatusKind] = useState('info');
  const [cameraOpen, setCameraOpen] = useState(false);
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const videoRef = React.useRef(null);
  const guideBoxRef = React.useRef(null);
  const streamRef = React.useRef(null);
  const nativeCameraInputRef = React.useRef(null);
  const galleryInputRef = React.useRef(null);
  const [form, setForm] = useState({
    visitorName: '',
    visitorCompany: '',
    visitorTitle: '',
    visitorPhone: '',
    visitorEmail: '',
    notes: '',
  });
  const [saving, setSaving] = useState(false);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => {
        try { t.stop(); } catch {}
      });
      streamRef.current = null;
    }
    setTorchSupported(false);
    setTorchOn(false);
    setCameraOpen(false);
  }, []);

  useEffect(() => {
    if (defaultSlug && !selectedSlug) {
      setSelectedSlug(defaultSlug);
    } else if (!selectedSlug && activeCards[0]?.slug) {
      setSelectedSlug(activeCards[0].slug);
    }
  }, [activeCards, defaultSlug, selectedSlug]);

  useEffect(() => {
    if (!isOpen) stopCamera();
    return () => stopCamera();
  }, [isOpen, stopCamera]);

  useEffect(() => {
    if (cameraOpen && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(() => {});
    }
  }, [cameraOpen]);

  if (!isOpen) return null;

  const runOcrOnImage = async (dataUrl) => {
    if (!dataUrl) return;
    setOcrLoading(true);
    setOcrStatusKind('info');
    setOcrStatusMsg('Kartvizit okunuyor ve alanlar ayrıştırılıyor...');
    try {
      let res;
      if (apiCall) {
        res = await apiCall('/api/admin/ocr-card', {
          method: 'POST',
          body: JSON.stringify({ imageDataUrl: dataUrl }),
        });
      } else {
        const csrfRes = await fetch('/api/csrf-token', { credentials: 'include' });
        const csrfJson = await csrfRes.json().catch(() => ({}));
        const headers = { 'Content-Type': 'application/json' };
        if (csrfJson?.csrfToken) headers['X-CSRF-Token'] = csrfJson.csrfToken;
        res = await fetch('/api/admin/ocr-card', {
          method: 'POST',
          headers,
          credentials: 'include',
          body: JSON.stringify({ imageDataUrl: dataUrl }),
        });
      }
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json.error || 'Fotoğraftan metin okunamadı.');
      }
      const extracted = String(json.text || '').trim();
      setRawText(extracted);
      if (extracted) {
        const parsed = json.parsed || parseBusinessCardText(extracted);
        setForm({
          visitorName: parsed.visitorName || '',
          visitorCompany: parsed.visitorCompany || '',
          visitorTitle: parsed.visitorTitle || '',
          visitorPhone: parsed.visitorPhone || '',
          visitorEmail: parsed.visitorEmail || '',
          notes: parsed.notes || extracted.slice(0, 400),
        });
        const hasAnyKeyField = Boolean(parsed.visitorEmail || parsed.visitorPhone || parsed.visitorName);
        if (hasAnyKeyField) {
          setOcrStatusKind('success');
          setOcrStatusMsg('Bilgiler okundu! Aşağıdan kontrol edip kaydedebilirsiniz.');
        } else {
          setOcrStatusKind('warn');
          setOcrStatusMsg('Yazı kısmen okundu. Daha net sonuç için kartı çerçeveye yaklaştırıp HD Kamera ile çekin.');
          setShowRawText(true);
        }
      } else {
        setOcrStatusKind('warn');
        setOcrStatusMsg('Görselde net metin bulunamadı. Daha yakın/aydınlık fotoğraf çekin veya metni yapıştırın.');
        setShowRawText(true);
      }
    } catch (err) {
      setOcrStatusKind('warn');
      setOcrStatusMsg(err.message || 'OCR işlemi sırasında hata oluştu.');
    } finally {
      setOcrLoading(false);
    }
  };

  const handlePhotoSelect = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const optimizedUrl = await optimizeImageFileForOcr(file);
      setPreviewImg(optimizedUrl);
      runOcrOnImage(optimizedUrl);
    } catch {
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = String(reader.result || '');
        setPreviewImg(dataUrl);
        runOcrOnImage(dataUrl);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleStartLiveCamera = async () => {
    setOcrStatusMsg('');
    if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: 'environment' },
            width: { ideal: 1920, min: 1280 },
            height: { ideal: 1080, min: 720 },
          },
          audio: false,
        });
        const track = stream.getVideoTracks()[0];
        if (track) {
          try {
            const caps = track.getCapabilities ? track.getCapabilities() : {};
            if (Array.isArray(caps.focusMode) && caps.focusMode.includes('continuous')) {
              await track.applyConstraints({ advanced: [{ focusMode: 'continuous' }] });
            }
            setTorchSupported(Boolean(caps.torch));
          } catch {}
        }
        streamRef.current = stream;
        setCameraOpen(true);
        return;
      } catch (err) {
        // Fallback to native HD camera
      }
    }
    if (nativeCameraInputRef.current) {
      nativeCameraInputRef.current.click();
    }
  };

  const handleToggleTorch = async () => {
    const track = streamRef.current?.getVideoTracks?.()[0];
    if (!track) return;
    const next = !torchOn;
    try {
      await track.applyConstraints({ advanced: [{ torch: next }] });
      setTorchOn(next);
    } catch {}
  };

  const handleCaptureSnapshot = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;

    const vw = video.videoWidth;
    const vh = video.videoHeight;
    let sx = 0;
    let sy = 0;
    let sw = vw;
    let sh = vh;

    // Crop exactly to the card alignment guide frame if present
    const guideEl = guideBoxRef.current;
    if (guideEl && video.getBoundingClientRect) {
      const vRect = video.getBoundingClientRect();
      const gRect = guideEl.getBoundingClientRect();
      if (vRect.width > 0 && vRect.height > 0 && gRect.width > 0 && gRect.height > 0) {
        const scale = Math.max(vRect.width / vw, vRect.height / vh);
        const renderedW = vw * scale;
        const renderedH = vh * scale;
        const offsetX = (renderedW - vRect.width) / 2;
        const offsetY = (renderedH - vRect.height) / 2;

        sx = Math.max(0, Math.round(((gRect.left - vRect.left) + offsetX) / scale));
        sy = Math.max(0, Math.round(((gRect.top - vRect.top) + offsetY) / scale));
        sw = Math.min(vw - sx, Math.round(gRect.width / scale));
        sh = Math.min(vh - sy, Math.round(gRect.height / scale));
      }
    }

    const canvas = document.createElement('canvas');
    const upscale = sw < 1400 ? Math.min(2, 1600 / Math.max(1, sw)) : 1;
    canvas.width = Math.round(sw * upscale);
    canvas.height = Math.round(sh * upscale);
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.95);
    stopCamera();
    setPreviewImg(dataUrl);
    runOcrOnImage(dataUrl);
  };

  const handleParseText = (textOverride) => {
    const targetText = typeof textOverride === 'string' ? textOverride : rawText;
    if (!targetText.trim()) {
      setOcrStatusKind('warn');
      setOcrStatusMsg('Önce fotoğraf çekin/yükleyin veya kartvizit metnini yapıştırın.');
      return;
    }
    const parsed = parseBusinessCardText(targetText);
    setForm((prev) => ({
      ...prev,
      ...parsed,
    }));
    setOcrStatusKind('success');
    setOcrStatusMsg('Metinden alanlar otomatik ayıklandı.');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedSlug) {
      if (showAlert) showAlert('Lütfen lead’in atanacağı bir çalışan kartviziti seçin.', 'error');
      return;
    }
    setSaving(true);
    try {
      const targetCard = activeCards.find((c) => c.slug === selectedSlug);
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          kvkkAccepted: true,
          source: 'card_scanner',
          slug: selectedSlug,
          shortCode: targetCard?.shortCode || '',
          orgSlug: targetCard?.orgSlug || '',
        }),
      });
      if (!res.ok) throw new Error('Lead kaydedilemedi');
      if (showAlert) showAlert('Kağıt kartvizit verisi Lead Havuzu’na eklendi!', 'success');
      if (onSaved) onSaved();
      stopCamera();
      onClose();
    } catch (err) {
      if (showAlert) showAlert(err.message || 'Hata oluştu', 'error');
    } finally {
      setSaving(false);
    }
  };

  const modalContent = (
    <div
      className="fixed inset-0 z-[9995] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/75 backdrop-blur-md animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ocr-scanner-title"
    >
      <div className="w-full max-w-lg rounded-t-[28px] sm:rounded-3xl bg-card dark:bg-card-dark border border-border/80 dark:border-white/10 shadow-2xl max-h-[88dvh] sm:max-h-[90vh] flex flex-col overflow-hidden text-text-primary dark:text-text-primary-dark">
        {/* Sleek Branded Hero Header */}
        <div className="relative px-5 pt-3 pb-4 bg-gradient-to-r from-[#111633] via-[#1E1B4B] to-[#3B0764] text-white shrink-0">
          <div className="sm:hidden w-10 h-1 rounded-full bg-white/30 mx-auto mb-2.5" />
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#F43F7A] to-[#7C3AED] flex items-center justify-center shadow-lg shadow-[#F43F7A]/30 shrink-0">
                <Camera className="w-5 h-5 text-white" />
              </div>
              <div className="min-w-0">
                <h3 id="ocr-scanner-title" className="text-base font-extrabold tracking-tight truncate">
                  Kartvizit Tarayıcı
                </h3>
                <p className="text-[11px] text-white/75 truncate">
                  Fotoğraf çekin, bilgiler otomatik Lead Havuzuna aktarılsın
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => { stopCamera(); onClose(); }}
              aria-label="Kapat"
              className="p-2 rounded-full bg-white/15 hover:bg-white/25 text-white transition-colors shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* Live Camera Viewfinder with Business Card Guide Frame */}
          {cameraOpen && (
            <div className="rounded-2xl overflow-hidden bg-black relative border border-white/15 shadow-xl">
              <div className="relative w-full aspect-[4/3] bg-black overflow-hidden">
                <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
                {/* Alignment Overlay */}
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none p-4">
                  <div
                    ref={guideBoxRef}
                    className="w-[88%] max-w-[340px] aspect-[1.6/1] rounded-2xl border-2 border-[#F43F7A] shadow-[0_0_0_9999px_rgba(0,0,0,0.52)] relative"
                  >
                    <span className="absolute -top-1 -left-1 w-4 h-4 border-t-4 border-l-4 border-white rounded-tl-md" />
                    <span className="absolute -top-1 -right-1 w-4 h-4 border-t-4 border-r-4 border-white rounded-tr-md" />
                    <span className="absolute -bottom-1 -left-1 w-4 h-4 border-b-4 border-l-4 border-white rounded-bl-md" />
                    <span className="absolute -bottom-1 -right-1 w-4 h-4 border-b-4 border-r-4 border-white rounded-br-md" />
                  </div>
                  <span className="mt-2.5 px-3 py-1 rounded-full bg-black/70 text-[11px] font-bold text-white backdrop-blur-sm">
                    Kartviziti çerçeveye yaklaştırıp sığdırın
                  </span>
                </div>
                {torchSupported && (
                  <button
                    type="button"
                    onClick={handleToggleTorch}
                    className={`absolute top-3 right-3 px-2.5 py-1.5 rounded-full text-[11px] font-bold flex items-center gap-1 backdrop-blur-md transition-colors ${
                      torchOn ? 'bg-amber-400 text-slate-950' : 'bg-black/55 text-white border border-white/20'
                    }`}
                  >
                    <Zap className="w-3.5 h-3.5" /> {torchOn ? 'Flaş Açık' : 'Flaş'}
                  </button>
                )}
              </div>
              <div className="p-3 bg-slate-950 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={stopCamera}
                  className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-bold"
                >
                  Kapat
                </button>
                <button
                  type="button"
                  onClick={handleCaptureSnapshot}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#F43F7A] to-[#7C3AED] text-white text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-lg"
                >
                  <Camera className="w-4 h-4" /> Çerçeveyi Çek &amp; Oku
                </button>
              </div>
            </div>
          )}

          {/* Compact Card Preview & 3 Capture Triggers */}
          {!cameraOpen && (
            <div className="space-y-2.5">
              {previewImg ? (
                <div className="relative rounded-2xl overflow-hidden bg-slate-950/90 border border-border dark:border-white/10 aspect-[1.85/1] flex items-center justify-center group">
                  <img src={previewImg} alt="Kartvizit önizleme" className="w-full h-full object-contain" />
                  {!ocrLoading && (
                    <div className="absolute bottom-2.5 right-2.5 flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => runOcrOnImage(previewImg)}
                        className="px-2.5 py-1.5 rounded-full bg-black/70 hover:bg-black/85 backdrop-blur-md text-white text-[11px] font-bold flex items-center gap-1 border border-white/15"
                      >
                        <RefreshCw className="w-3 h-3" /> Tekrar Oku
                      </button>
                    </div>
                  )}
                  {ocrLoading && (
                    <div className="absolute inset-0 bg-slate-950/75 backdrop-blur-sm flex flex-col items-center justify-center text-white text-xs font-extrabold gap-2">
                      <RefreshCw className="w-6 h-6 animate-spin text-[#F43F7A]" />
                      <span>Kartvizit okunuyor...</span>
                    </div>
                  )}
                </div>
              ) : (
                <div
                  onClick={() => nativeCameraInputRef.current?.click()}
                  className="rounded-2xl border border-dashed border-[#F43F7A]/40 bg-gradient-to-br from-[#F43F7A]/[0.04] to-[#7C3AED]/[0.05] hover:border-[#F43F7A] transition-colors p-4 flex items-center gap-3.5 cursor-pointer"
                >
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#F43F7A]/15 to-[#7C3AED]/15 text-[#F43F7A] flex items-center justify-center shrink-0">
                    <Camera className="w-6 h-6" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold text-text-primary dark:text-white">
                      En net sonuç için kartviziti yakından çekin
                    </div>
                    <p className="text-[11px] text-text-muted mt-0.5 leading-snug">
                      Aydınlık ortamda telefonun kendi otofokus kamerası (HD) yazıları çok daha net okur.
                    </p>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => nativeCameraInputRef.current?.click()}
                  disabled={ocrLoading}
                  className="py-2.5 px-2 rounded-xl bg-gradient-to-r from-[#F43F7A] to-[#7C3AED] text-white text-[11px] font-extrabold flex items-center justify-center gap-1.5 shadow-md shadow-[#F43F7A]/20 active:scale-[0.98] disabled:opacity-50"
                >
                  <Camera className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">HD Kamera</span>
                </button>
                <button
                  type="button"
                  onClick={handleStartLiveCamera}
                  disabled={ocrLoading}
                  className="py-2.5 px-2 rounded-xl bg-surface dark:bg-white/[0.06] border border-border dark:border-white/10 text-[11px] font-bold flex items-center justify-center gap-1.5 hover:border-action disabled:opacity-50"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#7C3AED] shrink-0" />
                  <span className="truncate">Çerçeveli</span>
                </button>
                <button
                  type="button"
                  onClick={() => galleryInputRef.current?.click()}
                  disabled={ocrLoading}
                  className="py-2.5 px-2 rounded-xl bg-surface dark:bg-white/[0.06] border border-border dark:border-white/10 text-[11px] font-bold flex items-center justify-center gap-1.5 hover:border-action disabled:opacity-50"
                >
                  <ImageIcon className="w-3.5 h-3.5 text-text-muted shrink-0" />
                  <span className="truncate">Galeri</span>
                </button>
              </div>
              <input ref={nativeCameraInputRef} type="file" accept="image/*" capture="environment" onChange={handlePhotoSelect} className="hidden" />
              <input ref={galleryInputRef} type="file" accept="image/*" onChange={handlePhotoSelect} className="hidden" />
            </div>
          )}

          {ocrStatusMsg && (
            <div className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 ${
              ocrLoading || ocrStatusKind === 'info'
                ? 'bg-action/10 text-action border border-action/20'
                : ocrStatusKind === 'warn'
                  ? 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/25'
                  : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25'
            }`}>
              {ocrLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0" /> : ocrStatusKind === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <Sparkles className="w-3.5 h-3.5 shrink-0" />}
              <span>{ocrStatusMsg}</span>
            </div>
          )}

          {/* Collapsible Raw OCR Text Inspector / Paste Box */}
          <div className="rounded-2xl border border-border dark:border-white/10 bg-surface/60 dark:bg-white/[0.03] overflow-hidden">
            <button
              type="button"
              onClick={() => setShowRawText((v) => !v)}
              className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-bold text-text-secondary dark:text-slate-300 hover:bg-surface dark:hover:bg-white/[0.04]"
            >
              <span className="flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-action" />
                Ham Metni Gör / Metin Yapıştır
              </span>
              {showRawText ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
            {showRawText && (
              <div className="px-3.5 pb-3 pt-1 space-y-2 border-t border-border/60 dark:border-white/10">
                <textarea
                  rows={4}
                  value={rawText}
                  onChange={(e) => setRawText(e.target.value)}
                  onPaste={(e) => {
                    const pasted = e.clipboardData?.getData('text');
                    if (pasted) setTimeout(() => handleParseText(pasted), 30);
                  }}
                  placeholder={'Kartvizit metnini buraya yapıştırabilir veya düzenleyebilirsiniz:\nAhmet Demir\nSatış Müdürü\nDemir Lojistik A.Ş.\n+90 532 111 22 33\nahmet@demir.com'}
                  className="w-full p-2.5 rounded-xl bg-card dark:bg-[#0B0E22] border border-border dark:border-white/10 text-xs"
                />
                <button
                  type="button"
                  onClick={() => handleParseText()}
                  className="w-full py-2 rounded-xl bg-[#111633] dark:bg-action text-white text-xs font-bold"
                >
                  Metinden Formu Doldur
                </button>
              </div>
            )}
          </div>

          {/* Clean Structured Lead Form */}
          <form id="ocr-lead-form" onSubmit={handleSubmit} className="space-y-3 pt-1">
            <div>
              <label className="block text-[11px] font-bold text-text-muted uppercase tracking-wider mb-1">
                Lead Hangi Çalışan Kartına Atansın?
              </label>
              <select
                value={selectedSlug}
                onChange={(e) => setSelectedSlug(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-input-bg dark:bg-input-bg-dark border border-border dark:border-white/10 text-xs font-bold"
              >
                {activeCards.map((c) => (
                  <option key={c.slug} value={c.slug}>{c.name || c.slug} (/{c.slug})</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="relative">
                <User className="w-3.5 h-3.5 text-text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input required placeholder="Ad Soyad *" value={form.visitorName} onChange={(e) => setForm((p) => ({ ...p, visitorName: e.target.value }))} className="w-full pl-8 pr-3 py-2.5 rounded-xl bg-input-bg dark:bg-input-bg-dark border border-border dark:border-white/10 text-xs" />
              </div>
              <div className="relative">
                <Building2 className="w-3.5 h-3.5 text-text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input placeholder="Firma" value={form.visitorCompany} onChange={(e) => setForm((p) => ({ ...p, visitorCompany: e.target.value }))} className="w-full pl-8 pr-3 py-2.5 rounded-xl bg-input-bg dark:bg-input-bg-dark border border-border dark:border-white/10 text-xs" />
              </div>
              <div className="relative">
                <Briefcase className="w-3.5 h-3.5 text-text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input placeholder="Unvan" value={form.visitorTitle} onChange={(e) => setForm((p) => ({ ...p, visitorTitle: e.target.value }))} className="w-full pl-8 pr-3 py-2.5 rounded-xl bg-input-bg dark:bg-input-bg-dark border border-border dark:border-white/10 text-xs" />
              </div>
              <div className="relative">
                <Phone className="w-3.5 h-3.5 text-text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input placeholder="Telefon" value={form.visitorPhone} onChange={(e) => setForm((p) => ({ ...p, visitorPhone: e.target.value }))} className="w-full pl-8 pr-3 py-2.5 rounded-xl bg-input-bg dark:bg-input-bg-dark border border-border dark:border-white/10 text-xs" />
              </div>
              <div className="relative sm:col-span-2">
                <Mail className="w-3.5 h-3.5 text-text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input type="email" placeholder="E-posta" value={form.visitorEmail} onChange={(e) => setForm((p) => ({ ...p, visitorEmail: e.target.value }))} className="w-full pl-8 pr-3 py-2.5 rounded-xl bg-input-bg dark:bg-input-bg-dark border border-border dark:border-white/10 text-xs" />
              </div>
            </div>
          </form>
        </div>

        {/* Sticky Footer Actions */}
        <div className="px-4 sm:px-5 py-3 bg-surface/90 dark:bg-white/[0.03] border-t border-border/70 dark:border-white/10 flex items-center justify-end gap-2 shrink-0 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <button
            type="button"
            onClick={() => { stopCamera(); onClose(); }}
            className="px-4 py-2.5 rounded-xl bg-card dark:bg-white/10 border border-border dark:border-white/10 text-xs font-bold"
          >
            İptal
          </button>
          <button
            type="submit"
            form="ocr-lead-form"
            disabled={saving}
            className="flex-1 sm:flex-none px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#F43F7A] to-[#7C3AED] text-white text-xs font-extrabold shadow-lg shadow-[#F43F7A]/20 disabled:opacity-60"
          >
            {saving ? 'Kaydediliyor...' : 'Lead Havuzuna Kaydet'}
          </button>
        </div>
      </div>
    </div>
  );

  if (typeof document !== 'undefined') {
    return ReactDOM.createPortal(modalContent, document.body);
  }
  return modalContent;
}

/* ==========================================================================
   4. ADMIN ENTERPRISE HUB (Leads, Analytics, Branches, Bulk CSV + QR Pack)
   ========================================================================== */
export function AdminEnterpriseHub({
  activeSection,
  apiCall,
  userRole,
  showAlert,
  onCardsChanged,
  cardList = [],
  orgName = '',
  compact = false,
  defaultLeadSlug = '',
}) {
  const isOwner = userRole === 'owner';

  // --- Leads State (Mini-CRM) ---
  const [leads, setLeads] = useState([]);
  const [leadsLoading, setLeadsLoading] = useState(false);
  const [leadSearch, setLeadSearch] = useState('');
  const [leadStatusFilter, setLeadStatusFilter] = useState('');
  const [showScannerModal, setShowScannerModal] = useState(false);
  const [editingLeadId, setEditingLeadId] = useState(null);
  const [leadNoteDraft, setLeadNoteDraft] = useState({ sales_notes: '', follow_up_at: '' });
  const [savingLeadNote, setSavingLeadNote] = useState(false);

  // --- Analytics State ---
  const [analytics, setAnalytics] = useState(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);

  // --- Branches State ---
  const [branches, setBranches] = useState([]);
  const [branchesLoading, setBranchesLoading] = useState(false);
  const [branchForm, setBranchForm] = useState({
    id: null,
    name: '',
    address: '',
    googleMapsUrl: '',
    phone: '',
    localPlatforms: {},
  });
  const [savingBranch, setSavingBranch] = useState(false);

  // --- Bulk CSV & QR Pack State ---
  const [csvText, setCsvText] = useState('');
  const [bulkBranchId, setBulkBranchId] = useState('');
  const [sendInvites, setSendInvites] = useState(true);
  const [bulkImporting, setBulkImporting] = useState(false);
  const [bulkResult, setBulkResult] = useState(null);
  const [qrPack, setQrPack] = useState(null);
  const [qrLoading, setQrLoading] = useState(false);

  const loadLeads = useCallback(async () => {
    setLeadsLoading(true);
    try {
      const qs = new URLSearchParams();
      if (leadStatusFilter) qs.set('status', leadStatusFilter);
      if (leadSearch.trim()) qs.set('search', leadSearch.trim());
      const res = await apiCall(`/api/admin/leads?${qs.toString()}`);
      if (res.ok) setLeads(await res.json());
    } finally {
      setLeadsLoading(false);
    }
  }, [apiCall, leadSearch, leadStatusFilter]);

  const loadAnalytics = useCallback(async () => {
    setAnalyticsLoading(true);
    try {
      const res = await apiCall('/api/admin/analytics');
      if (res.ok) setAnalytics(await res.json());
    } finally {
      setAnalyticsLoading(false);
    }
  }, [apiCall]);

  const loadBranches = useCallback(async () => {
    setBranchesLoading(true);
    try {
      const res = await apiCall('/api/admin/branches');
      if (res.ok) setBranches(await res.json());
    } finally {
      setBranchesLoading(false);
    }
  }, [apiCall]);

  const loadQrPack = useCallback(async () => {
    if (!isOwner) return;
    setQrLoading(true);
    try {
      const res = await apiCall('/api/admin/cards/qr-pack');
      if (res.ok) setQrPack(await res.json());
    } finally {
      setQrLoading(false);
    }
  }, [apiCall, isOwner]);

  useEffect(() => {
    if (activeSection === 'leads') loadLeads();
    else if (activeSection === 'analytics') loadAnalytics();
    else if (activeSection === 'branches') loadBranches();
    else if (activeSection === 'bulk') {
      loadBranches();
      loadQrPack();
    }
  }, [activeSection, loadLeads, loadAnalytics, loadBranches, loadQrPack]);

  const handleLeadStatus = async (id, nextStatus) => {
    const res = await apiCall(`/api/admin/leads/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      const json = await res.json().catch(() => ({}));
      setLeads((prev) => prev.map((l) => (l.id === id ? (json.lead || { ...l, status: nextStatus }) : l)));
    }
  };

  const handleSaveLeadNote = async (leadId) => {
    setSavingLeadNote(true);
    try {
      const res = await apiCall(`/api/admin/leads/${leadId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          sales_notes: leadNoteDraft.sales_notes,
          follow_up_at: leadNoteDraft.follow_up_at,
        }),
      });
      if (res.ok) {
        const json = await res.json().catch(() => ({}));
        setLeads((prev) => prev.map((l) => (l.id === leadId ? (json.lead || { ...l, ...leadNoteDraft }) : l)));
        setEditingLeadId(null);
        if (showAlert) showAlert('Satış notu ve takip tarihi kaydedildi.', 'success');
      }
    } finally {
      setSavingLeadNote(false);
    }
  };

  const handleQuickFollowUp = async (lead, channel) => {
    const senderOrg = orgName || 'firmamız';
    const senderName = lead.card_owner_name || 'Ekibimiz';
    const greeting = `Merhaba ${lead.visitor_name || ''}, ${senderOrg} (${senderName}) ile paylaştığınız iletişim bilgileriniz için teşekkür ederiz. Katalog ve teklif detaylarımızı paylaşmak isteriz.`;

    if (lead.status === 'new') {
      await handleLeadStatus(lead.id, 'contacted');
    } else {
      apiCall(`/api/admin/leads/${lead.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ markContacted: true }),
      }).catch(() => {});
    }

    if (channel === 'whatsapp' && lead.visitor_phone) {
      const digits = lead.visitor_phone.replace(/\D/g, '');
      const normalized = digits.startsWith('0') ? `90${digits.slice(1)}` : digits;
      window.open(`https://wa.me/${normalized}?text=${encodeURIComponent(greeting)}`, '_blank', 'noopener,noreferrer');
    } else if (channel === 'email' && lead.visitor_email) {
      const subject = `${senderOrg} — Tanışma & Katalog`;
      const body = `${greeting}\n\nSaygılarımızla,\n${senderName}\n${senderOrg}`;
      window.location.href = `mailto:${lead.visitor_email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    }
  };

  const handleDeleteLead = async (id) => {
    const res = await apiCall(`/api/admin/leads/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setLeads((prev) => prev.filter((l) => l.id !== id));
    }
  };

  const handleSaveBranch = async (e) => {
    e.preventDefault();
    if (!branchForm.name.trim()) return;
    setSavingBranch(true);
    try {
      const url = branchForm.id ? `/api/admin/branches/${branchForm.id}` : '/api/admin/branches';
      const method = branchForm.id ? 'PUT' : 'POST';
      const res = await apiCall(url, {
        method,
        body: JSON.stringify(branchForm),
      });
      if (res.ok) {
        if (showAlert) showAlert(branchForm.id ? 'Şube güncellendi.' : 'Yeni şube eklendi.', 'success');
        setBranchForm({ id: null, name: '', address: '', googleMapsUrl: '', phone: '', localPlatforms: {} });
        loadBranches();
      }
    } finally {
      setSavingBranch(false);
    }
  };

  const handleDeleteBranch = async (id) => {
    const res = await apiCall(`/api/admin/branches/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setBranches((prev) => prev.filter((b) => b.id !== id));
    }
  };

  const parseCsvRows = (raw) => {
    const lines = raw
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return [];
    const firstLower = lines[0].toLowerCase();
    const startIdx = (firstLower.includes('ad') || firstLower.includes('first')) ? 1 : 0;
    const rows = [];
    for (let i = startIdx; i < lines.length; i++) {
      const cols = lines[i].split(/[;,]/).map((c) => c.trim().replace(/^"|"$/g, ''));
      if (!cols[0] && !cols[1]) continue;
      rows.push({
        firstName: cols[0] || '',
        lastName: cols[1] || '',
        title: cols[2] || '',
        email: cols[3] || '',
        phone: cols[4] || '',
        location: cols[5] || '',
        branchId: bulkBranchId || null,
      });
    }
    return rows;
  };

  const handleCsvFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setCsvText(String(reader.result || ''));
    reader.readAsText(file, 'UTF-8');
    e.target.value = '';
  };

  const handleBulkImportSubmit = async () => {
    const parsedRows = parseCsvRows(csvText);
    if (parsedRows.length === 0) {
      if (showAlert) showAlert('Lütfen geçerli en az 1 çalışan satırı girin veya CSV yükleyin.', 'error');
      return;
    }
    setBulkImporting(true);
    setBulkResult(null);
    try {
      const res = await apiCall('/api/admin/cards/bulk-import', {
        method: 'POST',
        body: JSON.stringify({ rows: parsedRows, sendInvites }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'İçe aktarma başarısız');
      setBulkResult(json);
      if (showAlert) showAlert(`${json.createdCount} çalışan kartı başarıyla oluşturuldu.`, 'success');
      if (onCardsChanged) onCardsChanged();
      loadQrPack();
    } catch (err) {
      if (showAlert) showAlert(err.message || 'İçe aktarma hatası', 'error');
    } finally {
      setBulkImporting(false);
    }
  };

  const downloadSampleCsv = () => {
    const sample =
      '\uFEFFAd;Soyad;Unvan;Eposta;Telefon;Konum\r\n' +
      'Ahmet;Yılmaz;Bölge Satış Müdürü;ahmet@firma.com;+905321112233;İstanbul\r\n' +
      'Zeynep;Demir;Müşteri İlişkileri Uzmanı;zeynep@firma.com;+905334445566;Ankara';
    const blob = new Blob([sample], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'kardly-ekip-sablon.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadNfcCsv = () => {
    if (!qrPack?.items?.length) return;
    const esc = (v) => `"${String(v || '').replace(/"/g, '""')}"`;
    const rows = [
      ['Ad Soyad', 'Unvan', 'E-Posta', 'Telefon', 'Kisa Link (NFC)', 'Tam Link'].map(esc).join(','),
      ...qrPack.items.map((it) =>
        [it.name, it.title, it.email, it.phone, it.shortUrl, it.fullUrl].map(esc).join(',')
      ),
    ];
    const blob = new Blob(['\uFEFF' + rows.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${qrPack.orgSlug || 'kardly'}-nfc-listesi.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  /* -------------------- TAB: LEADS CRM POOL -------------------- */
  if (activeSection === 'leads') {
    const PIPELINE_STAGES = [
      { id: '', label: 'Tümü' },
      {
        id: 'new',
        label: 'Yeni',
        dotClass: 'bg-rose-500',
        badgeClass: 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-200',
        activePillClass: 'bg-rose-600 text-white border-rose-600 shadow-sm',
        cardClass: 'bg-gradient-to-br from-rose-50/90 via-card to-card dark:from-rose-950/35 dark:via-card-dark dark:to-card-dark border border-rose-200/90 dark:border-rose-500/35 border-l-4 border-l-rose-500',
        selectClass: 'bg-rose-50 text-rose-700 border-rose-300 dark:bg-rose-950/50 dark:text-rose-200 dark:border-rose-500/40',
      },
      {
        id: 'contacted',
        label: 'Arandı',
        dotClass: 'bg-sky-500',
        badgeClass: 'bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-200',
        activePillClass: 'bg-sky-600 text-white border-sky-600 shadow-sm',
        cardClass: 'bg-gradient-to-br from-sky-50/90 via-card to-card dark:from-sky-950/35 dark:via-card-dark dark:to-card-dark border border-sky-200/90 dark:border-sky-500/35 border-l-4 border-l-sky-500',
        selectClass: 'bg-sky-50 text-sky-700 border-sky-300 dark:bg-sky-950/50 dark:text-sky-200 dark:border-sky-500/40',
      },
      {
        id: 'quoted',
        label: 'Teklif Verildi',
        dotClass: 'bg-amber-500',
        badgeClass: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200',
        activePillClass: 'bg-amber-500 text-white border-amber-500 shadow-sm',
        cardClass: 'bg-gradient-to-br from-amber-50/90 via-card to-card dark:from-amber-950/35 dark:via-card-dark dark:to-card-dark border border-amber-200/90 dark:border-amber-500/35 border-l-4 border-l-amber-500',
        selectClass: 'bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-950/50 dark:text-amber-200 dark:border-amber-500/40',
      },
      {
        id: 'won',
        label: 'Kazanıldı',
        dotClass: 'bg-emerald-500',
        badgeClass: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-200',
        activePillClass: 'bg-emerald-600 text-white border-emerald-600 shadow-sm',
        cardClass: 'bg-gradient-to-br from-emerald-50/90 via-card to-card dark:from-emerald-950/35 dark:via-card-dark dark:to-card-dark border border-emerald-200/90 dark:border-emerald-500/35 border-l-4 border-l-emerald-500',
        selectClass: 'bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/50 dark:text-emerald-200 dark:border-emerald-500/40',
      },
      {
        id: 'archived',
        label: 'Arşiv',
        dotClass: 'bg-slate-400',
        badgeClass: 'bg-slate-200/80 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
        activePillClass: 'bg-slate-600 text-white border-slate-600 shadow-sm',
        cardClass: 'bg-slate-50/80 dark:bg-slate-900/40 border border-slate-200/80 dark:border-slate-700/60 border-l-4 border-l-slate-400 opacity-80 hover:opacity-100',
        selectClass: 'bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-600',
      },
    ];
    const getStageMeta = (st) => PIPELINE_STAGES.find((s) => s.id === st) || PIPELINE_STAGES[1];

    return (
      <div className="space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-extrabold text-text-primary dark:text-text-primary-dark">
              {isOwner ? 'Mini-CRM & Lead Takip Havuzu' : 'Leadlerim & Müşteri Takibi'}
            </h2>
            <p className="text-xs text-text-muted dark:text-text-muted-dark mt-0.5">
              {isOwner
                ? 'KVKK onaylı müşteri kayıtlarını satış aşamalarına göre takip edin, not ekleyin ve tek tıkla dönüş yapın.'
                : 'Kartvizitinizden gelen veya taradığınız KVKK onaylı müşteri kayıtlarını takip edin, not ekleyin ve tek tıkla dönüş yapın.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowScannerModal(true)}
              className="px-4 py-2 rounded-full bg-action text-white text-xs font-bold flex items-center gap-1.5 shadow-sm hover:opacity-90"
            >
              <Camera className="w-3.5 h-3.5" /> Kartvizit Tara / Çözümle
            </button>
            <a
              href="/api/admin/leads/export.csv"
              className="px-4 py-2 rounded-full bg-confirm dark:bg-confirm-dark text-confirm-text dark:text-confirm-text-dark text-xs font-bold flex items-center gap-1.5 shadow-sm hover:opacity-90"
            >
              <Download className="w-3.5 h-3.5" /> Excel / CSV İndir
            </a>
          </div>
        </div>
        <CardScannerLeadModal
          isOpen={showScannerModal}
          onClose={() => setShowScannerModal(false)}
          cardList={cardList}
          defaultSlug={defaultLeadSlug}
          onSaved={loadLeads}
          showAlert={showAlert}
          apiCall={apiCall}
        />

        {/* Mini-CRM Pipeline Stage Filter Pills */}
        <div className="flex flex-wrap items-center gap-2">
          {PIPELINE_STAGES.map((st) => {
            const active = leadStatusFilter === st.id;
            return (
              <button
                key={st.id || 'all'}
                type="button"
                onClick={() => setLeadStatusFilter(st.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold border inline-flex items-center gap-1.5 transition-all ${
                  active
                    ? (st.activePillClass || 'bg-action text-white border-action shadow-sm')
                    : 'bg-card dark:bg-card-dark border-border dark:border-border-dark text-text-secondary hover:border-action/50'
                }`}
              >
                {st.dotClass && (
                  <span className={`w-2 h-2 rounded-full ${active ? 'bg-white' : st.dotClass}`} />
                )}
                <span>{st.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={leadSearch}
              onChange={(e) => setLeadSearch(e.target.value)}
              placeholder="Müşteri adı, firma, satış notu veya temsilci ara..."
              className="w-full pl-10 pr-4 py-2.5 rounded-full bg-card dark:bg-card-dark border border-border dark:border-border-dark text-sm"
            />
          </div>
        </div>

        {leadsLoading ? (
          <div className="p-10 text-center text-sm text-text-muted">Yükleniyor...</div>
        ) : leads.length === 0 ? (
          <div className="p-10 rounded-3xl bg-card dark:bg-card-dark border border-border dark:border-border-dark text-center space-y-2">
            <Users className="w-8 h-8 mx-auto text-text-muted opacity-60" />
            <div className="font-bold text-sm text-text-primary dark:text-text-primary-dark">Henüz kaydedilen lead yok</div>
            <p className="text-xs text-text-muted dark:text-text-muted-dark max-w-md mx-auto">
              Ziyaretçiler kartvizitlerinizde "Bilgilerini Gönder" formunu doldurduğunda burada listelenir.
            </p>
          </div>
        ) : (
          <div className={compact ? 'grid grid-cols-1 gap-4' : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4'}>
            {leads.map((lead) => {
              const stageMeta = getStageMeta(lead.status);
              const isEditingNote = editingLeadId === lead.id;
              return (
              <div
                key={lead.id}
                className={`rounded-3xl p-5 shadow-sm transition-all flex flex-col justify-between gap-3.5 ${stageMeta.cardClass || 'bg-card dark:bg-card-dark ring-1 ring-black/[0.06] dark:ring-white/[0.08]'}`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h4 className="font-extrabold text-base text-text-primary dark:text-text-primary-dark truncate">
                        {lead.visitor_name}
                      </h4>
                      <div className="text-xs font-semibold text-action truncate">
                        {lead.visitor_company || 'Bireysel'} {lead.visitor_title ? `· ${lead.visitor_title}` : ''}
                      </div>
                    </div>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold shrink-0 ${stageMeta.badgeClass}`}>
                      {stageMeta.label}
                    </span>
                  </div>

                  {/* KVKK Audit Proof Pill */}
                  {lead.kvkk_accepted === 1 && (
                    <div
                      title={`Onay Zamanı: ${lead.kvkk_accepted_at || lead.created_at} • IP: ${lead.kvkk_ip || '-'}`}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold"
                    >
                      <ShieldCheck className="w-3 h-3" />
                      <span>
                        KVKK Onaylı
                        {lead.kvkk_accepted_at ? ` · ${new Date(lead.kvkk_accepted_at).toLocaleDateString('tr-TR')}` : ''}
                        {lead.kvkk_ip ? ` · ${lead.kvkk_ip}` : ''}
                      </span>
                    </div>
                  )}

                  <div className="text-xs space-y-1 text-text-secondary dark:text-text-secondary-dark pt-0.5">
                    {lead.visitor_phone && (
                      <div className="flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-action shrink-0" />
                        <a href={`tel:${lead.visitor_phone}`} className="hover:underline">{lead.visitor_phone}</a>
                      </div>
                    )}
                    {lead.visitor_email && (
                      <div className="flex items-center gap-1.5 truncate">
                        <Mail className="w-3.5 h-3.5 text-action shrink-0" />
                        <a href={`mailto:${lead.visitor_email}`} className="truncate hover:underline">{lead.visitor_email}</a>
                      </div>
                    )}
                    {lead.notes && (
                      <p className="p-2.5 rounded-xl bg-surface dark:bg-surface-dark text-[11px] text-text-muted dark:text-text-muted-dark mt-1.5">
                        <b>Ziyaretçi Notu:</b> {lead.notes}
                      </p>
                    )}
                    {(lead.sales_notes || lead.follow_up_at) && !isEditingNote && (
                      <div className="p-2.5 rounded-xl bg-action/5 border border-action/20 text-[11px] space-y-1">
                        {lead.sales_notes && (
                          <div className="text-text-primary dark:text-text-primary-dark">
                            <b>Satış Notu:</b> {lead.sales_notes}
                          </div>
                        )}
                        {lead.follow_up_at && (
                          <div className="inline-flex items-center gap-1 text-action font-bold">
                            <Calendar className="w-3 h-3" />
                            <span>Takip: {lead.follow_up_at}</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* 1-Click Follow-Up Buttons */}
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    {lead.visitor_phone && (
                      <button
                        type="button"
                        onClick={() => handleQuickFollowUp(lead, 'whatsapp')}
                        className="px-2.5 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold inline-flex items-center gap-1 transition-colors"
                      >
                        <MessageCircle className="w-3 h-3" /> WhatsApp Şablonu
                      </button>
                    )}
                    {lead.visitor_email && (
                      <button
                        type="button"
                        onClick={() => handleQuickFollowUp(lead, 'email')}
                        className="px-2.5 py-1.5 rounded-full bg-surface dark:bg-surface-dark border border-border dark:border-border-dark hover:border-action text-text-primary dark:text-text-primary-dark text-[11px] font-bold inline-flex items-center gap-1"
                      >
                        <Mail className="w-3 h-3 text-action" /> E-Posta Dönüş
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        if (isEditingNote) {
                          setEditingLeadId(null);
                        } else {
                          setEditingLeadId(lead.id);
                          setLeadNoteDraft({
                            sales_notes: lead.sales_notes || '',
                            follow_up_at: lead.follow_up_at || '',
                          });
                        }
                      }}
                      className="px-2.5 py-1.5 rounded-full bg-surface dark:bg-surface-dark border border-border dark:border-border-dark hover:border-action text-text-secondary text-[11px] font-bold inline-flex items-center gap-1"
                    >
                      <Edit3 className="w-3 h-3" /> {isEditingNote ? 'Kapat' : 'Not / Takip'}
                    </button>
                  </div>

                  {/* Inline Sales Note & Follow-Up Editor */}
                  {isEditingNote && (
                    <div className="p-3 rounded-2xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark space-y-2">
                      <textarea
                        rows={2}
                        value={leadNoteDraft.sales_notes}
                        onChange={(e) => setLeadNoteDraft((d) => ({ ...d, sales_notes: e.target.value }))}
                        placeholder="Görüşme notu, teklif tutarı, sonraki adım..."
                        className="w-full px-3 py-2 rounded-xl bg-card dark:bg-card-dark border border-border dark:border-border-dark text-xs"
                      />
                      <div className="flex items-center gap-2">
                        <input
                          type="date"
                          value={leadNoteDraft.follow_up_at}
                          onChange={(e) => setLeadNoteDraft((d) => ({ ...d, follow_up_at: e.target.value }))}
                          className="flex-1 px-2.5 py-1.5 rounded-xl bg-card dark:bg-card-dark border border-border dark:border-border-dark text-xs"
                        />
                        <button
                          type="button"
                          disabled={savingLeadNote}
                          onClick={() => handleSaveLeadNote(lead.id)}
                          className="px-3.5 py-1.5 rounded-xl bg-action text-white text-xs font-extrabold inline-flex items-center gap-1"
                        >
                          <Save className="w-3 h-3" /> {savingLeadNote ? '...' : 'Kaydet'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-border-subtle dark:border-border-dark flex items-center justify-between gap-2 text-[11px]">
                  <span className="text-text-muted dark:text-text-muted-dark truncate">
                    Kart: <b>{lead.card_owner_name || lead.card_slug}</b>
                  </span>
                  <div className="flex items-center gap-1.5">
                    <select
                      value={lead.status}
                      onChange={(e) => handleLeadStatus(lead.id, e.target.value)}
                      className={`px-2.5 py-1 rounded-full border text-[11px] font-bold transition-colors ${stageMeta.selectClass || 'bg-surface dark:bg-surface-dark border-border dark:border-border-dark'}`}
                    >
                      <option value="new" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">Yeni</option>
                      <option value="contacted" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">Arandı / Görüşüldü</option>
                      <option value="quoted" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">Teklif Verildi</option>
                      <option value="won" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">Kazanıldı</option>
                      <option value="archived" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">Arşiv</option>
                    </select>
                    {isOwner && (
                      <button
                        type="button"
                        onClick={() => handleDeleteLead(lead.id)}
                        className="p-1.5 rounded-full text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/20"
                        title="Sil"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  /* -------------------- TAB: ANALYTICS -------------------- */
  if (activeSection === 'analytics') {
    const totals = analytics?.totals || {};
    const maxViews = Math.max(1, ...(analytics?.daily || []).map((d) => (d.views || 0) + (d.actions || 0)));

    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-extrabold text-text-primary dark:text-text-primary-dark">
              {isOwner ? 'Kurumsal Kartvizit Analitiği' : 'Kartvizit İstatistiklerim'}
            </h2>
            <p className="text-xs text-text-muted dark:text-text-muted-dark mt-0.5">
              KVKK dostu anonim görüntülenme, rehbere kaydetme ve saha etkileşim istatistikleri.
            </p>
          </div>
          <button
            type="button"
            onClick={loadAnalytics}
            className="px-3.5 py-2 rounded-full bg-card dark:bg-card-dark border border-border dark:border-border-dark text-xs font-bold flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${analyticsLoading ? 'animate-spin' : ''}`} /> Yenile
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { label: 'Görüntülenme', value: totals.view || 0, color: 'text-action' },
            { label: 'Rehbere Kayıt (.vcf)', value: totals.vcard || 0, color: 'text-emerald-600' },
            { label: 'QR Tarama', value: totals.qr_scan || 0, color: 'text-indigo-600' },
            { label: 'WhatsApp / Arama', value: (totals.whatsapp || 0) + (totals.call || 0) + (totals.email || 0), color: 'text-amber-600' },
            { label: 'Randevu / PDF / Yorum', value: (totals.booking_click || 0) + (totals.pdf_click || 0) + (totals.video_click || 0) + (totals.review_click || 0), color: 'text-purple-600' },
            { label: 'Toplanan Lead', value: analytics?.totalLeads || 0, color: 'text-rose-600' },
          ].map((stat) => (
            <div key={stat.label} className="p-4 rounded-2xl bg-card dark:bg-card-dark ring-1 ring-black/[0.06] dark:ring-white/[0.08] shadow-sm">
              <div className="text-xs font-semibold text-text-muted dark:text-text-muted-dark">{stat.label}</div>
              <div className={`text-2xl font-extrabold mt-1 ${stat.color}`}>{stat.value}</div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* 14-day chart */}
          <div className="lg:col-span-7 rounded-3xl p-6 bg-card dark:bg-card-dark ring-1 ring-black/[0.06] dark:ring-white/[0.08]">
            <h3 className="font-extrabold text-sm text-text-primary dark:text-text-primary-dark mb-4">
              Son 14 Günlük Etkileşim
            </h3>
            {(!analytics?.daily || analytics.daily.length === 0) ? (
              <div className="h-40 flex items-center justify-center text-xs text-text-muted">
                Henüz ziyaret verisi birikmedi. Kartvizitleriniz açıldıkça grafik dolacaktır.
              </div>
            ) : (
              <div className="h-44 flex items-end gap-2 pt-4">
                {analytics.daily.map((d) => {
                  const total = (d.views || 0) + (d.actions || 0);
                  const pct = Math.max(8, Math.round((total / maxViews) * 100));
                  return (
                    <div key={d.day} className="flex-1 flex flex-col items-center gap-1.5">
                      <span className="text-[10px] font-bold text-text-muted">{total}</span>
                      <div className="w-full bg-surface dark:bg-surface-dark rounded-t-lg h-28 flex items-end overflow-hidden">
                        <div
                          className="w-full rounded-t-lg bg-action transition-all"
                          style={{ height: `${pct}%` }}
                          title={`${d.day}: ${d.views} görüntülenme, ${d.actions} aksiyon`}
                        />
                      </div>
                      <span className="text-[9px] text-text-muted truncate w-full text-center">
                        {d.day.slice(5)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Top cards / sales rep leaderboard */}
          <div className="lg:col-span-5 rounded-3xl p-6 bg-card dark:bg-card-dark ring-1 ring-black/[0.06] dark:ring-white/[0.08]">
            <div className="flex items-center justify-between gap-2 mb-4">
              <h3 className="font-extrabold text-sm text-text-primary dark:text-text-primary-dark">
                Ekip &amp; Satışçı Performans Sıralaması
              </h3>
              <span className="text-[11px] font-semibold text-text-muted">En aktif kartlar</span>
            </div>
            {(!analytics?.topCards || analytics.topCards.length === 0) ? (
              <div className="text-xs text-text-muted py-8 text-center">Kayıtlı kart etkileşimi henüz yok.</div>
            ) : (
              <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
                {analytics.topCards.slice(0, 10).map((c, idx) => {
                  const rankColors = idx === 0
                    ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30'
                    : idx === 1
                    ? 'bg-slate-400/15 text-slate-600 dark:text-slate-300 border-slate-400/30'
                    : idx === 2
                    ? 'bg-orange-500/15 text-orange-600 dark:text-orange-400 border-orange-500/30'
                    : 'bg-surface dark:bg-surface-dark text-text-muted border-border dark:border-border-dark';
                  return (
                    <div key={c.card_slug} className="p-3 rounded-2xl bg-surface/70 dark:bg-surface-dark/50 ring-1 ring-black/[0.04] dark:ring-white/[0.06] text-xs space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className={`w-6 h-6 rounded-lg border text-[11px] font-extrabold flex items-center justify-center shrink-0 ${rankColors}`}>
                            {idx + 1}
                          </span>
                          <div className="min-w-0">
                            <div className="font-bold text-text-primary dark:text-text-primary-dark truncate">
                              {c.name || `/${c.card_slug}`}
                            </div>
                            <div className="text-[11px] text-text-muted truncate flex items-center gap-1.5">
                              <span>/{c.card_slug}</span>
                              {c.title && <span>· {c.title}</span>}
                            </div>
                          </div>
                        </div>
                        {c.branchName && (
                          <span className="px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 text-[10px] font-bold shrink-0">
                            {c.branchName}
                          </span>
                        )}
                      </div>
                      <div className="grid grid-cols-4 gap-1.5 pt-1 border-t border-black/[0.05] dark:border-white/[0.06] text-[11px] font-semibold">
                        <div className="text-text-muted"><span className="font-extrabold text-text-primary dark:text-text-primary-dark">{c.views || 0}</span> gör.</div>
                        <div className="text-emerald-600 dark:text-emerald-400"><span className="font-extrabold">{c.vcards || 0}</span> .vcf</div>
                        <div className="text-sky-600 dark:text-sky-400"><span className="font-extrabold">{c.clicks || 0}</span> tık</div>
                        <div className="text-action text-right"><span className="font-extrabold">{c.leads || 0}</span> lead</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Branch Performance Comparison (Owners) */}
          {Array.isArray(analytics?.branchLeaderboard) && analytics.branchLeaderboard.length > 0 && (
            <div className="lg:col-span-12 rounded-3xl p-6 bg-card dark:bg-card-dark ring-1 ring-black/[0.06] dark:ring-white/[0.08]">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div>
                  <h3 className="font-extrabold text-sm text-text-primary dark:text-text-primary-dark flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-action" />
                    <span>Şube Performans Sıralaması</span>
                  </h3>
                  <p className="text-[11px] text-text-muted mt-0.5">
                    Şubelerin toplam kartvizit görüntülenmesi, rehber (.vcf) kaydı ve toplanan lead performansı
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {(() => {
                  const maxBranchScore = Math.max(1, ...analytics.branchLeaderboard.map((b) => (b.views || 0) + (b.leads || 0) * 5));
                  return analytics.branchLeaderboard.map((b, idx) => {
                    const score = (b.views || 0) + (b.leads || 0) * 5;
                    const barPct = Math.max(6, Math.round((score / maxBranchScore) * 100));
                    return (
                      <div key={b.branchId || b.branchName} className="p-4 rounded-2xl bg-surface/70 dark:bg-surface-dark/50 ring-1 ring-black/[0.05] dark:ring-white/[0.06] space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="w-6 h-6 rounded-lg bg-action/10 text-action text-xs font-extrabold flex items-center justify-center shrink-0">
                              #{idx + 1}
                            </span>
                            <span className="font-extrabold text-sm text-text-primary dark:text-text-primary-dark truncate">
                              {b.branchName}
                            </span>
                          </div>
                          <span className="text-[11px] font-bold text-text-muted shrink-0">
                            {b.cardCount || 0} kart
                          </span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-black/[0.06] dark:bg-white/[0.08] overflow-hidden">
                          <div className="h-full rounded-full bg-action transition-all" style={{ width: `${barPct}%` }} />
                        </div>
                        <div className="grid grid-cols-4 gap-1 text-[11px] font-semibold">
                          <div><span className="font-extrabold text-text-primary dark:text-text-primary-dark">{b.views || 0}</span> gör.</div>
                          <div className="text-emerald-600 dark:text-emerald-400"><span className="font-extrabold">{b.vcards || 0}</span> .vcf</div>
                          <div className="text-sky-600 dark:text-sky-400"><span className="font-extrabold">{b.clicks || 0}</span> tık</div>
                          <div className="text-action text-right"><span className="font-extrabold">{b.leads || 0}</span> lead</div>
                        </div>
                      </div>
                    );
                  });
                })()}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  /* -------------------- TAB: BRANCH PROFILES -------------------- */
  if (activeSection === 'branches' && isOwner) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form onSubmit={handleSaveBranch} className="lg:col-span-5 rounded-3xl p-6 bg-card dark:bg-card-dark ring-1 ring-black/[0.06] dark:ring-white/[0.08] space-y-4">
          <h3 className="font-extrabold text-base text-text-primary dark:text-text-primary-dark">
            {branchForm.id ? 'Şubeyi Düzenle' : 'Yeni Şube / Departman Profili'}
          </h3>
          <p className="text-xs text-text-muted dark:text-text-muted-dark">
            Şubeye tanımladığınız adres, harita ve mağaza linkleri bu şubeye bağlanan tüm çalışan kartlarına otomatik eklenir.
          </p>

          <input
            type="text"
            required
            value={branchForm.name}
            onChange={(e) => setBranchForm((p) => ({ ...p, name: e.target.value }))}
            placeholder="Şube / Departman Adı (Örn. Ankara Çankaya Şubesi)"
            className="w-full px-3.5 py-2.5 rounded-xl bg-input-bg dark:bg-input-bg-dark border border-border dark:border-border-dark text-sm"
          />
          <textarea
            rows={2}
            value={branchForm.address}
            onChange={(e) => setBranchForm((p) => ({ ...p, address: e.target.value }))}
            placeholder="Açık Şube Adresi"
            className="w-full px-3.5 py-2 rounded-xl bg-input-bg dark:bg-input-bg-dark border border-border dark:border-border-dark text-sm"
          />
          <input
            type="url"
            value={branchForm.googleMapsUrl}
            onChange={(e) => setBranchForm((p) => ({ ...p, googleMapsUrl: e.target.value }))}
            placeholder="Google Maps Linki (https://maps.google.com/...)"
            className="w-full px-3.5 py-2.5 rounded-xl bg-input-bg dark:bg-input-bg-dark border border-border dark:border-border-dark text-sm"
          />
          <input
            type="text"
            value={branchForm.phone}
            onChange={(e) => setBranchForm((p) => ({ ...p, phone: e.target.value }))}
            placeholder="Şube Sabit / WhatsApp Telefonu"
            className="w-full px-3.5 py-2.5 rounded-xl bg-input-bg dark:bg-input-bg-dark border border-border dark:border-border-dark text-sm"
          />

          <div className="space-y-2 pt-1">
            <div className="text-xs font-bold text-text-secondary dark:text-text-secondary-dark">
              Şube Mağaza / Pazaryeri Linkleri (Opsiyonel)
            </div>
            {LOCAL_PLATFORMS.slice(0, 3).map((pf) => (
              <input
                key={pf.key}
                type="url"
                value={branchForm.localPlatforms?.[pf.key] || ''}
                onChange={(e) =>
                  setBranchForm((p) => ({
                    ...p,
                    localPlatforms: { ...p.localPlatforms, [pf.key]: e.target.value },
                  }))
                }
                placeholder={`${pf.name} mağaza linki`}
                className="w-full px-3 py-2 rounded-xl bg-input-bg dark:bg-input-bg-dark border border-border dark:border-border-dark text-xs"
              />
            ))}
          </div>

          <div className="flex gap-2">
            {branchForm.id && (
              <button
                type="button"
                onClick={() => setBranchForm({ id: null, name: '', address: '', googleMapsUrl: '', phone: '', localPlatforms: {} })}
                className="px-4 py-2.5 rounded-full bg-surface dark:bg-surface-dark text-xs font-bold"
              >
                İptal
              </button>
            )}
            <button
              type="submit"
              disabled={savingBranch}
              className="flex-1 py-2.5 rounded-full bg-action text-white font-bold text-sm hover:opacity-90"
            >
              {savingBranch ? 'Kaydediliyor...' : branchForm.id ? 'Şubeyi Güncelle' : 'Şube Ekle'}
            </button>
          </div>
        </form>

        <div className="lg:col-span-7 space-y-3">
          {branchesLoading ? (
            <div className="p-8 text-center text-sm text-text-muted">Yükleniyor...</div>
          ) : branches.length === 0 ? (
            <div className="p-10 rounded-3xl bg-card dark:bg-card-dark border border-border dark:border-border-dark text-center space-y-2">
              <MapPin className="w-8 h-8 mx-auto text-text-muted opacity-60" />
              <div className="font-bold text-sm">Henüz şube profili oluşturulmadı</div>
              <p className="text-xs text-text-muted">Soldaki formdan ilk şube veya departman profilinizi oluşturabilirsiniz.</p>
            </div>
          ) : (
            branches.map((b) => (
              <div key={b.id} className="p-5 rounded-3xl bg-card dark:bg-card-dark ring-1 ring-black/[0.06] dark:ring-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-base text-text-primary dark:text-text-primary-dark">{b.name}</span>
                    <span className="px-2 py-0.5 rounded-full bg-surface dark:bg-surface-dark text-[10px] font-mono text-text-muted">
                      #{b.id}
                    </span>
                  </div>
                  {b.address && <div className="text-xs text-text-muted dark:text-text-muted-dark">{b.address}</div>}
                  {b.phone && <div className="text-xs font-semibold text-action">{b.phone}</div>}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setBranchForm(b)}
                    className="px-3.5 py-2 rounded-full bg-surface dark:bg-surface-dark text-xs font-bold flex items-center gap-1"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Düzenle
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteBranch(b.id)}
                    className="p-2 rounded-full text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/20"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  /* -------------------- TAB: BULK CSV IMPORT & NFC/QR PACK -------------------- */
  if (activeSection === 'bulk' && isOwner) {
    const parsedPreview = parseCsvRows(csvText);
    return (
      <div className="space-y-8">
        {/* Bulk CSV Import */}
        <div className="rounded-3xl p-6 bg-card dark:bg-card-dark ring-1 ring-black/[0.06] dark:ring-white/[0.08] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-extrabold text-text-primary dark:text-text-primary-dark flex items-center gap-2">
                <FileSpreadsheet className="w-5 h-5 text-action" />
                Excel / CSV ile Toplu Çalışan Kartı Oluşturma
              </h3>
              <p className="text-xs text-text-muted dark:text-text-muted-dark mt-0.5">
                Onlarca çalışanı tek seferde yükleyin; kurum şablonunuz, renkleriniz ve QR kısa kodları otomatik üretilir.
              </p>
            </div>
            <button
              type="button"
              onClick={downloadSampleCsv}
              className="px-4 py-2 rounded-full bg-surface dark:bg-surface-dark border border-border dark:border-border-dark text-xs font-bold flex items-center gap-1.5 self-start"
            >
              <Download className="w-3.5 h-3.5" /> Örnek CSV İndir
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <label className="flex items-center justify-center gap-2 px-4 py-3 rounded-2xl border-2 border-dashed border-border dark:border-border-dark hover:border-action cursor-pointer text-xs font-bold">
              <Upload className="w-4 h-4 text-action" />
              <span>CSV Dosyası Seç (.csv)</span>
              <input type="file" accept=".csv,text/csv" onChange={handleCsvFileUpload} className="hidden" />
            </label>

            <select
              value={bulkBranchId}
              onChange={(e) => setBulkBranchId(e.target.value)}
              className="px-4 py-3 rounded-2xl bg-input-bg dark:bg-input-bg-dark border border-border dark:border-border-dark text-xs font-bold"
            >
              <option value="">Varsayılan Şube Ataması Yok (Opsiyonel)</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>Tümünü "{b.name}" Şubesine Bağla</option>
              ))}
            </select>
          </div>

          <textarea
            rows={5}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            placeholder={'Ad;Soyad;Unvan;Eposta;Telefon;Konum\nAhmet;Yılmaz;Bölge Satış Müdürü;ahmet@firma.com;+905321112233;İstanbul'}
            className="w-full p-3.5 rounded-2xl bg-input-bg dark:bg-input-bg-dark border border-border dark:border-border-dark font-mono text-xs"
          />

          <label className="flex items-center gap-2.5 p-3 rounded-2xl bg-surface/60 dark:bg-surface-dark/50 border border-border-subtle dark:border-border-dark cursor-pointer text-xs font-bold text-text-primary dark:text-text-primary-dark">
            <input
              type="checkbox"
              checked={sendInvites}
              onChange={(e) => setSendInvites(e.target.checked)}
              className="w-4 h-4 accent-[#F43F7A]"
            />
            <span>E-posta adresi olan çalışanlar için otomatik hesap daveti & şifre belirleme linki oluştur</span>
          </label>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-semibold text-text-muted">
              Algılanan çalışan satırı: <b className="text-text-primary dark:text-text-primary-dark">{parsedPreview.length}</b>
            </span>
            <button
              type="button"
              disabled={bulkImporting || parsedPreview.length === 0}
              onClick={handleBulkImportSubmit}
              className="px-6 py-2.5 rounded-full bg-action text-white font-bold text-sm hover:opacity-90 disabled:opacity-50"
            >
              {bulkImporting ? 'Oluşturuluyor...' : `${parsedPreview.length} Kartviziti Toplu Oluştur`}
            </button>
          </div>

          {bulkResult && (
            <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300 text-xs space-y-2">
              <div className="font-bold">
                {bulkResult.createdCount} yeni kartvizit oluşturuldu ({bulkResult.skippedCount} satır atlandı).
              </div>
              {bulkResult.invitationsCreated?.length > 0 && (
                <div className="pt-2 border-t border-emerald-200 dark:border-emerald-800 space-y-1">
                  <div className="font-bold">Oluşturulan Davet Linkleri ({bulkResult.invitationsCreated.length}):</div>
                  {bulkResult.invitationsCreated.map((inv) => (
                    <div key={inv.email} className="font-mono text-[11px] break-all">
                      {inv.email}: {inv.invitationUrl}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Bulk NFC / QR Print Pack */}
        <div className="rounded-3xl p-6 bg-card dark:bg-card-dark ring-1 ring-black/[0.06] dark:ring-white/[0.08] space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-extrabold text-text-primary dark:text-text-primary-dark flex items-center gap-2">
                <QrCode className="w-5 h-5 text-action" />
                Toplu QR & NFC Baskı Paketi
              </h3>
              <p className="text-xs text-text-muted dark:text-text-muted-dark mt-0.5">
                Aktif tüm çalışanlarınız için yüksek çözünürlüklü baskı QR sheet’i veya NFC kart yazım CSV listesi alın.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={downloadNfcCsv}
                disabled={!qrPack?.items?.length}
                className="px-4 py-2 rounded-full bg-surface dark:bg-surface-dark border border-border dark:border-border-dark text-xs font-bold flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" /> NFC CSV İndir
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 rounded-full bg-action text-white text-xs font-bold flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" /> Baskı Al / PDF
              </button>
            </div>
          </div>

          {qrLoading ? (
            <div className="p-8 text-center text-sm text-text-muted">QR paketi hazırlanıyor...</div>
          ) : !qrPack?.items?.length ? (
            <div className="p-8 text-center text-xs text-text-muted">Aktif çalışan kartviziti bulunamadı.</div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 print:grid-cols-3">
              {qrPack.items.map((item) => (
                <div
                  key={item.slug}
                  className="p-4 rounded-2xl bg-surface/60 dark:bg-surface-dark/50 border border-border-subtle dark:border-border-dark flex items-center gap-3.5"
                >
                  <img src={item.qrDataUrl} alt={item.name} className="w-20 h-20 rounded-xl bg-white p-1 shrink-0" />
                  <div className="min-w-0">
                    <div className="font-extrabold text-sm text-text-primary dark:text-text-primary-dark truncate">{item.name}</div>
                    <div className="text-xs text-text-muted truncate">{item.title || '—'}</div>
                    <div className="font-mono text-[10px] text-action truncate mt-1">{item.shortUrl}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Corporate Data Backup & Archive */}
        <OrgBackupCard apiCall={apiCall} showAlert={showAlert} />
      </div>
    );
  }

  return null;
}

/**
 * Downloads a protected backup file (JSON or CSV) via authenticated API call,
 * preserving server-suggested filename and reporting status via showAlert.
 */
export async function downloadAuthorizedBackup({
  endpoint,
  fallbackFilename,
  apiCall,
  showAlert,
  successMessage,
  errorMessage,
}) {
  try {
    const fetcher = typeof apiCall === 'function'
      ? apiCall
      : (url, opts) => fetch(url, { credentials: 'include', ...opts });
    const res = await fetcher(endpoint);
    if (!res.ok) {
      let msg = errorMessage || 'Yedek indirilemedi.';
      try {
        const errData = await res.json();
        if (errData?.error) msg = errData.error;
      } catch {
        // non-JSON error body
      }
      if (typeof showAlert === 'function') showAlert(msg, 'error');
      return false;
    }

    const disposition = res.headers?.get?.('content-disposition') || '';
    const match = disposition.match(/filename\*?=(?:UTF-8'')?["']?([^"';]+)["']?/i);
    const filename = match?.[1] ? decodeURIComponent(match[1]) : fallbackFilename;

    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);

    if (typeof showAlert === 'function' && successMessage) {
      showAlert(successMessage, 'success');
    }
    return true;
  } catch (err) {
    console.error('Backup download failed:', err);
    if (typeof showAlert === 'function') {
      showAlert(errorMessage || 'Yedek indirilemedi.', 'error');
    }
    return false;
  }
}

/**
 * Reusable corporate backup card rendered in both Kurum & Tema settings
 * and AdminEnterpriseHub's Toplu CSV & QR view.
 */
export function OrgBackupCard({ apiCall, showAlert }) {
  const { lang } = useLang();
  const tBackup = TRANSLATIONS[lang]?.backup || TRANSLATIONS.tr.backup;
  const [busyKey, setBusyKey] = useState(null);

  const items = [
    {
      key: 'json',
      endpoint: '/api/admin/backup/export',
      fallbackFilename: `kardly-kurum-yedek-${new Date().toISOString().slice(0, 10)}.json`,
      title: tBackup.fullJsonBtn,
      desc: tBackup.fullJsonDesc,
      icon: ShieldCheck,
      accent: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400',
    },
    {
      key: 'cards',
      endpoint: '/api/admin/backup/cards.csv',
      fallbackFilename: `kardly-kartvizitler-${new Date().toISOString().slice(0, 10)}.csv`,
      title: tBackup.cardsCsvBtn,
      desc: tBackup.cardsCsvDesc,
      icon: FileSpreadsheet,
      accent: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
    },
    {
      key: 'leads',
      endpoint: '/api/admin/leads/export.csv',
      fallbackFilename: `kardly-leads-${new Date().toISOString().slice(0, 10)}.csv`,
      title: tBackup.leadsCsvBtn,
      desc: tBackup.leadsCsvDesc,
      icon: Download,
      accent: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
    },
  ];

  const handleDownload = async (item) => {
    if (busyKey) return;
    setBusyKey(item.key);
    try {
      await downloadAuthorizedBackup({
        endpoint: item.endpoint,
        fallbackFilename: item.fallbackFilename,
        apiCall,
        showAlert,
        successMessage: tBackup.successMsg,
        errorMessage: tBackup.errorMsg,
      });
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <section className="rounded-3xl p-6 bg-card dark:bg-card-dark ring-1 ring-black/[0.06] dark:ring-white/[0.08] space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="text-lg font-extrabold text-text-primary dark:text-text-primary-dark flex items-center gap-2">
            <Download className="w-5 h-5 text-action" />
            {tBackup.orgTitle}
          </h3>
          <p className="text-xs text-text-muted dark:text-text-muted-dark mt-0.5">
            {tBackup.orgSubtitle}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {items.map((item) => {
          const Icon = item.icon;
          const isBusy = busyKey === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => handleDownload(item)}
              disabled={Boolean(busyKey)}
              className="text-left p-4 rounded-2xl bg-surface/60 dark:bg-surface-dark/50 hover:bg-surface dark:hover:bg-surface-dark border border-border-subtle dark:border-border-dark transition-all flex flex-col justify-between gap-3 disabled:opacity-60 group"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className={`w-9 h-9 rounded-xl flex items-center justify-center ${item.accent}`}>
                    {isBusy ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Icon className="w-4 h-4" />}
                  </span>
                  <Download className="w-4 h-4 text-text-muted group-hover:text-action transition-colors" />
                </div>
                <div className="font-bold text-sm text-text-primary dark:text-text-primary-dark">
                  {isBusy ? tBackup.downloading : item.title}
                </div>
                <p className="text-xs text-text-muted dark:text-text-muted-dark leading-relaxed">
                  {item.desc}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}

/* ==========================================================================
   5. PUBLIC CORPORATE TEAM DIRECTORY (/{orgSlug}/ekip)
   ========================================================================== */
export function TeamDirectoryView({ orgSlug, onNavigate, isCustomDomain = false }) {
  const { lang, setLang } = useLang();
  const tPub = TRANSLATIONS[lang]?.publicCard || TRANSLATIONS.tr.publicCard;
  const [directory, setDirectory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [search, setSearch] = useState('');
  const [projectQuery, setProjectQuery] = useState('');
  const [branchFilter, setBranchFilter] = useState('all');
  const [aboutExpanded, setAboutExpanded] = useState(false);
  const [selectedService, setSelectedService] = useState(null);
  const [showLeadModal, setShowLeadModal] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setErrorMsg('');
    fetch(`/api/org/${encodeURIComponent(orgSlug)}/directory`)
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Kurum sayfasına erişilemiyor.');
        if (!cancelled) {
          setDirectory(json);
          document.title = `${json.orgName} — Kurumsal Vitrin & Ekip`;
        }
      })
      .catch((err) => {
        if (!cancelled) setErrorMsg(err.message || 'Kurum sayfası kapalı veya bulunamadı.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [orgSlug]);

  useEffect(() => {
    if (!showQrModal || typeof window === 'undefined') return;
    let cancelled = false;
    import('qrcode').then((QRCode) => {
      QRCode.toDataURL(window.location.href, { width: 260, margin: 2 }).then((url) => {
        if (!cancelled) setQrDataUrl(url);
      }).catch(() => {});
    }).catch(() => {});
    return () => { cancelled = true; };
  }, [showQrModal]);

  if (loading) {
    return (
      <div className="min-h-screen bg-main dark:bg-main-dark flex items-center justify-center p-6 text-sm text-text-muted">
        Kurum sayfası yükleniyor...
      </div>
    );
  }

  if (errorMsg || !directory) {
    return (
      <div className="min-h-screen bg-main dark:bg-main-dark flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-3xl bg-card dark:bg-card-dark border border-border dark:border-border-dark p-8 text-center space-y-4">
          <Building2 className="w-10 h-10 mx-auto text-action" />
          <h1 className="text-xl font-extrabold text-text-primary dark:text-text-primary-dark">Kurumsal Sayfa</h1>
          <p className="text-sm text-text-muted dark:text-text-muted-dark">{errorMsg}</p>
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="px-5 py-2.5 rounded-full bg-action text-white text-xs font-bold"
          >
            Anasayfaya Dön
          </button>
        </div>
      </div>
    );
  }

  const mini = directory.miniSite || {};
  const primaryGrad = directory.primaryGradient || 'linear-gradient(135deg, #F43F7A, #7C3AED)';
  const primaryAccent = directory.primaryAccent || '#F43F7A';
  const cleanWa = String(mini.whatsapp || '').replace(/\D/g, '');
  const waHref = cleanWa ? `https://wa.me/${cleanWa}?text=${encodeURIComponent(`Merhaba ${directory.orgName}, kurumsal sayfanız üzerinden yazıyorum.`)}` : '';

  const q = search.trim().toLowerCase();
  const filteredMembers = (directory.members || []).filter((m) => {
    if (branchFilter !== 'all' && String(m.branchId || '') !== String(branchFilter)) return false;
    if (!q) return true;
    return `${m.name} ${m.title} ${m.location}`.toLowerCase().includes(q);
  });

  const socialTiles = Object.entries(mini.socials || {})
    .filter(([, url]) => Boolean(url))
    .map(([key, url]) => {
      const labels = { instagram: 'Instagram', linkedin: 'LinkedIn', youtube: 'YouTube', facebook: 'Facebook', x: 'X' };
      const grads = {
        instagram: 'from-pink-500 via-rose-500 to-amber-500',
        linkedin: 'from-sky-500 to-blue-700',
        youtube: 'from-red-500 to-rose-700',
        facebook: 'from-blue-500 to-indigo-700',
        x: 'from-zinc-800 to-black',
      };
      return {
        key,
        label: labels[key] || key,
        grad: grads[key] || 'from-violet-600 to-indigo-600',
        svgPath: SOCIAL_SVG_PATHS[key] || null,
        url,
      };
    });

  const ABOUT_CHAR_LIMIT = 140;
  const rawAbout = String(mini.about || '').trim();
  const needsAboutToggle = rawAbout.length > ABOUT_CHAR_LIMIT;
  const displayedAbout = needsAboutToggle && !aboutExpanded
    ? `${rawAbout.slice(0, ABOUT_CHAR_LIMIT).replace(/\s+\S*$/, '')}...`
    : rawAbout;

  const statPills = [
    {
      label: `${directory.members.length} ${tPub.teamRepsCount}`,
      isAction: false,
      onClick: () => document.getElementById('mini-team')?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
    },
    ...(directory.branches?.length > 0
      ? [{ label: `${directory.branches.length} ${tPub.branchesCount}`, isAction: false }]
      : []),
    ...((mini.highlights || []).map((hl) => ({
      label: `${hl.value || ''} ${hl.label || ''}`.trim(),
      isAction: true,
    }))),
  ];

  const quickActions = [
    { id: 'quote', label: tPub.quickQuote, grad: 'from-violet-600 to-fuchsia-600', icon: Sparkles, onClick: () => setShowLeadModal(true) },
    ...(waHref ? [{ id: 'wa', label: tPub.whatsapp, grad: 'from-emerald-500 to-teal-600', icon: MessageCircle, href: waHref, external: true }] : []),
    ...(mini.phone ? [{ id: 'phone', label: tPub.callHq, grad: 'from-blue-500 to-indigo-600', icon: Phone, href: `tel:${mini.phone}` }] : []),
    ...(mini.email ? [{ id: 'email', label: tPub.email, grad: 'from-rose-500 to-pink-600', icon: Mail, href: `mailto:${mini.email}` }] : []),
    ...((mini.catalogUrl || mini.website) ? [{
      id: 'web',
      label: mini.catalogUrl ? tPub.catalogLabel : tPub.websiteLabel,
      grad: 'from-amber-500 to-orange-600',
      icon: mini.catalogUrl ? FileText : Globe,
      href: mini.catalogUrl || mini.website,
      external: true,
    }] : []),
    ...(mini.bookingUrl
      ? [{ id: 'booking', label: tPub.bookingLabel, grad: 'from-cyan-500 to-sky-600', icon: Calendar, href: mini.bookingUrl, external: true }]
      : [{ id: 'qr', label: tPub.qrShare, grad: 'from-slate-700 to-slate-900', icon: Share2, onClick: () => setShowQrModal(true) }]),
  ];

  const QUICK_GRID_CLASS = {
    1: 'grid-cols-1 sm:grid-cols-1',
    2: 'grid-cols-2 sm:grid-cols-2',
    3: 'grid-cols-3 sm:grid-cols-3',
    4: 'grid-cols-2 sm:grid-cols-4',
    5: 'grid-cols-6 sm:grid-cols-5',
    6: 'grid-cols-3 sm:grid-cols-6',
  }[quickActions.length] || 'grid-cols-3 sm:grid-cols-6';

  const dockItems = [
    { id: 'quote', label: tPub.quickQuote, icon: Sparkles, primary: true, onClick: () => setShowLeadModal(true) },
    ...(waHref
      ? [{ id: 'wa', label: tPub.whatsapp, icon: MessageCircle, href: waHref, external: true }]
      : mini.phone
        ? [{ id: 'call', label: tPub.call, icon: Phone, href: `tel:${mini.phone}` }]
        : []),
    {
      id: 'team',
      label: tPub.navTeam,
      icon: Users,
      onClick: () => document.getElementById('mini-team')?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
    },
    { id: 'qr', label: tPub.orgQrBtn, icon: QrCode, onClick: () => setShowQrModal(true) },
  ];

  const DOCK_GRID_CLASS = {
    2: 'grid-cols-2',
    3: 'grid-cols-3',
    4: 'grid-cols-4',
  }[dockItems.length] || 'grid-cols-3';

  const getMemberHref = (m) => (
    isCustomDomain
      ? `/${m.slug}`
      : (m.shortCode ? `/${m.shortCode}` : `/${directory.orgSlug}/${m.slug}`)
  );

  const mLinks = (directory.mandatoryLinks || []).filter((l) => l && l.url);
  const pq = projectQuery.trim().toLowerCase();
  const filteredLinks = mLinks.filter((l) => !pq || `${l.title || ''} ${l.url}`.toLowerCase().includes(pq));
  const svcList = Array.isArray(mini.services) ? mini.services : [];
  const heroSummary = rawAbout
    ? (rawAbout.length > 125 ? `${rawAbout.slice(0, 125).replace(/\s+\S*$/, '')}...` : rawAbout)
    : tPub.heroDefaultDesc;
  const scrollToSection = (id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  const navLinks = [
    { id: 'mini-top', label: tPub.navHome, active: true },
    { id: 'mini-about', label: tPub.navAbout },
    { id: 'mini-team', label: tPub.navTeam },
    ...(mLinks.length > 0 ? [{ id: 'mini-links', label: tPub.navProjects }] : []),
    ...(svcList.length > 0 ? [{ id: 'mini-services', label: tPub.navServices }] : []),
    { id: 'mini-contact', label: tPub.navContact },
  ];

  const SOCIAL_GRID_CLASS = {
    1: 'grid-cols-1 max-w-[96px]',
    2: 'grid-cols-2 max-w-[190px]',
    3: 'grid-cols-3 max-w-[270px]',
    4: 'grid-cols-4 max-w-[340px]',
    5: 'grid-cols-5 max-w-sm',
    6: 'grid-cols-3 sm:grid-cols-6 max-w-md',
  }[socialTiles.length] || 'grid-cols-4 sm:grid-cols-5 max-w-sm';

  return (
    <div id="mini-top" className="min-h-screen bg-main dark:bg-main-dark bg-main-texture pb-24 sm:pb-12">
      {/* Top Sticky Frosted Navbar */}
      <header className="sticky top-0 z-40 bg-white/85 dark:bg-[#0D1128]/85 backdrop-blur-xl border-b border-border/70 dark:border-white/10">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => scrollToSection('mini-top')}
            className="flex items-center gap-2.5 min-w-0 text-left group"
          >
            <div className="w-9 h-9 rounded-xl bg-white dark:bg-surface-dark border border-border/70 dark:border-white/10 p-1 shadow-sm flex items-center justify-center shrink-0 overflow-hidden">
              {directory.companyLogoUrl ? (
                <img src={directory.companyLogoUrl} alt={directory.orgName} className="w-full h-full object-contain" />
              ) : (
                <span className="w-full h-full rounded-lg flex items-center justify-center text-white font-black text-sm" style={{ background: primaryGrad }}>
                  {(directory.orgName || 'K').charAt(0).toUpperCase()}
                </span>
              )}
            </div>
            <div className="min-w-0">
              <div className="font-black text-sm sm:text-base text-text-primary dark:text-white leading-tight truncate">
                {directory.orgName}
              </div>
              {mini.tagline && (
                <div className="text-[10px] font-semibold text-text-muted dark:text-text-muted-dark truncate max-w-[130px] sm:max-w-[190px]">
                  {mini.tagline}
                </div>
              )}
            </div>
          </button>

          <nav aria-label="Primary Navigation" className="hidden lg:flex items-center gap-1 shrink-0">
            {navLinks.map((nav) => (
              <button
                key={nav.id}
                type="button"
                onClick={() => scrollToSection(nav.id)}
                className={
                  nav.active
                    ? 'px-3.5 py-1.5 rounded-full text-xs font-extrabold text-white shadow-sm inline-flex items-center gap-1.5 whitespace-nowrap shrink-0'
                    : 'px-3 py-1.5 rounded-full text-xs font-bold text-text-secondary dark:text-text-secondary-dark hover:text-action hover:bg-surface/80 dark:hover:bg-white/5 transition-colors whitespace-nowrap shrink-0'
                }
                style={nav.active ? { background: primaryGrad } : undefined}
              >
                {nav.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-1.5 shrink-0">
            {socialTiles.slice(0, 3).map((s) => (
              <a
                key={s.key}
                href={s.url}
                target="_blank"
                rel="noreferrer"
                aria-label={s.label}
                className="hidden md:flex w-8 h-8 rounded-full bg-surface dark:bg-surface-dark border border-border/80 dark:border-white/10 items-center justify-center text-text-secondary hover:text-action hover:border-action/50 transition-colors"
              >
                {s.svgPath ? <SvgBrandIcon path={s.svgPath} className="w-3.5 h-3.5" /> : <Globe className="w-3.5 h-3.5" />}
              </a>
            ))}
            <div className="inline-flex items-center rounded-full bg-surface dark:bg-surface-dark p-0.5 border border-border/80 dark:border-white/10">
              {['tr', 'en', 'de'].map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLang(code)}
                  className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase transition-colors ${
                    lang === code ? 'bg-action text-white shadow-sm' : 'text-text-muted hover:text-text-primary dark:hover:text-white'
                  }`}
                >
                  {code}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setShowQrModal(true)}
              title={tPub.orgQrBtn}
              aria-label={tPub.orgQrBtn}
              className="w-8 h-8 rounded-full bg-surface dark:bg-surface-dark border border-border/80 dark:border-white/10 flex items-center justify-center text-text-primary dark:text-white hover:border-action transition-colors"
            >
              <QrCode className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setShowLeadModal(true)}
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-white text-xs font-extrabold shadow-md hover:opacity-95 active:scale-[0.98] transition-all"
              style={{ background: primaryGrad }}
            >
              <Mail className="w-3.5 h-3.5" />
              <span>{tPub.contactUsBtn}</span>
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 pt-4 sm:pt-6 space-y-5 sm:space-y-6">
        {/* 1. Modern Full-Bleed Hero Showcase Banner */}
        <section className="relative rounded-3xl overflow-hidden shadow-xl ring-1 ring-black/[0.06] dark:ring-white/[0.08] bg-gradient-to-br from-white via-rose-50/70 to-violet-100/70 dark:from-[#121836] dark:via-[#1B173D] dark:to-[#24163D]">
          {directory.defaultCoverUrl ? (
            <>
              <img src={directory.defaultCoverUrl} alt={directory.orgName} className="absolute inset-0 w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-r from-white/95 via-white/85 to-white/30 dark:from-[#0C1024]/95 dark:via-[#0C1024]/85 dark:to-[#0C1024]/35" />
            </>
          ) : (
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              <div className="absolute -right-12 -top-12 w-72 h-72 rounded-full opacity-25 blur-3xl" style={{ background: primaryGrad }} />
              <div className="absolute right-24 -bottom-16 w-64 h-64 rounded-full bg-violet-500/20 blur-3xl" />
            </div>
          )}

          <div className="relative z-10 p-5 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7 space-y-3.5 sm:space-y-4">
              <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-text-primary dark:text-white leading-[1.08]">
                {directory.orgName}
              </h1>
              {mini.tagline && (
                <p
                  className="text-lg sm:text-2xl font-extrabold leading-snug bg-clip-text text-transparent"
                  style={{ backgroundImage: primaryGrad }}
                >
                  {mini.tagline}
                </p>
              )}
              <p className="text-xs sm:text-sm text-text-secondary dark:text-slate-300 leading-relaxed max-w-xl">
                {heroSummary}
              </p>
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => (mLinks.length > 0 ? scrollToSection('mini-links') : setShowLeadModal(true))}
                  className="px-5 py-2.5 sm:py-3 rounded-full text-white font-extrabold text-xs sm:text-sm inline-flex items-center gap-2 shadow-lg hover:opacity-95 active:scale-[0.98] transition-all"
                  style={{ background: primaryGrad }}
                >
                  <Rocket className="w-4 h-4" />
                  <span>{mLinks.length > 0 ? tPub.exploreProjects : tPub.quoteFormBtn}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection('mini-team')}
                  className="px-4 sm:px-5 py-2.5 sm:py-3 rounded-full bg-white/90 dark:bg-white/10 backdrop-blur-md border border-border dark:border-white/20 text-text-primary dark:text-white font-extrabold text-xs sm:text-sm inline-flex items-center gap-2 hover:border-action transition-colors"
                >
                  <Users className="w-4 h-4 text-action" />
                  <span>{tPub.meetTeamBtn}</span>
                </button>
              </div>
            </div>

            {!directory.defaultCoverUrl && (
              <div className="hidden lg:flex lg:col-span-5 justify-end">
                <div className="w-full max-w-sm rounded-3xl bg-white/80 dark:bg-white/[0.08] backdrop-blur-xl border border-white/80 dark:border-white/15 p-5 shadow-xl space-y-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-extrabold">
                      <ShieldCheck className="w-3.5 h-3.5" /> {tPub.corporateShowcase}
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowQrModal(true)}
                      className="text-[11px] font-extrabold text-action inline-flex items-center gap-1 hover:underline"
                    >
                      <QrCode className="w-3.5 h-3.5" /> {tPub.orgQrBtn}
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="rounded-2xl bg-surface/80 dark:bg-black/20 p-3">
                      <div className="text-xl font-black text-text-primary dark:text-white">{directory.members.length}</div>
                      <div className="text-[10px] font-bold text-text-muted">{tPub.teamRepsCount}</div>
                    </div>
                    <div className="rounded-2xl bg-surface/80 dark:bg-black/20 p-3">
                      <div className="text-xl font-black text-text-primary dark:text-white">
                        {svcList.length > 0 ? svcList.length : (directory.branches?.length || 1)}
                      </div>
                      <div className="text-[10px] font-bold text-text-muted">
                        {svcList.length > 0 ? tPub.navServices : tPub.branchesCount}
                      </div>
                    </div>
                  </div>
                  {(mini.highlights || []).length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {mini.highlights.slice(0, 3).map((hl, i) => (
                        <span key={i} className="px-2.5 py-1 rounded-full bg-action/10 text-action text-[11px] font-extrabold">
                          {hl.value} {hl.label}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* 2. Corporate Identity & Featured Team Strip (2-Column Mockup Card) */}
        <section id="mini-about" className="scroll-mt-20 rounded-3xl bg-card dark:bg-card-dark ring-1 ring-black/[0.06] dark:ring-white/[0.08] shadow-sm p-5 sm:p-7">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-6 space-y-3.5">
              <div className="flex items-start gap-4">
                <div className="w-16 h-16 sm:w-24 sm:h-24 rounded-full bg-white dark:bg-surface-dark p-1.5 sm:p-2 shadow-md ring-2 ring-surface dark:ring-white/10 shrink-0 flex items-center justify-center overflow-hidden">
                  {directory.companyLogoUrl ? (
                    <img src={directory.companyLogoUrl} alt={directory.orgName} className="w-full h-full object-contain" />
                  ) : (
                    <div className="w-full h-full rounded-full flex items-center justify-center text-white font-black text-xl sm:text-3xl" style={{ background: primaryGrad }}>
                      {(directory.orgName || 'K').charAt(0).toUpperCase()}
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 text-[10px] font-extrabold">
                    <ShieldCheck className="w-3 h-3" /> {tPub.corporateShowcase}
                  </div>
                  <h2 className="text-lg sm:text-xl font-black text-text-primary dark:text-text-primary-dark leading-snug">
                    {directory.orgName}{mini.tagline ? ` — ${mini.tagline}` : ''}
                  </h2>
                  {rawAbout && (
                    <div className="space-y-2.5">
                      <p className="text-xs sm:text-sm text-text-secondary dark:text-text-secondary-dark leading-relaxed">
                        {displayedAbout}
                      </p>
                      {needsAboutToggle && (
                        <button
                          type="button"
                          onClick={() => setAboutExpanded((prev) => !prev)}
                          aria-expanded={aboutExpanded}
                          className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full border border-rose-200 dark:border-rose-500/30 bg-rose-50/75 dark:bg-rose-500/10 text-action text-xs font-extrabold hover:bg-rose-100/80 transition-colors"
                        >
                          <span>{aboutExpanded ? tPub.aboutShowLess : tPub.aboutReadMore}</span>
                          {aboutExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ArrowRight className="w-3.5 h-3.5" />}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Symmetrical Highlights & Stats Row */}
              <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 pt-1">
                {statPills.map((st, idx) => {
                  const oddLast = statPills.length % 2 === 1 && idx === statPills.length - 1;
                  const cls = `${oddLast ? 'col-span-2 sm:col-span-1 ' : ''}px-3 py-1.5 rounded-full text-[11px] sm:text-xs font-extrabold text-center leading-tight transition-colors ${
                    st.isAction
                      ? 'bg-action/10 text-action'
                      : 'bg-surface dark:bg-surface-dark border border-border dark:border-border-dark text-text-primary dark:text-text-primary-dark'
                  } ${st.onClick ? 'cursor-pointer hover:border-action/50' : ''}`;
                  return st.onClick ? (
                    <button key={idx} type="button" onClick={st.onClick} className={cls}>
                      {st.label}
                    </button>
                  ) : (
                    <span key={idx} className={cls}>
                      {st.label}
                    </span>
                  );
                })}
              </div>
            </div>

            {/* Right: Quote CTA + Circular Team Strip */}
            <div className="lg:col-span-6 lg:border-l lg:border-border/70 lg:dark:border-white/10 lg:pl-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => scrollToSection('mini-team')}
                  className="text-xs font-extrabold uppercase tracking-wider text-text-muted hover:text-action inline-flex items-center gap-1"
                >
                  <Users className="w-3.5 h-3.5 text-action" />
                  <span>{tPub.ourTeam} ({directory.members.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowLeadModal(true)}
                  className="w-full sm:w-auto px-4 py-2.5 rounded-full text-white font-extrabold text-xs inline-flex items-center justify-center gap-2 shadow-md hover:opacity-95 active:scale-[0.98] transition-all"
                  style={{ background: primaryGrad }}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{tPub.quoteFormBtn}</span>
                </button>
              </div>

              {directory.members.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {directory.members.slice(0, 4).map((m) => (
                    <a
                      key={m.slug}
                      href={getMemberHref(m)}
                      className="group rounded-2xl p-2.5 bg-surface/65 dark:bg-surface-dark/65 border border-border/60 dark:border-white/10 hover:border-action/50 hover:shadow-sm transition-all text-center space-y-1.5"
                    >
                      <div className="w-12 h-12 sm:w-14 sm:h-14 mx-auto rounded-full bg-white dark:bg-card-dark overflow-hidden ring-2 ring-white dark:ring-white/15 shadow-sm">
                        {m.avatar ? (
                          <img src={m.avatar} alt={m.name} className="w-full h-full object-cover" />
                        ) : (
                          <User className="w-full h-full p-3 text-text-muted" />
                        )}
                      </div>
                      <div className="text-xs font-extrabold text-text-primary dark:text-white truncate group-hover:text-action">
                        {m.name}
                      </div>
                      {m.title && (
                        <div className="text-[10px] font-semibold text-text-muted truncate">
                          {m.title}
                        </div>
                      )}
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* 3. Hızlı Erişim (Quick Access Horizontal Action Bar) */}
        <section id="mini-contact" className="scroll-mt-20 rounded-3xl bg-card dark:bg-card-dark ring-1 ring-black/[0.06] dark:ring-white/[0.08] p-4 sm:p-6 shadow-sm space-y-3.5">
          <div className="flex items-center justify-between gap-2 px-1">
            <h2 className="text-base sm:text-lg font-extrabold text-text-primary dark:text-text-primary-dark flex items-center gap-2">
              <Zap className="w-4 h-4 text-action shrink-0" />
              <span>{tPub.quickAccessTitle}</span>
            </h2>
            <button
              type="button"
              onClick={() => setShowLeadModal(true)}
              className="text-xs font-bold text-text-muted hover:text-action inline-flex items-center gap-1"
            >
              <span>{tPub.allToolsLink}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className={`grid ${QUICK_GRID_CLASS} gap-2.5`}>
            {quickActions.map((act, idx) => {
              const IconComp = act.icon;
              const spanFiveCls = quickActions.length === 5
                ? (idx < 3 ? 'col-span-2 sm:col-span-1' : 'col-span-3 sm:col-span-1')
                : '';
              const tileCls = `${spanFiveCls} py-3 px-2 sm:px-3 rounded-2xl bg-gradient-to-br ${act.grad} text-white font-bold text-[11px] sm:text-xs flex flex-col items-center justify-center gap-1.5 shadow-md hover:-translate-y-0.5 active:scale-[0.97] transition-all`;
              const inner = (
                <>
                  <span className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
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
                  className={tileCls}
                >
                  {inner}
                </a>
              ) : (
                <button key={act.id} type="button" onClick={act.onClick} className={tileCls}>
                  {inner}
                </button>
              );
            })}
          </div>
        </section>

        {/* 4. Corporate Local Stores & Marketplaces */}
        {LOCAL_PLATFORMS.some((p) => mini.localPlatforms?.[p.key]) && (
          <section className="bg-card dark:bg-card-dark rounded-3xl ring-1 ring-black/[0.06] dark:ring-white/[0.08] p-4 sm:p-6 shadow-sm space-y-3">
            <h2 className="text-base sm:text-lg font-extrabold text-text-primary dark:text-text-primary-dark px-1 flex items-center gap-2">
              <Store className="w-4 h-4 text-action" />
              <span>{tPub.officialStores}</span>
            </h2>
            <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2">
              {LOCAL_PLATFORMS.filter((p) => mini.localPlatforms?.[p.key]).map((p, pIdx, pArr) => (
                <a
                  key={p.key}
                  href={mini.localPlatforms[p.key]}
                  target="_blank"
                  rel="noreferrer"
                  className={`${pArr.length % 2 === 1 && pIdx === pArr.length - 1 ? 'col-span-2 sm:col-span-1 ' : ''}inline-flex items-center justify-between sm:justify-start gap-2 px-3 py-2.5 rounded-2xl text-xs font-extrabold shadow-sm hover:-translate-y-0.5 active:scale-[0.98] transition-all`}
                  style={{ backgroundColor: p.bg, color: p.fg }}
                >
                  <span className="inline-flex items-center gap-2 min-w-0">
                    <span className="px-1.5 py-0.5 rounded bg-black/15 text-[10px] font-black shrink-0">{p.short}</span>
                    <span className="truncate">{p.name}</span>
                  </span>
                  <ExternalLink className="w-3.5 h-3.5 opacity-80 shrink-0" />
                </a>
              ))}
            </div>
          </section>
        )}

        {/* 5. Hizmetlerimiz & Çözümler (Clean Light Mockup Cards + Compact Mobile Tiles) */}
        {svcList.length > 0 && (() => {
          const SERVICE_LINK_GRADS = [
            'from-rose-500 to-pink-600',
            'from-violet-600 to-indigo-600',
            'from-emerald-500 to-teal-600',
            'from-amber-500 to-orange-600',
            'from-sky-500 to-blue-600',
            'from-fuchsia-600 to-purple-700',
          ];
          const desktopGridClass = {
            1: 'sm:grid-cols-1',
            2: 'sm:grid-cols-2',
            3: 'sm:grid-cols-3',
            4: 'sm:grid-cols-2 lg:grid-cols-4',
            5: 'sm:grid-cols-3 lg:grid-cols-5',
          }[svcList.length] || 'sm:grid-cols-3';

          return (
            <section id="mini-services" className="scroll-mt-20 rounded-3xl bg-card dark:bg-card-dark ring-1 ring-black/[0.06] dark:ring-white/[0.08] p-4 sm:p-6 shadow-sm space-y-3.5">
              <div className="flex items-center justify-between gap-2 px-1">
                <h2 className="text-base sm:text-lg font-extrabold text-text-primary dark:text-text-primary-dark flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-action shrink-0" />
                  <span>{tPub.ourServices}</span>
                </h2>
                <button
                  type="button"
                  onClick={() => setShowLeadModal(true)}
                  className="text-xs font-bold text-text-muted hover:text-action inline-flex items-center gap-1"
                >
                  <span>{tPub.allServicesLink}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className={`grid grid-cols-2 ${desktopGridClass} gap-2.5 sm:gap-3`}>
                {svcList.map((svc, idx) => {
                  const grad = SERVICE_LINK_GRADS[idx % SERVICE_LINK_GRADS.length];
                  const isOddMobileLast = svcList.length % 2 === 1 && idx === svcList.length - 1;
                  const spanCls = isOddMobileLast ? 'col-span-2 sm:col-span-1' : '';
                  const isDirectExternal = !svc.description && Boolean(svc.url);
                  const tileCls = `${spanCls} group rounded-2xl p-3 sm:p-4 bg-surface/75 dark:bg-surface-dark/75 border border-border/80 dark:border-white/10 hover:border-action/50 hover:shadow-md hover:-translate-y-0.5 active:scale-[0.98] transition-all flex flex-col items-center text-center justify-between gap-2`;
                  const content = (
                    <>
                      <div className="flex flex-col items-center gap-1.5 w-full">
                        <span className={`w-10 h-10 rounded-xl bg-gradient-to-br ${grad} text-white flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform`}>
                          {isDirectExternal ? <ExternalLink className="w-4 h-4" /> : <Zap className="w-4 h-4" />}
                        </span>
                        {svc.badge && (
                          <span className="px-2 py-0.5 rounded-full bg-action/10 text-action text-[9px] font-extrabold uppercase tracking-wide whitespace-nowrap">
                            {svc.badge}
                          </span>
                        )}
                      </div>
                      <div className="space-y-1 w-full">
                        <span className="block font-extrabold text-xs sm:text-[13px] text-text-primary dark:text-white leading-snug group-hover:text-action transition-colors">
                          {svc.title}
                        </span>
                        {svc.description && (
                          <span className="hidden sm:block text-[11px] text-text-muted dark:text-text-muted-dark line-clamp-2 leading-relaxed">
                            {svc.description}
                          </span>
                        )}
                      </div>
                    </>
                  );
                  return isDirectExternal ? (
                    <a key={svc.id || idx} href={svc.url} target="_blank" rel="noreferrer" className={tileCls}>
                      {content}
                    </a>
                  ) : (
                    <button
                      key={svc.id || idx}
                      type="button"
                      onClick={() => (svc.description ? setSelectedService({ ...svc, grad }) : setShowLeadModal(true))}
                      className={tileCls}
                    >
                      {content}
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })()}

        {/* 6. Projects & Featured Card Mockup Showcase */}
        {mLinks.length > 0 && (() => {
          const leadMember = directory.members?.[0] || null;
          const visibleLinks = filteredLinks;
          const rightGridCols = leadMember
            ? (visibleLinks.length <= 2 ? 'sm:grid-cols-2' : 'sm:grid-cols-2 xl:grid-cols-3')
            : (visibleLinks.length === 1 ? 'sm:grid-cols-1' : (visibleLinks.length === 2 || visibleLinks.length === 4) ? 'sm:grid-cols-2' : 'sm:grid-cols-3');

          return (
            <section id="mini-links" className="scroll-mt-20 rounded-3xl p-4 sm:p-6 bg-card dark:bg-card-dark ring-1 ring-black/[0.06] dark:ring-white/[0.08] shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-1">
                <h2 className="text-base sm:text-lg font-extrabold text-text-primary dark:text-text-primary-dark flex items-center gap-2">
                  <Rocket className="w-4 h-4 text-action shrink-0" />
                  <span>{tPub.projectsAndLinks}</span>
                </h2>
                <div className="relative sm:w-64">
                  <Search className="w-3.5 h-3.5 text-text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={projectQuery}
                    onChange={(e) => setProjectQuery(e.target.value)}
                    placeholder={tPub.searchProjectPlaceholder}
                    className="w-full pl-9 pr-3.5 py-2 rounded-full bg-surface/80 dark:bg-surface-dark border border-border/80 dark:border-white/10 text-xs font-medium"
                  />
                </div>
              </div>

              <div className={leadMember ? 'grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-stretch' : ''}>
                {leadMember && (
                  <div className="lg:col-span-4 rounded-2xl p-4 bg-surface/65 dark:bg-surface-dark/70 border border-border/80 dark:border-white/10 flex flex-col justify-between gap-3">
                    <a href={getMemberHref(leadMember)} className="flex items-center gap-3.5 min-w-0 group">
                      <div className="w-16 h-16 rounded-full bg-white dark:bg-card-dark overflow-hidden ring-2 ring-white dark:ring-white/15 shadow-sm shrink-0">
                        {leadMember.avatar ? (
                          <img src={leadMember.avatar} alt={leadMember.name} className="w-full h-full object-cover" />
                        ) : (
                          <User className="w-full h-full p-4 text-text-muted" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="font-black text-base text-text-primary dark:text-white truncate group-hover:text-action transition-colors">
                          {leadMember.name}
                        </div>
                        {leadMember.title && (
                          <div className="text-xs font-bold text-action truncate">{leadMember.title}</div>
                        )}
                        {leadMember.location && (
                          <div className="text-[11px] text-text-muted truncate mt-0.5">{leadMember.location}</div>
                        )}
                      </div>
                    </a>
                    <a
                      href={getMemberHref(leadMember)}
                      className="w-full py-2.5 px-3 rounded-xl bg-rose-50 dark:bg-action/15 text-action border border-rose-200/70 dark:border-action/30 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 hover:bg-action hover:text-white transition-colors"
                    >
                      <span>{tPub.openCardBtn}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </a>
                  </div>
                )}

                <div className={leadMember ? `lg:col-span-8 grid grid-cols-2 ${rightGridCols} gap-2.5` : `grid grid-cols-2 ${rightGridCols} gap-2.5`}>
                  {visibleLinks.map((lnk, idx) => {
                    const visual = resolveSmartLinkVisual(lnk.url, lnk.title, idx);
                    let host = '';
                    try {
                      host = new URL(lnk.url).hostname.replace(/^www\./, '');
                    } catch {}
                    const isOddMobileLast = visibleLinks.length % 2 === 1 && idx === visibleLinks.length - 1;
                    const spanCls = isOddMobileLast ? 'col-span-2 sm:col-span-1' : '';
                    return (
                      <a
                        key={lnk.id || idx}
                        href={lnk.url}
                        target="_blank"
                        rel="noreferrer"
                        className={`${spanCls} group p-3 rounded-2xl bg-surface/65 dark:bg-surface-dark/70 border border-border/80 dark:border-white/10 hover:border-action/50 hover:shadow-md hover:-translate-y-0.5 active:scale-[0.98] transition-all flex flex-col justify-between gap-2 text-left`}
                      >
                        <div className="flex items-center justify-between gap-2 w-full">
                          <span className={`w-8 h-8 rounded-xl bg-gradient-to-br ${visual.grad} text-white flex items-center justify-center shadow-sm shrink-0 group-hover:scale-105 transition-transform`}>
                            {visual.renderIcon('w-4 h-4')}
                          </span>
                          <ArrowUpRight className="w-3.5 h-3.5 text-text-muted/70 group-hover:text-action shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                        </div>
                        <div className="min-w-0 w-full">
                          <span className="block font-extrabold text-xs sm:text-[13px] text-text-primary dark:text-text-primary-dark leading-snug group-hover:text-action transition-colors">
                            {lnk.title || host || lnk.url}
                          </span>
                          {host && (
                            <span className="block text-[10px] font-semibold text-text-muted dark:text-text-muted-dark truncate mt-0.5">
                              {host}
                            </span>
                          )}
                        </div>
                      </a>
                    );
                  })}
                </div>
              </div>
            </section>
          );
        })()}

        {/* 7. Team Members Directory Section */}
        <section id="mini-team" className="scroll-mt-20 rounded-3xl bg-card dark:bg-card-dark ring-1 ring-black/[0.06] dark:ring-white/[0.08] p-4 sm:p-6 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-1">
            <h2 className="text-base sm:text-lg font-extrabold text-text-primary dark:text-text-primary-dark flex items-center gap-2">
              <Users className="w-4 h-4 text-action shrink-0" />
              <span>{tPub.ourTeam} ({filteredMembers.length})</span>
            </h2>
            <div className="relative sm:w-64">
              <Search className="w-3.5 h-3.5 text-text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={tPub.searchTeamPlaceholder}
                className="w-full pl-9 pr-4 py-2 rounded-full bg-surface/80 dark:bg-surface-dark border border-border/80 dark:border-white/10 text-xs sm:text-sm"
              />
            </div>
          </div>

          {directory.branches?.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto scrollbar-none pb-1 px-1">
              <button
                type="button"
                onClick={() => setBranchFilter('all')}
                className={`px-4 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-colors shrink-0 ${
                  branchFilter === 'all' ? 'bg-action text-white shadow-sm' : 'bg-surface dark:bg-surface-dark text-text-secondary dark:text-text-secondary-dark'
                }`}
              >
                {tPub.allBranches} ({directory.members.length})
              </button>
              {directory.branches.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setBranchFilter(b.id)}
                  className={`px-4 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-colors shrink-0 ${
                    String(branchFilter) === String(b.id)
                      ? 'bg-action text-white shadow-sm'
                      : 'bg-surface dark:bg-surface-dark text-text-secondary dark:text-text-secondary-dark'
                  }`}
                >
                  {b.name}
                </button>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {filteredMembers.map((m) => {
              const href = getMemberHref(m);
              const mWa = String(m.phone || '').replace(/\D/g, '');
              return (
                <div
                  key={m.slug}
                  className="group rounded-2xl p-4 bg-surface/65 dark:bg-surface-dark/70 border border-border/80 dark:border-white/10 hover:border-action/40 hover:shadow-md transition-all flex flex-col justify-between gap-3"
                >
                  <a href={href} className="flex items-center gap-3.5 min-w-0">
                    <div className="w-14 h-14 rounded-full bg-white dark:bg-card-dark overflow-hidden ring-2 ring-white dark:ring-white/10 shadow-sm shrink-0">
                      {m.avatar ? (
                        <img src={m.avatar} alt={m.name} className="w-full h-full object-cover" />
                      ) : (
                        <User className="w-full h-full p-3.5 text-text-muted" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-extrabold text-sm text-text-primary dark:text-text-primary-dark truncate group-hover:text-action transition-colors">
                        {m.name}
                      </div>
                      {m.title && <div className="text-xs font-semibold text-action truncate">{m.title}</div>}
                      {m.location && <div className="text-[11px] text-text-muted truncate mt-0.5">{m.location}</div>}
                    </div>
                  </a>

                  <div className="flex items-center gap-2 pt-2 border-t border-border/60 dark:border-border-dark">
                    <a
                      href={href}
                      className="flex-1 py-2 px-3 rounded-xl bg-rose-50 dark:bg-action/15 text-action text-xs font-extrabold inline-flex items-center justify-center gap-1 hover:bg-action hover:text-white transition-colors"
                    >
                      <span>{tPub.openCardBtn}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </a>
                    {m.phone && (
                      <a
                        href={`tel:${m.phone}`}
                        title={tPub.call}
                        className="p-2 rounded-xl bg-blue-500 text-white hover:opacity-90"
                      >
                        <Phone className="w-4 h-4" />
                      </a>
                    )}
                    {mWa && (
                      <a
                        href={`https://wa.me/${mWa}`}
                        target="_blank"
                        rel="noreferrer"
                        title={tPub.whatsapp}
                        className="p-2 rounded-xl bg-emerald-500 text-white hover:opacity-90"
                      >
                        <MessageCircle className="w-4 h-4" />
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 8. Branches & Map Section */}
        {directory.branches?.length > 0 && (
          <section className="rounded-3xl bg-card dark:bg-card-dark ring-1 ring-black/[0.06] dark:ring-white/[0.08] p-4 sm:p-6 shadow-sm space-y-3.5">
            <h2 className="text-base sm:text-lg font-extrabold text-text-primary dark:text-text-primary-dark px-1 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-action shrink-0" />
              <span>{tPub.branchesTitle}</span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {directory.branches.map((b) => {
                const mapHref =
                  b.google_maps_url ||
                  (b.lat && b.lng
                    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${b.lat},${b.lng}`)}`
                    : b.address
                      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(b.address)}`
                      : '');
                return (
                  <div
                    key={b.id}
                    className="rounded-2xl p-4 bg-surface/65 dark:bg-surface-dark/70 border border-border/80 dark:border-white/10 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 font-extrabold text-sm text-text-primary dark:text-text-primary-dark">
                        <MapPin className="w-4 h-4 text-action shrink-0" />
                        <span>{b.name}</span>
                      </div>
                      {mapHref && (
                        <a
                          href={mapHref}
                          target="_blank"
                          rel="noreferrer"
                          className="px-3 py-1 rounded-full bg-white dark:bg-card-dark text-[11px] font-bold text-action border border-border dark:border-border-dark inline-flex items-center gap-1 shrink-0 hover:border-action transition-colors"
                        >
                          <span>{tPub.directionsBtn}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                    {b.address && <p className="text-xs text-text-muted dark:text-text-muted-dark">{b.address}</p>}
                    {b.phone && (
                      <a href={`tel:${b.phone}`} className="inline-flex items-center gap-1.5 text-xs font-bold text-text-secondary hover:text-action">
                        <Phone className="w-3.5 h-3.5" /> {b.phone}
                      </a>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* 9. Social Channels Section (Standalone Mockup Card) */}
        {socialTiles.length > 0 && (
          <section id="mini-socials" className="rounded-3xl p-4 sm:p-6 bg-card dark:bg-card-dark ring-1 ring-black/[0.06] dark:ring-white/[0.08] shadow-sm space-y-4">
            <div className="flex items-center justify-between gap-2 px-1">
              <h2 className="text-base sm:text-lg font-extrabold text-text-primary dark:text-text-primary-dark flex items-center gap-2">
                <Share2 className="w-4 h-4 text-action shrink-0" />
                <span>{tPub.socialChannels}</span>
              </h2>
              <span className="text-xs font-bold text-text-muted inline-flex items-center gap-1">
                <span>{tPub.allChannelsLink}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className={`grid ${SOCIAL_GRID_CLASS} gap-2.5 mx-auto`}>
              {socialTiles.map((s) => (
                <a
                  key={s.key}
                  href={s.url}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={s.label}
                  className="flex flex-col items-center gap-1.5 group py-1"
                >
                  <span className={`w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-gradient-to-br ${s.grad} text-white flex items-center justify-center shadow-md group-hover:-translate-y-0.5 group-active:scale-95 transition-all`}>
                    {s.svgPath ? <SvgBrandIcon path={s.svgPath} className="w-5 h-5" /> : <Globe className="w-5 h-5" />}
                  </span>
                  <span className="text-[10px] font-bold text-text-muted dark:text-text-muted-dark group-hover:text-text-primary dark:group-hover:text-white transition-colors">
                    {s.label}
                  </span>
                </a>
              ))}
            </div>
          </section>
        )}

        {/* 10. Sleek Corporate Footer */}
        <footer className="rounded-2xl bg-card/80 dark:bg-card-dark/80 border border-border/70 dark:border-white/10 px-4 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-text-muted">
          <div className="font-semibold text-center sm:text-left">
            © {new Date().getFullYear()} {directory.orgName}. {tPub.allRightsReserved}
          </div>
          <a
            href="/"
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-surface dark:bg-surface-dark border border-border dark:border-border-dark text-[11px] font-bold text-text-muted hover:text-action transition-colors"
          >
            <img src="/graphics/Kardly_Logo.svg" alt="Kardly.site" className="h-3.5 w-auto dark:hidden" />
            <img src="/graphics/Kardly_Logo_DarkBg.svg" alt="Kardly.site" className="h-3.5 w-auto hidden dark:block" />
            <span>{tPub.infraFooter}</span>
          </a>
          {mini.tagline && (
            <div className="hidden md:block font-semibold truncate max-w-[240px]">
              {mini.tagline}
            </div>
          )}
        </footer>
      </div>

      {/* Mobile Sticky App Bottom Dock */}
      <nav
        aria-label="Mobile Quick Navigation"
        className={`fixed bottom-3 inset-x-3 sm:hidden z-40 rounded-2xl bg-card/90 dark:bg-card-dark/90 backdrop-blur-xl border border-border/80 dark:border-white/10 shadow-2xl p-1.5 grid ${DOCK_GRID_CLASS} gap-1.5`}
      >
        {dockItems.map((item) => {
          const IconComp = item.icon;
          const baseCls = item.primary
            ? 'rounded-xl py-2 px-1.5 text-white font-extrabold text-[11px] flex flex-col items-center justify-center gap-0.5 shadow-sm active:scale-95 transition-transform'
            : 'rounded-xl py-2 px-1.5 text-text-primary dark:text-text-primary-dark hover:bg-surface dark:hover:bg-surface-dark font-bold text-[11px] flex flex-col items-center justify-center gap-0.5 active:scale-95 transition-all';
          const styleProp = item.primary ? { background: primaryGrad } : undefined;
          const inner = (
            <>
              <IconComp className="w-4 h-4" />
              <span className="truncate max-w-full leading-tight">{item.label}</span>
            </>
          );
          return item.href ? (
            <a
              key={item.id}
              href={item.href}
              target={item.external ? '_blank' : undefined}
              rel={item.external ? 'noreferrer' : undefined}
              className={baseCls}
              style={styleProp}
            >
              {inner}
            </a>
          ) : (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              className={baseCls}
              style={styleProp}
            >
              {inner}
            </button>
          );
        })}
      </nav>

      {/* Service Detail Sheet Modal */}
      {selectedService && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setSelectedService(null)}
        >
          <div
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-card dark:bg-card-dark border border-border dark:border-border-dark overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className={`px-5 py-4 bg-gradient-to-r ${selectedService.grad || 'from-violet-600 to-fuchsia-600'} text-white flex items-start justify-between gap-3`}>
              <div className="min-w-0">
                {selectedService.badge && (
                  <span className="inline-block px-2 py-0.5 rounded-full bg-black/20 text-[10px] font-extrabold uppercase tracking-wider mb-1">
                    {selectedService.badge}
                  </span>
                )}
                <h3 className="text-base sm:text-lg font-extrabold leading-snug">{selectedService.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedService(null)}
                className="p-1.5 rounded-full bg-black/20 hover:bg-black/35 text-white shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              {selectedService.description && (
                <p className="text-sm text-text-secondary dark:text-text-secondary-dark leading-relaxed">
                  {selectedService.description}
                </p>
              )}
              <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedService(null);
                    setShowLeadModal(true);
                  }}
                  className="flex-1 py-3 px-4 rounded-2xl text-white font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-2 shadow-md hover:opacity-95 transition-opacity"
                  style={{ background: primaryGrad }}
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{tPub.serviceQuote}</span>
                </button>
                {selectedService.url && (
                  <a
                    href={selectedService.url}
                    target="_blank"
                    rel="noreferrer"
                    className="py-3 px-4 rounded-2xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark text-text-primary dark:text-text-primary-dark font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-2 hover:border-action transition-colors"
                  >
                    <span>{tPub.serviceInspect}</span>
                    <ExternalLink className="w-4 h-4" />
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Corporate Lead Modal (KVKK protected) */}
      <LeadCaptureModal
        isOpen={showLeadModal}
        onClose={() => setShowLeadModal(false)}
        cardOwnerName={`${directory.orgName} Kurumsal`}
        companyName={directory.orgName}
        orgSlug={directory.orgSlug}
        corporateLead={true}
        accentColor={primaryAccent}
        whatsappLink={waHref}
        kvkkEnabled={directory.kvkkEnabled !== false}
        kvkkText={directory.kvkkText || ''}
      />

      {/* Corporate QR Modal */}
      {showQrModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setShowQrModal(false)}>
          <div className="w-full max-w-sm rounded-3xl bg-card dark:bg-card-dark border border-border dark:border-border-dark p-6 text-center space-y-4 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold">{directory.orgName} QR</h3>
              <button type="button" onClick={() => setShowQrModal(false)} className="p-1.5 rounded-full hover:bg-surface">
                <X className="w-4 h-4" />
              </button>
            </div>
            {qrDataUrl && <img src={qrDataUrl} alt="Kurumsal QR" className="mx-auto w-56 h-56 rounded-2xl border border-border p-2 bg-white" />}
            <p className="text-xs text-text-muted">Fuar standı, resepsiyon veya broşürler için bu QR kodu kullanabilirsiniz.</p>
          </div>
        </div>
      )}
    </div>
  );
}

/* ==========================================================================
   6. UNIFIED CREATE CARD + EMPLOYEE LOGIN / INVITE WIZARD MODAL
   ========================================================================== */
function slugifyTurkishClient(str = '') {
  const map = { ç: 'c', ğ: 'g', ı: 'i', İ: 'i', ö: 'o', ş: 's', ü: 'u', Ç: 'c', Ğ: 'g', Ö: 'o', Ş: 's', Ü: 'u' };
  return String(str || '')
    .replace(/[çğıİöşüÇĞÖŞÜ]/g, (m) => map[m] || m)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .substring(0, 45);
}

function generateTempPassword() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#';
  let out = '';
  for (let i = 0; i < 10; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

export function CreateCardWizardModal({
  isOpen,
  onClose,
  apiCall,
  orgSlug = '',
  orgName = '',
  branches = [],
  orgUsers = [],
  currentUserId,
  defaultBranchId = '',
  defaultTemplateFn,
  cardList = [],
  onCreated,
  showAlert,
}) {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [branchId, setBranchId] = useState(defaultBranchId || '');
  const [accountMode, setAccountMode] = useState('invite'); // 'invite' | 'create_user' | 'existing'
  const [empEmail, setEmpEmail] = useState('');
  const [empPassword, setEmpPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState(currentUserId || '');
  const [submitting, setSubmitting] = useState(false);
  const [errMsg, setErrMsg] = useState('');
  const [resultState, setResultState] = useState(null);
  const [copiedKey, setCopiedKey] = useState('');

  useEffect(() => {
    if (isOpen) {
      setFirstName('');
      setLastName('');
      setTitle('');
      setSlug('');
      setSlugTouched(false);
      setBranchId(defaultBranchId ? String(defaultBranchId) : '');
      setAccountMode('invite');
      setEmpEmail('');
      setEmpPassword('');
      setShowPass(false);
      setSelectedUserId(currentUserId || '');
      setSubmitting(false);
      setErrMsg('');
      setResultState(null);
      setCopiedKey('');
    }
  }, [isOpen, defaultBranchId, currentUserId]);

  if (!isOpen) return null;

  const handleNameChange = (nextFirst, nextLast) => {
    setFirstName(nextFirst);
    setLastName(nextLast);
    if (!slugTouched) {
      setSlug(slugifyTurkishClient(`${nextFirst} ${nextLast}`));
    }
  };

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://kardly.site';
  const cleanSlug = slug.toLowerCase().trim().replace(/[^a-z0-9-]/g, '');
  const previewUrl = `${origin}/${orgSlug || 'firma'}/${cleanSlug || 'ahmet-yilmaz'}`;

  const copyText = (val, key) => {
    try {
      navigator.clipboard.writeText(val);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(''), 1800);
    } catch {}
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrMsg('');
    if (!cleanSlug) {
      setErrMsg('Lütfen geçerli bir kartvizit URL uzantısı girin (örn. asya-ak).');
      return;
    }
    if (/^[a-z0-9]{7}$/.test(cleanSlug)) {
      setErrMsg('URL uzantısı tam 7 harf/rakamdan oluşamaz; lütfen tire (-) ekleyin (örn. ahmet-y).');
      return;
    }
    if (cardList.some((c) => c.slug === cleanSlug)) {
      setErrMsg(`"${cleanSlug}" uzantılı bir kartvizit zaten mevcut. Lütfen başka bir URL belirleyin.`);
      return;
    }

    const emailTrim = empEmail.trim().toLowerCase();
    if (accountMode === 'invite' || accountMode === 'create_user') {
      if (!emailTrim || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrim)) {
        setErrMsg('Lütfen çalışan için geçerli bir e-posta adresi girin.');
        return;
      }
    }
    if (accountMode === 'create_user' && empPassword.length < 8) {
      setErrMsg('Şifre en az 8 karakter olmalıdır.');
      return;
    }

    setSubmitting(true);
    try {
      const tpl = typeof defaultTemplateFn === 'function' ? defaultTemplateFn() : { personal: {}, contact: {}, social: {}, links: [] };
      const cardBody = {
        ...tpl,
        personal: {
          ...(tpl.personal || {}),
          firstName: firstName.trim() || cleanSlug,
          lastName: lastName.trim(),
          title: title.trim() || tpl.personal?.title || '',
          company: orgName || tpl.personal?.company || '',
        },
        contact: {
          ...(tpl.contact || {}),
          email: emailTrim || tpl.contact?.email || '',
        },
        branchId: branchId ? parseInt(branchId, 10) : null,
      };

      if (accountMode === 'create_user') {
        const uRes = await apiCall('/api/admin/users', {
          method: 'POST',
          body: JSON.stringify({ email: emailTrim, password: empPassword, role: 'member' }),
        });
        const uJson = await uRes.json().catch(() => ({}));
        if (!uRes.ok) {
          throw new Error(uJson.error || 'Kullanıcı hesabı oluşturulamadı.');
        }

        const cRes = await apiCall(`/api/cards/${cleanSlug}`, {
          method: 'POST',
          body: JSON.stringify({ ...cardBody, userId: uJson.userId }),
        });
        const cJson = await cRes.json().catch(() => ({}));
        if (!cRes.ok) {
          throw new Error(cJson.error || 'Kartvizit oluşturulamadı.');
        }

        if (onCreated) onCreated(cleanSlug, uJson.userId, false);
        setResultState({
          mode: 'create_user',
          slug: cleanSlug,
          userId: uJson.userId,
          cardUrl: `${origin}/${orgSlug || 'firma'}/${cleanSlug}`,
          email: emailTrim,
          password: empPassword,
          loginUrl: `${origin}/login`,
        });
        return;
      }

      if (accountMode === 'invite') {
        const cRes = await apiCall(`/api/cards/${cleanSlug}`, {
          method: 'POST',
          body: JSON.stringify({ ...cardBody, userId: currentUserId }),
        });
        const cJson = await cRes.json().catch(() => ({}));
        if (!cRes.ok) {
          throw new Error(cJson.error || 'Kartvizit oluşturulamadı.');
        }

        const aRes = await apiCall(`/api/admin/cards/${currentUserId}/${cleanSlug}/assign`, {
          method: 'PATCH',
          body: JSON.stringify({ mode: 'invite', email: emailTrim, branchId: cardBody.branchId }),
        });
        const aJson = await aRes.json().catch(() => ({}));
        if (!aRes.ok) {
          throw new Error(aJson.error || 'Davetiye oluşturulamadı.');
        }

        if (onCreated) onCreated(cleanSlug, aJson.userId || currentUserId, false);
        setResultState({
          mode: 'invite',
          slug: cleanSlug,
          userId: aJson.userId || currentUserId,
          cardUrl: `${origin}/${orgSlug || 'firma'}/${cleanSlug}`,
          email: emailTrim,
          invitationUrl: aJson.invitationUrl || '',
          status: aJson.status,
          alreadyRegistered: Boolean(aJson.alreadyRegistered),
          warning: aJson.warning || '',
        });
        return;
      }

      // accountMode === 'existing'
      const targetId = selectedUserId || currentUserId;
      const cRes = await apiCall(`/api/cards/${cleanSlug}`, {
        method: 'POST',
        body: JSON.stringify({ ...cardBody, userId: targetId }),
      });
      const cJson = await cRes.json().catch(() => ({}));
      if (!cRes.ok) {
        throw new Error(cJson.error || 'Kartvizit oluşturulamadı.');
      }
      if (showAlert) showAlert('Kartvizit oluşturuldu!', 'success');
      if (onCreated) onCreated(cleanSlug, targetId, true);
      onClose();
    } catch (err) {
      setErrMsg(err.message || 'Bir hata oluştu.');
    } finally {
      setSubmitting(false);
    }
  };

  const modalContent = (
    <div className="fixed inset-0 z-[9995] flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-md">
      <div className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-3xl bg-white dark:bg-[#141936] border border-border dark:border-border-dark shadow-2xl">
        <div className="px-6 py-4 bg-gradient-to-r from-[#111633] via-[#1E1B4B] to-[#3B0764] text-white flex items-center justify-between">
          <div>
            <h3 className="text-base font-extrabold">
              {resultState ? 'Kartvizit & Hesap Hazır!' : 'Yeni Ekip Kartviziti Oluştur'}
            </h3>
            <p className="text-[11px] text-white/75">
              Kartviziti oluşturun, şubesini ve çalışanın panel girişini tek adımda tanımlayın.
            </p>
          </div>
          <button type="button" onClick={onClose} className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center">
            <X className="w-4 h-4" />
          </button>
        </div>

        {resultState ? (
          <div className="p-6 space-y-4">
            <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div className="text-xs space-y-1 text-text-primary dark:text-text-primary-dark">
                <div className="font-extrabold">
                  {resultState.mode === 'create_user'
                    ? 'Kartvizit ve çalışan giriş hesabı oluşturuldu!'
                    : resultState.alreadyRegistered
                      ? 'Bu e-posta zaten kayıtlıydı; kartvizit doğrudan çalışan hesabına bağlandı!'
                      : resultState.status === 'sent'
                        ? `Kartvizit oluşturuldu ve ${resultState.email} adresine davet maili gönderildi!`
                        : 'Kartvizit oluşturuldu ve davet linki hazırlandı!'}
                </div>
                {resultState.warning && <p className="text-[11px] text-text-muted">{resultState.warning}</p>}
              </div>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="p-3 rounded-2xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase text-text-muted">Kartvizit Linki</div>
                  <div className="font-mono font-bold truncate">{resultState.cardUrl}</div>
                </div>
                <button
                  type="button"
                  onClick={() => copyText(resultState.cardUrl, 'card')}
                  className="px-3 py-1.5 rounded-full bg-card dark:bg-card-dark border border-border dark:border-border-dark font-bold shrink-0"
                >
                  {copiedKey === 'card' ? 'Kopyalandı' : 'Kopyala'}
                </button>
              </div>

              {resultState.mode === 'create_user' && (
                <div className="p-3.5 rounded-2xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark space-y-2">
                  <div className="text-[10px] font-bold uppercase text-text-muted">Çalışan Panel Giriş Bilgileri</div>
                  <div className="font-mono space-y-1">
                    <div><b>Panel:</b> {resultState.loginUrl}</div>
                    <div><b>E-Posta:</b> {resultState.email}</div>
                    <div><b>Şifre:</b> {resultState.password}</div>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => copyText(`Kardly.site Panel Girişiniz:\nPanel: ${resultState.loginUrl}\nE-Posta: ${resultState.email}\nŞifre: ${resultState.password}\nKartınız: ${resultState.cardUrl}`, 'creds')}
                      className="px-3.5 py-1.5 rounded-full bg-action text-white font-bold inline-flex items-center gap-1"
                    >
                      <Copy className="w-3.5 h-3.5" /> {copiedKey === 'creds' ? 'Kopyalandı!' : 'Bilgileri Kopyala'}
                    </button>
                    <a
                      href={`https://wa.me/?text=${encodeURIComponent(`Merhaba, Kardly.site kurumsal dijital kartvizitiniz hazır!\n\nKartınız: ${resultState.cardUrl}\nPanel Girişi: ${resultState.loginUrl}\nE-Posta: ${resultState.email}\nŞifre: ${resultState.password}`)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3.5 py-1.5 rounded-full bg-emerald-600 text-white font-bold inline-flex items-center gap-1"
                    >
                      <MessageCircle className="w-3.5 h-3.5" /> WhatsApp ile İlet
                    </a>
                  </div>
                </div>
              )}

              {resultState.mode === 'invite' && resultState.invitationUrl && (
                <div className="p-3.5 rounded-2xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark space-y-2">
                  <div className="text-[10px] font-bold uppercase text-text-muted">Şifre Belirleme / Davet Linki</div>
                  <div className="font-mono text-[11px] break-all">{resultState.invitationUrl}</div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => copyText(resultState.invitationUrl, 'inv')}
                      className="px-3.5 py-1.5 rounded-full bg-action text-white font-bold inline-flex items-center gap-1"
                    >
                      <Copy className="w-3.5 h-3.5" /> {copiedKey === 'inv' ? 'Kopyalandı!' : 'Davet Linkini Kopyala'}
                    </button>
                    <a
                      href={`https://wa.me/?text=${encodeURIComponent(`Merhaba, ${orgName || 'ekibimiz'} dijital kartvizitiniz oluşturuldu! Şifrenizi belirleyip kartvizitinizi ve lead’lerinizi yönetmek için tıklayın: ${resultState.invitationUrl}`)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3.5 py-1.5 rounded-full bg-emerald-600 text-white font-bold inline-flex items-center gap-1"
                    >
                      <MessageCircle className="w-3.5 h-3.5" /> WhatsApp’tan Gönder
                    </a>
                  </div>
                </div>
              )}
            </div>

            <div className="p-3 rounded-2xl bg-action/5 border border-action/20 text-[11px] text-text-secondary dark:text-text-secondary-dark leading-relaxed">
              İsterseniz <b>Kartı Düzenlemeye Geç</b> ile telefon, fotoğraf, link ve tasarımı hemen siz doldurabilir; isterseniz çalışanınızın kendi giriş yapıp bilgilerini tamamlaması için davet/giriş bilgilerini paylaşabilirsiniz.
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-full bg-surface dark:bg-surface-dark text-xs font-bold"
              >
                Panele Dön
              </button>
              <button
                type="button"
                onClick={() => {
                  const s = resultState.slug;
                  const uid = resultState.userId;
                  onClose();
                  if (onCreated) onCreated(s, uid, true);
                }}
                className="px-5 py-2 rounded-full bg-action text-white text-xs font-bold shadow-md"
              >
                Kartı Düzenlemeye Geç
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            {errMsg && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-900/25 border border-rose-200 dark:border-rose-800 text-xs font-bold text-rose-700 dark:text-rose-300">
                {errMsg}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">Ad</label>
                <input
                  type="text"
                  value={firstName}
                  onChange={(e) => handleNameChange(e.target.value, lastName)}
                  placeholder="Örn. Asya"
                  className="w-full px-3.5 py-2 rounded-xl bg-input-bg dark:bg-input-bg-dark border border-border dark:border-border-dark text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Soyad</label>
                <input
                  type="text"
                  value={lastName}
                  onChange={(e) => handleNameChange(firstName, e.target.value)}
                  placeholder="Örn. Ak"
                  className="w-full px-3.5 py-2 rounded-xl bg-input-bg dark:bg-input-bg-dark border border-border dark:border-border-dark text-sm"
                />
              </div>
            </div>

            <div className={`grid ${branches.length > 0 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'} gap-3`}>
              <div>
                <label className="block text-xs font-bold mb-1">Unvan / Görev</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Örn. Satış Temsilcisi"
                  className="w-full px-3.5 py-2 rounded-xl bg-input-bg dark:bg-input-bg-dark border border-border dark:border-border-dark text-sm"
                />
              </div>
              {branches.length > 0 && (
                <div>
                  <label className="block text-xs font-bold mb-1">Şube</label>
                  <select
                    value={branchId}
                    onChange={(e) => setBranchId(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl bg-input-bg dark:bg-input-bg-dark border border-border dark:border-border-dark text-sm"
                  >
                    <option value="">Şube Yok (Genel)</option>
                    {branches.map((b) => (
                      <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">Kartvizit URL *</label>
              <input
                type="text"
                required
                value={slug}
                onChange={(e) => { setSlugTouched(true); setSlug(e.target.value); }}
                placeholder="asya-ak"
                className="w-full px-3.5 py-2 rounded-xl bg-input-bg dark:bg-input-bg-dark border border-border dark:border-border-dark text-sm font-mono"
              />
              <div className="mt-1.5 px-3 py-1.5 rounded-xl bg-surface dark:bg-surface-dark border border-border-subtle dark:border-border-dark text-[11px] font-mono text-action truncate">
                {previewUrl}
              </div>
            </div>

            <div className="pt-1 space-y-2.5">
              <label className="block text-xs font-bold">Çalışan Panel Girişi Nasıl Olsun?</label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {[
                  { id: 'invite', label: 'Davet Maili', sub: 'Şifresini kendi belirler' },
                  { id: 'create_user', label: 'Şimdi Şifre Ver', sub: 'E-posta + şifre oluştur' },
                  { id: 'existing', label: 'Mevcut Hesaba', sub: 'Yönetici / mevcut üye' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setAccountMode(opt.id)}
                    className={`p-2.5 rounded-2xl border-2 text-left transition-all ${
                      accountMode === opt.id
                        ? 'border-action bg-action/5'
                        : 'border-border dark:border-border-dark hover:border-action/40'
                    }`}
                  >
                    <div className="text-xs font-extrabold">{opt.label}</div>
                    <div className="text-[10px] text-text-muted mt-0.5">{opt.sub}</div>
                  </button>
                ))}
              </div>

              {(accountMode === 'invite' || accountMode === 'create_user') && (
                <div className="p-3.5 rounded-2xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark space-y-2.5">
                  <div>
                    <label className="block text-[11px] font-bold mb-1">Çalışan E-Postası (Kullanıcı Adı) *</label>
                    <input
                      type="email"
                      required
                      value={empEmail}
                      onChange={(e) => setEmpEmail(e.target.value)}
                      placeholder="asya@firma.com"
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#141936] border border-border dark:border-border-dark text-sm"
                    />
                  </div>
                  {accountMode === 'create_user' && (
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-[11px] font-bold">Giriş Şifresi (min. 8 karakter) *</label>
                        <button
                          type="button"
                          onClick={() => { setEmpPassword(generateTempPassword()); setShowPass(true); }}
                          className="text-[11px] font-bold text-action hover:underline"
                        >
                          Rastgele Üret
                        </button>
                      </div>
                      <div className="relative">
                        <input
                          type={showPass ? 'text' : 'password'}
                          required
                          minLength={8}
                          value={empPassword}
                          onChange={(e) => setEmpPassword(e.target.value)}
                          placeholder="••••••••"
                          className="w-full px-3 py-2 pr-10 rounded-xl bg-white dark:bg-[#141936] border border-border dark:border-border-dark text-sm font-mono"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPass((v) => !v)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-muted"
                        >
                          {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {accountMode === 'existing' && (
                <div className="p-3.5 rounded-2xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark">
                  <label className="block text-[11px] font-bold mb-1">Kartın Bağlanacağı Hesap</label>
                  <select
                    value={selectedUserId}
                    onChange={(e) => setSelectedUserId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#141936] border border-border dark:border-border-dark text-sm"
                  >
                    {orgUsers.map((u) => (
                      <option key={u.userId} value={u.userId}>
                        {u.userEmail} ({u.userId === currentUserId ? 'Sizin Hesabınız' : (u.userRole === 'owner' ? 'Yönetici' : 'Üye')})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={onClose} className="px-4 py-2.5 rounded-full bg-surface dark:bg-surface-dark text-xs font-bold">
                İptal
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2.5 rounded-full bg-action text-white text-xs font-bold shadow-md disabled:opacity-50"
              >
                {submitting ? 'Oluşturuluyor...' : 'Oluştur'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );

  if (typeof document !== 'undefined') {
    return ReactDOM.createPortal(modalContent, document.body);
  }
  return modalContent;
}

/* ==========================================================================
   7. CARD ACCOUNT / BRANCH REASSIGNMENT MODAL (For existing cards)
   ========================================================================== */
export function CardAssignModal({
  card,
  onClose,
  apiCall,
  orgUsers = [],
  branches = [],
  orgName = '',
  orgSlug = '',
  onAssigned,
}) {
  const [mode, setMode] = useState('invite');
  const [email, setEmail] = useState(card?.email || '');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [targetUserId, setTargetUserId] = useState(card?.userId || orgUsers[0]?.userId || '');
  const [branchId, setBranchId] = useState(card?.branchId ? String(card.branchId) : '');
  const [saving, setSaving] = useState(false);
  const [errMsg, setErrMsg] = useState('');
  const [doneResult, setDoneResult] = useState(null);
  const [copied, setCopied] = useState(false);

  if (!card) return null;

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://kardly.site';
  const cardUrl = `${origin}/${orgSlug || card.orgSlug || 'firma'}/${card.slug}`;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrMsg('');
    setSaving(true);
    try {
      const payload = {
        mode,
        branchId: branchId ? parseInt(branchId, 10) : null,
        ...(mode === 'existing' ? { targetUserId } : { email: email.trim().toLowerCase() }),
        ...(mode === 'create_user' ? { password } : {}),
      };
      const res = await apiCall(`/api/admin/cards/${card.userId}/${card.slug}/assign`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json.error || 'İşlem başarısız oldu.');
      }
      if (onAssigned) onAssigned();
      if (mode === 'existing') {
        onClose();
      } else {
        setDoneResult({ mode, email: email.trim().toLowerCase(), password, ...json });
      }
    } catch (err) {
      setErrMsg(err.message || 'Bir hata oluştu.');
    } finally {
      setSaving(false);
    }
  };

  const modalContent = (
    <div className="fixed inset-0 z-[9995] flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-md">
      <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-3xl bg-white dark:bg-[#141936] border border-border dark:border-border-dark shadow-2xl p-6 space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-base font-extrabold">Çalışan Hesabı & Şube Ata</h3>
            <p className="text-xs text-text-muted mt-0.5">
              {card.name || card.slug} — şu an: <span className="font-semibold">{card.userEmail}</span>
            </p>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-full hover:bg-surface">
            <X className="w-4 h-4" />
          </button>
        </div>

        {doneResult ? (
          <div className="space-y-3 text-xs">
            <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 font-bold text-emerald-700 dark:text-emerald-300">
              {doneResult.mode === 'create_user'
                ? 'Kullanıcı hesabı oluşturuldu ve kartvizit bu hesaba aktarıldı!'
                : doneResult.alreadyRegistered
                  ? 'Kartvizit zaten kayıtlı çalışan hesabına aktarıldı!'
                  : 'Kartvizit davetle eşleştirildi!'}
            </div>
            {doneResult.warning && <p className="text-text-muted">{doneResult.warning}</p>}
            {doneResult.mode === 'create_user' && (
              <div className="p-3 rounded-2xl bg-surface dark:bg-surface-dark font-mono space-y-1">
                <div><b>Panel:</b> {origin}/login</div>
                <div><b>E-Posta:</b> {doneResult.email}</div>
                <div><b>Şifre:</b> {doneResult.password}</div>
              </div>
            )}
            {doneResult.invitationUrl && (
              <div className="p-3 rounded-2xl bg-surface dark:bg-surface-dark space-y-2">
                <div className="font-mono text-[11px] break-all">{doneResult.invitationUrl}</div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => { navigator.clipboard.writeText(doneResult.invitationUrl); setCopied(true); }}
                    className="px-3 py-1.5 rounded-full bg-action text-white font-bold"
                  >
                    {copied ? 'Kopyalandı!' : 'Davet Linkini Kopyala'}
                  </button>
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(`Merhaba, ${orgName || 'ekibimiz'} kartvizitiniz (${cardUrl}) için panel davet linkiniz: ${doneResult.invitationUrl}`)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3 py-1.5 rounded-full bg-emerald-600 text-white font-bold"
                  >
                    WhatsApp
                  </a>
                </div>
              </div>
            )}
            <button type="button" onClick={onClose} className="w-full py-2.5 rounded-full bg-action text-white font-bold">
              Tamam
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3.5">
            {errMsg && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-900/25 text-xs font-bold text-rose-600">
                {errMsg}
              </div>
            )}

            <div className="grid grid-cols-3 gap-1.5">
              {[
                { id: 'invite', label: 'Davet Maili' },
                { id: 'create_user', label: 'Şifre Oluştur' },
                { id: 'existing', label: 'Mevcut Üye' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMode(m.id)}
                  className={`py-2 px-2 rounded-xl text-xs font-bold border ${
                    mode === m.id ? 'border-action bg-action/10 text-action' : 'border-border dark:border-border-dark'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {mode === 'existing' ? (
              <div>
                <label className="block text-xs font-bold mb-1">Hedef Hesap</label>
                <select
                  value={targetUserId}
                  onChange={(e) => setTargetUserId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-input-bg dark:bg-input-bg-dark border border-border dark:border-border-dark text-sm"
                >
                  {orgUsers.map((u) => (
                    <option key={u.userId} value={u.userId}>
                      {u.userEmail} ({u.userRole === 'owner' ? 'Yönetici' : 'Üye'})
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <>
                <div>
                  <label className="block text-xs font-bold mb-1">Çalışan E-Postası *</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="calisan@firma.com"
                    className="w-full px-3 py-2 rounded-xl bg-input-bg dark:bg-input-bg-dark border border-border dark:border-border-dark text-sm"
                  />
                </div>
                {mode === 'create_user' && (
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-bold">Şifre (min. 8 karakter) *</label>
                      <button
                        type="button"
                        onClick={() => { setPassword(generateTempPassword()); setShowPass(true); }}
                        className="text-[11px] font-bold text-action hover:underline"
                      >
                        Rastgele Üret
                      </button>
                    </div>
                    <div className="relative">
                      <input
                        type={showPass ? 'text' : 'password'}
                        required
                        minLength={8}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full px-3 py-2 pr-9 rounded-xl bg-input-bg dark:bg-input-bg-dark border border-border dark:border-border-dark text-sm font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPass((v) => !v)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-muted"
                      >
                        {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}

            {branches.length > 0 && (
              <div>
                <label className="block text-xs font-bold mb-1">Şube</label>
                <select
                  value={branchId}
                  onChange={(e) => setBranchId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-input-bg dark:bg-input-bg-dark border border-border dark:border-border-dark text-sm"
                >
                  <option value="">Şube Yok (Genel)</option>
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={onClose} className="px-4 py-2 rounded-full bg-surface text-xs font-bold">
                İptal
              </button>
              <button type="submit" disabled={saving} className="px-5 py-2 rounded-full bg-action text-white text-xs font-bold">
                {saving ? 'Kaydediliyor...' : 'Kaydet & Ata'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );

  if (typeof document !== 'undefined') {
    return ReactDOM.createPortal(modalContent, document.body);
  }
  return modalContent;
}

