import { useEffect, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  Star, Image as ImageIcon, Clock, MapPin, Calendar, PoundSterling,
  Send, X, CheckCircle2, Bell, Hourglass, TrendingUp, CircleCheck, CircleX,
  Search, Mail, Phone, BadgeCheck, CircleDot, MessageSquare, ClipboardCheck,
} from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { adminApiClient } from '@/lib/api';
import { useAdminSpecialRequestMessages, useAdminSpecialRequests, useAdminMessageUnreadSummary } from '@/lib/dashboardQueries';
import { formatDate, formatDateTime, formatPrice } from '@/lib/format';
import type { SpecialRequest, SpecialRequestStatus } from '@/lib/types';
import { TableSkeleton, EmptyState, Notice } from '@/components/ui/Feedback';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog, Modal } from '@/components/ui/Modal';
import { SpecialRequestChat } from '@/components/dashboard/SpecialRequestChat';

const STATUS_OPTIONS: { value: SpecialRequestStatus; label: string }[] = [
  { value: 'pending', label: 'Pending' },
  { value: 'under_review', label: 'Under review' },
  { value: 'awaiting_payment', label: 'Awaiting payment' },
  { value: 'paid', label: 'Paid' },
  { value: 'completed', label: 'Completed' },
  { value: 'declined', label: 'Declined' },
];

const statusClasses: Record<SpecialRequestStatus, string> = {
  pending: 'bg-amber-50 text-amber-700 ring-amber-200',
  under_review: 'bg-blue-50 text-blue-700 ring-blue-200',
  quoted: 'bg-blue-50 text-blue-700 ring-blue-200',
  awaiting_payment: 'bg-success-light text-success-dark ring-green-200',
  accepted: 'bg-success-light text-success-dark ring-green-200',
  paid: 'bg-success-light text-success-dark ring-green-200',
  confirmed: 'bg-success-light text-success-dark ring-green-200',
  in_progress: 'bg-champagne-100 text-champagne-800 ring-champagne-200',
  completed: 'bg-champagne-100 text-champagne-800 ring-champagne-200',
  declined: 'bg-error-light text-error-dark ring-red-200',
  rejected: 'bg-error-light text-error-dark ring-red-200',
  closed: 'bg-ivory-200 text-charcoal-700 ring-line',
  cancelled: 'bg-ivory-200 text-charcoal-700 ring-line',
};

const REVIEW_CONFIRM_TEXT =
  'I have reviewed this special request, confirmed that the requested service can be fulfilled, and verified the proposed booking price.';

const CHECKLIST = [
  { key: 'requirements', label: 'Customer requirements and description' },
  { key: 'schedule', label: 'Shoot type, preferred date and time' },
  { key: 'location', label: 'Location' },
  { key: 'images', label: 'Uploaded reference pictures (or confirmed none)' },
  { key: 'fulfillable', label: 'Service can be fulfilled as requested' },
] as const;

function customerName(r: SpecialRequest) {
  return r.customers ? `${r.customers.first_name} ${r.customers.last_name}`.trim() : 'Customer';
}

function initials(r: SpecialRequest) {
  if (!r.customers) return '?';
  return `${r.customers.first_name[0] ?? ''}${r.customers.last_name[0] ?? ''}`.toUpperCase();
}

function hasProfile(r: SpecialRequest) {
  const c = r.customers;
  if (!c) return false;
  return Boolean(c.avatar_url || c.phone);
}

function parsePositiveGbp(raw: string): string | null {
  const value = raw.trim();
  if (!value || !/^\d+(\.\d{1,2})?$/.test(value)) return null;
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? value : null;
}

