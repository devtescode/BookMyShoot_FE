import { useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { useAllPaymentsForAdmin } from '@/lib/dashboardQueries';
import { adminApiClient } from '@/lib/api';
import { formatDate, formatDateTime, formatPrice } from '@/lib/format';
import type { Payment } from '@/lib/types';
import { TableSkeleton, EmptyState, Notice } from '@/components/ui/Feedback';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/Modal';
import { TransactionStatusBadge } from '@/components/ui/StatusBadge';

type TypeFilter = 'all' | 'package' | 'special_request';
type StatusFilter = 'all' | 'pending' | 'successful' | 'failed' | 'refunded';

const TYPE_FILTERS: { value: TypeFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'package', label: 'Package Payments' },
  { value: 'special_request', label: 'Special Request Payments' },
];
const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'successful', label: 'Successful' },
  { value: 'failed', label: 'Failed' },
  { value: 'refunded', label: 'Refunded' },
];
const control =
  'min-h-11 rounded-full border border-line bg-white px-4 text-sm text-charcoal transition-colors hover:border-champagne-300 focus:border-champagne-400 focus:outline-none focus:ring-2 focus:ring-champagne-200';

function paymentType(p: Payment): 'package' | 'special_request' {
  return (p.payment_type || (p.special_request_id ? 'special_request' : 'package')) as 'package' | 'special_request';
}

function customerName(p: Payment) {
  const sr = (p as any).special_requests;
  const b = (p as any).bookings;
  const c = sr?.customers || b?.customers;
  return c ? `${c.first_name || ''} ${c.last_name || ''}`.trim() || c.email || 'Customer' : '—';
}

function customerEmail(p: Payment) {
  const sr = (p as any).special_requests;
  const b = (p as any).bookings;
  return sr?.customers?.email || b?.customers?.email || '';
}

function shortId(id?: string | null) {
  if (!id) return '—';
  return String(id).slice(-8).toUpperCase();
}

