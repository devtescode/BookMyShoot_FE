import { useMemo, useState } from 'react';
import { Search, RotateCcw } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { useAllPaymentsForAdmin } from '@/lib/dashboardQueries';
import { adminApiClient as apiClient } from '@/lib/api';
import { formatPrice, formatDateTime } from '@/lib/format';
import type { Payment } from '@/lib/types';
import { TransactionStatusBadge } from '@/components/ui/StatusBadge';
import { TableSkeleton, EmptyState } from '@/components/ui/Feedback';
import { Button, Input, Select } from '@/components/ui/Button';
import { Modal, ConfirmDialog } from '@/components/ui/Modal';

export function AdminPaymentsPage() {
  const { data: payments, isLoading } = useAllPaymentsForAdmin();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | Payment['payment_status']>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [detail, setDetail] = useState<Payment | null>(null);
  const [refundTarget, setRefundTarget] = useState<Payment | null>(null);
  const [refunding, setRefunding] = useState(false);
  const [error, setError] = useState('');

  const filtered = useMemo(() => {
    let list = [...(payments ?? [])];
    if (statusFilter !== 'all') list = list.filter((p) => p.payment_status === statusFilter);
    const q = search.trim().toLowerCase();
    if (q) list = list.filter((p) => p.id.toLowerCase().includes(q) || (p.provider_reference ?? '').toLowerCase().includes(q) || ((p.bookings as { booking_reference?: string } | null)?.booking_reference ?? '').toLowerCase().includes(q));
    if (dateFrom) list = list.filter((p) => p.created_at.slice(0, 10) >= dateFrom);
    if (dateTo) list = list.filter((p) => p.created_at.slice(0, 10) <= dateTo);
    return list;
  }, [payments, search, statusFilter, dateFrom, dateTo]);

  const totals = useMemo(() => {
    const list = payments ?? [];
    return {
      successful: list.filter((p) => p.payment_status === 'successful').reduce((s, p) => s + p.amount_pence, 0),
      refunded: list.filter((p) => p.payment_status === 'refunded').reduce((s, p) => s + p.amount_pence, 0),
    };
  }, [payments]);

  const processRefund = async () => {
    if (!refundTarget) return;
    setRefunding(true); setError('');
    try {
      await apiClient.post(`/admin/payments/${refundTarget.id}/refund`, {});
      setRefundTarget(null); setDetail(null);
      queryClient.invalidateQueries({ queryKey: ['admin-payments'] });
      queryClient.invalidateQueries({ queryKey: ['admin-bookings'] });
      queryClient.invalidateQueries({ queryKey: ['customer-payments'] });
      queryClient.invalidateQueries({ queryKey: ['customer-bookings'] });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not record the refund. Try again.');
    } finally { setRefunding(false); }
  };

  const exportCsv = () => {
    const rows = [['Reference', 'Date', 'Amount', 'Method', 'Status', 'Provider ref'], ...filtered.map((p) => [((p.bookings as { booking_reference?: string } | null)?.booking_reference ?? p.id), p.created_at, (p.amount_pence / 100).toFixed(2), p.method, p.payment_status, p.provider_reference ?? ''])];
    const csv = rows.map((r) => r.map((c) => `"${c}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = `transactions-${new Date().toISOString().slice(0, 10)}.csv`; a.click(); URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-espresso">Payments</h1>
          <p className="mt-1 text-sm text-muted">{formatPrice(totals.successful)} received · {formatPrice(totals.refunded)} refunded</p>
        </div>
        <Button variant="secondary" onClick={exportCsv}><RotateCcw className="h-4 w-4" /> Export CSV</Button>
      </div>
      <div className="flex flex-wrap items-end gap-4">
        <div className="relative min-w-56 flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by reference…" className="w-full rounded-xl border border-line bg-white py-3 pl-11 pr-4 text-sm text-espresso placeholder:text-muted focus:border-terracotta focus:outline-none focus:ring-2 focus:ring-terracotta/20" />
        </div>
        <Input label="" type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="sm:w-44" />
        <Input label="" type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="sm:w-44" />
        <Select label="" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as 'all' | Payment['payment_status'])} className="sm:w-44">
          <option value="all">All statuses</option><option value="pending">Pending</option><option value="successful">Successful</option><option value="failed">Failed</option><option value="refunded">Refunded</option>
        </Select>
      </div>
      {isLoading ? <TableSkeleton rows={5} /> : filtered.length === 0 ? <EmptyState title="No transactions found" description="Adjust the filters or search term." /> : (
        <div className="overflow-x-auto rounded-2xl border border-line bg-white text-espresso shadow-card">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead><tr className="border-b border-line bg-cream text-xs uppercase tracking-wide2 text-muted"><th className="px-6 py-4 font-medium">Reference</th><th className="px-6 py-4 font-medium">Date</th><th className="px-6 py-4 font-medium">Method</th><th className="px-6 py-4 font-medium">Amount</th><th className="px-6 py-4 font-medium">Status</th><th className="px-6 py-4 font-medium text-right">Manage</th></tr></thead>
            <tbody className="divide-y divide-line">
              {filtered.map((p) => (
                <tr key={p.id} className="hover:bg-blush-100/60">
                  <td className="px-6 py-4 font-medium text-espresso">{(p.bookings as { booking_reference?: string } | null)?.booking_reference ?? p.id.slice(0, 8)}</td>
                  <td className="px-6 py-4 text-espresso">{formatDateTime(p.created_at)}</td>
                  <td className="px-6 py-4 capitalize text-espresso">{p.method}</td>
                  <td className="px-6 py-4 font-semibold text-espresso">{formatPrice(p.amount_pence, p.currency)}</td>
                  <td className="px-6 py-4"><TransactionStatusBadge status={p.payment_status} /></td>
                  <td className="px-6 py-4 text-right"><button onClick={() => setDetail(p)} className="text-sm font-medium text-terracotta hover:text-terracotta-600">View</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Modal open={Boolean(detail)} onClose={() => setDetail(null)} title="Payment details">
        {detail && (
          <div className="space-y-5">
            <div className="grid gap-x-8 gap-y-2 rounded-2xl bg-blush-100 p-5 text-sm text-espresso sm:grid-cols-2">
              {[['Booking', (detail.bookings as { booking_reference?: string } | null)?.booking_reference ?? '—'],['Amount', formatPrice(detail.amount_pence, detail.currency)],['Method', detail.method],['Provider', detail.provider],['Reference', detail.provider_reference ?? '—'],['Date', formatDateTime(detail.created_at)],['Status', detail.payment_status],['Refunded at', detail.refunded_at ? formatDateTime(detail.refunded_at) : '—']].map(([label, value]) => (
                <div key={label}><p className="text-xs uppercase tracking-wide2 text-muted">{label}</p><p className="mt-0.5 font-medium capitalize text-espresso">{value}</p></div>
              ))}
            </div>
            {detail.payment_status === 'successful' && <Button variant="danger" className="w-full" onClick={() => setRefundTarget(detail)}>Initiate refund</Button>}
          </div>
        )}
      </Modal>
      <ConfirmDialog open={Boolean(refundTarget)} onClose={() => setRefundTarget(null)} onConfirm={processRefund} title="Process refund?" message={`A refund of ${formatPrice(refundTarget?.amount_pence ?? 0)} will be issued through Stripe. The booking will be marked refunded.`} confirmLabel="Refund via Stripe" destructive loading={refunding} />
      {error && <p className="rounded-xl bg-error-light px-4 py-3 text-sm text-error-dark">{error}</p>}
    </div>
  );
}
