import { useMemo } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Link } from '@tanstack/react-router';
import {
  CalendarDays,
  Users,
  Wallet,
  Clock,
  CheckCircle2,
  CreditCard,
  RotateCcw,
  TrendingUp,
  TrendingDown,
  Minus,
  type LucideIcon,
} from 'lucide-react';
import { useAllBookingsForAdmin, useAllPaymentsForAdmin, useAllCustomersForAdmin } from '@/lib/dashboardQueries';
import { formatPrice, formatDate } from '@/lib/format';
import type { Booking } from '@/lib/types';
import { BookingStatusBadge, TransactionStatusBadge } from '@/components/ui/StatusBadge';
import { DashboardStatsSkeleton, TableSkeleton } from '@/components/ui/Feedback';

/** True when an ISO timestamp falls inside the calendar month `offset` from now (0 = this month, -1 = last month). */
function inMonth(iso: string, offset: number): boolean {
  const d = new Date(iso);
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  const end = new Date(now.getFullYear(), now.getMonth() + offset + 1, 1);
  return d >= start && d < end;
}

type Stat = {
  icon: LucideIcon;
  label: string;
  value: string;
  note?: string;
  trend?: { metric: string; current: number; previous: number; format: (n: number) => string };
};

function TrendChip({ metric, current, previous, format }: { metric: string; current: number; previous: number; format: (n: number) => string }) {
  if (previous <= 0) return null;
  const delta = current - previous;
  const pct = Math.round((delta / previous) * 100);
  const tone =
    delta === 0
      ? 'border-line bg-ivory-100 text-muted'
      : delta > 0
        ? 'border-success/25 bg-success-light text-success-dark'
        : 'border-error/25 bg-error-light text-error-dark';
  return (
    <span
      title={`Last month: ${format(previous)} · This month: ${format(current)}`}
      className={`inline-flex shrink-0 items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px] font-semibold tabular-nums ${tone}`}
    >
      {delta === 0 ? (
        <Minus className="h-3 w-3" aria-hidden="true" />
      ) : delta > 0 ? (
        <TrendingUp className="h-3 w-3" aria-hidden="true" />
      ) : (
        <TrendingDown className="h-3 w-3" aria-hidden="true" />
      )}
      <span aria-hidden="true">{`${delta > 0 ? '+' : ''}${pct}%`}</span>
      <span className="sr-only">{`${metric}: ${delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat'} ${Math.abs(pct)}% versus last month`}</span>
    </span>
  );
}

