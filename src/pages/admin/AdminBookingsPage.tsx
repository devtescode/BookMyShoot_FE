import { useMemo, useState } from 'react';
import { Search, CalendarDays, MoreHorizontal, X, ChevronDown } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { useAllBookingsForAdmin } from '@/lib/dashboardQueries';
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

export function AdminBookingsPage() {
  const { data: bookings, isLoading } = useAllBookingsForAdmin();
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

  const filtered = useMemo(() => {
    let list = [...(bookings ?? [])];
    if (tab !== 'all') list = list.filter((b) => b.booking_status === tab);
    if (paymentFilter !== 'all') list = list.filter((b) => b.payment_status === paymentFilter);
    const q = search.trim().toLowerCase();
    if (q) list = list.filter((b) => b.booking_reference.toLowerCase().includes(q) || `${b.customers?.first_name ?? ''} ${b.customers?.last_name ?? ''}`.toLowerCase().includes(q));
    if (dateFrom) list = list.filter((b) => b.booking_date >= dateFrom);
    if (dateTo) list = list.filter((b) => b.booking_date <= dateTo);
    return list;
  }, [bookings, tab, search, dateFrom, dateTo, paymentFilter]);

  const applyAction = async () => {
    if (!confirmAction || !detail) return;
    setSaving(true); setError('');
    try {
      await apiClient.patch(`/admin/bookings/${detail.id}`, { booking_status: confirmAction.status });
      setConfirmAction(null); setDetail(null);
      queryClient.invalidateQueries({ queryKey: ['admin-bookings'] });
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not update the booking.'); }
    finally { setSaving(false); }
  };

  const applyReschedule = async () => {
    if (!detail || !rescheduleDate) return;
    setSaving(true); setError('');
    try {
      await apiClient.patch(`/admin/bookings/${detail.id}`, { booking_date: rescheduleDate });
      setRescheduleDate(''); setDetail(null);
      queryClient.invalidateQueries({ queryKey: ['admin-bookings'] });
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not reschedule.'); }
    finally { setSaving(false); }
  };

  const saveNotes = async () => {
    if (!detail) return;
    setSaving(true);
    try {
      await apiClient.patch(`/admin/bookings/${detail.id}`, { internal_notes: notes });
      setDetail(null);
      queryClient.invalidateQueries({ queryKey: ['admin-bookings'] });
    } finally { setSaving(false); }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
        <div>
          <p className="eyebrow-dark">Operations</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-charcoal">Bookings</h1>
          <p className="mt-1 text-sm text-muted">Confirm, reschedule or review every booking.</p>
        </div>
        <div className="text-right">
          <p className="text-3xl font-semibold tabular-nums text-charcoal">{filtered.length}</p>
          <p className="text-xs font-medium uppercase tracking-wide3 text-muted">of {bookings?.length ?? 0} shown</p>
        </div>
      </div>

      {/* Filter rail */}
      <div className="flex flex-wrap gap-1.5 border-b border-line pb-4">
        {STATUS_TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`min-h-10 rounded-md px-3.5 py-2 text-xs font-medium capitalize transition-colors ${
              tab === t
                ? 'bg-charcoal text-ivory-100'
                : 'text-charcoal-600 hover:bg-ivory-100 hover:text-charcoal'
            }`}
          >
            {t.replace('_', ' ')}
          </button>
        ))}
      </div>

      {/* Search + filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-56 flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by reference or customer name…"
            aria-label="Search bookings"
            className="min-h-11 w-full rounded-md border border-line bg-white pl-10 pr-4 text-sm text-charcoal placeholder:text-muted/60 transition-colors focus:border-champagne-400 focus:outline-none"
          />
        </div>
        <div className="flex items-center gap-2">
          <CalendarDays className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
          <Input label="" type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="sm:w-40" aria-label="From date" />
          <span className="text-xs text-muted">to</span>
          <Input label="" type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="sm:w-40" aria-label="To date" />
        </div>
        <div className="relative">
          <Select
            label=""
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value as 'all' | PaymentStatus)}
            className="sm:w-44"
            aria-label="Filter by payment status"
          >
            <option value="all">All payments</option>
            <option value="unpaid">Unpaid</option>
            <option value="paid">Paid</option>
            <option value="refunded">Refunded</option>
            <option value="failed">Failed</option>
          </Select>
        </div>
      </div>

      {/* Table */}
      {isLoading ? (
        <TableSkeleton rows={6} />
      ) : filtered.length === 0 ? (
        <EmptyState title="No bookings match" description="Adjust the filters or search term." />
      ) : (
        <div className="overflow-hidden rounded-lg border border-line bg-white">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-line bg-ivory-50/80">
                <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wide2 text-muted">Reference</th>
                <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wide2 text-muted">Customer</th>
                <th className="hidden px-5 py-3 text-xs font-semibold uppercase tracking-wide2 text-muted md:table-cell">Package</th>
                <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wide2 text-muted">Date</th>
                <th className="px-5 py-3 text-right text-xs font-semibold uppercase tracking-wide2 text-muted">Amount</th>
                <th className="hidden px-5 py-3 text-xs font-semibold uppercase tracking-wide2 text-muted sm:table-cell">Status</th>
                <th className="hidden px-5 py-3 text-xs font-semibold uppercase tracking-wide2 text-muted lg:table-cell">Payment</th>
                <th className="px-5 py-3 text-right text-xs font-semibold uppercase tracking-wide2 text-muted">Manage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {filtered.map((b) => (
                <tr key={b.id} className="transition-colors hover:bg-ivory-50/60">
                  <td className="px-5 py-3.5 font-medium text-charcoal">{b.booking_reference}</td>
                  <td className="px-5 py-3.5 text-charcoal-700">
                    {b.customers ? `${b.customers.first_name} ${b.customers.last_name}` : '—'}
                    <span className="mt-0.5 block text-xs text-muted md:hidden">{b.packages?.name ?? ''}</span>
                  </td>
                  <td className="hidden px-5 py-3.5 text-charcoal-700 md:table-cell">{b.packages?.name ?? '—'}</td>
                  <td className="px-5 py-3.5 text-charcoal-700 tabular-nums">{formatDate(b.booking_date)}</td>
                  <td className="px-5 py-3.5 text-right font-medium text-charcoal tabular-nums">{formatPrice(b.amount_pence, b.currency)}</td>
                  <td className="hidden px-5 py-3.5 sm:table-cell"><BookingStatusBadge status={b.booking_status} /></td>
                  <td className="hidden px-5 py-3.5 lg:table-cell"><PaymentStatusBadge status={b.payment_status} /></td>
                  <td className="px-5 py-3.5 text-right">
                    <button
                      onClick={() => { setDetail(b); setNotes(b.internal_notes ?? ''); }}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-md border border-line px-3.5 py-2 text-xs font-medium text-charcoal transition-colors hover:border-champagne-400 hover:text-champagne-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-champagne-400"
                    >
                      Manage <MoreHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Manage modal */}
      <Modal open={Boolean(detail)} onClose={() => setDetail(null)} title={detail ? `Booking ${detail.booking_reference}` : ''} maxWidth="max-w-2xl">
        {detail && (
          <div className="space-y-6">
            {/* Details grid */}
            <div className="grid gap-x-8 gap-y-3.5 rounded-lg border border-line bg-ivory-50 p-5 text-sm sm:grid-cols-2">
              {[
                ['Customer', detail.customers ? `${detail.customers.first_name} ${detail.customers.last_name}` : '—'],
                ['Email', detail.customers?.email ?? '—'],
                ['Phone', detail.customers?.phone ?? '—'],
                ['Package', detail.packages?.name ?? '—'],
                ['Date', formatDate(detail.booking_date)],
                ['Time', `${formatTime(detail.start_time)} – ${formatTime(detail.end_time)}`],
                ['Location', detail.location],
                ['Amount', formatPrice(detail.amount_pence, detail.currency)],
              ].map(([label, value]) => (
                <div key={label}>
                  <p className="text-xs font-semibold uppercase tracking-wide3 text-muted">{label}</p>
                  <p className="mt-1 font-medium text-charcoal">{value}</p>
                </div>
              ))}
              {detail.customer_notes && (
                <div className="sm:col-span-2">
                  <p className="text-xs font-semibold uppercase tracking-wide3 text-muted">Customer notes</p>
                  <p className="mt-1 italic text-charcoal-700">"{detail.customer_notes}"</p>
                </div>
              )}
            </div>

            {/* Status badges */}
            <div className="flex items-center gap-3">
              <BookingStatusBadge status={detail.booking_status} />
              <PaymentStatusBadge status={detail.payment_status} />
            </div>

            {/* Actions */}
            <div>
              <p className="eyebrow-dark mb-3">Actions</p>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" onClick={() => setConfirmAction({ label: 'Confirm booking', status: 'confirmed' })}>Confirm</Button>
                <Button size="sm" variant="secondary" onClick={() => setConfirmAction({ label: 'Mark completed', status: 'completed' })}>Mark completed</Button>
                <Button size="sm" variant="danger" onClick={() => setConfirmAction({ label: 'Reject request', status: 'rejected' })}>Reject</Button>
                <Button size="sm" variant="ghost" onClick={() => setConfirmAction({ label: 'Cancel booking', status: 'cancelled' })}>Cancel</Button>
              </div>
            </div>

            {/* Reschedule */}
            <div>
              <p className="eyebrow-dark mb-3">Reschedule</p>
              <div className="flex items-end gap-3">
                <Input label="" type="date" min={todayISO()} value={rescheduleDate} onChange={(e) => setRescheduleDate(e.target.value)} className="max-w-48" aria-label="New date" />
                <Button size="sm" variant="secondary" onClick={applyReschedule} loading={saving} disabled={!rescheduleDate}>Apply</Button>
              </div>
            </div>

            {/* Internal notes */}
            <div>
              <p className="eyebrow-dark mb-3">Internal notes</p>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Admin-only notes about this booking…"
                aria-label="Internal notes"
                className="w-full rounded-md border border-line bg-white px-4 py-3 text-sm text-charcoal placeholder:text-muted/60 transition-colors focus:border-champagne-400 focus:outline-none"
              />
              <Button size="sm" variant="ghost" onClick={saveNotes} loading={saving} className="mt-3">Save notes</Button>
            </div>

            {error && (
              <p className="rounded-md border border-error/20 bg-error-light px-4 py-3 text-sm text-error-dark" role="alert">{error}</p>
            )}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmAction)}
        onClose={() => setConfirmAction(null)}
        onConfirm={applyAction}
        title={confirmAction?.label ?? ''}
        message={`This will set booking ${detail?.booking_reference ?? ''} to "${confirmAction?.status.replace('_', ' ')}".`}
        confirmLabel={confirmAction?.label ?? 'Confirm'}
        destructive={confirmAction?.status === 'rejected' || confirmAction?.status === 'cancelled'}
        loading={saving}
      />
    </div>
  );
}