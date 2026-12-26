import type { ReactNode } from 'react';
import { Link } from '@tanstack/react-router';
import { motion, useReducedMotion } from 'framer-motion';
import { CalendarDays, Camera, ImagePlus, Images, MapPin } from 'lucide-react';
import { useCustomerBookings, useCustomerPayments } from '@/lib/dashboardQueries';
import { useGallery } from '@/lib/publicQueries';
import { useAuthStore } from '@/stores/authStore';
import { formatPrice, formatDate, formatTime, formatDateTime } from '@/lib/format';
import { BookingStatusBadge } from '@/components/ui/StatusBadge';
import { DashboardStatsSkeleton, EmptyState } from '@/components/ui/Feedback';
import { ButtonLink } from '@/components/ui/Button';

const quickActions = [
  { label: 'Book a shoot', to: '/packages', icon: Camera },
  { label: 'My bookings', to: '/dashboard/bookings', icon: CalendarDays },
  { label: 'Special request', to: '/dashboard/special-request', icon: ImagePlus },
  { label: 'Gallery', to: '/dashboard/gallery', icon: Images },
] as const;

const focusRing =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-champagne-400';

// Local calendar date (toISOString() is UTC and can be a day off).
function localToday() {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function daysUntil(date: string) {
  return Math.round((Date.parse(date) - Date.parse(localToday())) / 86_400_000);
}

function Panel({ title, to, linkLabel, children }: {
  title: string;
  to: '/dashboard/bookings' | '/dashboard/payments';
  linkLabel: string;
  children: ReactNode;
}) {
  return (
    <section className="min-w-0">
      <div className="flex items-baseline justify-between gap-4 border-b border-charcoal pb-3">
        <h2 className="font-display text-2xl font-light text-charcoal">{title}</h2>
        <Link to={to} className={`text-sm text-champagne-700 underline-offset-4 hover:underline ${focusRing}`}>
          {linkLabel}
        </Link>
      </div>
      {children}
    </section>
  );
}

export function DashboardHome() {
  const customer = useAuthStore((s) => s.customer);
  const { data: bookings, isLoading } = useCustomerBookings(customer?.id);
  const { data: payments } = useCustomerPayments(customer?.id);
  const { data: gallery } = useGallery();
  const reduceMotion = useReducedMotion();

  const all = bookings ?? [];
  const today = localToday();
  const upcoming = all
    .filter((b) => ['confirmed', 'pending', 'awaiting_payment'].includes(b.booking_status) && b.booking_date >= today)
    .sort((a, b) => a.booking_date.localeCompare(b.booking_date));
  const next = upcoming[0];
  const completed = all.filter((b) => b.booking_status === 'completed').length;
  const totalPaid = (payments ?? [])
    .filter((p) => p.payment_status === 'successful')
    .reduce((sum, p) => sum + p.amount_pence, 0);
  const recentPayments = (payments ?? []).slice(0, 4);

  const frame = gallery?.find((g) => g.featured) ?? gallery?.[0];
  const heroImage = next?.packages?.cover_image_url ?? frame?.image_url ?? null;
  const firstName = customer?.first_name?.trim() || 'there';

  const days = next ? daysUntil(next.booking_date) : null;
  const headline =
    days === null ? 'Your next portrait starts here.'
    : days === 0 ? 'Your shoot is today.'
    : days === 1 ? 'Your shoot is tomorrow.'
    : `${days} days until your shoot.`;

  const stats = [
    ['Bookings', String(all.length)],
    ['Upcoming', String(upcoming.length)],
    ['Completed', String(completed)],
    ['Total paid', formatPrice(totalPaid)],
  ];

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4 }}
      className="mx-auto max-w-6xl space-y-10"
    >
      <header>
        <p className="text-sm text-muted">Welcome back, {firstName}</p>
        <h1 className="mt-1 text-balance font-display text-4xl font-light leading-tight text-charcoal sm:text-5xl">
          {isLoading ? 'Loading your sessions…' : headline}
        </h1>
      </header>

      {/* The signature element: next shoot as a large print with its call sheet */}
      {!isLoading && (
        <section aria-label="Next shoot" className="grid overflow-hidden rounded-3xl bg-ink text-ivory-100 lg:grid-cols-[1.25fr_1fr]">
          <div className="relative min-h-[260px] sm:min-h-[360px] lg:min-h-[440px]">
            {heroImage ? (
              <img src={heroImage} alt="" className="absolute inset-0 h-full w-full object-cover" />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center bg-white/5">
                <Camera className="h-14 w-14 text-champagne-400" strokeWidth={1} aria-hidden="true" />
              </div>
            )}
          </div>

          {next ? (
            <div className="flex flex-col justify-between gap-8 p-6 sm:p-10">
              <div>
                <BookingStatusBadge status={next.booking_status} />
                <h2 className="mt-4 font-display text-3xl font-light leading-tight text-ivory-50">
                  {next.packages?.name ?? 'Photoshoot'}
                </h2>
                <p className="mt-6 font-display text-2xl text-champagne-300">{formatDate(next.booking_date)}</p>
                <p className="mt-1 text-lg text-ivory-100">{formatTime(next.start_time)}</p>
                <p className="mt-4 flex gap-2 text-sm leading-6 text-ivory-300">
                  <MapPin className="mt-1 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="break-words">{next.location}</span>
                </p>
              </div>

              <div>
                <dl className="flex justify-between gap-4 border-t border-dashed border-white/25 pt-4 text-sm">
                  <div>
                    <dt className="text-ivory-300">Reference</dt>
                    <dd className="mt-1 break-all">{next.booking_reference}</dd>
                  </div>
                  <div className="text-right">
                    <dt className="text-ivory-300">Price</dt>
                    <dd className="mt-1 font-display text-xl">{formatPrice(next.amount_pence, next.currency)}</dd>
                  </div>
                </dl>
                <ButtonLink to="/dashboard/bookings" className="mt-5 w-full">
                  {next.booking_status === 'awaiting_payment' ? 'Complete payment' : 'View booking'}
                </ButtonLink>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-start justify-center gap-6 p-6 sm:p-10">
              <p className="max-w-xs font-display text-2xl font-light leading-snug">
                Choose a session and pick a date that suits you.
              </p>
              <ButtonLink to="/packages">Book a shoot</ButtonLink>
            </div>
          )}
        </section>
      )}

      <nav aria-label="Quick actions" className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {quickActions.map((a) => (
          <Link
            key={a.to}
            to={a.to}
            className={`flex min-h-14 items-center gap-3 rounded-full border border-line bg-white px-5 text-sm font-medium text-charcoal transition-colors hover:border-champagne-400 hover:bg-ivory-50 ${focusRing}`}
          >
            <a.icon className="h-4 w-4 shrink-0 text-champagne-600" aria-hidden="true" />
            {a.label}
          </Link>
        ))}
      </nav>

      {isLoading ? (
        <DashboardStatsSkeleton />
      ) : (
        <dl className="grid grid-cols-2 gap-y-6 border-y border-line py-6 md:grid-cols-4">
          {stats.map(([label, value]) => (
            <div key={label}>
              <dt className="text-sm text-muted">{label}</dt>
              <dd className="mt-1 font-display text-3xl font-light tabular-nums text-charcoal">{value}</dd>
            </div>
          ))}
        </dl>
      )}

      <div className="grid gap-10 lg:grid-cols-2 lg:gap-14">
        <Panel title="Recent bookings" to="/dashboard/bookings" linkLabel="All bookings">
          {isLoading ? (
            <p className="py-6 text-sm text-muted">Loading bookings…</p>
          ) : all.length === 0 ? (
            <EmptyState title="No bookings yet" description="Sessions you book will appear here." />
          ) : (
            <ul>
              {all.slice(0, 5).map((b) => (
                <li key={b.id} className="flex items-center justify-between gap-4 border-b border-line py-4">
                  <div className="min-w-0">
                    <p className="truncate font-display text-lg text-charcoal">{b.packages?.name ?? 'Photoshoot'}</p>
                    <p className="text-sm text-muted">{formatDate(b.booking_date)}</p>
                    <p className="text-xs text-muted">{b.booking_reference}</p>
                  </div>
                  <BookingStatusBadge status={b.booking_status} />
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Recent payments" to="/dashboard/payments" linkLabel="All payments">
          {recentPayments.length === 0 ? (
            <p className="py-6 text-sm text-muted">No payments yet.</p>
          ) : (
            <ul>
              {recentPayments.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-4 border-b border-line py-4">
                  <div className="min-w-0">
                    <p className="truncate font-display text-lg text-charcoal">
                      {(p.bookings as { booking_reference?: string } | null)?.booking_reference ?? 'Payment'}
                    </p>
                    <p className="text-sm text-muted">{formatDateTime(p.created_at)}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-display text-lg tabular-nums text-charcoal">{formatPrice(p.amount_pence, p.currency)}</p>
                    {p.payment_status !== 'successful' && (
                      <p className="text-xs capitalize text-muted">{p.payment_status.replace(/_/g, ' ')}</p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </motion.div>
  );
}