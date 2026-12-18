import { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  Star, Image as ImageIcon, Clock, MapPin, Calendar, PoundSterling,
  Send, X, CheckCircle2, Bell, Hourglass, TrendingUp, CircleCheck, CircleX,
} from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { adminApiClient } from '@/lib/api';
import { useAdminSpecialRequests } from '@/lib/dashboardQueries';
import { formatDate, formatDateTime, formatPrice } from '@/lib/format';
import type { SpecialRequest, SpecialRequestStatus } from '@/lib/types';
import { TableSkeleton, EmptyState, Notice } from '@/components/ui/Feedback';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/Modal';

const STATUS_OPTIONS: { value: SpecialRequestStatus; label: string }[] = [
  { value: 'pending', label: 'Pending' },
  { value: 'quoted', label: 'Quoted' },
  { value: 'accepted', label: 'Accepted' },
  { value: 'declined', label: 'Declined' },
  { value: 'closed', label: 'Closed' },
];

const statusClasses: Record<SpecialRequestStatus, string> = {
  pending: 'bg-amber-50 text-amber-700 ring-amber-200',
  quoted: 'bg-blue-50 text-blue-700 ring-blue-200',
  accepted: 'bg-success-light text-success-dark ring-green-200',
  declined: 'bg-error-light text-error-dark ring-red-200',
  closed: 'bg-ivory-200 text-charcoal-700 ring-line',
};

function customerName(r: SpecialRequest) {
  return r.customers ? `${r.customers.first_name} ${r.customers.last_name}`.trim() : 'Customer';
}

function initials(r: SpecialRequest) {
  if (!r.customers) return '?';
  return `${r.customers.first_name[0] ?? ''}${r.customers.last_name[0] ?? ''}`.toUpperCase();
}

