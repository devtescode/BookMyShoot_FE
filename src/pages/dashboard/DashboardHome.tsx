import { Link } from '@tanstack/react-router';
import { motion, useReducedMotion } from 'framer-motion';
import { CalendarDays, CalendarCheck, CheckCircle2, Wallet, ArrowRight, CreditCard } from 'lucide-react';
import { useCustomerBookings, useCustomerPayments } from '@/lib/dashboardQueries';
import { useAuthStore } from '@/stores/authStore';
import { formatPrice, formatDate, formatTime } from '@/lib/format';
import { BookingStatusBadge } from '@/components/ui/StatusBadge';
import { DashboardStatsSkeleton, EmptyState } from '@/components/ui/Feedback';
import { ButtonLink } from '@/components/ui/Button';

export function DashboardHome() {
  const customer = useAuthStore((s) => s.customer);
  const { data: bookings, isLoading } = useCustomerBookings(customer?.id);
  const { data: payments } = useCustomerPayments(customer?.id);
  const reduceMotion = useReducedMotion();

  const all = bookings ?? [];
  const upcoming = all
    .filter((b) => ['confirmed', 'pending', 'awaiting_payment'].includes(b.booking_status) && b.booking_date >= new Date().toISOString().slice(0, 10))
    .sort((a, b) => a.booking_date.localeCompare(b.booking_date));
  const completed = all.filter((b) => b.booking_status === 'completed').length;
  const totalPaid = (payments ?? []).filter((p) => p.payment_status === 'successful').reduce((sum, p) => sum + p.amount_pence, 0);

  const stats = [
    { icon: CalendarDays, label: 'Total bookings', value: String(all.length) },
    { icon: CalendarCheck, label: 'Upcoming shoots', value: String(upcoming.length) },
    { icon: CheckCircle2, label: 'Completed', value: String(completed) },
    { icon: Wallet, label: 'Total paid', value: formatPrice(totalPaid) },
  ];

  const next = upcoming[0];
  const recentPayments = (payments ?? []).slice(0, 4);

  return (
    <motion.div initial={reduceMotion ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.28 }} className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-champagne-700">Overview</p>
          <h1 className="mt-2 font-display text-2xl font-semibold tracking-tight text-charcoal sm:text-[2rem]">
            Welcome back, {customer?.first_name}
          </h1>
          <p className="mt-1.5 text-[13px] leading-relaxed text-muted sm:text-sm">Here’s everything happening with your shoots.</p>
        </div>
        <ButtonLink to="/packages" size="sm" className="w-full sm:w-auto">
          Book a shoot <ArrowRight className="h-4 w-4" />
        </ButtonLink>
      </div>

      {isLoading ? (
        <DashboardStatsSkeleton />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((s, i) => (
            <motion.div
              key={s.label}
              initial={reduceMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: i * 0.04 }}
              className="rounded-2xl border border-line bg-white p-5 shadow-card"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">{s.label}</p>
                  <p className="mt-3 font-display text-2xl font-semibold text-charcoal">{s.value}</p>
                </div>
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-ivory-100 text-champagne-700 ring-1 ring-line">
                  <s.icon className="h-4.5 w-4.5" />
                </span>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-line bg-white p-6 shadow-card">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-charcoal">Upcoming shoot</h2>
              <p className="mt-0.5 text-xs text-muted">Your next session at a glance.</p>
            </div>
            <Link to="/dashboard/bookings" className="text-[11px] font-semibold uppercase tracking-[0.14em] text-champagne-700 hover:text-champagne-600">
              View all
            </Link>
          </div>
          {next ? (
            <div className="mt-5 rounded-xl border border-line bg-ivory-50 p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="font-medium text-charcoal">{next.packages?.name ?? 'Photoshoot'}</p>
                  <p className="mt-1.5 text-[13px] text-muted">{formatDate(next.booking_date)} · {formatTime(next.start_time)}</p>
                  <p className="mt-1 text-[13px] text-muted">{next.location}</p>
                </div>
                <BookingStatusBadge status={next.booking_status} />
              </div>
              <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-3">
                <p className="text-xs text-muted">Reference <span className="font-medium text-charcoal">{next.booking_reference}</span></p>
                <span className="text-xs font-medium text-charcoal">{formatPrice(next.amount_pence, next.currency)}</span>
              </div>
            </div>
          ) : (
            <div className="mt-5">
              <EmptyState title="No upcoming shoots" description="Your next photoshoot is waiting to be booked." action={<ButtonLink to="/packages" size="sm">Book a photoshoot</ButtonLink>} />
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-line bg-white p-6 shadow-card">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-charcoal">Recent payments</h2>
              <p className="mt-0.5 text-xs text-muted">Your latest transactions.</p>
            </div>
            <Link to="/dashboard/payments" className="text-[11px] font-semibold uppercase tracking-[0.14em] text-champagne-700 hover:text-champagne-600">
              View all
            </Link>
          </div>
          {recentPayments.length > 0 ? (
            <ul className="mt-5 divide-y divide-line">
              {recentPayments.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-4 py-3.5">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ivory-100 text-charcoal-700 ring-1 ring-line">
                      <CreditCard className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-medium text-charcoal">
                        {(p.bookings as { booking_reference?: string } | null)?.booking_reference ?? 'Payment'}
                      </p>
                      <p className="text-xs text-muted">{formatDate(p.created_at)}</p>
                    </div>
                  </div>
                  <p className="text-[13px] font-semibold text-charcoal">{formatPrice(p.amount_pence, p.currency)}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-5 text-sm text-muted">No payments yet.</p>
          )}
        </section>
      </div>

      <section className="rounded-2xl border border-line bg-white p-6 shadow-card">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-charcoal">Recent booking activity</h2>
            <p className="mt-0.5 text-xs text-muted">A quick look at your latest bookings.</p>
          </div>
          <Link to="/dashboard/bookings" className="text-[11px] font-semibold uppercase tracking-[0.14em] text-champagne-700 hover:text-champagne-600">All bookings</Link>
        </div>
        {all.length === 0 ? (
          <p className="mt-5 text-sm text-muted">Your bookings will appear here.</p>
        ) : (
          <ul className="mt-4 divide-y divide-line">
            {all.slice(0, 5).map((b) => (
              <li key={b.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
                <div className="min-w-0">
                  <p className="text-[13px] font-medium text-charcoal">{b.packages?.name ?? 'Photoshoot'} <span className="text-muted">·</span> {formatDate(b.booking_date)}</p>
                  <p className="mt-0.5 text-xs text-muted">{b.booking_reference}</p>
                </div>
                <BookingStatusBadge status={b.booking_status} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </motion.div>
  );
}
