import { Link } from '@tanstack/react-router';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  CalendarCheck,
  CalendarDays,
  Camera,
  CheckCircle2,
  ImagePlus,
  Images,
  MapPin,
  Wallet,
} from 'lucide-react';
import { useCustomerBookings, useCustomerPayments } from '@/lib/dashboardQueries';
import { useGallery } from '@/lib/publicQueries';
import { useAuthStore } from '@/stores/authStore';
import { formatPrice, formatDate, formatTime, formatDateTime } from '@/lib/format';
import { BookingStatusBadge } from '@/components/ui/StatusBadge';
import { DashboardStatsSkeleton, EmptyState } from '@/components/ui/Feedback';
import { ButtonLink } from '@/components/ui/Button';

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const quickActions = [
  { label: 'Book a shoot', hint: 'Explore the session collection.', to: '/packages', icon: Camera },
  { label: 'My bookings', hint: 'Upcoming sessions and past shoots.', to: '/dashboard/bookings', icon: CalendarDays },
  { label: 'Special request', hint: 'Pitch a custom shoot to the studio.', to: '/dashboard/special-request', icon: ImagePlus },
  { label: 'Gallery', hint: 'Revisit the work we have made together.', to: '/dashboard/gallery', icon: Images },
] as const;

export function DashboardHome() {
  const customer = useAuthStore((s) => s.customer);
  const { data: bookings, isLoading } = useCustomerBookings(customer?.id);
  const { data: payments } = useCustomerPayments(customer?.id);
  const { data: gallery } = useGallery();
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

  // Live atmospheric photography: featured gallery frame, falling back to the next booking's package cover.
  const galleryImages = gallery ?? [];
  const featuredFrame = galleryImages.find((g) => g.featured) ?? galleryImages[0];
  const heroImage = featuredFrame?.image_url ?? next?.packages?.cover_image_url ?? null;
  const heroCaption = featuredFrame
    ? featuredFrame.title || featuredFrame.caption || 'Selected studio work'
    : next
      ? next.packages?.name ?? 'Photoshoot'
      : 'The art of being seen';

  const firstName = customer?.first_name?.trim() || 'there';

  const reveal = (delay = 0) => ({
    initial: reduceMotion ? false : { opacity: 0, y: 24 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, amount: 0.15 },
    transition: { duration: 0.7, delay, ease: EASE },
  });

  const sectionLink =
    'inline-flex min-h-10 items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-champagne-700 transition-colors duration-300 hover:text-champagne-600';

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, ease: EASE }}
      className="mx-auto max-w-6xl space-y-10 overflow-x-hidden"
    >
      {/* 01 — Editorial welcome hero */}
      <motion.section
        {...reveal()}
        className="film-grain relative overflow-hidden rounded-[28px] bg-ink text-ivory-100"
        aria-label="Welcome"
      >
        <div className="absolute inset-0" aria-hidden="true">
          {heroImage ? (
            <>
              <img src={heroImage} alt="" loading="lazy" className="h-full w-full object-cover object-center" />
              <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/92 to-ink/35" />
              <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/25 to-ink/55" />
            </>
          ) : (
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(199,167,122,0.20),transparent_60%)]" />
          )}
        </div>

        <div className="relative grid gap-8 px-6 py-10 sm:px-10 sm:py-12 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end lg:gap-12 lg:py-16">
          <div className="min-w-0">
            <p className="eyebrow">Overview</p>
            <h1 className="display-lg mt-5 max-w-2xl text-balance text-ivory-50">
              Welcome back,{' '}
              <span className="font-light italic text-champagne-300">{firstName}</span>
            </h1>
            <p className="mt-5 max-w-xl text-sm leading-7 text-ivory-300/85 sm:text-[15px]">
              Here’s everything happening with your shoots — upcoming sessions, payments, and the frames we are making together.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
              <ButtonLink to="/packages" className="w-full sm:w-auto">
                Book a shoot <ArrowRight className="h-4 w-4" />
              </ButtonLink>
              <ButtonLink to="/dashboard/bookings" variant="outline-light" className="w-full sm:w-auto">
                My bookings
              </ButtonLink>
            </div>
          </div>

          <div className="min-w-0 lg:max-w-[16rem] lg:text-right">
            <span className="hidden h-px w-16 bg-champagne-400/70 lg:ml-auto lg:block" aria-hidden="true" />
            <p className="mt-0 text-[10px] font-medium uppercase tracking-[0.32em] text-champagne-400 lg:mt-5">Featured frame</p>
            <p className="mt-2 font-display text-xl font-light italic leading-snug text-ivory-100">{heroCaption}</p>
          </div>
        </div>
      </motion.section>

      {/* Hairline-ruled stat row */}
      <section aria-label="Your studio at a glance" className="border-t border-b border-line">
        {isLoading ? (
          <div className="py-5">
            <DashboardStatsSkeleton />
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-px bg-line md:grid-cols-4">
            {stats.map((s, i) => (
              <motion.div
                key={s.label}
                initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 0.6, delay: i * 0.06, ease: EASE }}
                className="bg-ivory-50 px-5 py-6 sm:px-6 sm:py-7"
              >
                <div className="flex items-center gap-2">
                  <s.icon className="hidden h-3.5 w-3.5 shrink-0 text-champagne-600 sm:block" aria-hidden="true" />
                  <p className="text-[10px] font-medium uppercase leading-snug tracking-[0.16em] text-muted">{s.label}</p>
                </div>
                <p className="mt-3 font-display text-[1.9rem] font-light leading-none tracking-tight text-charcoal sm:text-[2.4rem]">
                  {s.value}
                </p>
              </motion.div>
            ))}
          </div>
        )}
      </section>

      {/* Next upcoming shoot preview */}
      <motion.section {...reveal(0.05)} className="overflow-hidden rounded-[28px] border border-line bg-white shadow-card" aria-labelledby="next-shoot-heading">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line px-6 py-5 sm:px-8">
          <div className="min-w-0">
            <p className="eyebrow-dark">01 — Next upcoming shoot</p>
            <h2 id="next-shoot-heading" className="mt-2.5 font-display text-2xl font-light leading-tight text-charcoal sm:text-[1.75rem]">
              Your next session at a glance
            </h2>
          </div>
          <Link to="/dashboard/bookings" className={sectionLink}>
            View all <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {next ? (
          <div className="grid md:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
            <div className="relative min-h-[240px] overflow-hidden bg-ivory-200 md:min-h-[360px]">
              {next.packages?.cover_image_url ? (
                <img
                  src={next.packages.cover_image_url}
                  alt={next.packages?.name ?? 'Photoshoot'}
                  loading="lazy"
                  className="absolute inset-0 h-full w-full object-cover"
                />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-ivory-100 to-ivory-200">
                  <Camera className="h-12 w-12 text-champagne-400" strokeWidth={1.25} aria-hidden="true" />
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-charcoal-950/75 via-charcoal-950/10 to-charcoal-950/25" aria-hidden="true" />
              <div className="absolute inset-x-5 bottom-5">
                <p className="eyebrow">Session date</p>
                <p className="mt-1.5 font-display text-2xl font-light leading-none text-ivory-50">{formatDate(next.booking_date)}</p>
              </div>
            </div>

            <div className="flex flex-col gap-5 border-t border-line p-6 sm:p-8 md:border-l md:border-t-0">
              <div className="flex items-start justify-between gap-4">
                <h3 className="min-w-0 font-display text-[1.75rem] font-light leading-tight tracking-editorial text-charcoal sm:text-[2rem]">
                  {next.packages?.name ?? 'Photoshoot'}
                </h3>
                <BookingStatusBadge status={next.booking_status} />
              </div>

              <ul className="divide-y divide-line border-t border-line">
                <li className="flex items-start gap-3 py-4">
                  <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-champagne-600" strokeWidth={1.6} aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="text-[10px] font-medium uppercase tracking-[0.24em] text-muted">Date</p>
                    <p className="mt-1 break-words text-sm text-charcoal">{formatDate(next.booking_date)}</p>
                  </div>
                </li>
                <li className="flex items-start gap-3 py-4">
                  <CalendarCheck className="mt-0.5 h-4 w-4 shrink-0 text-champagne-600" strokeWidth={1.6} aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="text-[10px] font-medium uppercase tracking-[0.24em] text-muted">Time</p>
                    <p className="mt-1 break-words text-sm text-charcoal">{formatTime(next.start_time)}</p>
                  </div>
                </li>
                <li className="flex items-start gap-3 py-4">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-champagne-600" strokeWidth={1.6} aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="text-[10px] font-medium uppercase tracking-[0.24em] text-muted">Location</p>
                    <p className="mt-1 break-words text-sm text-charcoal">{next.location}</p>
                  </div>
                </li>
              </ul>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                <p className="text-xs text-muted">
                  Reference <span className="font-medium text-charcoal">{next.booking_reference}</span>
                </p>
                <p className="font-display text-xl font-light text-charcoal">{formatPrice(next.amount_pence, next.currency)}</p>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-6 sm:p-8">
            <EmptyState
              title="No upcoming shoots"
              description="Your next photoshoot is waiting to be booked."
              action={<ButtonLink to="/packages" size="sm">Book a photoshoot</ButtonLink>}
            />
          </div>
        )}
      </motion.section>

      {/* Recent bookings & payments — editorial rows */}
      <div className="grid gap-10 lg:grid-cols-2 lg:gap-12">
        <motion.section {...reveal()} aria-labelledby="recent-bookings-heading">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="min-w-0">
              <p className="eyebrow-dark">02 — Recent bookings</p>
              <h2 id="recent-bookings-heading" className="mt-2.5 font-display text-2xl font-light leading-tight text-charcoal sm:text-[1.75rem]">
                Your latest sessions
              </h2>
            </div>
            <Link to="/dashboard/bookings" className={sectionLink}>
              All bookings <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {all.length === 0 ? (
            <p className="mt-6 border-t border-line pt-5 text-sm text-muted">Your bookings will appear here.</p>
          ) : (
            <ul className="mt-6 border-t border-line">
              {all.slice(0, 5).map((b, i) => (
                <motion.li
                  key={b.id}
                  initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.4 }}
                  transition={{ duration: 0.55, delay: Math.min(i * 0.05, 0.25), ease: EASE }}
                  className="flex items-center justify-between gap-4 border-b border-line py-4"
                >
                  <div className="flex min-w-0 items-baseline gap-4">
                    <span className="shrink-0 text-[11px] font-medium tracking-[0.18em] text-champagne-600" aria-hidden="true">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-display text-lg leading-snug text-charcoal">{b.packages?.name ?? 'Photoshoot'}</p>
                      <p className="mt-0.5 break-words text-xs text-muted">
                        {formatDate(b.booking_date)} · {b.booking_reference}
                      </p>
                    </div>
                  </div>
                  <BookingStatusBadge status={b.booking_status} />
                </motion.li>
              ))}
            </ul>
          )}
        </motion.section>

        <motion.section {...reveal(0.05)} aria-labelledby="recent-payments-heading">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="min-w-0">
              <p className="eyebrow-dark">03 — Recent payments</p>
              <h2 id="recent-payments-heading" className="mt-2.5 font-display text-2xl font-light leading-tight text-charcoal sm:text-[1.75rem]">
                Your latest transactions
              </h2>
            </div>
            <Link to="/dashboard/payments" className={sectionLink}>
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {recentPayments.length > 0 ? (
            <ul className="mt-6 border-t border-line">
              {recentPayments.map((p, i) => (
                <motion.li
                  key={p.id}
                  initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.4 }}
                  transition={{ duration: 0.55, delay: Math.min(i * 0.05, 0.25), ease: EASE }}
                  className="flex items-center justify-between gap-4 border-b border-line py-4"
                >
                  <div className="flex min-w-0 items-baseline gap-4">
                    <span className="shrink-0 text-[11px] font-medium tracking-[0.18em] text-champagne-600" aria-hidden="true">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-display text-lg leading-snug text-charcoal">
                        {(p.bookings as { booking_reference?: string } | null)?.booking_reference ?? 'Payment'}
                      </p>
                      <p className="mt-0.5 text-xs text-muted">{formatDateTime(p.created_at)}</p>
                    </div>
                  </div>
                  <p className="shrink-0 font-display text-lg font-light text-charcoal">{formatPrice(p.amount_pence, p.currency)}</p>
                </motion.li>
              ))}
            </ul>
          ) : (
            <p className="mt-6 border-t border-line pt-5 text-sm text-muted">No payments yet.</p>
          )}
        </motion.section>
      </div>

      {/* Quick actions */}
      <motion.section {...reveal()} className="overflow-hidden rounded-[28px] border border-line bg-white shadow-card" aria-labelledby="quick-actions-heading">
        <div className="border-b border-line px-6 py-5 sm:px-8">
          <p className="eyebrow-dark">04 — Quick actions</p>
          <h2 id="quick-actions-heading" className="mt-2.5 font-display text-2xl font-light leading-tight text-charcoal sm:text-[1.75rem]">
            Where would you like to go?
          </h2>
        </div>
        <div className="grid gap-px bg-line sm:grid-cols-2 lg:grid-cols-4">
          {quickActions.map((a) => (
            <Link
              key={a.to}
              to={a.to}
              className="group flex min-h-[140px] flex-col justify-between gap-5 bg-ivory-50 p-5 transition-colors duration-300 hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-champagne-400 sm:p-6"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-white text-champagne-600 transition-colors duration-300 group-hover:border-champagne-300">
                  <a.icon className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
                </span>
                <ArrowRight
                  className="h-4 w-4 text-muted transition-all duration-300 group-hover:translate-x-1 group-hover:text-champagne-600"
                  aria-hidden="true"
                />
              </div>
              <div className="min-w-0">
                <p className="font-display text-lg leading-snug text-charcoal">{a.label}</p>
                <p className="mt-1 text-xs leading-relaxed text-muted">{a.hint}</p>
              </div>
            </Link>
          ))}
        </div>
      </motion.section>
    </motion.div>
  );
}