export function AdminSpecialRequestsPage() {
  const { data, isLoading } = useAdminSpecialRequests();
  const queryClient = useQueryClient();
  const reduce = useReducedMotion();
  const [filter, setFilter] = useState<'all' | SpecialRequestStatus>('all');
  const [selected, setSelected] = useState<SpecialRequest | null>(null);
  const [quotePrice, setQuotePrice] = useState('');
  const [adminNote, setAdminNote] = useState('');
  const [status, setStatus] = useState<SpecialRequestStatus>('quoted');
  const [saving, setSaving] = useState(false);
  const [acceptingId, setAcceptingId] = useState<string | null>(null);
  const [decliningId, setDecliningId] = useState<string | null>(null);
  const [declineTarget, setDeclineTarget] = useState<SpecialRequest | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const all = useMemo(() => data ?? [], [data]);
  const counts = useMemo(() => ({
    all: all.length,
    pending: all.filter((r) => r.status === 'pending').length,
    quoted: all.filter((r) => r.status === 'quoted').length,
    accepted: all.filter((r) => r.status === 'accepted').length,
  }), [all]);

  const items = useMemo(
    () => filter === 'all' ? all : all.filter((r) => r.status === filter),
    [all, filter]
  );

  const open = (r: SpecialRequest) => {
    setSelected(r);
    setQuotePrice(r.quoted_price_pence != null ? (r.quoted_price_pence / 100).toFixed(2) : '');
    setAdminNote(r.admin_note ?? '');
    setStatus(r.status === 'pending' ? 'quoted' : r.status);
    setError('');
    setNotice('');
  };

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-special-requests'] });
    queryClient.invalidateQueries({ queryKey: ['customer-notifications'] });
  };

  const save = async () => {
    if (!selected) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const pounds = quotePrice.trim() === '' ? null : Number(quotePrice);
      if (pounds !== null && (!Number.isFinite(pounds) || pounds < 0)) {
        setError('Enter a valid price (e.g. 150 or 150.00).');
        setSaving(false);
        return;
      }
      const updated = await adminApiClient.patch<SpecialRequest>(
        `/admin/special-requests/${selected.id}`,
        {
          status,
          quoted_price_pence: pounds === null ? null : Math.round(pounds * 100),
          admin_note: adminNote.trim() || null,
        }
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

  const accept = async (r: SpecialRequest) => {
    setAcceptingId(r.id);
    setError('');
    setNotice('');
    try {
      const res = await adminApiClient.post<{ ok: boolean; request: SpecialRequest }>(
        `/admin/special-requests/${r.id}/notify-accepted`
      );
      if (selected?.id === r.id) {
        setSelected(res.request);
        setStatus('accepted');
        setQuotePrice(res.request.quoted_price_pence != null
          ? (res.request.quoted_price_pence / 100).toFixed(2)
          : '');
        setAdminNote(res.request.admin_note ?? '');
      }
      setNotice(`${customerName(r)} has been notified that this request is accepted.`);
      refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send the acceptance notice.');
    } finally {
      setAcceptingId(null);
    }
  };

  const confirmDecline = async () => {
    const r = declineTarget;
    if (!r) return;
    setDecliningId(r.id);
    setError('');
    setNotice('');
    try {
      const note = selected?.id === r.id ? adminNote.trim() : '';
      const res = await adminApiClient.post<{ ok: boolean; request: SpecialRequest }>(
        `/admin/special-requests/${r.id}/notify-declined`,
        { admin_note: note }
      );
      if (selected?.id === r.id) {
        setSelected(res.request);
        setStatus('declined');
        setAdminNote(res.request.admin_note ?? '');
      }
      setDeclineTarget(null);
      setNotice(`${customerName(r)} has been notified that this request was declined.`);
      refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send the decline notice.');
    } finally {
      setDecliningId(null);
    }
  };

  const stats = [
    { label: 'All requests', value: counts.all, icon: Star, tone: 'bg-ivory-100 text-charcoal' },
    { label: 'Pending', value: counts.pending, icon: Hourglass, tone: 'bg-amber-50 text-amber-700' },
    { label: 'Quoted', value: counts.quoted, icon: PoundSterling, tone: 'bg-blue-50 text-blue-700' },
    { label: 'Accepted', value: counts.accepted, icon: CircleCheck, tone: 'bg-success-light text-success-dark' },
  ];

  return (
    <motion.div initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-champagne-700">Custom bookings</p>
          <h1 className="mt-2 font-display text-2xl font-semibold tracking-tight text-charcoal sm:text-3xl">Special shoot requests</h1>
          <p className="mt-1.5 text-sm text-muted">Review custom shoot requests, send a quote, and let customers know when they're accepted.</p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-4 py-2 text-xs text-muted shadow-sm">
          <Bell className="h-4 w-4 text-champagne-600" />
          Accepting sends a dashboard notification
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => {
          const Icon = s.icon;
          const active = filter === (s.label === 'All requests' ? 'all' : s.label.toLowerCase());
          return (
            <button
              key={s.label}
              onClick={() => setFilter(s.label === 'All requests' ? 'all' : s.label.toLowerCase() as SpecialRequestStatus)}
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

      <div className="flex flex-wrap gap-2">
        {(['all', ...STATUS_OPTIONS.map((s) => s.value)] as const).map((v) => (
          <button
            key={v}
            onClick={() => setFilter(v)}
            className={`rounded-full px-4 py-2 text-[12px] font-medium transition-all ${filter === v ? 'bg-charcoal text-ivory-100 shadow-sm' : 'border border-line bg-white text-charcoal-700 hover:border-champagne-300'}`}
          >
            {v === 'all' ? 'All' : STATUS_OPTIONS.find((s) => s.value === v)?.label}
          </button>
        ))}
      </div>

      {error && <Notice tone="error" message={error} />}
      {notice && <Notice tone="success" message={notice} />}

      {isLoading ? <TableSkeleton rows={5} /> : items.length === 0 ? (
        <EmptyState icon={<Star className="h-6 w-6" />} title="No special requests" description="When customers submit a custom shoot request, it will appear here." />
      ) : (
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_420px]">
          <div className="space-y-4">
            {items.map((r) => (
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
                    <span className={`inline-flex rounded-full px-3 py-1 text-[11px] font-semibold capitalize ring-1 ${statusClasses[r.status]}`}>{r.status}</span>
                  </div>
                  <p className="mt-3 line-clamp-2 text-sm leading-6 text-muted">{r.description}</p>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
                      {r.preferred_date && <span className="inline-flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5" />{formatDate(r.preferred_date)}</span>}
                      {r.location && <span className="inline-flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" />{r.location}</span>}
                      {r.quoted_price_pence != null && <span className="inline-flex items-center gap-1.5 font-medium text-charcoal"><PoundSterling className="h-3.5 w-3.5" />{formatPrice(r.quoted_price_pence, r.currency)}</span>}
                    </div>
                    <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        disabled={acceptingId === r.id}
                        onClick={() => accept(r)}
                        title={r.status === 'accepted' ? 'Resend acceptance notice' : 'Accept and notify customer'}
                        aria-label={r.status === 'accepted' ? 'Resend acceptance notice' : 'Accept and notify customer'}
                        className="inline-flex h-7 items-center gap-1 rounded-full border border-success/20 bg-success-light/70 px-2.5 text-[10px] font-semibold uppercase tracking-wide2 text-success-dark transition-colors hover:bg-success-light disabled:opacity-60"
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        {acceptingId === r.id ? 'Sending' : 'Accept'}
                      </button>
                      <button
                        type="button"
                        disabled={decliningId === r.id || r.status === 'declined'}
                        onClick={() => setDeclineTarget(r)}
                        title="Decline and notify customer"
                        aria-label="Decline and notify customer"
                        className="inline-flex h-7 items-center gap-1 rounded-full border border-error/20 bg-error-light/60 px-2.5 text-[10px] font-semibold uppercase tracking-wide2 text-error-dark transition-colors hover:bg-error-light disabled:opacity-50"
                      >
                        <CircleX className="h-3 w-3" />
                        Decline
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-line bg-white p-6 shadow-card xl:sticky xl:top-24 xl:max-h-[calc(100vh-8rem)] xl:self-start xl:overflow-y-auto">
            {!selected ? (
              <div className="py-10 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-ivory-100 text-muted"><Star className="h-5 w-5" /></div>
                <p className="mt-4 font-medium text-charcoal">Select a request</p>
                <p className="mt-2 text-sm text-muted">Choose a request to review details, send a quote, or accept it.</p>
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

                <span className={`inline-flex rounded-full px-3 py-1 text-[11px] font-semibold capitalize ring-1 ${statusClasses[selected.status]}`}>{selected.status}</span>

                {selected.reference_image_url && (
                  <a href={selected.reference_image_url} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-xl border border-line bg-ivory-100">
                    <img src={selected.reference_image_url} alt="Reference" className="max-h-64 w-full object-contain" />
                  </a>
                )}

                <div className="rounded-xl bg-ivory-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">Customer request</p>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-charcoal-800">{selected.description}</p>
                </div>

                <div className="grid gap-3 text-sm sm:grid-cols-2">
                  <div className="rounded-xl border border-line p-3"><p className="text-xs text-muted">Preferred date</p><p className="mt-1 font-medium text-charcoal">{selected.preferred_date ? formatDate(selected.preferred_date) : 'Not specified'}</p></div>
                  <div className="rounded-xl border border-line p-3"><p className="text-xs text-muted">Preferred time</p><p className="mt-1 font-medium text-charcoal">{selected.preferred_time || 'Not specified'}</p></div>
                  <div className="rounded-xl border border-line p-3 sm:col-span-2"><p className="text-xs text-muted"><MapPin className="mr-1 inline h-3 w-3" />Location</p><p className="mt-1 font-medium text-charcoal">{selected.location || 'Not specified'}</p></div>
                  <div className="rounded-xl border border-line p-3 sm:col-span-2"><p className="text-xs text-muted"><Clock className="mr-1 inline h-3 w-3" />Budget note</p><p className="mt-1 font-medium text-charcoal">{selected.budget_note || 'No budget note'}</p></div>
                </div>

                <div className="rounded-xl border border-line bg-ivory-50/60 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-charcoal">Quick decision</p>
                      <p className="mt-1 text-xs leading-5 text-muted">Update the status and notify the customer instantly.</p>
                    </div>
                    <div className="flex shrink-0 gap-1.5">
                      <button
                        type="button"
                        onClick={() => accept(selected)}
                        disabled={acceptingId === selected.id}
                        title={selected.status === 'accepted' ? 'Resend acceptance notice' : 'Accept and notify customer'}
                        className="inline-flex h-8 items-center gap-1 rounded-full border border-success/20 bg-success-light/70 px-3 text-[10px] font-semibold uppercase tracking-wide2 text-success-dark hover:bg-success-light disabled:opacity-60"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {acceptingId === selected.id ? 'Sending' : selected.status === 'accepted' ? 'Resend' : 'Accept'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeclineTarget(selected)}
                        disabled={decliningId === selected.id || selected.status === 'declined'}
                        title="Decline and notify customer"
                        className="inline-flex h-8 items-center gap-1 rounded-full border border-error/20 bg-error-light/60 px-3 text-[10px] font-semibold uppercase tracking-wide2 text-error-dark hover:bg-error-light disabled:opacity-50"
                      >
                        <CircleX className="h-3.5 w-3.5" />
                        Decline
                      </button>
                    </div>
                  </div>
                </div>

                <div className="border-t border-line pt-5">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-champagne-700">Or send an update / quote</p>
                  <div className="mt-4 space-y-4">
                    <div>
                      <label className="mb-2 block text-sm font-medium text-charcoal">Quoted price (GBP)</label>
                      <div className="relative">
                        <PoundSterling className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                        <input
                          type="number"
                          min="0"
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
                        {STATUS_OPTIONS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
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
                    <p className="text-xs leading-5 text-muted">Changing status or price also sends a dashboard notification to the customer.</p>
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

      <ConfirmDialog
        open={Boolean(declineTarget)}
        onClose={() => setDeclineTarget(null)}
        onConfirm={confirmDecline}
        title="Decline this request?"
        message={`Decline “${declineTarget?.shoot_type ?? ''}” for ${declineTarget ? customerName(declineTarget) : 'this customer'}? The customer will be notified and the status will update on their dashboard.`}
        cancelLabel="No"
        confirmLabel="Yes, decline"
        destructive
        loading={decliningId === declineTarget?.id}
      />
    </motion.div>
  );
}
