import { useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  CalendarDays,
  Users,
  Wallet,
  Clock,
  CheckCircle2,
  CreditCard,
  RotateCcw,
  TrendingUp,
} from 'lucide-react';
import { useAllBookingsForAdmin, useAllPaymentsForAdmin, useAllCustomersForAdmin } from '@/lib/dashboardQueries';
import { formatPrice, formatDate } from '@/lib/format';
import type { Booking } from '@/lib/types';
import { BookingStatusBadge } from '@/components/ui/StatusBadge';
import { DashboardStatsSkeleton, TableSkeleton } from '@/components/ui/Feedback';

export function AdminOverviewPage() {
  const { data: bookings, isLoading: bLoading } = useAllBookingsForAdmin();
  const { data: payments, isLoading: pLoading } = useAllPaymentsForAdmin();
  const { data: customers, isLoading: cLoading } = useAllCustomersForAdmin();

  const all = useMemo(() => bookings ?? [], [bookings]);
  const revenue = (payments ?? [])
    .filter((p) => p.payment_status === 'successful')
    .reduce((s, p) => s + p.amount_pence, 0);
  const refunded = (payments ?? [])
    .filter((p) => p.payment_status === 'refunded')
    .reduce((s, p) => s + p.amount_pence, 0);

  const stats = [
    { icon: CalendarDays, label: 'Total bookings', value: String(all.length) },
    { icon: Users, label: 'Total customers', value: String((customers ?? []).length) },
    { icon: Wallet, label: 'Total revenue', value: formatPrice(revenue) },
    { icon: Clock, label: 'Pending bookings', value: String(all.filter((b) => b.booking_status === 'pending').length) },
    { icon: CheckCircle2, label: 'Completed', value: String(all.filter((b) => b.booking_status === 'completed').length) },
    { icon: CreditCard, label: 'Successful payments', value: String((payments ?? []).filter((p) => p.payment_status === 'successful').length) },
    { icon: RotateCcw, label: 'Refunded', value: formatPrice(refunded) },
  ];

  // Revenue by month (last 6 months) — derived from real payment records.
  const monthly = useMemo(() => {
    const months: { label: string; total: number }[] = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({
        label: d.toLocaleDateString('en-GB', { month: 'short' }),
        total: (payments ?? [])
          .filter((p) => {
            const pd = new Date(p.created_at);
            return (
              p.payment_status === 'successful' &&
              pd.getMonth() === d.getMonth() &&
              pd.getFullYear() === d.getFullYear()
            );
          })
          .reduce((s, p) => s + p.amount_pence, 0),
      });
    }
    return months;
  }, [payments]);

  const maxMonthly = Math.max(...monthly.map((m) => m.total), 1);

  const statusCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const b of all) counts.set(b.booking_status, (counts.get(b.booking_status) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [all]);

  const recentBookings = all.slice(0, 6);
  const recentPayments = (payments ?? []).slice(0, 6);

  const loading = bLoading || pLoading || cLoading;

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div>
        <h1 className="font-display text-3xl font-semibold text-charcoal">Overview</h1>
        <p className="mt-1 text-sm text-muted">Business performance at a glance.</p>
      </div>

      {loading ? (
        <DashboardStatsSkeleton count={4} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((s, i) => (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
              className="rounded-2xl border border-line bg-white p-6 shadow-card"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-champagne-100 text-champagne-600">
                <s.icon className="h-5 w-5" />
              </span>
              <p className="mt-4 font-display text-2xl font-semibold text-charcoal">{s.value}</p>
              <p className="text-xs uppercase tracking-wide2 text-muted">{s.label}</p>
            </motion.div>
          ))}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-line bg-white p-6 shadow-card">
          <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-charcoal">
            <TrendingUp className="h-5 w-5 text-champagne-600" /> Monthly revenue
          </h2>
          <div className="mt-6 flex h-40 items-end gap-3">
            {monthly.map((m) => (
              <div key={m.label} className="flex flex-1 flex-col items-center gap-2">
                <span className="text-xs font-medium text-charcoal">
                  {m.total > 0 ? formatPrice(m.total) : ''}
                </span>
                <div
                  className="w-full rounded-t-lg bg-champagne-400 transition-all"
                  style={{ height: `${Math.max(4, (m.total / maxMonthly) * 120)}px` }}
                  title={formatPrice(m.total)}
                />
                <span className="text-xs text-muted">{m.label}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-line bg-white p-6 shadow-card">
          <h2 className="font-display text-lg font-semibold text-charcoal">Booking status distribution</h2>
          <div className="mt-5 space-y-3">
            {statusCounts.length === 0 && <p className="text-sm text-muted">No bookings yet.</p>}
            {statusCounts.map(([status, count]) => (
              <div key={status} className="flex items-center gap-4">
                <div className="w-36 shrink-0"><BookingStatusBadge status={status as Booking['booking_status']} /></div>
                <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-ivory-200">
                  <div
                    className="h-full rounded-full bg-charcoal"
                    style={{ width: `${(count / Math.max(all.length, 1)) * 100}%` }}
                  />
                </div>
                <span className="w-8 text-right text-sm font-medium text-charcoal">{count}</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {bLoading ? (
        <TableSkeleton rows={3} />
      ) : (
        <section className="overflow-x-auto rounded-2xl border border-line bg-white shadow-card">
          <div className="border-b border-line px-6 py-4">
            <h2 className="font-display text-lg font-semibold text-charcoal">Recent bookings</h2>
          </div>
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-line text-xs uppercase tracking-wide2 text-muted">
                <th className="px-6 py-3 font-medium">Reference</th>
                <th className="px-6 py-3 font-medium">Customer</th>
                <th className="px-6 py-3 font-medium">Package</th>
                <th className="px-6 py-3 font-medium">Date</th>
                <th className="px-6 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {recentBookings.map((b) => (
                <tr key={b.id} className="hover:bg-ivory-100/60">
                  <td className="px-6 py-3.5 font-medium text-charcoal">{b.booking_reference}</td>
                  <td className="px-6 py-3.5 text-charcoal-700">
                    {b.customers ? `${b.customers.first_name} ${b.customers.last_name}` : '—'}
                  </td>
                  <td className="px-6 py-3.5 text-charcoal-700">{b.packages?.name ?? '—'}</td>
                  <td className="px-6 py-3.5 text-charcoal-700">{formatDate(b.booking_date)}</td>
                  <td className="px-6 py-3.5"><BookingStatusBadge status={b.booking_status} /></td>
                </tr>
              ))}
              {recentBookings.length === 0 && (
                <tr><td colSpan={5} className="px-6 py-8 text-center text-muted">No bookings yet.</td></tr>
              )}
            </tbody>
          </table>
        </section>
      )}

      {pLoading ? (
        <TableSkeleton rows={3} />
      ) : (
        <section className="overflow-x-auto rounded-2xl border border-line bg-white shadow-card">
          <div className="border-b border-line px-6 py-4">
            <h2 className="font-display text-lg font-semibold text-charcoal">Recent transactions</h2>
          </div>
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead>
              <tr className="border-b border-line text-xs uppercase tracking-wide2 text-muted">
                <th className="px-6 py-3 font-medium">Booking</th>
                <th className="px-6 py-3 font-medium">Date</th>
                <th className="px-6 py-3 font-medium">Amount</th>
                <th className="px-6 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {recentPayments.map((p) => (
                <tr key={p.id} className="hover:bg-ivory-100/60">
                  <td className="px-6 py-3.5 font-medium text-charcoal">
                    {(p.bookings as { booking_reference?: string } | null)?.booking_reference ?? '—'}
                  </td>
                  <td className="px-6 py-3.5 text-charcoal-700">{formatDate(p.created_at.slice(0, 10))}</td>
                  <td className="px-6 py-3.5 font-semibold text-charcoal">{formatPrice(p.amount_pence, p.currency)}</td>
                  <td className="px-6 py-3.5 capitalize text-charcoal-700">{p.payment_status}</td>
                </tr>
              ))}
              {recentPayments.length === 0 && (
                <tr><td colSpan={4} className="px-6 py-8 text-center text-muted">No transactions yet.</td></tr>
              )}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
}
