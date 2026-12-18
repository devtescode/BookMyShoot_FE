import { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Star, Image as ImageIcon, Clock, MapPin, Calendar, PoundSterling, Send, X, CheckCircle2, XCircle } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { adminApiClient } from '@/lib/api';
import { useAdminSpecialRequests } from '@/lib/dashboardQueries';
import { formatDate, formatDateTime, formatPrice } from '@/lib/format';
import type { SpecialRequest, SpecialRequestStatus } from '@/lib/types';
import { TableSkeleton, EmptyState, Alert } from '@/components/ui/Feedback';
import { Button } from '@/components/ui/Button';

const STATUS_OPTIONS: { value: SpecialRequestStatus; label: string }[] = [
  { value: 'pending', label: 'Pending' },
  { value: 'quoted', label: 'Quoted' },
  { value: 'accepted', label: 'Accepted' },
  { value: 'declined', label: 'Declined' },
  { value: 'closed', label: 'Closed' },
];

function statusClasses(status: SpecialRequestStatus) {
  switch (status) {
    case 'pending': return 'bg-amber-50 text-amber-700 ring-amber-200';
    case 'quoted': return 'bg-blue-50 text-blue-700 ring-blue-200';
    case 'accepted': return 'bg-success-light text-success-dark ring-green-200';
    case 'declined': return 'bg-error-light text-error-dark ring-red-200';
    case 'closed': return 'bg-ivory-200 text-charcoal-700 ring-line';
  }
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
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const items = useMemo(() => {
    const list = data ?? [];
    return filter === 'all' ? list : list.filter((r) => r.status === filter);
  }, [data, filter]);

  const open = (r: SpecialRequest) => {
    setSelected(r);
    setQuotePrice(r.quoted_price_pence != null ? (r.quoted_price_pence / 100).toFixed(2) : '');
    setAdminNote(r.admin_note ?? '');
    setStatus(r.status === 'pending' ? 'quoted' : r.status);
    setError('');
    setNotice('');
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
      const payload = {
        status,
        quoted_price_pence: pounds === null ? null : Math.round(pounds * 100),
        admin_note: adminNote.trim() || null,
      };
      const updated = await adminApiClient.patch<SpecialRequest>(`/admin/special-requests/${selected.id}`, payload);
      setSelected(updated);
      setNotice('Request updated. The customer was notified.');
      queryClient.invalidateQueries({ queryKey: ['admin-special-requests'] });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update this request.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <motion.div initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-champagne-700">Custom bookings</p>
          <h1 className="mt-2 font-display text-2xl font-semibold tracking-tight text-charcoal sm:text-3xl">Special shoot requests</h1>
          <p className="mt-1.5 text-sm text-muted">Review custom shoot requests, set a price, and reply to the customer.</p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-4 py-2 text-xs text-muted shadow-sm">
          <Star className="h-4 w-4 text-champagne-600" />
          {(data ?? []).length} request{(data ?? []).length === 1 ? '' : 's'}
        </div>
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

      {isLoading ? <TableSkeleton rows={5} /> : items.length === 0 ? (
        <EmptyState icon={<Star className="h-6 w-6" />} title="No special requests" description="When customers submit a custom shoot request, it will appear here." />
      ) : (
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_420px]">
          <div className="space-y-4">
            {items.map((r) => (
              <button
                key={r.id}
                onClick={() => open(r)}
                className={`flex w-full gap-4 rounded-2xl border p-4 text-left shadow-card transition-all sm:p-5 ${selected?.id === r.id ? 'border-champagne-400 bg-champagne-50/30 ring-1 ring-champagne-300' : 'border-line bg-white hover:border-champagne-300'}`}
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
                    <div>
                      <p className="font-display text-lg font-semibold text-charcoal">{r.shoot_type}</p>
                      <p className="mt-1 text-xs text-muted">{r.customers ? `${r.customers.first_name} ${r.customers.last_name}` : 'Customer'} · {formatDateTime(r.created_at)}</p>
                    </div>
                    <span className={`inline-flex rounded-full px-3 py-1 text-[11px] font-semibold ring-1 ${statusClasses(r.status)}`}>{r.status}</span>
                  </div>
                  <p className="mt-3 line-clamp-2 text-sm leading-6 text-muted">{r.description}</p>
                  <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
                    {r.preferred_date && <span className="inline-flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5" />{formatDate(r.preferred_date)}</span>}
                    {r.location && <span className="inline-flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" />{r.location}</span>}
                    {r.quoted_price_pence != null && <span className="inline-flex items-center gap-1.5 font-medium text-charcoal"><PoundSterling className="h-3.5 w-3.5" />{formatPrice(r.quoted_price_pence, r.currency)}</span>}
                  </div>
                </div>
              </button>
            ))}
          </div>

          <div className="rounded-2xl border border-line bg-white p-6 shadow-card xl:sticky xl:top-24 xl:self-start">
            {!selected ? (
              <div className="py-10 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-ivory-100 text-muted"><Star className="h-5 w-5" /></div>
                <p className="mt-4 font-medium text-charcoal">Select a request</p>
                <p className="mt-2 text-sm text-muted">Choose a request to review details and send a quote.</p>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-champagne-700">Request details</p>
                    <h2 className="mt-2 font-display text-xl font-semibold text-charcoal">{selected.shoot_type}</h2>
                    <p className="mt-1 text-sm text-muted">{selected.customers ? `${selected.customers.first_name} ${selected.customers.last_name} · ${selected.customers.email}` : 'Customer'}</p>
                  </div>
                  <button onClick={() => setSelected(null)} className="rounded-full p-2 text-muted hover:bg-ivory-100 hover:text-charcoal" aria-label="Close details"><X className="h-4 w-4" /></button>
                </div>

                {selected.reference_image_url && (
                  <a href={selected.reference_image_url} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-xl border border-line bg-ivory-100">
                    <img src={selected.reference_image_url} alt="Reference" className="max-h-72 w-full object-contain" />
                  </a>
                )}

                <div className="rounded-xl bg-ivory-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">Customer request</p>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-charcoal-800">{selected.description}</p>
                </div>

                <div className="grid gap-3 text-sm sm:grid-cols-2">
                  <div className="rounded-xl border border-line p-3"><p className="text-xs text-muted">Preferred date</p><p className="mt-1 font-medium text-charcoal">{selected.preferred_date ? formatDate(selected.preferred_date) : 'Not specified'}</p></div>
                  <div className="rounded-xl border border-line p-3"><p className="text-xs text-muted">Preferred time</p><p className="mt-1 font-medium text-charcoal">{selected.preferred_time || 'Not specified'}</p></div>
                  <div className="rounded-xl border border-line p-3 sm:col-span-2"><p className="text-xs text-muted">Location</p><p className="mt-1 font-medium text-charcoal">{selected.location || 'Not specified'}</p></div>
                  <div className="rounded-xl border border-line p-3 sm:col-span-2"><p className="text-xs text-muted">Budget note</p><p className="mt-1 font-medium text-charcoal">{selected.budget_note || 'No budget note'}</p></div>
                </div>

                <div className="border-t border-line pt-5">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-champagne-700">Admin reply / quote</p>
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
                    {error && <Alert tone="error" message={error} />}
                    {notice && <Alert tone="success" message={notice} />}
                    <div className="flex gap-3">
                      <Button onClick={save} disabled={saving} className="flex-1">
                        <Send className="h-4 w-4" /> {saving ? 'Saving...' : 'Save & notify customer'}
                      </Button>
                    </div>
                    <p className="text-xs text-muted">Setting status to <span className="font-medium">Quoted</span> or changing the price sends a dashboard notification to the customer.</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </motion.div>
  );
}

