import { useEffect, useMemo, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { useAllBookingsForAdmin, useAllPaymentsForAdmin } from '@/lib/dashboardQueries';
import { adminApiClient as apiClient } from '@/lib/api';
import { formatPrice, formatDate, formatTime, todayISO } from '@/lib/format';
import type { Booking, BookingStatus, PaymentStatus } from '@/lib/types';
import { BookingStatusBadge, PaymentStatusBadge } from '@/components/ui/StatusBadge';
import { TableSkeleton, EmptyState } from '@/components/ui/Feedback';
import { Button, Input, Select } from '@/components/ui/Button';
import { Modal, ConfirmDialog } from '@/components/ui/Modal';

const STATUS_TABS: ('all' | BookingStatus)[] = [
  'all', 'pending', 'awaiting_payment', 'confirmed', 'completed', 'cancelled', 'rejected', 'refunded',
];
const HEADINGS = ['Reference', 'Customer', 'Package', 'Date', 'Amount', 'Status', 'Payment', 'Manage'];
const PAGE_SIZE = 8;
const focusRing = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-terracotta';

const customerName = (b: Booking) => (b.customers ? `${b.customers.first_name} ${b.customers.last_name}` : '—');

export function AdminBookingsPage() {
  const { data: bookings, isLoading } = useAllBookingsForAdmin();
  const { data: payments = [] } = useAllPaymentsForAdmin();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<'all' | BookingStatus>('all');
  const [search, setSearch] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [paymentFilter, setPaymentFilter] = useState<'all' | PaymentStatus>('all');
  const [detail, setDetail] = useState<Booking | null>(null);
  const [confirmAction, setConfirmAction] = useState<{ label: string; status: BookingStatus } | null>(null);
  const [notes, setNotes] = useState('');
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);

  const rootRef = useRef<HTMLDivElement>(null);
  const modalOpen = Boolean(detail || confirmAction);

  // While a popup is open, stop the page (and any scrolling parent in the layout) from scrolling.
  useEffect(() => {
    if (!modalOpen) return;
    const locked: HTMLElement[] = [document.documentElement, document.body];
    for (let el = rootRef.current?.parentElement; el && el !== document.body; el = el.parentElement) {
      locked.push(el);
    }
    const previous = locked.map((el) => el.style.overflow);
    locked.forEach((el) => { el.style.overflow = 'hidden'; });
    return () => locked.forEach((el, i) => { el.style.overflow = previous[i]; });
  }, [modalOpen]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (bookings ?? []).filter(
      (b) =>
        (tab === 'all' || b.booking_status === tab) &&
        (paymentFilter === 'all' || b.payment_status === paymentFilter) &&
        (!q || b.booking_reference.toLowerCase().includes(q) || customerName(b).toLowerCase().includes(q)) &&
        (!dateFrom || b.booking_date >= dateFrom) &&
        (!dateTo || b.booking_date <= dateTo),
    ).sort((a, b) => b.created_at.localeCompare(a.created_at));
  }, [bookings, tab, search, dateFrom, dateTo, paymentFilter]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const start = (current - 1) * PAGE_SIZE;
  const visible = filtered.slice(start, start + PAGE_SIZE);

  const manage = (b: Booking) => {
    setDetail(b);
    setNotes(b.internal_notes ?? '');
    setRescheduleDate('');
    setError('');
  };

  // Shared by status changes, rescheduling and notes.
  const update = async (changes: Record<string, string>, failure: string) => {
    if (!detail) return;
    setSaving(true);
    setError('');
    try {
      await apiClient.patch(`/admin/bookings/${detail.id}`, changes);
      setDetail(null);
      queryClient.invalidateQueries({ queryKey: ['admin-bookings'] });
    } catch (err) {
      setError(err instanceof Error ? err.message : failure);
    } finally {
      setSaving(false);
      setConfirmAction(null);
    }
  };

  return (
    <div ref={rootRef} className="mx-auto w-full min-w-0 max-w-6xl space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-xl font-semibold text-espresso">Bookings</h1>
          <p className="text-sm text-muted">Confirm, reschedule or review every booking.</p>
        </div>
        <p className="text-sm text-muted">{filtered.length} of {bookings?.length ?? 0} shown</p>
      </header>

     <div
  className="flex gap-2 overflow-x-auto p-1 md:flex-wrap md:overflow-visible [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
  role="group"
  aria-label="Filter by status"
>
  {STATUS_TABS.map((t) => (
    <button
      key={t}
      type="button"
      aria-pressed={tab === t}
      onClick={() => {
        setTab(t);
        setPage(1);
      }}
      className={`min-h-10 shrink-0 whitespace-nowrap rounded-full px-4 text-sm capitalize ${focusRing} ${
        tab === t
          ? 'border border-blush-300 bg-blush text-espresso'
          : 'border border-transparent text-muted hover:bg-blush-100 hover:text-espresso'
      }`}
    >
      {t.replace('_', ' ')}
    </button>
  ))}
</div>

      <div className="grid grid-cols-2 gap-2 lg:grid-cols-[minmax(0,1fr)_10rem_10rem_11rem]">
        <label className="relative col-span-2 lg:col-span-1 lg:self-end">
          <span className="sr-only">Search bookings</span>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Reference or customer name"
            className={`min-h-11 w-full rounded-md border border-line bg-white pl-10 pr-3 text-base text-espresso placeholder:text-muted focus:border-terracotta sm:text-sm ${focusRing}`}
          />
        </label>
        <Input label="From" type="date" value={dateFrom} onChange={(e) => { setDateFrom(e.target.value); setPage(1); }} />
        <Input label="To" type="date" value={dateTo} onChange={(e) => { setDateTo(e.target.value); setPage(1); }} />
        <div className="col-span-2 lg:col-span-1">
          <Select label="Payment" value={paymentFilter} onChange={(e) => { setPaymentFilter(e.target.value as 'all' | PaymentStatus); setPage(1); }}>
            <option value="all">All payments</option>
            <option value="unpaid">Unpaid</option>
            <option value="paid">Paid</option>
            <option value="refunded">Refunded</option>
            <option value="failed">Failed</option>
          </Select>
        </div>
      </div>

      {isLoading ? (
        <TableSkeleton rows={6} />
      ) : filtered.length === 0 ? (
        <EmptyState title="No bookings match" description="Adjust the filters or search term." />
      ) : (
        <>
          {/* Phones: one card per booking */}
          <ul className="space-y-2 md:hidden">
            {visible.map((b) => (
              <li key={b.id} className="rounded-lg border border-line bg-white p-4 text-sm text-espresso shadow-card">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="break-words font-semibold text-espresso">{customerName(b)}</p>
                    <p className="break-all text-xs text-muted">{b.booking_reference}</p>
                  </div>
                  <p className="shrink-0 font-semibold text-espresso">{formatPrice(b.amount_pence, b.currency)}</p>
                </div>
                <p className="mt-2 text-espresso">{b.packages?.name ?? '—'}, {formatDate(b.booking_date)}</p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <BookingStatusBadge status={b.booking_status} />
                  <PaymentStatusBadge status={b.payment_status} />
                  <Button size="sm" variant="secondary" className="ml-auto" onClick={() => manage(b)}>Manage</Button>
                </div>
              </li>
            ))}
          </ul>

          {/* Tablet and up: table scrolls both ways, headings stay in view */}
          <div tabIndex={0} role="region" aria-label="Bookings table" className={`hidden max-h-[70vh] w-full overflow-auto rounded-lg border border-line bg-white md:block ${modalOpen ? '!overflow-hidden' : ''} ${focusRing}`}>
            <table className="w-full min-w-[60rem] text-left text-sm">
              <thead>
                <tr>
                  {HEADINGS.map((h) => (
                    <th key={h} className="sticky top-0 z-10 whitespace-nowrap border-b border-line bg-ivory-100 px-4 py-3 text-xs font-semibold text-muted">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {visible.map((b) => (
                  <tr key={b.id} className="hover:bg-ivory-50">
                    <td className="whitespace-nowrap px-4 py-3 font-medium text-espresso">{b.booking_reference}</td>
                    <td className="px-4 py-3">{customerName(b)}</td>
                    <td className="px-4 py-3">{b.packages?.name ?? '—'}</td>
                    <td className="whitespace-nowrap px-4 py-3">{formatDate(b.booking_date)}</td>
                    <td className="whitespace-nowrap px-4 py-3 font-medium">{formatPrice(b.amount_pence, b.currency)}</td>
                    <td className="px-4 py-3"><BookingStatusBadge status={b.booking_status} /></td>
                    <td className="px-4 py-3"><PaymentStatusBadge status={b.payment_status} /></td>
                    <td className="px-4 py-3">
                      <Button size="sm" variant="secondary" onClick={() => manage(b)}>Manage</Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <nav aria-label="Booking pages" className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted" aria-live="polite">
              {start + 1} to {start + visible.length} of {filtered.length}
            </p>
            <div className="flex items-center gap-2">
              <Button size="sm" variant="secondary" disabled={current === 1} onClick={() => setPage(current - 1)}>Previous</Button>
              <span className="text-sm text-muted">Page {current} of {pages}</span>
              <Button size="sm" variant="secondary" disabled={current === pages} onClick={() => setPage(current + 1)}>Next</Button>
            </div>
          </nav>
        </>
      )}

      <Modal open={Boolean(detail)} onClose={() => setDetail(null)} title={detail ? `Booking ${detail.booking_reference}` : ''} maxWidth="max-w-2xl">
        {detail && (
          <div className="max-h-[70vh] space-y-5 overflow-y-auto overscroll-contain pr-1">
            <dl className="grid gap-3 rounded-lg bg-ivory-100 p-4 text-sm sm:grid-cols-2">
              {[
                ['Customer', customerName(detail)],
                ['Email', detail.customers?.email ?? '—'],
                ['Phone', detail.customers?.phone ?? '—'],
                ['Package', detail.packages?.name ?? '—'],
                ['Date', formatDate(detail.booking_date)],
                ['Time', `${formatTime(detail.start_time)} – ${formatTime(detail.end_time)}`],
                ['Location', detail.location],
                ['Amount', formatPrice(detail.amount_pence, detail.currency)],
                ...(detail.customer_notes ? [['Customer notes', detail.customer_notes]] : []),
              ].map(([label, value]) => (
                <div key={label} className="min-w-0">
                  <dt className="text-xs text-muted">{label}</dt>
                  <dd className="break-words font-medium text-espresso">{value}</dd>
                </div>
              ))}
            </dl>

            <div className="flex flex-wrap gap-2">
              <BookingStatusBadge status={detail.booking_status} />
              <PaymentStatusBadge status={detail.payment_status} />
            </div>

            <div className="flex flex-wrap gap-2">
              <Button size="sm" onClick={() => setConfirmAction({ label: 'Confirm booking', status: 'confirmed' })}>Confirm</Button>
              <Button size="sm" variant="secondary" onClick={() => setConfirmAction({ label: 'Mark completed', status: 'completed' })}>Mark completed</Button>
              <Button size="sm" variant="danger" onClick={() => setConfirmAction({ label: 'Reject request', status: 'rejected' })}>Reject</Button>
              <Button size="sm" variant="ghost" onClick={() => setConfirmAction({ label: 'Cancel booking', status: 'cancelled' })}>Cancel</Button>
            </div>

            <div className="flex flex-wrap items-end gap-2">
              <Input label="New date" type="date" min={todayISO()} value={rescheduleDate} onChange={(e) => setRescheduleDate(e.target.value)} />
              <Button size="sm" variant="secondary" loading={saving} disabled={!rescheduleDate} onClick={() => update({ booking_date: rescheduleDate }, 'Could not reschedule.')}>
                Reschedule
              </Button>
            </div>

            <div>
              <label className="block text-sm font-medium text-espresso">
                Internal notes
                <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Admin-only notes" className={`mt-1 w-full rounded-md border border-line bg-white p-3 text-base sm:text-sm ${focusRing}`} />
              </label>
              <Button size="sm" variant="ghost" loading={saving} onClick={() => update({ internal_notes: notes }, 'Could not save the notes.')}>Save notes</Button>
            </div>

            {error && <p role="alert" className="rounded-md bg-error-light p-3 text-sm text-error-dark">{error}</p>}
          </div>
        )}
      </Modal>

      <div className="rounded-2xl border border-line bg-white p-5 shadow-card">
        <div className="mb-4">
          <h2 className="font-serif text-2xl text-ink">Special request payments</h2>
          <p className="mt-1 text-sm text-ink/60">Paid special requests are tracked separately from package bookings but shown here for admin visibility.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead><tr className="border-b border-line text-left text-ink/50"><th className="py-2 pr-3">Customer</th><th className="py-2 pr-3">Request</th><th className="py-2 pr-3">Amount</th><th className="py-2 pr-3">Status</th><th className="py-2 pr-3">Reference</th><th className="py-2">Date</th></tr></thead>
            <tbody>
              {payments.filter((p:any)=> (p.payment_type==='special_request' || p.special_request_id)).length === 0 ? (
                <tr><td colSpan={6} className="py-4 text-ink/45">No special request payments yet.</td></tr>
              ) : payments.filter((p:any)=> (p.payment_type==='special_request' || p.special_request_id)).map((p:any)=> (
                <tr key={p.id} className="border-b border-line/60">
                  <td className="py-3 pr-3">{p.special_requests?.customers ? `${p.special_requests.customers.first_name||''} ${p.special_requests.customers.last_name||''}`.trim() : '—'}</td>
                  <td className="py-3 pr-3"><span className="mr-2 inline-flex rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-violet-800">Special Request</span>{p.special_requests?.shoot_type || p.special_request_id || '—'}</td>
                  <td className="py-3 pr-3 font-medium">{formatPrice(p.amount_pence)}</td>
                  <td className="py-3 pr-3 capitalize">{p.payment_status}</td>
                  <td className="py-3 pr-3 font-mono text-xs text-ink/55">{p.stripe_payment_intent || p.provider_reference || '—'}</td>
                  <td className="py-3">{formatDate(p.paid_at || p.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(confirmAction)}
        onClose={() => setConfirmAction(null)}
        onConfirm={() => confirmAction && update({ booking_status: confirmAction.status }, 'Could not update the booking.')}
        title={confirmAction?.label ?? ''}
        message={`This will set booking ${detail?.booking_reference ?? ''} to "${confirmAction?.status.replace('_', ' ')}".`}
        confirmLabel={confirmAction?.label ?? 'Confirm'}
        destructive={confirmAction?.status === 'rejected' || confirmAction?.status === 'cancelled'}
        loading={saving}
      />
    </div>
  );
}