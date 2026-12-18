import { useMemo } from 'react';
import { TrendingUp, Percent, Package as PackageIcon } from 'lucide-react';
import { useAllBookingsForAdmin, useAllPaymentsForAdmin, useAllCustomersForAdmin } from '@/lib/dashboardQueries';
import { formatPrice } from '@/lib/format';
import type { Booking } from '@/lib/types';
import { BookingStatusBadge } from '@/components/ui/StatusBadge';
import { DashboardStatsSkeleton, TableSkeleton, EmptyState } from '@/components/ui/Feedback';

export function AdminAnalyticsPage() {
  const { data: bookings, isLoading: bLoading } = useAllBookingsForAdmin();
  const { data: payments, isLoading: pLoading } = useAllPaymentsForAdmin();
  const { data: customers, isLoading: cLoading } = useAllCustomersForAdmin();

  const loading = bLoading || pLoading || cLoading;
  const all = useMemo(() => bookings ?? [], [bookings]);

  // All figures below are derived from real booking/payment records — no invented numbers.
  const revenue = (payments ?? []).filter((p) => p.payment_status === 'successful').reduce((s, p) => s + p.amount_pence, 0);
  const conversion = all.length > 0
    ? Math.round((all.filter((b) => ['confirmed', 'completed'].includes(b.booking_status)).length / all.length) * 100)
    : 0;
  const avgBooking = all.length > 0
    ? all.reduce((s, b) => s + b.amount_pence, 0) / all.length
    : 0;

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

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl space-y-8">
        <DashboardStatsSkeleton count={3} />
        <TableSkeleton rows={4} />
      </div>
    );
  }

  if (all.length === 0 && (payments ?? []).length === 0) {
    return (
      <div className="mx-auto max-w-6xl space-y-6">
        <h1 className="font-display text-3xl font-semibold text-charcoal">Analytics</h1>
        <EmptyState
          title="No data to analyse yet"
          description="Analytics are generated from real bookings and payments — figures will appear as business comes in."
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div>
        <h1 className="font-display text-3xl font-semibold text-charcoal">Analytics</h1>
        <p className="mt-1 text-sm text-muted">All figures are live, derived from actual bookings and payments.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { icon: TrendingUp, label: 'Total revenue', value: formatPrice(revenue) },
          { icon: Percent, label: 'Booking conversion', value: `${conversion}%` },
          { icon: PackageIcon, label: 'Avg booking value', value: formatPrice(Math.round(avgBooking)) },
        ].map((s) => (
          <div key={s.label} className="rounded-2xl border border-line bg-white p-6 shadow-card">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-champagne-100 text-champagne-600">
              <s.icon className="h-5 w-5" />
            </span>
            <p className="mt-4 font-display text-2xl font-semibold text-charcoal">{s.value}</p>
            <p className="text-xs uppercase tracking-wide2 text-muted">{s.label}</p>
          </div>
        ))}
      </div>

      <section className="rounded-2xl border border-line bg-white p-6 shadow-card">
        <h2 className="font-display text-lg font-semibold text-charcoal">Booking trends</h2>
        <p className="text-xs text-muted">Bookings created per month (last 6 months) · {(customers ?? []).length} registered customers</p>
        <div className="mt-6 flex h-40 items-end gap-3">
          {monthlyBookings.map((m) => (
            <div key={m.label} className="flex flex-1 flex-col items-center gap-2">
              <span className="text-xs font-medium text-charcoal">{m.count > 0 ? m.count : ''}</span>
              <div
                className="w-full rounded-t-lg bg-charcoal transition-all"
                style={{ height: `${Math.max(4, (m.count / maxMonthly) * 120)}px` }}
              />
              <span className="text-xs text-muted">{m.label}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-line bg-white p-6 shadow-card">
        <h2 className="font-display text-lg font-semibold text-charcoal">Popular packages</h2>
        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[480px] text-left text-sm">
            <thead>
              <tr className="border-b border-line text-xs uppercase tracking-wide2 text-muted">
                <th className="py-3 font-medium">Package</th>
                <th className="py-3 font-medium">Bookings</th>
                <th className="py-3 font-medium">Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {popularPackages.map((p) => (
                <tr key={p.name}>
                  <td className="py-3 font-medium text-charcoal">{p.name}</td>
                  <td className="py-3 text-charcoal-700">{p.count}</td>
                  <td className="py-3 font-semibold text-charcoal">{formatPrice(p.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-2xl border border-line bg-white p-6 shadow-card">
        <h2 className="font-display text-lg font-semibold text-charcoal">Booking status distribution</h2>
        <div className="mt-5 flex flex-wrap gap-3">
          {[...new Set(all.map((b) => b.booking_status))].map((status) => (
            <BookingStatusBadge key={status} status={status as Booking['booking_status']} />
          ))}
        </div>
      </section>
    </div>
  );
}
