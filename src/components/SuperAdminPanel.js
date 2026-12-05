import React, { useState, useEffect } from 'react';
import {
  ShieldCheck, Building2, CreditCard, Package, TrendingUp,
  Check, X, Search, RefreshCw, ArrowLeft, Clock, Users, CheckCircle2, Save, Settings
} from 'lucide-react';
import { formatTry } from '../plans';

export function SuperAdminPanel({ apiCall, showAlert, onNavigate, onLogout, currentUserEmail, hasOrganisation = false }) {
  const [tab, setTab] = useState('orgs');
  const [overview, setOverview] = useState(null);
  const [orgs, setOrgs] = useState([]);
  const [orders, setOrders] = useState([]);
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Modal state for assigning plan to an org
  const [assignOrg, setAssignOrg] = useState(null);
  const [assignForm, setAssignForm] = useState({
    planKey: 'team',
    planStatus: 'active',
    billingCycle: 'monthly',
    durationDays: 30,
  });
  const [savingAssign, setSavingAssign] = useState(false);

  // Plan editor state keyed by plan_key
  const [planEdits, setPlanEdits] = useState({});
  const [savingPlanKey, setSavingPlanKey] = useState(null);

  // Payment gateway (PayTR + Havale/EFT) settings state
  const [paySettings, setPaySettings] = useState({
    paytr_enabled: false,
    paytr_configured: false,
    paytr_merchant_id: '',
    paytr_merchant_key: '',
    paytr_merchant_salt: '',
    paytr_has_key: false,
    paytr_has_salt: false,
    paytr_test_mode: '1',
    bank_recipient: 'Kardly Teknoloji A.Ş.',
    bank_iban: '',
    smtp_configured: false,
    smtp_host: '',
    smtp_port: '587',
    smtp_secure: false,
    smtp_user: '',
    smtp_password: '',
    smtp_has_password: false,
    smtp_from: 'noreply@kardly.site',
    google_oauth_enabled: false,
    google_oauth_configured: false,
    google_client_id: '',
    google_client_secret: '',
    google_has_secret: false,
  });
  const [savingPaySettings, setSavingPaySettings] = useState(false);
  const [testEmailTo, setTestEmailTo] = useState('');
  const [sendingTestEmail, setSendingTestEmail] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [ovRes, orgRes, ordRes, payRes] = await Promise.all([
        apiCall('/api/super-admin/overview'),
        apiCall('/api/super-admin/organisations'),
        apiCall('/api/super-admin/orders'),
        apiCall('/api/super-admin/payment-settings'),
      ]);
      if (ovRes.ok) {
        const ov = await ovRes.json();
        setOverview(ov);
        if (Array.isArray(ov.plans)) {
          setPlans(ov.plans);
          const edits = {};
          ov.plans.forEach((p) => {
            edits[p.plan_key] = {
              ...p,
              featuresText: (p.features_tr || []).join('\n'),
            };
          });
          setPlanEdits(edits);
        }
      }
      if (orgRes.ok) {
        setOrgs(await orgRes.json());
      }
      if (ordRes.ok) {
        setOrders(await ordRes.json());
      }
      if (payRes.ok) {
        const ps = await payRes.json();
        setPaySettings((prev) => ({
          ...prev,
          ...ps,
          paytr_merchant_key: '',
          paytr_merchant_salt: '',
          smtp_password: '',
          google_client_secret: '',
        }));
      }
    } catch (e) {
      if (showAlert) showAlert('Süper Admin verileri yüklenemedi.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const openAssignModal = (org) => {
    setAssignOrg(org);
    const resolvedKey = org.planKey === 'enterprise' ? 'enterprise' : 'team';
    setAssignForm({
      planKey: resolvedKey,
      planStatus: org.planStatus || 'active',
      billingCycle: org.billingCycle || 'yearly',
      durationDays: 365,
    });
  };

  const handleAssignSave = async (e) => {
    e.preventDefault();
    if (!assignOrg) return;
    setSavingAssign(true);
    try {
      const res = await apiCall(`/api/super-admin/organisations/${assignOrg.id}/plan`, {
        method: 'PUT',
        body: JSON.stringify(assignForm),
      });
      const json = await res.json();
      if (!res.ok) {
        if (showAlert) showAlert(json.error || 'Atama yapılamadı.', 'error');
        return;
      }
      if (showAlert) showAlert(`${assignOrg.name} paketi güncellendi (${assignForm.planKey}).`, 'success');
      setAssignOrg(null);
      loadAll();
    } finally {
      setSavingAssign(false);
    }
  };

  const handleApproveOrder = async (order) => {
    const res = await apiCall(`/api/super-admin/orders/${order.id}/approve`, {
      method: 'POST',
      body: JSON.stringify({}),
    });
    if (res.ok) {
      if (showAlert) showAlert(`${order.org_name || 'Firma'} ödemesi onaylandı ve paket aktifleştirildi!`, 'success');
      loadAll();
    } else if (showAlert) {
      showAlert('Sipariş onaylanamadı.', 'error');
    }
  };

  const handleRejectOrder = async (order) => {
    const res = await apiCall(`/api/super-admin/orders/${order.id}/reject`, {
      method: 'POST',
      body: JSON.stringify({}),
    });
    if (res.ok) {
      if (showAlert) showAlert('Sipariş iptal edildi.', 'info');
      loadAll();
    }
  };

  const handleSavePlan = async (planKey) => {
    const edit = planEdits[planKey];
    if (!edit) return;
    setSavingPlanKey(planKey);
    try {
      const res = await apiCall(`/api/super-admin/plans/${planKey}`, {
        method: 'PUT',
        body: JSON.stringify({
          name_tr: edit.name_tr,
          badge_tr: edit.badge_tr,
          description_tr: edit.description_tr,
          price_monthly: Number(edit.price_monthly),
          price_yearly: Number(edit.price_yearly),
          max_cards: Number(edit.max_cards),
          max_branches: Number(edit.max_branches),
          is_popular: Boolean(edit.is_popular),
          is_active: edit.is_active !== false,
          features_tr: (edit.featuresText || '').split('\n').map((s) => s.trim()).filter(Boolean),
        }),
      });
      const json = await res.json();
      if (res.ok) {
        if (showAlert) showAlert(`${edit.name_tr} paketi güncellendi — Anasayfa ve Ayarlar senkronize.`, 'success');
        loadAll();
      } else if (showAlert) {
        showAlert(json.error || 'Paket güncellenemedi.', 'error');
      }
    } finally {
      setSavingPlanKey(null);
    }
  };

  const handleSavePaymentSettings = async (e) => {
    e.preventDefault();
    setSavingPaySettings(true);
    try {
      const res = await apiCall('/api/super-admin/payment-settings', {
        method: 'PUT',
        body: JSON.stringify(paySettings),
      });
      const json = await res.json();
      if (res.ok) {
        setPaySettings((prev) => ({
          ...prev,
          ...json,
          paytr_merchant_key: '',
          paytr_merchant_salt: '',
          smtp_password: '',
          google_client_secret: '',
        }));
        if (showAlert) {
          showAlert('Platform ödeme, SMTP ve Google ayarları kaydedildi!', 'success');
        }
      } else if (showAlert) {
        showAlert(json.error || 'Ayarlar kaydedilemedi.', 'error');
      }
    } finally {
      setSavingPaySettings(false);
    }
  };

  const handleSendTestEmail = async () => {
    if (!testEmailTo.trim()) {
      if (showAlert) showAlert('Lütfen test için alıcı e-posta adresi girin.', 'error');
      return;
    }
    setSendingTestEmail(true);
    try {
      const res = await apiCall('/api/super-admin/test-email', {
        method: 'POST',
        body: JSON.stringify({ toEmail: testEmailTo.trim() }),
      });
      const json = await res.json();
      if (res.ok) {
        if (showAlert) showAlert(`Test e-postası gönderildi (${testEmailTo.trim()})!`, 'success');
      } else if (showAlert) {
        showAlert(json.error || 'Test e-postası gönderilemedi.', 'error');
      }
    } finally {
      setSendingTestEmail(false);
    }
  };

  const filteredOrgs = orgs.filter((o) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      (o.name || '').toLowerCase().includes(q) ||
      (o.slug || '').toLowerCase().includes(q) ||
      (o.ownerEmail || '').toLowerCase().includes(q) ||
      (o.customDomain || '').toLowerCase().includes(q)
    );
  });

  const pendingOrders = orders.filter((o) => o.status === 'pending_approval');

  return (
    <div className="min-h-screen bg-main dark:bg-main-dark text-text-primary dark:text-text-primary-dark">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 backdrop-blur-xl bg-card/90 dark:bg-card-dark/90 border-b border-border dark:border-border-dark">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#F43F7A] to-[#7C3AED] text-white flex items-center justify-center shadow shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs sm:text-sm font-extrabold truncate">Kardly SaaS Süper Admin</div>
              <div className="text-[10px] sm:text-[11px] text-text-muted truncate">{currentUserEmail || 'Platform Yöneticisi'}</div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={loadAll}
              className="p-2 sm:px-3 sm:py-2 rounded-xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark text-xs font-bold inline-flex items-center gap-1.5 hover:border-action shrink-0"
              aria-label="Yenile"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Yenile</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate(hasOrganisation ? '/people' : '/')}
              className="px-2.5 sm:px-3 py-2 rounded-xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark text-xs font-bold inline-flex items-center gap-1.5 hover:border-action whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden xs:inline sm:hidden">{hasOrganisation ? 'Panel' : 'Anasayfa'}</span>
              <span className="hidden sm:inline">{hasOrganisation ? 'Kurum Paneli' : 'Anasayfa'}</span>
              <span className="xs:hidden">Panel</span>
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="px-2.5 sm:px-3 py-2 rounded-xl bg-rose-500/10 text-rose-600 text-xs font-bold whitespace-nowrap shrink-0"
            >
              Çıkış
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* KPI Strip */}
        {overview && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div className="p-4 rounded-2xl bg-card dark:bg-card-dark border border-border dark:border-border-dark">
              <div className="text-[11px] font-bold text-text-muted">Toplam Kurum</div>
              <div className="text-2xl font-black mt-1">{overview.totalOrgs}</div>
            </div>
            <div className="p-4 rounded-2xl bg-card dark:bg-card-dark border border-border dark:border-border-dark">
              <div className="text-[11px] font-bold text-text-muted">Ücretli Abone</div>
              <div className="text-2xl font-black text-emerald-600 mt-1">{overview.activePaidOrgs}</div>
            </div>
            <div className="p-4 rounded-2xl bg-card dark:bg-card-dark border border-border dark:border-border-dark">
              <div className="text-[11px] font-bold text-text-muted">Tahmini MRR</div>
              <div className="text-2xl font-black text-action mt-1">{formatTry(overview.estimatedMrr)}</div>
            </div>
            <div className="p-4 rounded-2xl bg-card dark:bg-card-dark border border-border dark:border-border-dark">
              <div className="text-[11px] font-bold text-text-muted">Toplam Tahsilat</div>
              <div className="text-2xl font-black mt-1">{formatTry(overview.totalRevenue)}</div>
            </div>
            <div className="p-4 rounded-2xl bg-card dark:bg-card-dark border border-border dark:border-border-dark">
              <div className="text-[11px] font-bold text-text-muted">Onay Bekleyen</div>
              <div className="text-2xl font-black text-amber-500 mt-1">{overview.pendingOrdersCount}</div>
            </div>
            <div className="p-4 rounded-2xl bg-card dark:bg-card-dark border border-border dark:border-border-dark">
              <div className="text-[11px] font-bold text-text-muted">Toplam Kartvizit</div>
              <div className="text-2xl font-black mt-1">{overview.totalCards}</div>
            </div>
          </div>
        )}

        {/* Mobile Colorful Square Navigation Grid */}
        <div className="grid grid-cols-2 gap-2.5 sm:hidden">
          {[
            { id: 'orgs', label: `Firmalar (${orgs.length})`, icon: Building2, grad: 'from-rose-500 to-pink-600' },
            { id: 'orders', label: `Ödemeler${pendingOrders.length > 0 ? ` (${pendingOrders.length})` : ''}`, icon: CreditCard, grad: 'from-violet-600 to-indigo-600' },
            { id: 'plans', label: 'Paket & Fiyat', icon: Package, grad: 'from-emerald-500 to-teal-600' },
            { id: 'gateway', label: 'Ödeme, SMTP & API', icon: Settings, grad: 'from-amber-500 to-orange-600' },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`p-3.5 rounded-2xl bg-gradient-to-br ${item.grad} text-white flex flex-col items-center justify-center gap-1.5 shadow-md transition-all active:scale-95 ${
                  active ? 'ring-4 ring-action/40 dark:ring-white/80' : 'opacity-90'
                }`}
              >
                <span className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </span>
                <span className="text-xs font-extrabold text-center">{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Desktop Navigation Tabs */}
        <div className="hidden sm:flex flex-wrap items-center gap-2 border-b border-border dark:border-border-dark pb-3">
          {[
            { id: 'orgs', label: `Firmalar & Abonelikler (${orgs.length})`, icon: Building2 },
            { id: 'orders', label: `Ödeme & Havale Onayları${pendingOrders.length > 0 ? ` (${pendingOrders.length} Bekleyen)` : ''}`, icon: CreditCard },
            { id: 'plans', label: 'Paketler & Fiyat Yönetimi', icon: Package },
            { id: 'gateway', label: 'Ödeme, SMTP & Google', icon: Settings },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`px-4 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-2 transition-all ${
                  active
                    ? 'bg-action text-white shadow'
                    : 'bg-card dark:bg-card-dark border border-border dark:border-border-dark text-text-secondary hover:border-action'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: ORGANISATIONS & QUOTAS */}
        {tab === 'orgs' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Kurum adı, slug, sahip e-posta veya domain ara..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-card dark:bg-card-dark border border-border dark:border-border-dark text-sm"
                />
              </div>
            </div>

            <div className="bg-card dark:bg-card-dark rounded-2xl border border-border dark:border-border-dark overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-surface dark:bg-surface-dark text-text-muted border-b border-border dark:border-border-dark">
                  <tr>
                    <th className="px-4 py-3 font-bold">Kurum &amp; Slug</th>
                    <th className="px-4 py-3 font-bold">Yönetici E-Posta</th>
                    <th className="px-4 py-3 font-bold">Aktif Paket</th>
                    <th className="px-4 py-3 font-bold">Kota Kullanımı</th>
                    <th className="px-4 py-3 font-bold">Durum</th>
                    <th className="px-4 py-3 font-bold text-right">İşlem</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border dark:divide-border-dark">
                  {filteredOrgs.map((org) => (
                    <tr key={org.id} className="hover:bg-surface/40 dark:hover:bg-surface-dark/40">
                      <td className="px-4 py-3">
                        <div className="font-extrabold text-sm">{org.name}</div>
                        <div className="text-[11px] text-text-muted font-mono">/{org.slug}</div>
                        {org.customDomain && (
                          <div className="text-[10px] text-action font-semibold">{org.customDomain}</div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-text-secondary dark:text-text-secondary-dark">{org.ownerEmail}</td>
                      <td className="px-4 py-3">
                        <span className="px-2.5 py-1 rounded-full bg-action/10 text-action font-extrabold">
                          {org.planName}
                        </span>
                        {org.expiresAt && org.planKey === 'enterprise' && (
                          <div className="text-[10px] text-text-muted mt-1">
                            Bitiş: {new Date(org.expiresAt).toLocaleDateString('tr-TR')}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 font-semibold">
                        <div>
                          Kartvizit: {org.cardCount} / {org.limits?.cards >= 9999 ? '∞' : org.limits?.cards}
                        </div>
                        <div className="text-[11px] text-text-muted">
                          Şube: {org.branchCount} / {org.limits?.branches >= 999 ? '∞' : org.limits?.branches}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            org.planStatus === 'suspended'
                              ? 'bg-rose-500/15 text-rose-600'
                              : org.planStatus === 'pending_payment'
                              ? 'bg-amber-500/15 text-amber-600'
                              : 'bg-emerald-500/15 text-emerald-600'
                          }`}
                        >
                          {org.planStatus === 'suspended'
                            ? 'Askıda'
                            : org.planStatus === 'pending_payment'
                            ? 'Ödeme Bekliyor'
                            : 'Aktif'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => openAssignModal(org)}
                          className="px-3 py-1.5 rounded-xl bg-action text-white font-bold hover:opacity-90"
                        >
                          Paket / Durum Ata
                        </button>
                      </td>
                    </tr>
                  ))}
                  {filteredOrgs.length === 0 && (
                    <tr>
                      <td colSpan="6" className="px-4 py-8 text-center text-text-muted">
                        Eşleşen firma bulunamadı.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: ORDERS & APPROVALS */}
        {tab === 'orders' && (
          <div className="bg-card dark:bg-card-dark rounded-2xl border border-border dark:border-border-dark overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-surface dark:bg-surface-dark text-text-muted border-b border-border dark:border-border-dark">
                <tr>
                  <th className="px-4 py-3 font-bold">Ref / Tarih</th>
                  <th className="px-4 py-3 font-bold">Kurum</th>
                  <th className="px-4 py-3 font-bold">Paket &amp; Dönem</th>
                  <th className="px-4 py-3 font-bold">Tutar &amp; Yöntem</th>
                  <th className="px-4 py-3 font-bold">Not</th>
                  <th className="px-4 py-3 font-bold">Durum</th>
                  <th className="px-4 py-3 font-bold text-right">Onay</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border dark:divide-border-dark">
                {orders.map((o) => (
                  <tr key={o.id} className={o.status === 'pending_approval' ? 'bg-amber-500/5' : ''}>
                    <td className="px-4 py-3">
                      <div className="font-mono font-bold">{o.payment_ref || o.id.slice(0, 8)}</div>
                      <div className="text-[10px] text-text-muted">{new Date(o.created_at).toLocaleString('tr-TR')}</div>
                    </td>
                    <td className="px-4 py-3 font-bold">{o.org_name || o.organisation_id}</td>
                    <td className="px-4 py-3">
                      <span className="font-bold">{o.plan_name_tr || o.plan_key}</span>
                      <span className="text-text-muted ml-1">({o.billing_cycle === 'yearly' ? 'Yıllık' : 'Aylık'})</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-extrabold">{formatTry(o.amount)}</div>
                      <div className="text-[10px] text-text-muted">
                        {o.payment_method === 'paytr'
                          ? 'PayTR Sanal POS'
                          : o.payment_method === 'bank_transfer'
                          ? 'Havale / EFT'
                          : o.payment_method === 'card'
                          ? `Kredi Kartı (*${o.card_last4 || '****'})`
                          : o.payment_method === 'super_admin'
                          ? 'Süper Admin Ataması'
                          : 'Ücretsiz'}
                      </div>
                    </td>
                    <td className="px-4 py-3 max-w-[220px] truncate" title={o.notes || ''}>{o.notes || '-'}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          o.status === 'paid'
                            ? 'bg-emerald-500/15 text-emerald-600'
                            : o.status === 'pending_approval'
                            ? 'bg-amber-500/15 text-amber-600'
                            : 'bg-rose-500/15 text-rose-600'
                        }`}
                      >
                        {o.status === 'paid' ? 'Onaylandı / Ödendi' : o.status === 'pending_approval' ? 'Onay Bekliyor' : 'İptal'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {o.status === 'pending_approval' ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleApproveOrder(o)}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-bold inline-flex items-center gap-1 hover:bg-emerald-700"
                          >
                            <Check className="w-3.5 h-3.5" /> Onayla
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRejectOrder(o)}
                            className="px-2.5 py-1.5 rounded-lg bg-rose-500/15 text-rose-600 font-bold hover:bg-rose-500/25"
                          >
                            Reddet
                          </button>
                        </div>
                      ) : (
                        <span className="text-text-muted">—</span>
                      )}
                    </td>
                  </tr>
                ))}
                {orders.length === 0 && (
                  <tr>
                    <td colSpan="7" className="px-4 py-8 text-center text-text-muted">
                      Henüz sipariş veya ödeme kaydı yok.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* TAB 3: PLAN CATALOG MANAGEMENT */}
        {tab === 'plans' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {plans.filter((p) => p.plan_key !== 'starter').map((p) => {
              const edit = planEdits[p.plan_key] || {};
              return (
                <div
                  key={p.plan_key}
                  className="bg-card dark:bg-card-dark rounded-2xl border border-border dark:border-border-dark p-5 space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <div className="text-xs font-mono font-bold uppercase text-action">{p.plan_key}</div>
                    <label className="inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(edit.is_popular)}
                        onChange={(e) =>
                          setPlanEdits((prev) => ({
                            ...prev,
                            [p.plan_key]: { ...edit, is_popular: e.target.checked },
                          }))
                        }
                      />
                      <span>Popüler Etiketi</span>
                    </label>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-text-muted mb-1">Paket Adı</label>
                      <input
                        type="text"
                        value={edit.name_tr || ''}
                        onChange={(e) =>
                          setPlanEdits((prev) => ({ ...prev, [p.plan_key]: { ...edit, name_tr: e.target.value } }))
                        }
                        className="w-full px-3 py-2 rounded-xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark text-xs font-bold"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-text-muted mb-1">Rozet</label>
                      <input
                        type="text"
                        value={edit.badge_tr || ''}
                        onChange={(e) =>
                          setPlanEdits((prev) => ({ ...prev, [p.plan_key]: { ...edit, badge_tr: e.target.value } }))
                        }
                        className="w-full px-3 py-2 rounded-xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-text-muted mb-1">Aylık Fiyat (₺)</label>
                      <input
                        type="number"
                        min="0"
                        value={edit.price_monthly ?? 0}
                        onChange={(e) =>
                          setPlanEdits((prev) => ({ ...prev, [p.plan_key]: { ...edit, price_monthly: e.target.value } }))
                        }
                        className="w-full px-3 py-2 rounded-xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark text-xs font-bold"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-text-muted mb-1">Yıllık Fiyat (₺)</label>
                      <input
                        type="number"
                        min="0"
                        value={edit.price_yearly ?? 0}
                        onChange={(e) =>
                          setPlanEdits((prev) => ({ ...prev, [p.plan_key]: { ...edit, price_yearly: e.target.value } }))
                        }
                        className="w-full px-3 py-2 rounded-xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark text-xs font-bold"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-text-muted mb-1">Maks. Kartvizit</label>
                      <input
                        type="number"
                        min="1"
                        value={edit.max_cards ?? 3}
                        onChange={(e) =>
                          setPlanEdits((prev) => ({ ...prev, [p.plan_key]: { ...edit, max_cards: e.target.value } }))
                        }
                        className="w-full px-3 py-2 rounded-xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark text-xs font-bold"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-text-muted mb-1">Maks. Şube</label>
                      <input
                        type="number"
                        min="1"
                        value={edit.max_branches ?? 1}
                        onChange={(e) =>
                          setPlanEdits((prev) => ({ ...prev, [p.plan_key]: { ...edit, max_branches: e.target.value } }))
                        }
                        className="w-full px-3 py-2 rounded-xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark text-xs font-bold"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-text-muted mb-1">Özellikler (Her satıra 1 madde)</label>
                    <textarea
                      rows={5}
                      value={edit.featuresText || ''}
                      onChange={(e) =>
                        setPlanEdits((prev) => ({ ...prev, [p.plan_key]: { ...edit, featuresText: e.target.value } }))
                      }
                      className="w-full px-3 py-2 rounded-xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark text-xs leading-relaxed"
                    />
                  </div>

                  <button
                    type="button"
                    disabled={savingPlanKey === p.plan_key}
                    onClick={() => handleSavePlan(p.plan_key)}
                    className="w-full py-2.5 rounded-xl bg-action text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 hover:opacity-95 disabled:opacity-50"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{savingPlanKey === p.plan_key ? 'Kaydediliyor...' : 'Paketi Güncelle'}</span>
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* TAB 4: PAYTR & PAYMENT GATEWAY SETTINGS */}
        {tab === 'gateway' && (
          <form onSubmit={handleSavePaymentSettings} className="max-w-3xl space-y-6">
            <div className="bg-card dark:bg-card-dark rounded-2xl border border-border dark:border-border-dark p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-extrabold">PayTR iFrame Sanal POS Entegrasyonu</h2>
                  <p className="text-xs text-text-muted mt-0.5">
                    PayTR Mağaza Panelinizdeki API bilgilerini girdiğinizde müşteriler kredi/banka kartıyla anında paket satın alabilir.
                  </p>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-extrabold ${
                    paySettings.paytr_configured
                      ? 'bg-emerald-500/15 text-emerald-600'
                      : 'bg-amber-500/15 text-amber-600'
                  }`}
                >
                  {paySettings.paytr_configured ? 'PayTR Aktif' : 'Anahtar Bekliyor (Pasif)'}
                </span>
              </div>

              <label className="flex items-center gap-3 p-3.5 rounded-xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(paySettings.paytr_enabled)}
                  onChange={(e) => setPaySettings((p) => ({ ...p, paytr_enabled: e.target.checked }))}
                  className="w-4 h-4 text-action rounded"
                />
                <div>
                  <div className="text-sm font-bold">PayTR Kart ile Ödemeyi Etkinleştir</div>
                  <div className="text-[11px] text-text-muted">Mağaza No, Key ve Salt giriliyse checkout modalında PayTR iFrame açılır.</div>
                </div>
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold mb-1">Mağaza No (merchant_id)</label>
                  <input
                    type="text"
                    value={paySettings.paytr_merchant_id || ''}
                    onChange={(e) => setPaySettings((p) => ({ ...p, paytr_merchant_id: e.target.value }))}
                    placeholder="Örn. 123456"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Çalışma Modu</label>
                  <select
                    value={paySettings.paytr_test_mode || '1'}
                    onChange={(e) => setPaySettings((p) => ({ ...p, paytr_test_mode: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark text-sm"
                  >
                    <option value="1">Test Modu (test_mode = 1)</option>
                    <option value="0">Canlı Ortam (Production)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold mb-1">
                    Mağaza Parolası (merchant_key) {paySettings.paytr_has_key && <span className="text-emerald-600">• Kayıtlı</span>}
                  </label>
                  <input
                    type="password"
                    value={paySettings.paytr_merchant_key || ''}
                    onChange={(e) => setPaySettings((p) => ({ ...p, paytr_merchant_key: e.target.value }))}
                    placeholder={paySettings.paytr_has_key ? 'Değiştirmek için yeni değer girin' : 'PayTR merchant_key'}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">
                    Mağaza Gizli Anahtarı (merchant_salt) {paySettings.paytr_has_salt && <span className="text-emerald-600">• Kayıtlı</span>}
                  </label>
                  <input
                    type="password"
                    value={paySettings.paytr_merchant_salt || ''}
                    onChange={(e) => setPaySettings((p) => ({ ...p, paytr_merchant_salt: e.target.value }))}
                    placeholder={paySettings.paytr_has_salt ? 'Değiştirmek için yeni değer girin' : 'PayTR merchant_salt'}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark text-sm font-mono"
                  />
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark text-xs space-y-1">
                <div className="font-bold">PayTR Bildirim (Callback) URL</div>
                <div className="font-mono text-action break-all select-all">
                  {typeof window !== 'undefined' ? `${window.location.origin}/api/billing/paytr/callback` : '/api/billing/paytr/callback'}
                </div>
                <div className="text-[11px] text-text-muted">
                  PayTR Mağaza Paneli &rarr; Ayarlar &rarr; Bildirim URL alanına bu adresi yapıştırın.
                </div>
              </div>
            </div>

            {/* Kurumsal Havale / EFT */}
            <div className="bg-card dark:bg-card-dark rounded-2xl border border-border dark:border-border-dark p-6 space-y-4">
              <h2 className="text-base font-extrabold">Kurumsal Havale / EFT Hesap Bilgileri</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold mb-1">Alıcı Unvan</label>
                  <input
                    type="text"
                    value={paySettings.bank_recipient || ''}
                    onChange={(e) => setPaySettings((p) => ({ ...p, bank_recipient: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">IBAN</label>
                  <input
                    type="text"
                    value={paySettings.bank_iban || ''}
                    onChange={(e) => setPaySettings((p) => ({ ...p, bank_iban: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark text-sm font-mono"
                  />
                </div>
              </div>
            </div>

            {/* SMTP E-Posta (Şifre Sıfırlama & Bildirimler) */}
            <div className="bg-card dark:bg-card-dark rounded-2xl border border-border dark:border-border-dark p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-extrabold">E-Posta (SMTP / HTTPS API) Ayarları</h2>
                  <p className="text-xs text-text-muted mt-0.5">
                    VPS port engeliniz varsa{' '}
                    <button
                      type="button"
                      onClick={() =>
                        setPaySettings((p) => ({
                          ...p,
                          smtp_host: 'api.brevo.com',
                          smtp_port: '443',
                          smtp_secure: true,
                          smtp_user: 'brevo-api',
                        }))
                      }
                      className="text-action font-extrabold underline"
                    >
                      Brevo HTTPS API (443 Port Engelsiz)
                    </button>{' '}
                    seçip şifre kutusuna Brevo <strong>API Key (xkeysib-...)</strong> yapıştırabilirsiniz.
                  </p>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-extrabold ${
                    paySettings.smtp_configured
                      ? 'bg-emerald-500/15 text-emerald-600'
                      : 'bg-amber-500/15 text-amber-600'
                  }`}
                >
                  {paySettings.smtp_configured ? 'SMTP Aktif' : 'SMTP Tanımsız'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold mb-1">SMTP Host</label>
                  <input
                    type="text"
                    value={paySettings.smtp_host || ''}
                    onChange={(e) => setPaySettings((p) => ({ ...p, smtp_host: e.target.value }))}
                    placeholder="Örn. smtp.gmail.com veya smtp.brevo.com"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Port</label>
                  <input
                    type="number"
                    value={paySettings.smtp_port || '587'}
                    onChange={(e) => setPaySettings((p) => ({ ...p, smtp_port: e.target.value }))}
                    placeholder="587"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark text-sm font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold mb-1">SMTP Kullanıcı Adı</label>
                  <input
                    type="text"
                    value={paySettings.smtp_user || ''}
                    onChange={(e) => setPaySettings((p) => ({ ...p, smtp_user: e.target.value }))}
                    placeholder="ornek@alanadiniz.com"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">
                    SMTP Şifre / Uygulama Şifresi {paySettings.smtp_has_password && <span className="text-emerald-600">• Kayıtlı</span>}
                  </label>
                  <input
                    type="password"
                    value={paySettings.smtp_password || ''}
                    onChange={(e) => setPaySettings((p) => ({ ...p, smtp_password: e.target.value }))}
                    placeholder={paySettings.smtp_has_password ? 'Değiştirmek için yeni şifre girin' : 'Gmail App Password veya SMTP şifresi'}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                <div>
                  <label className="block text-xs font-bold mb-1">Gönderici E-Posta (From)</label>
                  <input
                    type="text"
                    value={paySettings.smtp_from || ''}
                    onChange={(e) => setPaySettings((p) => ({ ...p, smtp_from: e.target.value }))}
                    placeholder="noreply@kardly.site"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark text-sm"
                  />
                </div>
                <label className="flex items-center gap-2 text-xs font-bold cursor-pointer pt-5">
                  <input
                    type="checkbox"
                    checked={Boolean(paySettings.smtp_secure)}
                    onChange={(e) => setPaySettings((p) => ({ ...p, smtp_secure: e.target.checked }))}
                    className="w-4 h-4 text-action rounded"
                  />
                  <span>SSL/TLS Kullan (465 portu için işaretleyin)</span>
                </label>
              </div>

              <div className="pt-2 border-t border-border dark:border-border-dark flex flex-col sm:flex-row gap-2">
                <input
                  type="email"
                  value={testEmailTo}
                  onChange={(e) => setTestEmailTo(e.target.value)}
                  placeholder="Test maili alacak adres (örn. sizin@gmail.com)"
                  className="flex-1 px-3.5 py-2 rounded-xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark text-xs"
                />
                <button
                  type="button"
                  disabled={sendingTestEmail}
                  onClick={handleSendTestEmail}
                  className="px-4 py-2 rounded-xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark text-xs font-extrabold hover:border-action whitespace-nowrap"
                >
                  {sendingTestEmail ? 'Gönderiliyor...' : 'Test E-postası Gönder'}
                </button>
              </div>
            </div>

            {/* Google OAuth 2.0 Giriş Ayarları */}
            <div className="bg-card dark:bg-card-dark rounded-2xl border border-border dark:border-border-dark p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-extrabold">Google ile Giriş / Kayıt (OAuth 2.0)</h2>
                  <p className="text-xs text-text-muted mt-0.5">
                    Google Cloud Console Client ID &amp; Secret girildiğinde giriş ve kayıt sayfalarındaki Google butonu aktifleşir.
                  </p>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-extrabold ${
                    paySettings.google_oauth_configured
                      ? 'bg-emerald-500/15 text-emerald-600'
                      : 'bg-amber-500/15 text-amber-600'
                  }`}
                >
                  {paySettings.google_oauth_configured ? 'Google Giriş Aktif' : 'Anahtar Bekliyor'}
                </span>
              </div>

              <label className="flex items-center gap-3 p-3.5 rounded-xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(paySettings.google_oauth_enabled)}
                  onChange={(e) => setPaySettings((p) => ({ ...p, google_oauth_enabled: e.target.checked }))}
                  className="w-4 h-4 text-action rounded"
                />
                <span className="text-sm font-bold">Google ile Tek Tıkla Giriş ve Kaydı Etkinleştir</span>
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold mb-1">Google Client ID</label>
                  <input
                    type="text"
                    value={paySettings.google_client_id || ''}
                    onChange={(e) => setPaySettings((p) => ({ ...p, google_client_id: e.target.value }))}
                    placeholder="123456-abc.apps.googleusercontent.com"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">
                    Google Client Secret {paySettings.google_has_secret && <span className="text-emerald-600">• Kayıtlı</span>}
                  </label>
                  <input
                    type="password"
                    value={paySettings.google_client_secret || ''}
                    onChange={(e) => setPaySettings((p) => ({ ...p, google_client_secret: e.target.value }))}
                    placeholder={paySettings.google_has_secret ? 'Değiştirmek için yeni secret girin' : 'GOCSPX-...'}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark text-sm font-mono"
                  />
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark text-xs space-y-1">
                <div className="font-bold">Google Cloud Authorized Redirect URI</div>
                <div className="font-mono text-action break-all select-all">
                  {typeof window !== 'undefined' ? `${window.location.origin}/api/auth/google/callback` : '/api/auth/google/callback'}
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={savingPaySettings}
                  className="px-6 py-2.5 rounded-xl bg-action text-white text-xs font-extrabold inline-flex items-center gap-2 hover:opacity-95 disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  <span>{savingPaySettings ? 'Kaydediliyor...' : 'Tüm Platform Ayarlarını Kaydet'}</span>
                </button>
              </div>
            </div>
          </form>
        )}
      </main>

      {/* Assign Org Plan Modal */}
      {assignOrg && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-card dark:bg-card-dark w-full max-w-md rounded-2xl border border-border dark:border-border-dark p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-base">{assignOrg.name} — Paket Ataması</h3>
              <button type="button" onClick={() => setAssignOrg(null)} className="text-text-muted hover:text-text-primary">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAssignSave} className="space-y-4">
              <div>
                <label className="block text-xs font-bold mb-1">Abonelik Paketi</label>
                <select
                  value={assignForm.planKey}
                  onChange={(e) => setAssignForm((f) => ({ ...f, planKey: e.target.value }))}
                  className="w-full px-3 py-2.5 rounded-xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark text-sm"
                >
                  {plans.map((pl) => (
                    <option key={pl.plan_key} value={pl.plan_key}>
                      {pl.name_tr} ({pl.max_cards >= 9999 ? 'Sınırsız' : pl.max_cards} Kart)
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1">Durum</label>
                  <select
                    value={assignForm.planStatus}
                    onChange={(e) => setAssignForm((f) => ({ ...f, planStatus: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark text-sm"
                  >
                    <option value="active">Aktif</option>
                    <option value="pending_payment">Ödeme Bekliyor</option>
                    <option value="suspended">Askıda</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Süre (Gün)</label>
                  <input
                    type="number"
                    min="1"
                    max="3650"
                    value={assignForm.durationDays}
                    onChange={(e) => setAssignForm((f) => ({ ...f, durationDays: parseInt(e.target.value, 10) || 30 }))}
                    className="w-full px-3 py-2.5 rounded-xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark text-sm"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setAssignOrg(null)} className="px-4 py-2 rounded-xl text-xs font-bold">
                  İptal
                </button>
                <button
                  type="submit"
                  disabled={savingAssign}
                  className="px-5 py-2 rounded-xl bg-action text-white text-xs font-extrabold"
                >
                  {savingAssign ? 'Kaydediliyor...' : 'Atamayı Kaydet'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
