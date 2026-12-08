import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  CreditCard, Building2, Check, Clock, ShieldCheck, X,
  ArrowUpRight, AlertCircle, CheckCircle2, Sparkles, Receipt
} from 'lucide-react';
import { DEFAULT_PLANS, formatTry, localizePlan } from '../plans';
import { TRANSLATIONS, useLang } from '../i18n';

export function BillingCheckoutModal({
  plan,
  initialCycle = 'yearly',
  apiCall,
  showAlert,
  onClose,
  onSuccess,
}) {
  const { lang } = useLang();
  const tBill = TRANSLATIONS[lang]?.billing || TRANSLATIONS.tr.billing;
  const localizedPlan = localizePlan(plan, lang) || { name: plan?.name_tr || plan?.plan_key };
  const [cycle, setCycle] = useState('yearly');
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
          setError(json.error || tBill.paytrInitFail);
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
        setError(json.error || tBill.checkoutFail);
        return;
      }
      if (json.pendingApproval) {
        if (showAlert) showAlert(tBill.bankNoticeOk, 'info');
      } else {
        if (showAlert) showAlert(`${localizedPlan.name} ${tBill.paymentSuccessSuffix}`, 'success');
      }
      if (onSuccess) onSuccess(json);
      if (onClose) onClose();
    } catch (err) {
      setError(tBill.connectionErr);
    } finally {
      setSubmitting(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[9999] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className={`bg-card dark:bg-card-dark w-full ${iframeUrl ? 'max-w-2xl' : 'max-w-lg'} rounded-3xl border border-border dark:border-border-dark shadow-2xl overflow-hidden`}>
        <div className="px-6 py-5 border-b border-border dark:border-border-dark flex items-center justify-between bg-surface/60 dark:bg-surface-dark/60">
          <div>
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-action">{tBill.modalHeaderTag}</div>
            <h3 className="text-lg font-extrabold text-text-primary dark:text-text-primary-dark">
              {localizedPlan.name} {tBill.modalPackageSuffix}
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
              <span>{tBill.paytrWindowTitle}</span>
              <button
                type="button"
                onClick={() => setIframeUrl('')}
                className="font-bold text-action hover:underline"
              >
                &larr; {tBill.backToMethods}
              </button>
            </div>
            <iframe
              src={iframeUrl}
              id="paytriframe"
              title={tBill.paytrFrameTitle}
              className="w-full h-[500px] border border-border dark:border-border-dark rounded-2xl bg-white"
              allow="payment"
            />
          </div>
        ) : (
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {Number(plan.price_yearly || 0) > 0 && Number(plan.price_monthly || 0) > 0 && Number(plan.price_monthly) !== Number(plan.price_yearly) && (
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
                {tBill.monthlyLabel} · {formatTry(plan.price_monthly, lang)}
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
                {tBill.yearlyLabel} · {formatTry(plan.price_yearly, lang)}
              </button>
            </div>
          )}

          <div className="p-4 rounded-2xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark flex items-center justify-between">
            <div>
              <div className="text-xs text-text-muted dark:text-text-muted-dark">
                {Number(amount) > 0 ? tBill.amountDueLabel : tBill.packageFeeLabel}
              </div>
              <div className="text-2xl font-black text-text-primary dark:text-text-primary-dark mt-0.5">
                {formatTry(amount, lang)}
                {Number(amount) > 0 && <span className="text-xs font-semibold text-text-muted ml-1">{tBill.perYear}</span>}
              </div>
              <div className="text-[11px] text-text-muted mt-0.5">
                {tBill.quotaPrefix}: {plan.max_cards >= 9999 ? tBill.unlimited : plan.max_cards} {tBill.cardsUnit} • {plan.max_branches >= 999 ? tBill.unlimited : plan.max_branches} {tBill.branchesUnit}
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
                      <span>{tBill.paytrCardTitle}</span>
                    </div>
                    <div className="text-[11px] opacity-80 mt-0.5">{tBill.paytrCardDesc}</div>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled
                    title={tBill.paytrPassiveTooltip}
                    className="p-3 rounded-xl border border-border dark:border-border-dark bg-surface/40 dark:bg-surface-dark/30 text-left opacity-60 cursor-not-allowed"
                  >
                    <div className="flex items-center justify-between gap-1 text-xs font-extrabold text-text-muted">
                      <span className="inline-flex items-center gap-1.5">
                        <CreditCard className="w-4 h-4" />
                        <span>{tBill.paytrPassiveTitle}</span>
                      </span>
                      <span className="px-1.5 py-0.5 rounded-full text-[9px] font-bold uppercase bg-border dark:bg-border-dark text-text-secondary">
                        {tBill.paytrPassiveBadge}
                      </span>
                    </div>
                    <div className="text-[11px] text-text-muted mt-0.5">{tBill.paytrPassiveDesc}</div>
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
                    <span>{tBill.bankTitle}</span>
                  </div>
                  <div className="text-[11px] opacity-80 mt-0.5">{tBill.bankDesc}</div>
                </button>
              </div>

              {method === 'paytr' && paytrEnabled ? (
                <div className="p-4 rounded-2xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark text-xs space-y-1.5">
                  <div className="font-bold text-text-primary dark:text-text-primary-dark">{tBill.paytrPosTitle}</div>
                  <p className="text-text-muted leading-relaxed">
                    {tBill.paytrPosDesc}
                  </p>
                </div>
              ) : (
                <div className="space-y-3 p-4 rounded-2xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark text-xs">
                  <div className="font-bold text-text-primary dark:text-text-primary-dark">{tBill.bankDetailsTitle}</div>
                  <div className="text-text-secondary dark:text-text-secondary-dark space-y-1">
                    <div><strong>{tBill.bankRecipientLabel}:</strong> {bankInfo.recipient}</div>
                    <div><strong>IBAN:</strong> <span className="font-mono select-all">{bankInfo.iban}</span></div>
                    <div><strong>{tBill.bankDescLabel}:</strong> {tBill.bankDescValuePrefix} - {localizedPlan.name} {tBill.modalPackageSuffix}</div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-text-secondary dark:text-text-secondary-dark mb-1">{tBill.transferNoteLabel}</label>
                    <input
                      type="text"
                      value={transferNote}
                      onChange={(e) => setTransferNote(e.target.value)}
                      placeholder={tBill.transferNotePlaceholder}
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
              {tBill.cancelBtn}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 rounded-xl bg-action hover:opacity-95 text-white text-xs font-extrabold inline-flex items-center gap-2 shadow-lg disabled:opacity-50"
            >
              <span>
                {submitting
                  ? tBill.processingBtn
                  : amount === 0
                  ? tBill.switchFreeConfirmBtn
                  : method === 'paytr' && paytrEnabled
                  ? `${tBill.payWithPaytrPrefix} (${formatTry(amount, lang)})`
                  : tBill.sendBankNoticeBtn}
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
  const { lang } = useLang();
  const tBill = TRANSLATIONS[lang]?.billing || TRANSLATIONS.tr.billing;
  const dateLocale = lang === 'en' ? 'en-US' : lang === 'de' ? 'de-DE' : 'tr-TR';
  const [plans, setPlans] = useState(DEFAULT_PLANS);
  const cycle = 'yearly';
  const [checkoutPlan, setCheckoutPlan] = useState(null);
  const [orders, setOrders] = useState([]);
  const [autoOpened, setAutoOpened] = useState(false);

  const loadBillingData = () => {
    fetch('/api/plans')
      .then((r) => (r.ok ? r.json() : null))
      .then((list) => {
        if (Array.isArray(list) && list.length > 0) setPlans(list.filter((p) => p.plan_key !== 'starter'));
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
        if (showAlert) showAlert(tBill.paytrOkAlert, 'success');
        if (onPlanChanged) onPlanChanged();
      } else if (p === 'fail') {
        if (showAlert) showAlert(tBill.paytrFailAlert, 'error');
      }
    }
  }, []); // eslint-disable-line

  useEffect(() => {
    if (!autoOpened && initialCheckoutPlan && plans.length > 0) {
      const target = plans.find((p) => p.plan_key === initialCheckoutPlan);
      if (target && target.plan_key !== (settings?.plan === 'enterprise' ? 'enterprise' : 'team')) {
        setCheckoutPlan(target);
      }
      setAutoOpened(true);
    }
  }, [initialCheckoutPlan, plans, settings?.plan, autoOpened]);

  const currentPlanKey = settings?.plan === 'enterprise' ? 'enterprise' : 'team';
  const currentPlanObj = plans.find((p) => p.plan_key === currentPlanKey) || plans[0];
  const localizedCurrentPlan = localizePlan(currentPlanObj, lang);
  const usage = settings?._usage || { cardCount: 0, branchCount: 0, limits: { cards: 50, branches: 10 } };
  const maxCards = Number(usage.limits?.cards || currentPlanObj?.max_cards || 50);
  const maxBranches = Number(usage.limits?.branches || currentPlanObj?.max_branches || 10);
  const cardPct = maxCards >= 9999 ? 10 : Math.min(100, Math.round((usage.cardCount / Math.max(1, maxCards)) * 100));
  const branchPct = maxBranches >= 999 ? 10 : Math.min(100, Math.round((usage.branchCount / Math.max(1, maxBranches)) * 100));
  const pendingOrder = settings?._pendingOrder;

  return (
    <div className="bg-card dark:bg-card-dark rounded-2xl border border-border dark:border-border-dark p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-text-primary dark:text-text-primary-dark flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-action" />
            <span>{tBill.title}</span>
          </h2>
          <p className="text-xs text-text-muted dark:text-text-muted-dark mt-0.5">
            {tBill.subtitle}
          </p>
        </div>
        <span className="px-3 py-1 rounded-full bg-surface dark:bg-surface-dark border border-border dark:border-border-dark text-xs font-bold text-text-secondary dark:text-text-secondary-dark self-start">
          {tBill.yearlyFixedBadge}
        </span>
      </div>

      {/* Active Plan & Live Quota Progress */}
      <div className="p-4 rounded-2xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-action/10 text-action flex items-center justify-center">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs text-text-muted dark:text-text-muted-dark">{tBill.activeSubLabel}</div>
              <div className="text-base font-extrabold text-text-primary dark:text-text-primary-dark flex items-center gap-2">
                <span>{localizedCurrentPlan?.name || currentPlanKey}</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                    settings?.plan_status === 'suspended'
                      ? 'bg-rose-500/15 text-rose-600'
                      : 'bg-emerald-500/15 text-emerald-600'
                  }`}
                >
                  {settings?.plan_status === 'suspended' ? tBill.statusSuspended : tBill.statusActive}
                </span>
              </div>
            </div>
          </div>

          {settings?.plan_expires_at && currentPlanKey === 'enterprise' && (
            <div className="text-xs text-text-muted dark:text-text-muted-dark flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              <span>{tBill.validUntil}: {new Date(settings.plan_expires_at).toLocaleDateString(dateLocale)}</span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-semibold">
              <span className="text-text-secondary dark:text-text-secondary-dark">{tBill.cardUsage}</span>
              <span className="text-text-primary dark:text-text-primary-dark font-extrabold">
                {usage.cardCount} / {maxCards >= 9999 ? tBill.unlimited : maxCards}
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
              <span className="text-text-secondary dark:text-text-secondary-dark">{tBill.branchUsage}</span>
              <span className="text-text-primary dark:text-text-primary-dark font-extrabold">
                {usage.branchCount} / {maxBranches >= 999 ? tBill.unlimited : maxBranches}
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
                <strong>{pendingOrder.plan_key}</strong> {tBill.pendingMsgBefore} <strong>{formatTry(pendingOrder.amount, lang)}</strong> {tBill.pendingMsgMid} {pendingOrder.payment_ref}{tBill.pendingMsgAfter}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Package Cards matching Homepage */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {plans.map((plan) => {
          const isCurrent = plan.plan_key === currentPlanKey;
          const price = cycle === 'yearly' ? plan.price_yearly : plan.price_monthly;
          const locPlan = localizePlan(plan, lang);
          const features = locPlan?.features || [];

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
                    {locPlan?.name || plan.name_tr}
                  </span>
                  {isCurrent ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/15 text-emerald-600 inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> {tBill.currentBadge}
                    </span>
                  ) : locPlan?.badge ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-action/15 text-action">
                      {locPlan.badge}
                    </span>
                  ) : null}
                </div>

                <div className="text-2xl font-black text-text-primary dark:text-text-primary-dark mb-1">
                  {formatTry(price, lang)}
                  {Number(price) > 0 && (
                    <span className="text-xs font-normal text-text-muted ml-1">
                      {cycle === 'yearly' ? tBill.perYear : tBill.perMonth}
                    </span>
                  )}
                </div>

                <div className="text-[11px] font-bold text-text-secondary dark:text-text-secondary-dark mb-3">
                  {plan.max_cards >= 9999 ? tBill.unlimited : plan.max_cards} {tBill.cardsUnit} •{' '}
                  {plan.max_branches >= 999 ? tBill.unlimited : plan.max_branches} {tBill.branchesUnit}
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
                    ? tBill.activePlanBtn
                    : Number(price) === 0
                    ? tBill.switchFreeBtn
                    : tBill.selectPayBtn}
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
            <span>{tBill.ordersTitle}</span>
          </div>
          <div className="overflow-x-auto rounded-xl border border-border dark:border-border-dark">
            <table className="w-full text-xs text-left">
              <thead className="bg-surface dark:bg-surface-dark text-text-muted">
                <tr>
                  <th className="px-3 py-2 font-bold">{tBill.colRef}</th>
                  <th className="px-3 py-2 font-bold">{tBill.colPlan}</th>
                  <th className="px-3 py-2 font-bold">{tBill.colAmount}</th>
                  <th className="px-3 py-2 font-bold">{tBill.colMethod}</th>
                  <th className="px-3 py-2 font-bold">{tBill.colStatus}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border dark:divide-border-dark">
                {orders.slice(0, 6).map((o) => {
                  const oPlan = localizePlan({ plan_key: o.plan_key, name_tr: o.plan_name_tr }, lang);
                  return (
                  <tr key={o.id}>
                    <td className="px-3 py-2 font-mono">{o.payment_ref || o.id.slice(0, 8)}</td>
                    <td className="px-3 py-2 font-semibold">{oPlan?.name || o.plan_name_tr || o.plan_key}</td>
                    <td className="px-3 py-2 font-bold">{formatTry(o.amount, lang)}</td>
                    <td className="px-3 py-2">
                      {o.payment_method === 'paytr'
                        ? tBill.methodPaytr
                        : o.payment_method === 'card'
                        ? `${tBill.methodCard} (*${o.card_last4 || '****'})`
                        : o.payment_method === 'bank_transfer'
                        ? tBill.methodBank
                        : o.payment_method === 'super_admin'
                        ? tBill.methodAdmin
                        : tBill.methodFree}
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
                        {o.status === 'paid' ? tBill.statusPaid : o.status === 'pending_approval' ? tBill.statusPending : tBill.statusCancelled}
                      </span>
                    </td>
                  </tr>
                  );
                })}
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