export function AdminPaymentsPage() {
  const qc = useQueryClient();
  const { data, isLoading, error } = useAllPaymentsForAdmin();
  const [notice, setNotice] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<Payment | null>(null);
  const [loading, setLoading] = useState(false);
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [search, setSearch] = useState('');

  const refund = async () => {
    if (!confirm) return;
    setLoading(true);
    try {
      await adminApiClient.post(`/admin/payments/${confirm.id}/refund`, {});
      setNotice('Refund recorded.');
      setConfirm(null);
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['admin-payments'] }),
        qc.invalidateQueries({ queryKey: ['admin-bookings'] }),
        qc.invalidateQueries({ queryKey: ['admin-special-requests'] }),
      ]);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Could not refund.');
    } finally {
      setLoading(false);
    }
  };

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (data ?? []).filter((p) => {
      const typeOk = typeFilter === 'all' ? true : paymentType(p) === typeFilter;
      const statusOk = statusFilter === 'all' ? true : p.payment_status === statusFilter;
      if (!typeOk || !statusOk) return false;
      if (!q) return true;
      const haystack = [
        customerName(p),
        customerEmail(p),
        p.special_request_id ?? '',
        p.booking_id ?? '',
        (p as any).special_requests?.shoot_type ?? '',
        p.stripe_payment_intent ?? '',
        p.provider_reference ?? '',
      ].join(' ').toLowerCase();
      return haystack.includes(q);
    });
  }, [data, typeFilter, statusFilter, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-champagne-700">Finance</p>
          <h1 className="mt-2 font-display text-2xl font-semibold tracking-tight text-charcoal sm:text-3xl">Payments</h1>
          <p className="mt-1.5 text-sm text-muted">Track package and special request payments, references and refunds.</p>
        </div>
        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customer, ID, reference..."
            aria-label="Search payments"
            className="min-h-11 w-full rounded-full border border-line bg-white py-2.5 pl-10 pr-4 text-sm text-charcoal placeholder:text-muted/70 focus:border-champagne-400 focus:outline-none focus:ring-2 focus:ring-champagne-200"
          />
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-4 shadow-card">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Type</span>
          {TYPE_FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              aria-pressed={typeFilter === f.value}
              onClick={() => setTypeFilter(f.value)}
              className={`${control} ${typeFilter === f.value ? '!border-charcoal !bg-charcoal !text-ivory-100' : ''} text-xs font-semibold`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3">
          <span className="mr-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Status</span>
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              aria-pressed={statusFilter === f.value}
              onClick={() => setStatusFilter(f.value)}
              className={`${control} ${statusFilter === f.value ? '!border-charcoal !bg-charcoal !text-ivory-100' : ''} text-xs font-semibold capitalize`}
            >
              {f.label}
            </button>
          ))}
          <span className="ml-auto text-xs text-muted">{rows.length} payment{rows.length === 1 ? '' : 's'}</span>
        </div>
      </div>

      {notice && <Notice tone={notice.toLowerCase().includes('could not') || notice.toLowerCase().includes('already') ? 'error' : 'success'} message={notice} onDismiss={() => setNotice(null)} />}
      {error && <Notice tone="error" message={error instanceof Error ? error.message : 'Could not load payments.'} />}

      {isLoading ? <TableSkeleton rows={6} /> : rows.length === 0 ? (
        <EmptyState title="No payments found" description="No payments match the selected filters." />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-line bg-white shadow-card">
          <table className="w-full min-w-[980px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-line bg-ivory-50 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                <th className="px-5 py-4">Customer</th>
                <th className="px-5 py-4">Payment type</th>
                <th className="px-5 py-4">Request / booking</th>
                <th className="px-5 py-4">Photoshoot type</th>
                <th className="px-5 py-4">Amount</th>
                <th className="px-5 py-4">Payment reference</th>
                <th className="px-5 py-4">Payment date</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4 text-right">Manage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((p) => {
                const isSpecial = paymentType(p) === 'special_request';
                const sr = (p as any).special_requests;
                const b = (p as any).bookings;
                return (
                  <tr key={p.id} className="hover:bg-ivory-50/60">
                    <td className="px-5 py-4">
                      <p className="font-medium text-charcoal">{customerName(p)}</p>
                      {customerEmail(p) && <p className="mt-0.5 text-xs text-muted">{customerEmail(p)}</p>}
                    </td>
                    <td className="px-5 py-4">
                      <span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.1em] ${isSpecial ? 'bg-violet-100 text-violet-800' : 'bg-blush-100 text-espresso'}`}>
                        {isSpecial ? 'Special Request Payment' : 'Package Payment'}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      {isSpecial ? (
                        <>
                          <p className="font-mono text-xs text-charcoal">SR #{shortId(p.special_request_id || sr?._id)}</p>
                          <p className="mt-0.5 font-mono text-[10px] text-muted">{p.special_request_id || '—'}</p>
                        </>
                      ) : (
                        <p className="font-mono text-xs text-charcoal">{b?.booking_reference || shortId(p.booking_id)}</p>
                      )}
                    </td>
                    <td className="px-5 py-4 text-charcoal-700">
                      {isSpecial ? sr?.shoot_type || 'Special shoot' : b?.packages?.name || 'Package'}
                    </td>
                    <td className="px-5 py-4 font-medium text-charcoal">{formatPrice(p.amount_pence, p.currency)}</td>
                    <td className="max-w-[180px] break-all px-5 py-4 font-mono text-xs text-muted">
                      {p.stripe_payment_intent || p.provider_reference || p.stripe_session_id || '—'}
                    </td>
                    <td className="px-5 py-4 text-xs text-charcoal-700" title={p.paid_at || p.created_at}>
                      {formatDate((p.paid_at || p.created_at).slice(0, 10))}
                      {p.paid_at && <span className="mt-0.5 block text-[10px] text-muted">{formatDateTime(p.paid_at)}</span>}
                    </td>
                    <td className="px-5 py-4"><TransactionStatusBadge status={p.payment_status} /></td>
                    <td className="px-5 py-4 text-right">
                      {p.payment_status === 'successful' ? (
                        <Button size="sm" variant="ghost" className="text-error" disabled={loading} onClick={() => setConfirm(p)}>Refund</Button>
                      ) : (
                        <span className="text-xs text-muted">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirm)}
        onClose={() => setConfirm(null)}
        onConfirm={() => void refund()}
        title="Issue refund?"
        message={confirm ? `This will refund ${formatPrice(confirm.amount_pence, confirm.currency)} for ${customerName(confirm)}${paymentType(confirm) === 'special_request' ? ' (special request payment)' : ''}.` : ''}
        confirmLabel="Refund"
        destructive
        loading={loading}
      />
    </div>
  );
}