export function AdminSpecialRequestsPage() {
  const { data, isLoading } = useAdminSpecialRequests();
  const queryClient = useQueryClient();
  const reduce = useReducedMotion();
  const [filter, setFilter] = useState<'all' | SpecialRequestStatus>('all');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<SpecialRequest | null>(null);
  const [quotePrice, setQuotePrice] = useState('');
  const [adminNote, setAdminNote] = useState('');
  const [status, setStatus] = useState<SpecialRequestStatus>('under_review');
  const [saving, setSaving] = useState(false);
  const [acceptingId, setAcceptingId] = useState<string | null>(null);
  const [decliningId, setDecliningId] = useState<string | null>(null);
  const [declineTarget, setDeclineTarget] = useState<SpecialRequest | null>(null);
  const [declineReason, setDeclineReason] = useState('');
  const [completingId, setCompletingId] = useState<string | null>(null);
  const [completeTarget, setCompleteTarget] = useState<SpecialRequest | null>(null);

  // Mandatory review workflow state.
  const [reviewTarget, setReviewTarget] = useState<SpecialRequest | null>(null);
  const [reviewPrice, setReviewPrice] = useState('');
  const [reviewMessage, setReviewMessage] = useState('');
  const [reviewChecks, setReviewChecks] = useState<Record<string, boolean>>({});
  const [reviewConfirmed, setReviewConfirmed] = useState(false);
  const [reviewError, setReviewError] = useState('');
  const [confirmTarget, setConfirmTarget] = useState<SpecialRequest | null>(null);

  const selectedId = selected?.id;
  const messagesQuery = useAdminSpecialRequestMessages(selectedId, Boolean(selectedId));
  const { data: unreadSummary } = useAdminMessageUnreadSummary();

  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const all = useMemo(() => data ?? [], [data]);
  const counts = useMemo(() => ({
    all: all.length,
    pending: all.filter((r) => r.status === 'pending').length,
    awaiting_payment: all.filter((r) => r.status === 'awaiting_payment').length,
    paid: all.filter((r) => r.status === 'paid' || r.status === 'confirmed' || r.status === 'in_progress').length,
    completed: all.filter((r) => r.status === 'completed').length,
  }), [all]);

  const items = useMemo(() => {
    const q = search.trim().toLowerCase();
    return all.filter((r) => {
      if (filter !== 'all' && r.status !== filter) return false;
      if (!q) return true;
      const name = customerName(r).toLowerCase();
      const email = (r.customers?.email ?? '').toLowerCase();
      const phone = (r.customers?.phone ?? '').toLowerCase();
      const shoot = (r.shoot_type ?? '').toLowerCase();
      return name.includes(q) || email.includes(q) || phone.includes(q) || shoot.includes(q);
    });
  }, [all, filter, search]);

  // Deep-link: /admin/dashboard/special-requests?request=<id>
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('request');
    if (!id || !all.length) return;
    const found = all.find((r) => r.id === id);
    if (found) open(found);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [all.length]);

  const open = (r: SpecialRequest) => {
    setSelected(r);
    setQuotePrice(r.quoted_price_pence != null ? (r.quoted_price_pence / 100).toFixed(2) : '');
    setAdminNote(r.admin_note ?? '');
    setStatus(r.status === 'pending' ? 'under_review' : r.status === 'quoted' ? 'quoted' : 'under_review');
    setError('');
    setNotice('');
  };

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-special-requests'] });
    queryClient.invalidateQueries({ queryKey: ['customer-notifications'] });
    queryClient.invalidateQueries({ queryKey: ['admin-payments'] });
    queryClient.invalidateQueries({ queryKey: ['admin-inbox-notifications'] });
    queryClient.invalidateQueries({ queryKey: ['admin-inbox-unread'] });
  };

  const openReview = (r: SpecialRequest) => {
    setReviewTarget(r);
    setReviewPrice(r.quoted_price_pence != null ? (r.quoted_price_pence / 100).toFixed(2) : '');
    setReviewMessage(r.admin_note ?? '');
    setReviewChecks({});
    setReviewConfirmed(false);
    setReviewError('');
  };

  const closeReview = () => {
    setReviewTarget(null);
    setReviewError('');
  };

  const validReviewPrice = parsePositiveGbp(reviewPrice);
  const allChecklistChecked = CHECKLIST.every((item) => Boolean(reviewChecks[item.key]));
  const canProceedToConfirm = Boolean(reviewTarget && validReviewPrice && allChecklistChecked && reviewConfirmed);

  const continueToConfirm = () => {
    if (!reviewTarget) return;
    if (!validReviewPrice) return setReviewError('Enter a valid positive booking price in GBP (e.g. 150.00).');
    if (!allChecklistChecked) return setReviewError('Confirm every review checklist item before proceeding.');
    if (!reviewConfirmed) return setReviewError('You must tick the review confirmation checkbox.');
    setReviewError('');
    setConfirmTarget(reviewTarget);
  };

  const confirmAccept = async () => {
    const r = confirmTarget;
    const priceGbp = validReviewPrice;
    if (!r || !priceGbp) return;
    setAcceptingId(r.id);
    setError('');
    setNotice('');
    try {
      const res = await adminApiClient.post<{ ok: boolean; request: SpecialRequest }>(
        `/admin/special-requests/${r.id}/accept`,
        { price_gbp: priceGbp, admin_note: reviewMessage.trim(), review_confirmed: true }
      );
      setConfirmTarget(null);
      closeReview();
      if (selected?.id === r.id) {
        setSelected(res.request);
        setQuotePrice(res.request.quoted_price_pence != null ? (res.request.quoted_price_pence / 100).toFixed(2) : '');
        setAdminNote(res.request.admin_note ?? '');
        setStatus('under_review');
      }
      setNotice(`${customerName(r)} has been notified that this request is accepted and awaiting payment of £${priceGbp}.`);
      refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not accept this request.');
      setConfirmTarget(null);
    } finally {
      setAcceptingId(null);
    }
  };

  const save = async () => {
    if (!selected) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const payload: Record<string, unknown> = {
        status,
        admin_note: adminNote.trim() || null,
      };
      if (quotePrice.trim() !== '') {
        const gbp = parsePositiveGbp(quotePrice);
        if (!gbp) {
          setError('Enter a valid positive price in GBP (e.g. 150.00).');
          setSaving(false);
          return;
        }
        payload.price_gbp = gbp;
      }
      const updated = await adminApiClient.patch<SpecialRequest>(
        `/admin/special-requests/${selected.id}`,
        payload
      );
      setSelected(updated);
      setNotice('Request updated. The customer was notified.');
      refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update this request.');
    } finally {
      setSaving(false);
    }
  };

  const confirmDecline = async () => {
    const r = declineTarget;
    if (!r) return;
    setDecliningId(r.id);
    setError('');
    setNotice('');
    try {
      const res = await adminApiClient.post<{ ok: boolean; request: SpecialRequest }>(
        `/admin/special-requests/${r.id}/notify-declined`,
        { admin_note: declineReason.trim(), rejection_reason: declineReason.trim() }
      );
      if (selected?.id === r.id) {
        setSelected(res.request);
        setAdminNote(res.request.admin_note ?? '');
      }
      setDeclineTarget(null);
      setDeclineReason('');
      setNotice(`${customerName(r)} has been notified that this request was declined.`);
      refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send the decline notice.');
    } finally {
      setDecliningId(null);
    }
  };

  const confirmComplete = async () => {
    const r = completeTarget;
    if (!r) return;
    setCompletingId(r.id);
    setError('');
    setNotice('');
    try {
      const note = selected?.id === r.id ? adminNote.trim() : '';
      const res = await adminApiClient.post<{ ok: boolean; request: SpecialRequest }>(
        `/admin/special-requests/${r.id}/notify-completed`,
        { admin_note: note }
      );
      if (selected?.id === r.id) {
        setSelected(res.request);
        setAdminNote(res.request.admin_note ?? '');
      }
      setCompleteTarget(null);
      setNotice(`${customerName(r)} has been notified that this request is completed.`);
      refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not mark this request as completed.');
    } finally {
      setCompletingId(null);
    }
  };

  const stats = [
    { label: 'All requests', value: counts.all, icon: Star, tone: 'bg-ivory-100 text-charcoal', filter: 'all' as const },
    { label: 'Pending', value: counts.pending, icon: Hourglass, tone: 'bg-amber-50 text-amber-700', filter: 'pending' as const },
    { label: 'Awaiting payment', value: counts.awaiting_payment, icon: PoundSterling, tone: 'bg-success-light text-success-dark', filter: 'awaiting_payment' as const },
    { label: 'Paid / Completed', value: counts.paid + counts.completed, icon: BadgeCheck, tone: 'bg-champagne-100 text-champagne-800', filter: 'paid' as const },
  ];

  return (
    <motion.div initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-champagne-700">Custom bookings</p>
          <h1 className="mt-2 font-display text-2xl font-semibold tracking-tight text-charcoal sm:text-3xl">Special shoot requests</h1>
          <p className="mt-1.5 text-sm text-muted">Review custom shoot requests, confirm requirements and price, then accept and notify customers.</p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-4 py-2 text-xs text-muted shadow-sm">
          <Bell className="h-4 w-4 text-champagne-600" />
          Acceptance requires a completed review
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => {
          const Icon = s.icon;
          const active = filter === s.filter;
          return (
            <button
              key={s.label}
              onClick={() => setFilter(s.filter)}
              className={`flex items-center gap-4 rounded-2xl border p-4 text-left shadow-card transition-all ${active ? 'border-champagne-400 ring-1 ring-champagne-300' : 'border-line bg-white hover:border-champagne-300'}`}
            >
              <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${s.tone}`}><Icon className="h-5 w-5" /></span>
              <span className="min-w-0">
                <span className="block text-2xl font-semibold text-charcoal">{s.value}</span>
                <span className="block text-xs text-muted">{s.label}</span>
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-4 shadow-card sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {(['all', ...STATUS_OPTIONS.map((s) => s.value)] as const).map((v) => (
            <button
              key={v}
              onClick={() => setFilter(v)}
              className={`rounded-full px-3.5 py-2 text-[11px] font-semibold uppercase tracking-wide2 transition-all ${filter === v ? 'bg-charcoal text-ivory-100 shadow-sm' : 'border border-line bg-ivory-50 text-charcoal-700 hover:border-champagne-300 hover:bg-white'}`}
            >
              {v === 'all' ? 'All' : STATUS_OPTIONS.find((s) => s.value === v)?.label}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, shoot..."
            className="min-h-11 w-full rounded-full border border-line bg-ivory-50 py-2.5 pl-10 pr-4 text-sm text-charcoal placeholder:text-muted/70 focus:border-champagne-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-champagne-200"
            aria-label="Search special requests by name"
          />
        </div>
      </div>

      {error && <Notice tone="error" message={error} />}
      {notice && <Notice tone="success" message={notice} />}

      {isLoading ? <TableSkeleton rows={5} /> : items.length === 0 ? (
        <EmptyState icon={<Star className="h-6 w-6" />} title="No special requests" description="When customers submit a custom shoot request, it will appear here." />
      ) : (
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_420px]">
          <div className="space-y-4">
            {items.map((r) => {
              const canAccept = ['pending', 'under_review', 'quoted'].includes(r.status) && r.payment_status !== 'paid';
              const canComplete = ['paid', 'confirmed', 'in_progress'].includes(r.status);
              const canDecline = ['pending', 'under_review', 'quoted', 'awaiting_payment'].includes(r.status);
              return (
                <div
                  key={r.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => open(r)}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(r); } }}
                  className={`flex cursor-pointer gap-4 rounded-2xl border p-4 text-left shadow-card transition-all sm:p-5 ${selected?.id === r.id ? 'border-champagne-400 bg-champagne-50/30 ring-1 ring-champagne-300' : 'border-line bg-white hover:border-champagne-300'}`}
                >
                  <div className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-ivory-100 ring-1 ring-line">
                    {r.reference_image_url ? (
                      <img src={r.reference_image_url} alt={r.shoot_type} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full items-center justify-center text-muted"><ImageIcon className="h-6 w-6" /></div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex min-w-0 items-start gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-charcoal text-xs font-semibold text-champagne-300">{initials(r)}</span>
                        <div className="min-w-0">
                          <p className="font-display text-lg font-semibold text-charcoal">{r.shoot_type}</p>
                          <p className="mt-1 text-xs text-muted">{customerName(r)} · {formatDateTime(r.created_at)}</p>
                        </div>
                      </div>
                      <span className={`inline-flex rounded-full px-3 py-1 text-[11px] font-semibold capitalize ring-1 ${statusClasses[r.status]}`}>{r.status.replace('_', ' ')}</span>
                    </div>
                    <p className="mt-3 line-clamp-2 text-sm leading-6 text-muted">{r.description}</p>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
                        {r.preferred_date && <span className="inline-flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5" />{formatDate(r.preferred_date)}</span>}
                        {r.location && <span className="inline-flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" />{r.location}</span>}
                        {r.quoted_price_pence != null && <span className="inline-flex items-center gap-1.5 font-medium text-charcoal"><PoundSterling className="h-3.5 w-3.5" />{formatPrice(r.quoted_price_pence, r.currency)}</span>}
                        {r.accepted_at && <span className="inline-flex items-center gap-1.5 text-success-dark"><CircleCheck className="h-3.5 w-3.5" />Accepted {formatDate(r.accepted_at)}</span>}
                        {r.paid_at && <span className="inline-flex items-center gap-1.5 text-success-dark"><BadgeCheck className="h-3.5 w-3.5" />Paid {formatDate(r.paid_at)}</span>}
                      </div>
                      <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          disabled={!canAccept}
                          onClick={() => openReview(r)}
                          title="Review requirements, set price and accept"
                          className="inline-flex h-7 items-center gap-1 rounded-full border border-success/20 bg-success-light/70 px-2.5 text-[10px] font-semibold uppercase tracking-wide2 text-success-dark transition-colors hover:bg-success-light disabled:opacity-45"
                        >
                          <ClipboardCheck className="h-3 w-3" />
                          Review Request
                        </button>
                        <button
                          type="button"
                          disabled={completingId === r.id || !canComplete}
                          onClick={() => setCompleteTarget(r)}
                          title="Mark as completed"
                          className="inline-flex h-7 items-center gap-1 rounded-full border border-champagne-200 bg-champagne-50 px-2.5 text-[10px] font-semibold uppercase tracking-wide2 text-champagne-800 transition-colors hover:bg-champagne-100 disabled:opacity-45"
                        >
                          <BadgeCheck className="h-3 w-3" />
                          Done
                        </button>
                        <button
                          type="button"
                          disabled={decliningId === r.id || !canDecline}
                          onClick={() => { setDeclineTarget(r); setDeclineReason(''); }}
                          title="Decline and notify customer"
                          className="inline-flex h-7 items-center gap-1 rounded-full border border-error/20 bg-error-light/60 px-2.5 text-[10px] font-semibold uppercase tracking-wide2 text-error-dark transition-colors hover:bg-error-light disabled:opacity-45"
                        >
                          <CircleX className="h-3 w-3" />
                          Decline
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="rounded-2xl border border-line bg-white p-6 shadow-card xl:sticky xl:top-24 xl:max-h-[calc(100vh-8rem)] xl:self-start xl:overflow-y-auto">
            {!selected ? (
              <div className="py-10 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-ivory-100 text-muted"><Star className="h-5 w-5" /></div>
                <p className="mt-4 font-medium text-charcoal">Select a request</p>
                <p className="mt-2 text-sm text-muted">Choose a request to review full details, pictures and messages.</p>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-champagne-700">Request details</p>
                    <h2 className="mt-2 font-display text-xl font-semibold text-charcoal">{selected.shoot_type}</h2>
                    <p className="mt-1 truncate text-sm text-muted">{customerName(selected)} · {selected.customers?.email}</p>
                  </div>
                  <button onClick={() => setSelected(null)} className="shrink-0 rounded-full p-2 text-muted hover:bg-ivory-100 hover:text-charcoal" aria-label="Close details"><X className="h-4 w-4" /></button>
                </div>

                <span className={`inline-flex rounded-full px-3 py-1 text-[11px] font-semibold capitalize ring-1 ${statusClasses[selected.status]}`}>{selected.status.replace('_', ' ')}</span>

                {selected.reference_image_url && (
                  <a href={selected.reference_image_url} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-xl border border-line bg-ivory-100">
                    <img src={selected.reference_image_url} alt="Reference" className="max-h-64 w-full object-contain" />
                  </a>
                )}

                <div className="rounded-xl bg-ivory-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">Customer request</p>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-charcoal-800">{selected.description}</p>
                </div>

                <div className="rounded-xl border border-line bg-white p-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">Customer profile</p>
                    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold ${hasProfile(selected) ? 'bg-success-light text-success-dark' : 'bg-ivory-200 text-charcoal-600'}`}>
                      <span className={`h-1.5 w-1.5 rounded-full ${hasProfile(selected) ? 'bg-green-500' : 'bg-charcoal-300'}`} />
                      {hasProfile(selected) ? 'Profile added' : 'No profile details'}
                    </span>
                  </div>
                  <div className="mt-3 flex items-start gap-3">
                    <div className="h-11 w-11 shrink-0 overflow-hidden rounded-full border border-line bg-ivory-100">
                      {selected.customers?.avatar_url ? (
                        <img src={selected.customers.avatar_url} alt={customerName(selected)} className="h-full w-full object-cover" />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-xs font-semibold text-champagne-700">{initials(selected)}</div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1 space-y-1.5 text-sm">
                      <p className="font-medium text-charcoal">{customerName(selected)}</p>
                      <p className="flex items-center gap-2 text-xs text-muted"><Mail className="h-3.5 w-3.5" /><span className="truncate">{selected.customers?.email || 'No email'}</span></p>
                      <p className="flex items-center gap-2 text-xs text-muted"><Phone className="h-3.5 w-3.5" /><span>{selected.customers?.phone || 'No phone added'}</span></p>
                      <p className="flex items-center gap-2 text-xs text-muted"><CircleDot className="h-3.5 w-3.5" /><span>{selected.customers?.account_status === 'active' ? 'Active account' : selected.customers?.account_status === 'suspended' ? 'Suspended account' : 'Account status unknown'}</span></p>
                    </div>
                  </div>
                </div>

                <div className="grid gap-3 text-sm sm:grid-cols-2">
                  <div className="rounded-xl border border-line p-3"><p className="text-xs text-muted">Preferred date</p><p className="mt-1 font-medium text-charcoal">{selected.preferred_date ? formatDate(selected.preferred_date) : 'Not specified'}</p></div>
                  <div className="rounded-xl border border-line p-3"><p className="text-xs text-muted">Preferred time</p><p className="mt-1 font-medium text-charcoal">{selected.preferred_time || 'Not specified'}</p></div>
                  <div className="rounded-xl border border-line p-3 sm:col-span-2"><p className="text-xs text-muted"><MapPin className="mr-1 inline h-3 w-3" />Location</p><p className="mt-1 font-medium text-charcoal">{selected.location || 'Not specified'}</p></div>
                  {selected.quoted_price_pence != null && <div className="rounded-xl border border-success/20 bg-success-light/30 p-3 sm:col-span-2"><p className="text-xs text-success-dark">Approved price (GBP)</p><p className="mt-1 font-display text-xl text-charcoal">{formatPrice(selected.quoted_price_pence, selected.currency)}</p></div>}
                  {selected.rejection_reason && <div className="rounded-xl border border-error/20 bg-error-light/40 p-3 sm:col-span-2"><p className="text-xs text-error-dark">Decline reason</p><p className="mt-1 font-medium text-charcoal">{selected.rejection_reason}</p></div>}
                  {selected.accepted_at && <div className="rounded-xl border border-success/20 bg-success-light/30 p-3"><p className="text-xs text-success-dark">Accepted at</p><p className="mt-1 font-medium text-charcoal">{formatDateTime(selected.accepted_at)}</p></div>}
                  {selected.paid_at && <div className="rounded-xl border border-success/20 bg-success-light/30 p-3"><p className="text-xs text-success-dark">Paid at</p><p className="mt-1 font-medium text-charcoal">{formatDateTime(selected.paid_at)}</p></div>}
                  {selected.completed_at && <div className="rounded-xl border border-champagne-200 bg-champagne-50/50 p-3"><p className="text-xs text-champagne-800">Completed at</p><p className="mt-1 font-medium text-charcoal">{formatDateTime(selected.completed_at)}</p></div>}
                </div>

                <div className="rounded-xl border border-line bg-ivory-50/60 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-charcoal">Decision</p>
                      <p className="mt-1 text-xs leading-5 text-muted">Open the full review to set a GBP price and accept this request.</p>
                    </div>
                    <div className="flex shrink-0 flex-wrap justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => openReview(selected)}
                        disabled={!['pending', 'under_review', 'quoted'].includes(selected.status) || selected.payment_status === 'paid'}
                        className="inline-flex h-8 items-center gap-1 rounded-full border border-success/20 bg-success-light/70 px-3 text-[10px] font-semibold uppercase tracking-wide2 text-success-dark hover:bg-success-light disabled:opacity-45"
                      >
                        <ClipboardCheck className="h-3.5 w-3.5" /> Review Request
                      </button>
                      <button
                        type="button"
                        onClick={() => setCompleteTarget(selected)}
                        disabled={completingId === selected.id || !['paid', 'confirmed', 'in_progress'].includes(selected.status)}
                        className="inline-flex h-8 items-center gap-1 rounded-full border border-champagne-200 bg-champagne-50 px-3 text-[10px] font-semibold uppercase tracking-wide2 text-champagne-800 hover:bg-champagne-100 disabled:opacity-45"
                      >
                        <BadgeCheck className="h-3.5 w-3.5" /> Complete
                      </button>
                      <button
                        type="button"
                        onClick={() => { setDeclineTarget(selected); setDeclineReason(''); }}
                        disabled={decliningId === selected.id || !['pending', 'under_review', 'quoted', 'awaiting_payment'].includes(selected.status)}
                        className="inline-flex h-8 items-center gap-1 rounded-full border border-error/20 bg-error-light/60 px-3 text-[10px] font-semibold uppercase tracking-wide2 text-error-dark hover:bg-error-light disabled:opacity-45"
                      >
                        <CircleX className="h-3.5 w-3.5" /> Decline
                      </button>
                    </div>
                  </div>
                </div>

                <div className="border-t border-line pt-5">
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-champagne-700">Conversation</p>
                      <p className="mt-1 text-xs text-muted">Message the customer about this request. They see replies in their dashboard.</p>
                    </div>
                    {(unreadSummary?.byRequest?.[selected.id] ?? 0) > 0 && (
                      <span className="inline-flex items-center rounded-full bg-charcoal px-2.5 py-1 text-[10px] font-semibold text-ivory-100">
                        {unreadSummary!.byRequest[selected.id]} unread
                      </span>
                    )}
                  </div>
                  <SpecialRequestChat
                    requestId={selected.id}
                    viewerRole="admin"
                    viewerName="BookMyShoot Studio"
                    otherName={customerName(selected)}
                    otherAvatarUrl={selected.customers?.avatar_url ?? null}
                    messages={messagesQuery.data}
                    isLoading={messagesQuery.isLoading}
                    isError={messagesQuery.isError}
                    onRetry={() => { void messagesQuery.refetch(); }}
                    onSend={async (message) => adminApiClient.post(`/admin/special-requests/${selected.id}/messages`, { message })}
                    onMarkRead={async () => { await adminApiClient.post(`/admin/special-requests/${selected.id}/messages/read`, {}); }}
                    queryKey={['admin-special-request-messages', selected.id]}
                    unreadSummaryKey={['admin-special-request-unread-summary']}
                  />
                </div>

                <div className="border-t border-line pt-5">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-champagne-700">Or save an update / quote</p>
                  <div className="mt-4 space-y-4">
                    <div>
                      <label className="mb-2 block text-sm font-medium text-charcoal">Proposed price (GBP)</label>
                      <div className="relative">
                        <PoundSterling className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                        <input
                          type="number"
                          min="0.01"
                          step="0.01"
                          value={quotePrice}
                          onChange={(e) => setQuotePrice(e.target.value)}
                          placeholder="150.00"
                          className="min-h-11 w-full rounded-xl border border-line bg-white py-2.5 pl-11 pr-4 text-sm focus:border-champagne-400 focus:outline-none focus:ring-2 focus:ring-champagne-200"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="mb-2 block text-sm font-medium text-charcoal">Status</label>
                      <select value={status} onChange={(e) => setStatus(e.target.value as SpecialRequestStatus)} className="min-h-11 w-full rounded-xl border border-line bg-white px-4 py-2.5 text-sm focus:border-champagne-400 focus:outline-none focus:ring-2 focus:ring-champagne-200">
                        <option value="under_review">Under review</option>
                        <option value="quoted">Quoted</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-2 block text-sm font-medium text-charcoal">Message to customer</label>
                      <textarea
                        value={adminNote}
                        onChange={(e) => setAdminNote(e.target.value)}
                        rows={4}
                        placeholder="Add quote details, availability, or next steps..."
                        className="w-full rounded-xl border border-line bg-white px-4 py-3 text-sm focus:border-champagne-400 focus:outline-none focus:ring-2 focus:ring-champagne-200"
                      />
                    </div>
                    <Button onClick={save} disabled={saving} className="w-full">
                      <Send className="h-4 w-4" /> {saving ? 'Saving...' : 'Save & notify customer'}
                    </Button>
                    <p className="text-xs leading-5 text-muted">Saving an update does not accept the request. Use Review Request to confirm and set the final price.</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 border-t border-line pt-4 text-xs text-muted">
                  <TrendingUp className="h-3.5 w-3.5 text-champagne-600" />
                  Submitted {formatDateTime(selected.created_at)}
                  {selected.updated_at && selected.updated_at !== selected.created_at && ` · Updated ${formatDateTime(selected.updated_at)}`}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Mandatory review modal */}
      <Modal open={Boolean(reviewTarget)} onClose={closeReview} title="Review special request" maxWidth="max-w-2xl">
        {reviewTarget && (
          <div className="space-y-5">
            <div className="rounded-xl border border-line bg-ivory-50 p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">Request overview</p>
              <p className="mt-2 font-display text-xl font-semibold text-charcoal">{reviewTarget.shoot_type}</p>
              <p className="mt-1 text-sm text-charcoal-700">{customerName(reviewTarget)} · {reviewTarget.customers?.email} · {reviewTarget.customers?.phone || 'No phone'}</p>
              <div className="mt-3 grid gap-2 text-xs text-muted sm:grid-cols-3">
                <p><Calendar className="mr-1 inline h-3.5 w-3.5" />{reviewTarget.preferred_date ? formatDate(reviewTarget.preferred_date) : 'Missing date'}</p>
                <p><Clock className="mr-1 inline h-3.5 w-3.5" />{reviewTarget.preferred_time || 'Missing time'}</p>
                <p><MapPin className="mr-1 inline h-3.5 w-3.5" />{reviewTarget.location || 'Missing location'}</p>
              </div>
              <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-charcoal-800">{reviewTarget.description}</p>
              {reviewTarget.reference_image_url && (
                <a href={reviewTarget.reference_image_url} target="_blank" rel="noreferrer" className="mt-3 block w-fit">
                  <img src={reviewTarget.reference_image_url} alt="Customer reference picture" className="max-h-48 rounded-lg border border-line object-contain" />
                </a>
              )}
            </div>

            <fieldset>
              <legend className="mb-2 text-sm font-semibold text-charcoal">Confirm review checklist</legend>
              <div className="space-y-2">
                {CHECKLIST.map((item) => (
                  <label key={item.key} className="flex items-start gap-3 rounded-lg border border-line bg-white p-3 text-sm text-charcoal">
                    <input
                      type="checkbox"
                      checked={Boolean(reviewChecks[item.key])}
                      onChange={(e) => setReviewChecks((prev) => ({ ...prev, [item.key]: e.target.checked }))}
                      className="mt-0.5 h-4 w-4 accent-terracotta"
                    />
                    <span>{item.label}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <div>
              <label htmlFor="review-price" className="mb-2 block text-sm font-semibold text-charcoal">Proposed booking price (GBP £) *</label>
              <div className="relative">
                <PoundSterling className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  id="review-price"
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={reviewPrice}
                  onChange={(e) => { setReviewPrice(e.target.value); setReviewError(''); }}
                  placeholder="150.00"
                  className="min-h-11 w-full rounded-xl border border-line bg-white py-2.5 pl-11 pr-4 text-sm focus:border-champagne-400 focus:outline-none focus:ring-2 focus:ring-champagne-200"
                />
              </div>
              <p className="mt-1 text-xs text-muted">Positive GBP amount only. The customer cannot change this price.</p>
            </div>

            <div>
              <label htmlFor="review-message" className="mb-2 block text-sm font-semibold text-charcoal">Message to customer (optional)</label>
              <textarea
                id="review-message"
                value={reviewMessage}
                onChange={(e) => setReviewMessage(e.target.value)}
                rows={3}
                placeholder="Clarifications, availability, or payment instructions..."
                className="w-full rounded-xl border border-line bg-white px-4 py-3 text-sm focus:border-champagne-400 focus:outline-none focus:ring-2 focus:ring-champagne-200"
              />
            </div>

            <label className="flex items-start gap-3 rounded-xl border border-champagne-300 bg-champagne-50/60 p-4 text-sm font-medium text-charcoal">
              <input
                type="checkbox"
                checked={reviewConfirmed}
                onChange={(e) => { setReviewConfirmed(e.target.checked); setReviewError(''); }}
                className="mt-0.5 h-4 w-4 shrink-0 accent-terracotta"
              />
              <span>{REVIEW_CONFIRM_TEXT}</span>
            </label>

            {reviewError && <Notice tone="error" message={reviewError} />}

            <div className="flex flex-col-reverse gap-3 border-t border-line pt-4 sm:flex-row sm:justify-end">
              <Button variant="ghost" onClick={closeReview}>Cancel</Button>
              <Button onClick={continueToConfirm} disabled={!canProceedToConfirm}>
                Continue to final confirmation
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Final confirmation modal */}
      <Modal open={Boolean(confirmTarget)} onClose={() => setConfirmTarget(null)} title="Confirm acceptance" maxWidth="max-w-md">
        {confirmTarget && (
          <div className="space-y-4">
            <p className="text-sm text-muted">Please verify the final details before accepting this special request.</p>
            <dl className="space-y-2 rounded-xl border border-line bg-ivory-50 p-4 text-sm">
              <div className="flex justify-between gap-3"><dt className="text-muted">Customer</dt><dd className="font-semibold text-charcoal">{customerName(confirmTarget)}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted">Requested photoshoot</dt><dd className="font-semibold text-charcoal">{confirmTarget.shoot_type}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted">Proposed price</dt><dd className="font-display text-xl font-semibold text-charcoal">£{validReviewPrice}</dd></div>
            </dl>
            <p className="text-xs text-muted">Accepting will move the request to “Awaiting payment” and notify the customer with your approved price and Pay Now option.</p>
            <div className="flex flex-col-reverse gap-3 border-t border-line pt-4 sm:flex-row sm:justify-end">
              <Button variant="ghost" onClick={() => setConfirmTarget(null)} disabled={Boolean(acceptingId)}>Back</Button>
              <Button onClick={confirmAccept} loading={Boolean(acceptingId)} disabled={Boolean(acceptingId)}>
                <CheckCircle2 className="h-4 w-4" /> Accept and notify customer
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={Boolean(declineTarget)} onClose={() => setDeclineTarget(null)} title="Decline this request?" maxWidth="max-w-md">
        {declineTarget && (
          <div className="space-y-4">
            <p className="text-sm text-muted">Decline “{declineTarget.shoot_type}” for {customerName(declineTarget)}? The customer will be notified and the status will update on their dashboard.</p>
            <div>
              <label htmlFor="decline-reason" className="mb-2 block text-sm font-medium text-charcoal">Reason (optional)</label>
              <textarea
                id="decline-reason"
                value={declineReason}
                onChange={(e) => setDeclineReason(e.target.value)}
                rows={3}
                placeholder="Explain why this request cannot be fulfilled..."
                className="w-full rounded-xl border border-line bg-white px-4 py-3 text-sm focus:border-champagne-400 focus:outline-none focus:ring-2 focus:ring-champagne-200"
              />
            </div>
            <div className="flex flex-col-reverse gap-3 border-t border-line pt-4 sm:flex-row sm:justify-end">
              <Button variant="ghost" onClick={() => setDeclineTarget(null)} disabled={Boolean(decliningId)}>Cancel</Button>
              <Button variant="danger" onClick={confirmDecline} loading={Boolean(decliningId)} disabled={Boolean(decliningId)}>Yes, decline</Button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(completeTarget)}
        onClose={() => setCompleteTarget(null)}
        onConfirm={confirmComplete}
        title="Mark this request as completed?"
        message={`Mark "${completeTarget?.shoot_type ?? ''}" for ${completeTarget ? customerName(completeTarget) : 'this customer'} as completed? The customer will be notified.`}
        cancelLabel="No"
        confirmLabel="Yes, complete"
        loading={completingId === completeTarget?.id}
      />
    </motion.div>
  );
}
