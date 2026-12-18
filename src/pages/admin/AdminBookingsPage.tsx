import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { useAllBookingsForAdmin } from '@/lib/dashboardQueries';
import { adminApiClient as apiClient } from '@/lib/api';
import { formatPrice, formatDate, formatTime, todayISO } from '@/lib/format';
import type { Booking, BookingStatus, PaymentStatus } from '@/lib/types';
import { BookingStatusBadge, PaymentStatusBadge } from '@/components/ui/StatusBadge';
import { TableSkeleton, EmptyState } from '@/components/ui/Feedback';
import { Button, Input, Select } from '@/components/ui/Button';
import { Modal, ConfirmDialog } from '@/components/ui/Modal';

const STATUS_TABS: ('all' | BookingStatus)[] = ['all', 'pending', 'awaiting_payment', 'confirmed', 'completed', 'cancelled', 'rejected', 'refunded'];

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
      <div>
        <h1 className="font-display text-3xl font-semibold text-charcoal">Bookings</h1>
        <p className="mt-1 text-sm text-muted">Confirm, reschedule or review every booking.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {STATUS_TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`rounded-full px-4 py-2 text-xs font-medium capitalize transition-colors ${tab === t ? 'bg-charcoal text-ivory-100' : 'border border-line bg-white text-charcoal-700 hover:border-champagne-400'}`}>{t.replace('_', ' ')}</button>
        ))}
      </div>
      <div className="flex flex-wrap items-end gap-4">
        <div className="relative min-w-56 flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by reference or customer name…" className="w-full rounded-xl border border-line bg-white py-3 pl-11 pr-4 text-sm placeholder:text-muted/60 focus:border-champagne-400 focus:outline-none" />
        </div>
        <Input label="" type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="sm:w-44" />
        <Input label="" type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="sm:w-44" />
        <Select label="" value={paymentFilter} onChange={(e) => setPaymentFilter(e.target.value as 'all' | PaymentStatus)} className="sm:w-44">
          <option value="all">All payment states</option>
          <option value="unpaid">Unpaid</option>
          <option value="paid">Paid</option>
          <option value="refunded">Refunded</option>
          <option value="failed">Failed</option>
        </Select>
      </div>
      {isLoading ? <TableSkeleton rows={6} /> : filtered.length === 0 ? <EmptyState title="No bookings match" description="Adjust the filters or search term." /> : (
        <div className="overflow-x-auto rounded-2xl border border-line bg-white shadow-card">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead><tr className="border-b border-line text-xs uppercase tracking-wide2 text-muted"><th className="px-6 py-4 font-medium">Reference</th><th className="px-6 py-4 font-medium">Customer</th><th className="px-6 py-4 font-medium">Package</th><th className="px-6 py-4 font-medium">Date</th><th className="px-6 py-4 font-medium">Amount</th><th className="px-6 py-4 font-medium">Booking</th><th className="px-6 py-4 font-medium">Payment</th><th className="px-6 py-4 font-medium text-right">Manage</th></tr></thead>
            <tbody className="divide-y divide-line">
              {filtered.map((b) => (
                <tr key={b.id} className="hover:bg-ivory-100/60">
                  <td className="px-6 py-4 font-medium text-charcoal">{b.booking_reference}</td>
                  <td className="px-6 py-4 text-charcoal-700">{b.customers ? `${b.customers.first_name} ${b.customers.last_name}` : '—'}</td>
                  <td className="px-6 py-4 text-charcoal-700">{b.packages?.name ?? '—'}</td>
                  <td className="px-6 py-4 text-charcoal-700">{formatDate(b.booking_date)}</td>
                  <td className="px-6 py-4 font-semibold text-charcoal">{formatPrice(b.amount_pence, b.currency)}</td>
                  <td className="px-6 py-4"><BookingStatusBadge status={b.booking_status} /></td>
                  <td className="px-6 py-4"><PaymentStatusBadge status={b.payment_status} /></td>
                  <td className="px-6 py-4 text-right"><button onClick={() => { setDetail(b); setNotes(b.internal_notes ?? ''); }} className="text-sm font-medium text-champagne-700 hover:underline">Manage</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Modal open={Boolean(detail)} onClose={() => setDetail(null)} title={detail ? `Booking ${detail.booking_reference}` : ''} maxWidth="max-w-2xl">
        {detail && (
          <div className="space-y-6">
            <div className="grid gap-x-8 gap-y-2 rounded-2xl bg-ivory-100 p-5 text-sm sm:grid-cols-2">
              {[['Customer', detail.customers ? `${detail.customers.first_name} ${detail.customers.last_name}` : '—'],['Email', detail.customers?.email ?? '—'],['Phone', detail.customers?.phone ?? '—'],['Package', detail.packages?.name ?? '—'],['Date', formatDate(detail.booking_date)],['Time', `${formatTime(detail.start_time)} – ${formatTime(detail.end_time)}`],['Location', detail.location],['Amount', formatPrice(detail.amount_pence, detail.currency)]].map(([label, value]) => (
                <div key={label}><p className="text-xs uppercase tracking-wide2 text-muted">{label}</p><p className="mt-0.5 font-medium text-charcoal">{value}</p></div>
              ))}
              {detail.customer_notes && <div className="sm:col-span-2"><p className="text-xs uppercase tracking-wide2 text-muted">Customer notes</p><p className="mt-0.5 text-charcoal-700">"{detail.customer_notes}"</p></div>}
            </div>
            <div><p className="eyebrow mb-3">Actions</p><div className="flex flex-wrap gap-2">
              <Button size="sm" onClick={() => setConfirmAction({ label: 'Confirm booking', status: 'confirmed' })}>Confirm</Button>
              <Button size="sm" variant="secondary" onClick={() => setConfirmAction({ label: 'Mark completed', status: 'completed' })}>Mark completed</Button>
              <Button size="sm" variant="danger" onClick={() => setConfirmAction({ label: 'Reject request', status: 'rejected' })}>Reject</Button>
              <Button size="sm" variant="ghost" onClick={() => setConfirmAction({ label: 'Cancel booking', status: 'cancelled' })}>Cancel booking</Button>
            </div></div>
            <div><p className="eyebrow mb-3">Reschedule</p><div className="flex items-end gap-3"><Input label="" type="date" min={todayISO()} value={rescheduleDate} onChange={(e) => setRescheduleDate(e.target.value)} className="max-w-48" /><Button size="sm" variant="secondary" onClick={applyReschedule} loading={saving} disabled={!rescheduleDate}>Apply new date</Button></div></div>
            <div><p className="eyebrow mb-3">Internal notes</p><textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Admin-only notes about this booking…" className="w-full rounded-xl border border-line bg-white px-4 py-3 text-sm focus:border-champagne-400 focus:outline-none" /><Button size="sm" variant="ghost" onClick={saveNotes} loading={saving} className="mt-3">Save notes</Button></div>
            {error && <p className="rounded-xl bg-error-light px-4 py-3 text-sm text-error-dark">{error}</p>}
          </div>
        )}
      </Modal>
      <ConfirmDialog open={Boolean(confirmAction)} onClose={() => setConfirmAction(null)} onConfirm={applyAction} title={confirmAction?.label ?? ''} message={`This will set booking ${detail?.booking_reference ?? ''} to "${confirmAction?.status.replace('_', ' ')}".`} confirmLabel={confirmAction?.label ?? 'Confirm'} destructive={confirmAction?.status === 'rejected' || confirmAction?.status === 'cancelled'} loading={saving} />
    </div>
  );
}