export function AdminOverviewPage() {
  const reduceMotion = useReducedMotion();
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

  const pendingCount = all.filter((b) => b.booking_status === 'pending').length;
  const completedCount = all.filter((b) => b.booking_status === 'completed').length;
  const totalPayments = (payments ?? []).length;
  const successfulCount = (payments ?? []).filter((p) => p.payment_status === 'successful').length;
  const grossCollected = revenue + refunded;

  // Month-over-month deltas — derived from the same real records, nothing invented.
  const bookingsThisMonth = all.filter((b) => inMonth(b.created_at, 0)).length;
  const bookingsLastMonth = all.filter((b) => inMonth(b.created_at, -1)).length;
  const customersThisMonth = (customers ?? []).filter((c) => inMonth(c.created_at, 0)).length;
  const customersLastMonth = (customers ?? []).filter((c) => inMonth(c.created_at, -1)).length;
  const revenueThisMonth = (payments ?? [])
    .filter((p) => p.payment_status === 'successful' && inMonth(p.created_at, 0))
    .reduce((s, p) => s + p.amount_pence, 0);
  const revenueLastMonth = (payments ?? [])
    .filter((p) => p.payment_status === 'successful' && inMonth(p.created_at, -1))
    .reduce((s, p) => s + p.amount_pence, 0);

  const stats: Stat[] = [
    {
      icon: CalendarDays,
      label: 'Total bookings',
      value: String(all.length),
      trend: { metric: 'Bookings created this month', current: bookingsThisMonth, previous: bookingsLastMonth, format: (n) => String(n) },
    },
    {
      icon: Users,
      label: 'Total customers',
      value: String((customers ?? []).length),
      trend: { metric: 'Customers registered this month', current: customersThisMonth, previous: customersLastMonth, format: (n) => String(n) },
    },
    {
      icon: Wallet,
      label: 'Total revenue',
      value: formatPrice(revenue),
      trend: { metric: 'Revenue this month', current: revenueThisMonth, previous: revenueLastMonth, format: formatPrice },
    },
    {
      icon: Clock,
      label: 'Pending bookings',
      value: String(pendingCount),
      note: all.length > 0 ? `${Math.round((pendingCount / all.length) * 100)}% of total` : 'No bookings yet',
    },
    {
      icon: CheckCircle2,
      label: 'Completed',
      value: String(completedCount),
      note: all.length > 0 ? `${Math.round((completedCount / all.length) * 100)}% of total` : 'No bookings yet',
    },
    {
      icon: CreditCard,
      label: 'Successful payments',
      value: String(successfulCount),
      note: totalPayments > 0 ? `${Math.round((successfulCount / totalPayments) * 100)}% of ${totalPayments} payments` : 'No payments yet',
    },
    {
      icon: RotateCcw,
      label: 'Refunded',
      value: formatPrice(refunded),
      note: grossCollected > 0 ? `${Math.round((refunded / grossCollected) * 100)}% of gross payments` : 'No refunds recorded',
    },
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
  const barTransition = reduceMotion ? '' : 'transition-[height] duration-500 ease-out';

  return (
    <div className="mx-auto min-w-0 max-w-6xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3 border-b border-line pb-5">
        <div className="min-w-0">
          <p className="eyebrow-dark">Workspace</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-charcoal">Overview</h1>
          <p className="mt-1 text-[13px] text-muted">Business performance at a glance.</p>
        </div>
        <p className="text-[11px] font-medium uppercase tracking-wide2 text-muted">Live figures</p>
      </header>

      {loading ? (
        <DashboardStatsSkeleton count={4} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((s, i) => (
            <motion.div
              key={s.label}
              initial={reduceMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: reduceMotion ? 0 : i * 0.04, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              className="min-w-0 rounded-xl border border-line bg-white p-4 shadow-[0_1px_2px_rgba(16,16,16,0.05)] sm:p-5"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-ivory-100 text-charcoal-600 ring-1 ring-line">
                  <s.icon className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                </span>
                {s.trend && (
                  <TrendChip metric={s.trend.metric} current={s.trend.current} previous={s.trend.previous} format={s.trend.format} />
                )}
              </div>
              <p className="mt-4 text-2xl font-semibold leading-none tracking-tight text-charcoal tabular-nums">{s.value}</p>
              <p className="mt-2.5 text-[11px] font-medium uppercase tracking-wide2 text-muted">{s.label}</p>
              {s.note && <p className="mt-1 text-[12px] text-muted">{s.note}</p>}
            </motion.div>
          ))}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="min-w-0 rounded-xl border border-line bg-white shadow-[0_1px_2px_rgba(16,16,16,0.05)]">
          <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3.5 sm:px-5">
            <div className="flex min-w-0 items-center gap-2">
              <TrendingUp className="h-4 w-4 shrink-0 text-champagne-600" aria-hidden="true" />
              <h2 className="truncate text-[13px] font-semibold tracking-tight text-charcoal">Monthly revenue</h2>
            </div>
            <span className="shrink-0 text-[11px] font-medium uppercase tracking-wide2 text-muted">Last 6 months</span>
          </div>
          <div className="px-4 pb-4 pt-5 sm:px-5">
            <div className="relative flex h-40 items-end gap-2 sm:gap-3">
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex flex-col justify-between">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="border-t border-dashed border-line/80" />
                ))}
              </div>
              {monthly.map((m) => (
                <div key={m.label} className="relative flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5">
                  <span className="hidden whitespace-nowrap text-[10px] font-semibold tabular-nums text-charcoal-700 sm:block">
                    {m.total > 0 ? formatPrice(m.total) : ''}
                  </span>
                  <div
                    className={`w-full rounded-t-sm bg-champagne-400 ${barTransition}`}
                    style={{ height: `${Math.max(4, (m.total / maxMonthly) * 120)}px` }}
                    title={formatPrice(m.total)}
                  />
                </div>
              ))}
            </div>
            <div className="mt-2 flex gap-2 border-t border-line pt-2 sm:gap-3">
              {monthly.map((m) => (
                <span key={m.label} className="min-w-0 flex-1 text-center text-[11px] text-muted">
                  {m.label}
                </span>
              ))}
            </div>
          </div>
        </section>

        <section className="min-w-0 rounded-xl border border-line bg-white shadow-[0_1px_2px_rgba(16,16,16,0.05)]">
          <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3.5 sm:px-5">
            <h2 className="text-[13px] font-semibold tracking-tight text-charcoal">Booking status distribution</h2>
            <span className="shrink-0 text-[11px] font-medium uppercase tracking-wide2 text-muted tabular-nums">
              {all.length} total
            </span>
          </div>
          <div className="px-4 sm:px-5">
            {statusCounts.length === 0 && <p className="py-5 text-[13px] text-muted">No bookings yet.</p>}
            {statusCounts.map(([status, count]) => (
              <div key={status} className="flex items-center gap-3 border-b border-line/70 py-3 last:border-b-0">
                <div className="shrink-0">
                  <BookingStatusBadge status={status as Booking['booking_status']} />
                </div>
                <div className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-ivory-200">
                  <div
                    className={`h-full rounded-full bg-charcoal ${barTransition}`}
                    style={{ width: `${(count / Math.max(all.length, 1)) * 100}%` }}
                  />
                </div>
                <span className="w-8 shrink-0 text-right text-[13px] font-medium tabular-nums text-charcoal">{count}</span>
                <span className="hidden w-10 shrink-0 text-right text-[12px] tabular-nums text-muted sm:block">
                  {Math.round((count / Math.max(all.length, 1)) * 100)}%
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {bLoading ? (
        <TableSkeleton rows={3} />
      ) : (
        <section className="overflow-hidden rounded-xl border border-line bg-white shadow-[0_1px_2px_rgba(16,16,16,0.05)]">
          <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3.5 sm:px-5">
            <h2 className="text-[13px] font-semibold tracking-tight text-charcoal">Recent bookings</h2>
            <Link
              to="/admin/dashboard/bookings"
              className="shrink-0 text-[12px] font-medium text-champagne-700 transition-colors hover:text-champagne-800"
            >
              View all
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead>
                <tr className="border-b border-line text-[11px] uppercase tracking-wide2 text-muted">
                  <th className="px-4 py-2.5 font-medium sm:px-5">Reference</th>
                  <th className="px-4 py-2.5 font-medium sm:px-5">Customer</th>
                  <th className="hidden px-4 py-2.5 font-medium md:table-cell sm:px-5">Package</th>
                  <th className="hidden px-4 py-2.5 font-medium sm:table-cell sm:px-5">Date</th>
                  <th className="px-4 py-2.5 font-medium sm:px-5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {recentBookings.map((b) => (
                  <tr key={b.id} className="transition-colors hover:bg-ivory-50">
                    <td className="px-4 py-3 font-medium text-charcoal sm:px-5">{b.booking_reference}</td>
                    <td className="px-4 py-3 text-charcoal-700 sm:px-5">
                      {b.customers ? `${b.customers.first_name} ${b.customers.last_name}` : '—'}
                    </td>
                    <td className="hidden px-4 py-3 text-charcoal-700 md:table-cell sm:px-5">{b.packages?.name ?? '—'}</td>
                    <td className="hidden whitespace-nowrap px-4 py-3 text-charcoal-700 sm:table-cell sm:px-5">{formatDate(b.booking_date)}</td>
                    <td className="px-4 py-3 sm:px-5">
                      <BookingStatusBadge status={b.booking_status} />
                    </td>
                  </tr>
                ))}
                {recentBookings.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-muted sm:px-5">
                      No bookings yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {pLoading ? (
        <TableSkeleton rows={3} />
      ) : (
        <section className="overflow-hidden rounded-xl border border-line bg-white shadow-[0_1px_2px_rgba(16,16,16,0.05)]">
          <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3.5 sm:px-5">
            <h2 className="text-[13px] font-semibold tracking-tight text-charcoal">Recent transactions</h2>
            <Link
              to="/admin/dashboard/payments"
              className="shrink-0 text-[12px] font-medium text-champagne-700 transition-colors hover:text-champagne-800"
            >
              View all
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead>
                <tr className="border-b border-line text-[11px] uppercase tracking-wide2 text-muted">
                  <th className="px-4 py-2.5 font-medium sm:px-5">Booking</th>
                  <th className="hidden px-4 py-2.5 font-medium sm:table-cell sm:px-5">Date</th>
                  <th className="px-4 py-2.5 text-right font-medium sm:px-5">Amount</th>
                  <th className="px-4 py-2.5 font-medium sm:px-5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {recentPayments.map((p) => (
                  <tr key={p.id} className="transition-colors hover:bg-ivory-50">
                    <td className="px-4 py-3 font-medium text-charcoal sm:px-5">
                      {(p.bookings as { booking_reference?: string } | null)?.booking_reference ?? '—'}
                    </td>
                    <td className="hidden whitespace-nowrap px-4 py-3 text-charcoal-700 sm:table-cell sm:px-5">
                      {formatDate(p.created_at.slice(0, 10))}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums text-charcoal sm:px-5">
                      {formatPrice(p.amount_pence, p.currency)}
                    </td>
                    <td className="px-4 py-3 sm:px-5">
                      <TransactionStatusBadge status={p.payment_status} />
                    </td>
                  </tr>
                ))}
                {recentPayments.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-muted sm:px-5">
                      No transactions yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
