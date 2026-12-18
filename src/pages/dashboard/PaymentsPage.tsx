import { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Search, CreditCard } from 'lucide-react';
import { useCustomerPayments } from '@/lib/dashboardQueries';
import { useAuthStore } from '@/stores/authStore';
import { formatPrice, formatDateTime } from '@/lib/format';
import { TransactionStatusBadge } from '@/components/ui/StatusBadge';
import { TableSkeleton, EmptyState } from '@/components/ui/Feedback';
import { Button } from '@/components/ui/Button';

export function PaymentsPage() {
  const customer = useAuthStore((s) => s.customer);
  const { data: payments, isLoading } = useCustomerPayments(customer?.id);
  const [search, setSearch] = useState('');
  const reduceMotion = useReducedMotion();

  const filtered = useMemo(() => {
    const list = [...(payments ?? [])];
    const q = search.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (p) =>
        p.id.toLowerCase().includes(q) ||
        ((p.bookings as { booking_reference?: string } | null)?.booking_reference ?? '').toLowerCase().includes(q)
    );
  }, [payments, search]);

  const downloadReceipt = (paymentId: string) => {
    window.location.hash = `#/dashboard/receipts?payment=${paymentId}`;
  };

  return (
    <motion.div initial={reduceMotion ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.28 }} className="mx-auto max-w-6xl space-y-6">
      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by reference..."
          className="min-h-11 w-full rounded-xl border border-line bg-white py-2.5 pl-11 pr-4 text-[13px] placeholder:text-muted/60 focus:border-champagne-400 focus:outline-none focus:ring-2 focus:ring-champagne-200"
        />
      </div>

      {isLoading ? (
        <TableSkeleton rows={5} />
      ) : filtered.length === 0 ? (
        <EmptyState icon={<CreditCard className="h-6 w-6" />} title="No payments yet" description="Transactions appear here after your first booking." />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-line bg-white shadow-card">
          <table className="w-full min-w-[680px] text-left text-[13px]">
            <thead>
              <tr className="border-b border-line bg-ivory-50/70 text-[11px] uppercase tracking-[0.14em] text-muted">
                <th className="px-5 py-3.5 font-semibold">Reference</th>
                <th className="px-5 py-3.5 font-semibold">Date</th>
                <th className="px-5 py-3.5 font-semibold">Method</th>
                <th className="px-5 py-3.5 font-semibold">Amount</th>
                <th className="px-5 py-3.5 font-semibold">Status</th>
                <th className="px-5 py-3.5 font-semibold text-right">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {filtered.map((p) => (
                <tr key={p.id} className="transition-colors hover:bg-ivory-50/70">
                  <td className="px-5 py-4 font-medium text-charcoal">
                    {(p.bookings as { booking_reference?: string } | null)?.booking_reference ?? p.id.slice(0, 8)}
                  </td>
                  <td className="px-5 py-4 text-charcoal-700">{formatDateTime(p.created_at)}</td>
                  <td className="px-5 py-4 capitalize text-charcoal-700">{p.method}</td>
                  <td className="px-5 py-4 font-semibold text-charcoal">{formatPrice(p.amount_pence, p.currency)}</td>
                  <td className="px-5 py-4"><TransactionStatusBadge status={p.payment_status} /></td>
                  <td className="px-5 py-4 text-right">
                    <Button variant="ghost" size="sm" onClick={() => downloadReceipt(p.id)}>View</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </motion.div>
  );
}
