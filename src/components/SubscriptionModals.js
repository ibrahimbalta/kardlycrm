import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  CreditCard, Building2, Check, Clock, ShieldCheck, X,
  ArrowUpRight, AlertCircle, CheckCircle2, Sparkles, Receipt
} from 'lucide-react';
import { DEFAULT_PLANS, formatTry } from '../plans';

export function BillingCheckoutModal({
  plan,
  initialCycle = 'monthly',
  apiCall,
  showAlert,
  onClose,
  onSuccess,
}) {
  const [cycle, setCycle] = useState(initialCycle === 'yearly' ? 'yearly' : 'monthly');
  const [method, setMethod] = useState('bank_transfer');
  const [paytrEnabled, setPaytrEnabled] = useState(false);
  const [bankInfo, setBankInfo] = useState({
    recipient: 'Kardly Teknoloji A.Ş.',
    iban: 'TR12 0006 2000 0001 2345 6789 01',
  });
  const [iframeUrl, setIframeUrl] = useState('');
  const [transferNote, setTransferNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    apiCall('/api/billing/methods')
      .then((r) => (r.ok ? r.json() : null))
      .then((info) => {
        if (!active || !info) return;
        const pEnabled = Boolean(info.paytr?.enabled);
        setPaytrEnabled(pEnabled);
        if (info.bankTransfer) {
          setBankInfo({
            recipient: info.bankTransfer.recipient || 'Kardly Teknoloji A.Ş.',
            iban: info.bankTransfer.iban || 'TR12 0006 2000 0001 2345 6789 01',
          });
        }
        if (pEnabled) setMethod('paytr');
      })
      .catch(() => {});
    return () => { active = false; };
  }, []); // eslint-disable-line

  if (!plan) return null;

  const amount = cycle === 'yearly' ? Number(plan.price_yearly || 0) : Number(plan.price_monthly || 0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (amount > 0 && method === 'paytr') {
        const res = await apiCall('/api/billing/paytr/init', {
          method: 'POST',
          body: JSON.stringify({
            planKey: plan.plan_key,
            billingCycle: cycle,
          }),
        });
        const json = await res.json();
        if (!res.ok || !json.iframeUrl) {
          setError(json.error || 'PayTR ödeme oturumu başlatılamadı.');
          return;
        }
        setIframeUrl(json.iframeUrl);
        return;
      }

      const res = await apiCall('/api/billing/checkout', {
        method: 'POST',
        body: JSON.stringify({
          planKey: plan.plan_key,
          billingCycle: cycle,
          paymentMethod: 'bank_transfer',
          transferNote,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Ödeme işlemi tamamlanamadı.');
        return;
      }
      if (json.pendingApproval) {
        if (showAlert) showAlert('Havale/EFT bildiriminiz alındı. SaaS Süper Admin onayından sonra paketiniz aktifleşecektir.', 'info');
      } else {
        if (showAlert) showAlert(`${plan.name_tr} paketi ödemeniz alındı ve hesabınızda aktif edildi!`, 'success');
      }
      if (onSuccess) onSuccess(json);
      if (onClose) onClose();
    } catch (err) {
      setError('Sunucu ile bağlantı kurulurken hata oluştu.');
    } finally {
      setSubmitting(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[9999] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className={`bg-card dark:bg-card-dark w-full ${iframeUrl ? 'max-w-2xl' : 'max-w-lg'} rounded-3xl border border-border dark:border-border-dark shadow-2xl overflow-hidden`}>
        <div className="px-6 py-5 border-b border-border dark:border-border-dark flex items-center justify-between bg-surface/60 dark:bg-surface-dark/60">
          <div>
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-action">Paket Ödeme &amp; Aktivasyon</div>
            <h3 className="text-lg font-extrabold text-text-primary dark:text-text-primary-dark">
              {plan.name_tr} Paketi
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-surface dark:bg-surface-dark border border-border dark:border-border-dark flex items-center justify-center text-text-muted hover:text-text-primary"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {iframeUrl ? (
          <div className="p-4 sm:p-6 space-y-3">
            <div className="flex items-center justify-between text-xs text-text-muted">
              <span>PayTR Güvenli Ortak Ödeme Sayfası</span>
              <button
                type="button"
                onClick={() => setIframeUrl('')}
                className="font-bold text-action hover:underline"
              >
                &larr; Yöntem Seçimine Dön
              </button>
            </div>
            <iframe
              src={iframeUrl}
              id="paytriframe"
              title="PayTR Güvenli Ödeme"
              className="w-full h-[500px] border border-border dark:border-border-dark rounded-2xl bg-white"
              allow="payment"
            />
          </div>
        ) : (
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {Number(plan.price_monthly || 0) > 0 && (
            <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark">
              <button
                type="button"
                onClick={() => setCycle('monthly')}
                className={`py-2 px-3 rounded-xl text-xs font-bold transition-all ${
                  cycle === 'monthly'
                    ? 'bg-action text-white shadow'
                    : 'text-text-secondary dark:text-text-secondary-dark'
                }`}
              >
                Aylık · {formatTry(plan.price_monthly)}
              </button>
              <button
                type="button"
                onClick={() => setCycle('yearly')}
                className={`py-2 px-3 rounded-xl text-xs font-bold transition-all ${
                  cycle === 'yearly'
                    ? 'bg-action text-white shadow'
                    : 'text-text-secondary dark:text-text-secondary-dark'
                }`}
              >
                Yıllık · {formatTry(plan.price_yearly)}
              </button>
            </div>
          )}

          <div className="p-4 rounded-2xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark flex items-center justify-between">
            <div>
              <div className="text-xs text-text-muted dark:text-text-muted-dark">Ödenecek Tutar</div>
              <div className="text-2xl font-black text-text-primary dark:text-text-primary-dark mt-0.5">
                {formatTry(amount)}
              </div>
              <div className="text-[11px] text-text-muted mt-0.5">
                Kota: {plan.max_cards >= 9999 ? 'Sınırsız' : plan.max_cards} Kartvizit • {plan.max_branches >= 999 ? 'Sınırsız' : plan.max_branches} Şube
              </div>
            </div>
            <ShieldCheck className="w-9 h-9 text-emerald-500 shrink-0" />
          </div>

          {amount > 0 && (
            <>
              <div className="grid grid-cols-2 gap-2">
                {paytrEnabled ? (
                  <button
                    type="button"
                    onClick={() => setMethod('paytr')}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      method === 'paytr'
                        ? 'border-action bg-action/10 text-text-primary dark:text-text-primary-dark'
                        : 'border-border dark:border-border-dark bg-surface/50 dark:bg-surface-dark/50 text-text-muted'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-xs font-extrabold">
                      <CreditCard className="w-4 h-4 text-action" />
                      <span>PayTR Kart ile Öde</span>
                    </div>
                    <div className="text-[11px] opacity-80 mt-0.5">3D Secure · Anında aktivasyon</div>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled
                    title="Süper Admin -> PayTR & Ödeme Ayarları ekranından mağaza anahtarları girilince aktifleşir"
                    className="p-3 rounded-xl border border-border dark:border-border-dark bg-surface/40 dark:bg-surface-dark/30 text-left opacity-60 cursor-not-allowed"
                  >
                    <div className="flex items-center justify-between gap-1 text-xs font-extrabold text-text-muted">
                      <span className="inline-flex items-center gap-1.5">
                        <CreditCard className="w-4 h-4" />
                        <span>PayTR ile Öde</span>
                      </span>
                      <span className="px-1.5 py-0.5 rounded-full text-[9px] font-bold uppercase bg-border dark:bg-border-dark text-text-secondary">
                        Pasif
                      </span>
                    </div>
                    <div className="text-[11px] text-text-muted mt-0.5">Mağaza anahtarı bekleniyor</div>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setMethod('bank_transfer')}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    method === 'bank_transfer'
                      ? 'border-action bg-action/10 text-text-primary dark:text-text-primary-dark'
                      : 'border-border dark:border-border-dark bg-surface/50 dark:bg-surface-dark/50 text-text-muted'
                  }`}
                >
                  <div className="flex items-center gap-2 text-xs font-extrabold">
                    <Building2 className="w-4 h-4 text-action" />
                    <span>Havale / EFT</span>
                  </div>
                  <div className="text-[11px] opacity-80 mt-0.5">Süper Admin onaylı aktivasyon</div>
                </button>
              </div>

              {method === 'paytr' && paytrEnabled ? (
                <div className="p-4 rounded-2xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark text-xs space-y-1.5">
                  <div className="font-bold text-text-primary dark:text-text-primary-dark">PayTR Güvenli Sanal POS</div>
                  <p className="text-text-muted leading-relaxed">
                    Butona bastığınızda PayTR 3D Secure ödeme penceresi bu ekran içinde açılır; ödemeniz onaylandığında paketiniz otomatik olarak aktifleşir.
                  </p>
                </div>
              ) : (
                <div className="space-y-3 p-4 rounded-2xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark text-xs">
                  <div className="font-bold text-text-primary dark:text-text-primary-dark">Kurumsal Banka Hesap Bilgileri</div>
                  <div className="text-text-secondary dark:text-text-secondary-dark space-y-1">
                    <div><strong>Alıcı:</strong> {bankInfo.recipient}</div>
                    <div><strong>IBAN:</strong> <span className="font-mono select-all">{bankInfo.iban}</span></div>
                    <div><strong>Açıklama:</strong> Kurum Adınız - {plan.name_tr} Paketi</div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-text-secondary dark:text-text-secondary-dark mb-1">Dekont / Gönderici Adı Notu</label>
                    <input
                      type="text"
                      value={transferNote}
                      onChange={(e) => setTransferNote(e.target.value)}
                      placeholder="Örn: DenizBank EFT - İşlem Ref #8841"
                      className="w-full px-3.5 py-2 rounded-xl bg-card dark:bg-card-dark border border-border dark:border-border-dark text-xs"
                    />
                  </div>
                </div>
              )}
            </>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-900/30 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-200 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-xs font-bold text-text-secondary hover:bg-surface dark:hover:bg-surface-dark"
            >
              Vazgeç
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 rounded-xl bg-action hover:opacity-95 text-white text-xs font-extrabold inline-flex items-center gap-2 shadow-lg disabled:opacity-50"
            >
              <span>
                {submitting
                  ? 'İşleniyor...'
                  : amount === 0
                  ? 'Ücretsiz Pakete Geç'
                  : method === 'paytr' && paytrEnabled
                  ? `PayTR Güvenli Ödemeye Geç (${formatTry(amount)})`
                  : 'Havale Bildirimi Gönder'}
              </span>
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>
        </form>
        )}
      </div>
    </div>,
    document.body
  );
}

export function SubscriptionSettingsSection({
  settings,
  apiCall,
  showAlert,
  onPlanChanged,
  initialCheckoutPlan = null,
  initialCheckoutCycle = 'monthly',
}) {
  const [plans, setPlans] = useState(DEFAULT_PLANS);
  const [cycle, setCycle] = useState(initialCheckoutCycle === 'yearly' ? 'yearly' : 'monthly');
  const [checkoutPlan, setCheckoutPlan] = useState(null);
  const [orders, setOrders] = useState([]);
  const [autoOpened, setAutoOpened] = useState(false);

  const loadBillingData = () => {
    fetch('/api/plans')
      .then((r) => (r.ok ? r.json() : null))
      .then((list) => {
        if (Array.isArray(list) && list.length > 0) setPlans(list);
      })
      .catch(() => {});

    apiCall('/api/billing/orders')
      .then((r) => (r.ok ? r.json() : null))
      .then((list) => {
        if (Array.isArray(list)) setOrders(list);
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadBillingData();
    if (typeof window !== 'undefined') {
      const p = new URLSearchParams(window.location.search).get('paytr');
      if (p === 'ok') {
        if (showAlert) showAlert('PayTR ödemeniz alındı! Callback onayıyla paketiniz aktifleşecektir.', 'success');
        if (onPlanChanged) onPlanChanged();
      } else if (p === 'fail') {
        if (showAlert) showAlert('PayTR ödeme işlemi tamamlanamadı veya iptal edildi.', 'error');
      }
    }
  }, []); // eslint-disable-line

  useEffect(() => {
    if (!autoOpened && initialCheckoutPlan && plans.length > 0) {
      const target = plans.find((p) => p.plan_key === initialCheckoutPlan);
      if (target && target.plan_key !== (settings?.plan || 'starter')) {
        setCheckoutPlan(target);
      }
      setAutoOpened(true);
    }
  }, [initialCheckoutPlan, plans, settings?.plan, autoOpened]);

  const currentPlanKey = settings?.plan || 'starter';
  const currentPlanObj = plans.find((p) => p.plan_key === currentPlanKey) || plans[0];
  const usage = settings?._usage || { cardCount: 0, branchCount: 0, limits: { cards: 3, branches: 1 } };
  const maxCards = Number(usage.limits?.cards || currentPlanObj?.max_cards || 3);
  const maxBranches = Number(usage.limits?.branches || currentPlanObj?.max_branches || 1);
  const cardPct = maxCards >= 9999 ? 10 : Math.min(100, Math.round((usage.cardCount / Math.max(1, maxCards)) * 100));
  const branchPct = maxBranches >= 999 ? 10 : Math.min(100, Math.round((usage.branchCount / Math.max(1, maxBranches)) * 100));
  const pendingOrder = settings?._pendingOrder;

  return (
    <div className="bg-card dark:bg-card-dark rounded-2xl border border-border dark:border-border-dark p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-text-primary dark:text-text-primary-dark flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-action" />
            <span>Abonelik Paketi, Kota &amp; Ödeme</span>
          </h2>
          <p className="text-xs text-text-muted dark:text-text-muted-dark mt-0.5">
            Anasayfadaki paketlerden birini seçip ödeme yaptığınızda kartvizit ve şube kotanız anında aktifleşir.
          </p>
        </div>

        <div className="inline-flex items-center p-1 rounded-full bg-surface dark:bg-surface-dark border border-border dark:border-border-dark self-start">
          <button
            type="button"
            onClick={() => setCycle('monthly')}
            className={`px-3 py-1 rounded-full text-xs font-bold ${
              cycle === 'monthly' ? 'bg-action text-white' : 'text-text-muted'
            }`}
          >
            Aylık
          </button>
          <button
            type="button"
            onClick={() => setCycle('yearly')}
            className={`px-3 py-1 rounded-full text-xs font-bold ${
              cycle === 'yearly' ? 'bg-action text-white' : 'text-text-muted'
            }`}
          >
            Yıllık (%17 Avantaj)
          </button>
        </div>
      </div>

      {/* Active Plan & Live Quota Progress */}
      <div className="p-4 rounded-2xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-action/10 text-action flex items-center justify-center">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs text-text-muted dark:text-text-muted-dark">Aktif Abonelik</div>
              <div className="text-base font-extrabold text-text-primary dark:text-text-primary-dark flex items-center gap-2">
                <span>{currentPlanObj?.name_tr || currentPlanKey}</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                    settings?.plan_status === 'suspended'
                      ? 'bg-rose-500/15 text-rose-600'
                      : 'bg-emerald-500/15 text-emerald-600'
                  }`}
                >
                  {settings?.plan_status === 'suspended' ? 'Askıda' : 'Aktif'}
                </span>
              </div>
            </div>
          </div>

          {settings?.plan_expires_at && currentPlanKey !== 'starter' && (
            <div className="text-xs text-text-muted dark:text-text-muted-dark flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              <span>Geçerlilik: {new Date(settings.plan_expires_at).toLocaleDateString('tr-TR')}</span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-semibold">
              <span className="text-text-secondary dark:text-text-secondary-dark">Kartvizit Kullanımı</span>
              <span className="text-text-primary dark:text-text-primary-dark font-extrabold">
                {usage.cardCount} / {maxCards >= 9999 ? 'Sınırsız' : maxCards}
              </span>
            </div>
            <div className="h-2 rounded-full bg-card dark:bg-card-dark overflow-hidden border border-border dark:border-border-dark">
              <div
                className={`h-full rounded-full transition-all ${usage.cardCount >= maxCards ? 'bg-rose-500' : 'bg-action'}`}
                style={{ width: `${Math.max(4, cardPct)}%` }}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-semibold">
              <span className="text-text-secondary dark:text-text-secondary-dark">Şube Kullanımı</span>
              <span className="text-text-primary dark:text-text-primary-dark font-extrabold">
                {usage.branchCount} / {maxBranches >= 999 ? 'Sınırsız' : maxBranches}
              </span>
            </div>
            <div className="h-2 rounded-full bg-card dark:bg-card-dark overflow-hidden border border-border dark:border-border-dark">
              <div
                className={`h-full rounded-full transition-all ${usage.branchCount >= maxBranches ? 'bg-rose-500' : 'bg-emerald-500'}`}
                style={{ width: `${Math.max(4, branchPct)}%` }}
              />
            </div>
          </div>
        </div>

        {pendingOrder && (
          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-800 dark:text-amber-200 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 shrink-0" />
              <span>
                <strong>{pendingOrder.plan_key}</strong> paketi için <strong>{formatTry(pendingOrder.amount)}</strong> tutarında Havale/EFT bildiriminiz (Ref: {pendingOrder.payment_ref}) SaaS Süper Admin onayı bekliyor.
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Package Cards matching Homepage */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {plans.map((plan) => {
          const isCurrent = plan.plan_key === currentPlanKey;
          const price = cycle === 'yearly' ? plan.price_yearly : plan.price_monthly;
          const features = Array.isArray(plan.features_tr) ? plan.features_tr : [];

          return (
            <div
              key={plan.plan_key}
              className={`rounded-2xl p-5 flex flex-col justify-between border transition-all ${
                isCurrent
                  ? 'border-emerald-500/60 bg-emerald-500/5'
                  : plan.is_popular
                  ? 'border-action/60 bg-surface dark:bg-surface-dark shadow-sm'
                  : 'border-border dark:border-border-dark bg-surface/50 dark:bg-surface-dark/50'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="font-extrabold text-base text-text-primary dark:text-text-primary-dark">
                    {plan.name_tr}
                  </span>
                  {isCurrent ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/15 text-emerald-600 inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> Mevcut
                    </span>
                  ) : plan.badge_tr ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-action/15 text-action">
                      {plan.badge_tr}
                    </span>
                  ) : null}
                </div>

                <div className="text-2xl font-black text-text-primary dark:text-text-primary-dark mb-1">
                  {formatTry(price)}
                  {Number(price) > 0 && (
                    <span className="text-xs font-normal text-text-muted ml-1">
                      {cycle === 'yearly' ? '/ yıl' : '/ ay'}
                    </span>
                  )}
                </div>

                <div className="text-[11px] font-bold text-text-secondary dark:text-text-secondary-dark mb-3">
                  {plan.max_cards >= 9999 ? 'Sınırsız' : plan.max_cards} Kartvizit •{' '}
                  {plan.max_branches >= 999 ? 'Sınırsız' : plan.max_branches} Şube
                </div>

                <ul className="space-y-1.5 text-xs text-text-secondary dark:text-text-secondary-dark mb-4">
                  {features.slice(0, 4).map((f, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                disabled={isCurrent}
                onClick={() => setCheckoutPlan(plan)}
                className={`w-full py-2.5 px-4 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-all ${
                  isCurrent
                    ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 cursor-default'
                    : 'bg-action hover:opacity-95 text-white shadow'
                }`}
              >
                <span>
                  {isCurrent
                    ? 'Aktif Paketiniz'
                    : Number(price) === 0
                    ? 'Bu Pakete Geç'
                    : 'Paketi Seç & Öde'}
                </span>
                {!isCurrent && <ArrowUpRight className="w-3.5 h-3.5" />}
              </button>
            </div>
          );
        })}
      </div>

      {/* Recent Orders */}
      {orders.length > 0 && (
        <div className="pt-2 space-y-2">
          <div className="text-xs font-extrabold text-text-secondary dark:text-text-secondary-dark flex items-center gap-1.5">
            <Receipt className="w-3.5 h-3.5 text-action" />
            <span>Ödeme &amp; Sipariş Geçmişi</span>
          </div>
          <div className="overflow-x-auto rounded-xl border border-border dark:border-border-dark">
            <table className="w-full text-xs text-left">
              <thead className="bg-surface dark:bg-surface-dark text-text-muted">
                <tr>
                  <th className="px-3 py-2 font-bold">Referans</th>
                  <th className="px-3 py-2 font-bold">Paket</th>
                  <th className="px-3 py-2 font-bold">Tutar</th>
                  <th className="px-3 py-2 font-bold">Yöntem</th>
                  <th className="px-3 py-2 font-bold">Durum</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border dark:divide-border-dark">
                {orders.slice(0, 6).map((o) => (
                  <tr key={o.id}>
                    <td className="px-3 py-2 font-mono">{o.payment_ref || o.id.slice(0, 8)}</td>
                    <td className="px-3 py-2 font-semibold">{o.plan_name_tr || o.plan_key}</td>
                    <td className="px-3 py-2 font-bold">{formatTry(o.amount)}</td>
                    <td className="px-3 py-2">
                      {o.payment_method === 'paytr'
                        ? 'PayTR Sanal POS'
                        : o.payment_method === 'card'
                        ? `Kart (*${o.card_last4 || '****'})`
                        : o.payment_method === 'bank_transfer'
                        ? 'Havale / EFT'
                        : o.payment_method === 'super_admin'
                        ? 'Süper Admin'
                        : 'Ücretsiz'}
                    </td>
                    <td className="px-3 py-2">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          o.status === 'paid'
                            ? 'bg-emerald-500/15 text-emerald-600'
                            : o.status === 'pending_approval'
                            ? 'bg-amber-500/15 text-amber-600'
                            : 'bg-rose-500/15 text-rose-600'
                        }`}
                      >
                        {o.status === 'paid' ? 'Aktif / Ödendi' : o.status === 'pending_approval' ? 'Onay Bekliyor' : 'İptal'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {checkoutPlan && (
        <BillingCheckoutModal
          plan={checkoutPlan}
          initialCycle={cycle}
          apiCall={apiCall}
          showAlert={showAlert}
          onClose={() => setCheckoutPlan(null)}
          onSuccess={() => {
            loadBillingData();
            if (onPlanChanged) onPlanChanged();
          }}
        />
      )}
    </div>
  );
}
