import { useMemo, type ReactNode } from 'react';
import { useReducedMotion } from 'framer-motion';
import {
  TrendingUp,
  TrendingDown,
  Minus,
  Percent,
  Package as PackageIcon,
  BarChart3,
  type LucideIcon,
} from 'lucide-react';
import { useAllBookingsForAdmin, useAllPaymentsForAdmin, useAllCustomersForAdmin } from '@/lib/dashboardQueries';
import { formatPrice } from '@/lib/format';
import type { Booking } from '@/lib/types';
import { BookingStatusBadge } from '@/components/ui/StatusBadge';
import { DashboardStatsSkeleton, TableSkeleton, EmptyState } from '@/components/ui/Feedback';

/** True when an ISO timestamp falls inside the calendar month `offset` from now (0 = this month, -1 = last month). */
function inMonth(iso: string, offset: number): boolean {
  const d = new Date(iso);
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  const end = new Date(now.getFullYear(), now.getMonth() + offset + 1, 1);
  return d >= start && d < end;
}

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

export function AdminAnalyticsPage() {
  const reduceMotion = useReducedMotion();
  const { data: bookings, isLoading: bLoading } = useAllBookingsForAdmin();
  const { data: payments, isLoading: pLoading } = useAllPaymentsForAdmin();
  const { data: customers, isLoading: cLoading } = useAllCustomersForAdmin();

  const loading = bLoading || pLoading || cLoading;
  const all = useMemo(() => bookings ?? [], [bookings]);

  // All figures below are derived from real booking/payment records — no invented numbers.
  const revenue = (payments ?? []).filter((p) => p.payment_status === 'successful').reduce((s, p) => s + p.amount_pence, 0);
  const confirmedCount = all.filter((b) => ['confirmed', 'completed'].includes(b.booking_status)).length;
  const conversion = all.length > 0 ? Math.round((confirmedCount / all.length) * 100) : 0;
  const avgBooking = all.length > 0 ? all.reduce((s, b) => s + b.amount_pence, 0) / all.length : 0;
  const successfulCount = (payments ?? []).filter((p) => p.payment_status === 'successful').length;

  // Month-over-month context — cohorts built from the same real records.
  const revenueThisMonth = (payments ?? [])
    .filter((p) => p.payment_status === 'successful' && inMonth(p.created_at, 0))
    .reduce((s, p) => s + p.amount_pence, 0);
  const revenueLastMonth = (payments ?? [])
    .filter((p) => p.payment_status === 'successful' && inMonth(p.created_at, -1))
    .reduce((s, p) => s + p.amount_pence, 0);
  const bookingsThisMonth = all.filter((b) => inMonth(b.created_at, 0));
  const bookingsLastMonth = all.filter((b) => inMonth(b.created_at, -1));
  const conversionThisMonth =
    bookingsThisMonth.length > 0
      ? Math.round((bookingsThisMonth.filter((b) => ['confirmed', 'completed'].includes(b.booking_status)).length / bookingsThisMonth.length) * 100)
      : null;
  const conversionLastMonth =
    bookingsLastMonth.length > 0
      ? Math.round((bookingsLastMonth.filter((b) => ['confirmed', 'completed'].includes(b.booking_status)).length / bookingsLastMonth.length) * 100)
      : null;
  const avgThisMonth = bookingsThisMonth.length > 0 ? bookingsThisMonth.reduce((s, b) => s + b.amount_pence, 0) / bookingsThisMonth.length : null;
  const avgLastMonth = bookingsLastMonth.length > 0 ? bookingsLastMonth.reduce((s, b) => s + b.amount_pence, 0) / bookingsLastMonth.length : null;

  const kpis: { icon: LucideIcon; label: string; value: string; note: string; chip: ReactNode }[] = [
    {
      icon: TrendingUp,
      label: 'Total revenue',
      value: formatPrice(revenue),
      note: `${successfulCount} successful payment${successfulCount === 1 ? '' : 's'}`,
      chip: <TrendChip metric="Revenue this month" current={revenueThisMonth} previous={revenueLastMonth} format={formatPrice} />,
    },
    {
      icon: Percent,
      label: 'Booking conversion',
      value: `${conversion}%`,
      note: all.length > 0 ? `${confirmedCount} of ${all.length} bookings confirmed` : 'No bookings yet',
      chip:
        conversionThisMonth !== null && conversionLastMonth !== null ? (
          <TrendChip metric="Conversion this month" current={conversionThisMonth} previous={conversionLastMonth} format={(n) => `${n}%`} />
        ) : null,
    },
    {
      icon: PackageIcon,
      label: 'Avg booking value',
      value: formatPrice(Math.round(avgBooking)),
      note: all.length > 0 ? `across ${all.length} bookings` : 'No bookings yet',
      chip:
        avgThisMonth !== null && avgLastMonth !== null ? (
          <TrendChip metric="Average booking value this month" current={avgThisMonth} previous={avgLastMonth} format={(n) => formatPrice(Math.round(n))} />
        ) : null,
    },
  ];

  const popularPackages = useMemo(() => {
    const counts = new Map<string, { name: string; count: number; revenue: number }>();
    for (const b of all) {
      const key = b.package_id;
      const name = b.packages?.name ?? 'Unknown';
      const entry = counts.get(key) ?? { name, count: 0, revenue: 0 };
      entry.count += 1;
      entry.revenue += b.amount_pence;
      counts.set(key, entry);
    }
    return [...counts.values()].sort((a, b) => b.count - a.count).slice(0, 5);
  }, [all]);
  const maxPackageCount = popularPackages.length > 0 ? popularPackages[0].count : 1;

  const monthlyBookings = useMemo(() => {
    const months: { label: string; count: number }[] = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({
        label: d.toLocaleDateString('en-GB', { month: 'short' }),
        count: all.filter((b) => {
          const bd = new Date(b.created_at);
          return bd.getMonth() === d.getMonth() && bd.getFullYear() === d.getFullYear();
        }).length,
      });
    }
    return months;
  }, [all]);
  const maxMonthly = Math.max(...monthlyBookings.map((m) => m.count), 1);

  const statusCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const b of all) counts.set(b.booking_status, (counts.get(b.booking_status) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [all]);

  const barTransition = reduceMotion ? '' : 'transition-[height] duration-500 ease-out';

  const header = (
    <header className="flex flex-wrap items-end justify-between gap-3 border-b border-line pb-5">
      <div className="min-w-0">
        <p className="eyebrow-dark">Workspace</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-charcoal">Analytics</h1>
        <p className="mt-1 text-[13px] text-muted">All figures are live, derived from actual bookings and payments.</p>
      </div>
      <p className="text-[11px] font-medium uppercase tracking-wide2 text-muted">Live figures</p>
    </header>
  );

  if (loading) {
    return (
      <div className="mx-auto min-w-0 max-w-6xl space-y-6">
        {header}
        <DashboardStatsSkeleton count={3} />
        <TableSkeleton rows={4} />
      </div>
    );
  }

  if (all.length === 0 && (payments ?? []).length === 0) {
    return (
      <div className="mx-auto min-w-0 max-w-6xl space-y-6">
        {header}
        <EmptyState
          title="No data to analyse yet"
          description="Analytics are generated from real bookings and payments — figures will appear as business comes in."
        />
      </div>
    );
  }

  return (
    <div className="mx-auto min-w-0 max-w-6xl space-y-6">
      {header}

      <div className="grid gap-4 sm:grid-cols-3">
        {kpis.map((s) => (
          <div
            key={s.label}
            className="min-w-0 rounded-xl border border-line bg-white p-4 shadow-[0_1px_2px_rgba(16,16,16,0.05)] sm:p-5"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-ivory-100 text-charcoal-600 ring-1 ring-line">
                <s.icon className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </span>
              {s.chip}
            </div>
            <p className="mt-4 text-2xl font-semibold leading-none tracking-tight text-charcoal tabular-nums">{s.value}</p>
            <p className="mt-2.5 text-[11px] font-medium uppercase tracking-wide2 text-muted">{s.label}</p>
            <p className="mt-1 text-[12px] text-muted">{s.note}</p>
          </div>
        ))}
      </div>

      <section className="min-w-0 rounded-xl border border-line bg-white shadow-[0_1px_2px_rgba(16,16,16,0.05)]">
        <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3.5 sm:px-5">
          <div className="flex min-w-0 items-center gap-2">
            <BarChart3 className="h-4 w-4 shrink-0 text-champagne-600" aria-hidden="true" />
            <h2 className="truncate text-[13px] font-semibold tracking-tight text-charcoal">Booking trends</h2>
          </div>
          <span className="shrink-0 text-[11px] font-medium uppercase tracking-wide2 text-muted">Last 6 months</span>
        </div>
        <div className="px-4 pb-4 pt-4 sm:px-5">
          <p className="mb-4 text-[12px] text-muted">
            Bookings created per month (last 6 months) · {(customers ?? []).length} registered customers
          </p>
          <div className="relative flex h-40 items-end gap-2 sm:gap-3">
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex flex-col justify-between">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="border-t border-dashed border-line/80" />
              ))}
            </div>
            {monthlyBookings.map((m) => (
              <div key={m.label} className="relative flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5">
                <span className="text-[10px] font-semibold tabular-nums text-charcoal-700">
                  {m.count > 0 ? m.count : ''}
                </span>
                <div
                  className={`w-full rounded-t-sm bg-charcoal ${barTransition}`}
                  style={{ height: `${Math.max(4, (m.count / maxMonthly) * 120)}px` }}
                  title={`${m.count} booking${m.count === 1 ? '' : 's'}`}
                />
              </div>
            ))}
          </div>
          <div className="mt-2 flex gap-2 border-t border-line pt-2 sm:gap-3">
            {monthlyBookings.map((m) => (
              <span key={m.label} className="min-w-0 flex-1 text-center text-[11px] text-muted">
                {m.label}
              </span>
            ))}
          </div>
        </div>
      </section>

      <section className="overflow-hidden rounded-xl border border-line bg-white shadow-[0_1px_2px_rgba(16,16,16,0.05)]">
        <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3.5 sm:px-5">
          <h2 className="text-[13px] font-semibold tracking-tight text-charcoal">Popular packages</h2>
          {popularPackages.length > 0 && (
            <span className="shrink-0 text-[11px] font-medium uppercase tracking-wide2 text-muted tabular-nums">
              Top {popularPackages.length}
            </span>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead>
              <tr className="border-b border-line text-[11px] uppercase tracking-wide2 text-muted">
                <th className="px-4 py-2.5 font-medium sm:px-5">Package</th>
                <th className="px-4 py-2.5 text-right font-medium sm:px-5">Bookings</th>
                <th className="px-4 py-2.5 text-right font-medium sm:px-5">Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {popularPackages.map((p) => (
                <tr key={p.name} className="transition-colors hover:bg-ivory-50">
                  <td className="px-4 py-3 sm:px-5">
                    <span className="block font-medium text-charcoal">{p.name}</span>
                    <span className="mt-1.5 block h-1 w-24 max-w-full overflow-hidden rounded-full bg-ivory-200" aria-hidden="true">
                      <span
                        className="block h-full rounded-full bg-champagne-400"
                        style={{ width: `${(p.count / maxPackageCount) * 100}%` }}
                      />
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-medium tabular-nums text-charcoal sm:px-5">{p.count}</td>
                  <td className="px-4 py-3 text-right font-semibold tabular-nums text-charcoal sm:px-5">
                    {formatPrice(p.revenue)}
                  </td>
                </tr>
              ))}
              {popularPackages.length === 0 && (
                <tr>
                  <td colSpan={3} className="px-4 py-8 text-center text-muted sm:px-5">
                    No bookings yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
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
  );
}
