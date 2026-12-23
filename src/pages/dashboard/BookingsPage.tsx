import { useMemo, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { motion, useReducedMotion } from 'framer-motion';
import { Search, CalendarSearch, MapPin, Clock, CheckCircle2, Camera, ArrowRight } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { useCustomerBookings, useMySpecialRequests } from '@/lib/dashboardQueries';
import { useAuthStore } from '@/stores/authStore';
import { useBookingStore } from '@/stores/bookingStore';
import { apiClient } from '@/lib/api';
import { formatPrice, formatDate, formatTime } from '@/lib/format';
import type { Booking, BookingStatus } from '@/lib/types';
import { BookingStatusBadge } from '@/components/ui/StatusBadge';
import { TableSkeleton, EmptyState } from '@/components/ui/Feedback';
import { ConfirmDialog } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';

const TABS: { key: 'all' | BookingStatus; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'completed', label: 'Completed' },
  { key: 'cancelled', label: 'Cancelled' },
];

function dateParts(iso: string) {
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return { day: '--', month: '', weekday: '', year: '' };
  return {
    day: String(d.getDate()).padStart(2, '0'),
    month: d.toLocaleDateString('en-GB', { month: 'short' }),
    weekday: d.toLocaleDateString('en-GB', { weekday: 'short' }),
    year: String(d.getFullYear()),
  };
}

export function BookingsPage() {
  const customer = useAuthStore((s) => s.customer);
  const { data: bookings, isLoading } = useCustomerBookings(customer?.id);
  const { data: specialRequests } = useMySpecialRequests(customer?.id);
  const setPackage = useBookingStore((s) => s.setPackage);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const reduceMotion = useReducedMotion();
  const [tab, setTab] = useState<'all' | BookingStatus>('all');
  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState('');

  const filtered = useMemo(() => {
    let list = [...(bookings ?? [])];
    if (tab !== 'all') list = list.filter((b) => b.booking_status === tab);
    const q = search.trim().toLowerCase();
    if (q) list = list.filter((b) => b.booking_reference.toLowerCase().includes(q));
    if (dateFilter) list = list.filter((b) => b.booking_date === dateFilter);
    return list;
  }, [bookings, tab, search, dateFilter]);

  const cancelBooking = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    setCancelError('');
    try {
      await apiClient.patch(`/bookings/${cancelTarget.id}/cancel`, {});
      setCancelTarget(null);
      queryClient.invalidateQueries({ queryKey: ['customer-bookings', customer?.id] });
    } catch {
      setCancelError('This booking can no longer be cancelled online. Please contact the studio for help.');
    } finally {
      setCancelling(false);
    }
  };

  const rebook = (booking: Booking) => {
    if (booking.packages?.slug) {
      setPackage(booking.packages.slug);
      navigate({ to: '/book/$slug', params: { slug: booking.packages.slug } });
    }
  };

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28 }}
      className="mx-auto w-full max-w-6xl"
    >
      <div className="overflow-hidden rounded-[28px] border border-line bg-ivory">
        {/* Editorial page heading */}
        <header className="flex flex-col gap-5 px-5 pb-7 pt-8 sm:flex-row sm:items-end sm:justify-between sm:px-8 sm:pb-8 sm:pt-10 lg:px-11">
          <div className="min-w-0">
            <p className="eyebrow-dark">My bookings</p>
            <h1 className="mt-4 font-display text-[2.5rem] font-light leading-[0.95] tracking-editorial text-charcoal sm:text-5xl lg:text-6xl">
              Every session,{' '}
              <span className="italic font-light text-champagne-600">in one place</span>.
            </h1>
          </div>
          <p
            aria-live="polite"
            className="shrink-0 pb-1 text-[10px] font-semibold uppercase tracking-wide4 text-muted"
          >
            {isLoading
              ? 'Loading'
              : `${filtered.length} ${filtered.length === 1 ? 'booking' : 'bookings'}`}
          </p>
        </header>

        {/* Refined hairline filter bar */}
        <div className="border-y border-line">
          <div className="flex flex-col lg:flex-row">
            <nav
              aria-label="Filter bookings by status"
              className="flex flex-wrap items-stretch gap-x-6 border-b border-line px-5 sm:px-8 lg:border-b-0 lg:border-r lg:px-8"
            >
              {TABS.map((t) => (
                <button
                  key={t.key}
                  onClick={() => setTab(t.key)}
                  aria-pressed={tab === t.key}
                  className={`relative -mb-px flex min-h-12 items-center border-b-2 px-0.5 text-[11px] font-semibold uppercase tracking-[0.18em] transition-colors duration-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-champagne-400 ${
                    tab === t.key
                      ? 'border-champagne-400 text-charcoal'
                      : 'border-transparent text-muted hover:text-charcoal'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </nav>

            <div className="flex flex-1 flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:gap-7 sm:px-8">
              <div className="relative min-w-0 flex-1">
                <Search
                  className="pointer-events-none absolute left-0 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                  aria-hidden="true"
                />
                <label htmlFor="booking-search" className="sr-only">
                  Search by booking reference
                </label>
                <input
                  id="booking-search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by booking reference..."
                  className="min-h-11 w-full border-0 border-b border-line bg-transparent py-2.5 pl-7 pr-3 text-[13px] text-charcoal placeholder:text-muted/70 focus:border-champagne-500 focus:outline-none"
                />
              </div>
              <input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="min-h-11 w-full shrink-0 border-0 border-b border-line bg-transparent py-2.5 text-[13px] text-charcoal focus:border-champagne-500 focus:outline-none sm:w-48"
                aria-label="Filter by date"
              />
            </div>
          </div>
        </div>

        <div className="px-5 py-7 sm:px-8 sm:py-8 lg:px-11">
          {isLoading ? (
            <TableSkeleton rows={4} />
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={<CalendarSearch className="h-6 w-6" />}
              title="No bookings found"
              description="Try a different tab or clear your filters."
            />
          ) : (
            <div className="space-y-5">
              {filtered.map((b, i) => {
                const date = dateParts(b.booking_date);
                return (
                  <motion.article
                    key={b.id}
                    initial={reduceMotion ? false : { opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: reduceMotion ? 0 : 0.55,
                      ease: [0.22, 1, 0.36, 1],
                      delay: reduceMotion ? 0 : Math.min(i * 0.05, 0.25),
                    }}
                    className="group overflow-hidden rounded-2xl border border-line bg-white shadow-card transition-shadow duration-500 hover:shadow-card-hover"
                  >
                    <div className="grid md:grid-cols-[15rem_minmax(0,1fr)]">
                      {/* Package cover photograph */}
                      <div className="relative aspect-[16/10] overflow-hidden bg-ivory-200 md:aspect-auto md:min-h-[17.5rem]">
                        {b.packages?.cover_image_url ? (
                          <img
                            src={b.packages.cover_image_url}
                            alt={b.packages?.name ?? 'Package'}
                            loading="lazy"
                            className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                          />
                        ) : (
                          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-gradient-to-br from-ivory-200 to-ivory-300/70">
                            <Camera className="h-6 w-6 text-champagne-600" strokeWidth={1.25} aria-hidden="true" />
                            <span className="text-[10px] font-semibold uppercase tracking-wide4 text-muted">
                              Photoshoot
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Editorial detail spread */}
                      <div className="flex min-w-0 flex-col p-5 sm:p-7">
                        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
                          <div className="min-w-0">
                            <p className="flex flex-wrap items-center gap-3 text-[10px] font-semibold uppercase tracking-wide4 text-muted">
                              <span className="text-champagne-600">
                                {String(i + 1).padStart(2, '0')}
                              </span>
                              <span aria-hidden="true" className="h-px w-6 bg-champagne-400/60" />
                              <span className="min-w-0 break-all">Ref {b.booking_reference}</span>
                            </p>
                            <h2 className="mt-3 font-display text-2xl font-light leading-tight tracking-editorial text-charcoal sm:text-[1.75rem]">
                              {b.packages?.name ?? 'Photoshoot'}
                            </h2>
                          </div>
                          <BookingStatusBadge status={b.booking_status} />
                        </div>

                        {/* Date in large display serif */}
                        <div className="mt-5 flex flex-wrap items-end gap-x-7 gap-y-4 border-t border-line pt-5">
                          <div className="flex items-baseline gap-3">
                            <span className="font-display text-6xl font-light leading-[0.8] tracking-tightest text-charcoal sm:text-7xl">
                              {date.day}
                            </span>
                            <div className="pb-1">
                              <p className="font-display text-2xl font-light leading-none text-charcoal-700">
                                {date.month}
                              </p>
                              <p className="mt-2 text-[10px] font-semibold uppercase tracking-wide4 text-champagne-600">
                                {date.weekday} · {date.year}
                              </p>
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pb-1 text-[13px] text-muted">
                            <span className="inline-flex items-center gap-1.5">
                              <Clock className="h-3.5 w-3.5 shrink-0 text-champagne-600" aria-hidden="true" />
                              {formatTime(b.start_time)} – {formatTime(b.end_time)}
                            </span>
                            <span className="inline-flex min-w-0 items-start gap-1.5">
                              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-champagne-600" aria-hidden="true" />
                              <span className="min-w-0 break-words">{b.location}</span>
                            </span>
                          </div>
                        </div>

                        {b.customer_notes && (
                          <p className="mt-5 break-words border-l border-champagne-400/70 pl-4 font-display text-[15px] italic leading-relaxed text-charcoal-700">
                            &ldquo;{b.customer_notes}&rdquo;
                          </p>
                        )}

                        {/* Price + actions */}
                        <div className="mt-6 flex flex-wrap items-end justify-between gap-4 border-t border-line pt-5 sm:mt-7">
                          <div>
                            <p className="text-[10px] font-semibold uppercase tracking-wide4 text-muted">Total</p>
                            <p className="mt-2 font-display text-3xl font-light leading-none text-charcoal">
                              {formatPrice(b.amount_pence, b.currency)}
                            </p>
                          </div>
                          <div className="flex flex-wrap gap-2.5">
                            {['pending', 'awaiting_payment', 'confirmed'].includes(b.booking_status) &&
                              b.booking_date >= new Date().toISOString().slice(0, 10) && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => setCancelTarget(b)}
                                  className="text-error hover:bg-error-light hover:text-error-dark"
                                >
                                  Cancel
                                </Button>
                              )}
                            {['completed', 'cancelled'].includes(b.booking_status) && b.packages?.slug && (
                              <Button variant="secondary" size="sm" onClick={() => rebook(b)}>
                                Book again <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                              </Button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          )}

          {(specialRequests ?? []).length > 0 && (
            <div className="mt-10 border-t border-line pt-8">
              <div>
                <p className="eyebrow-dark">Bespoke</p>
                <h2 className="mt-3 font-display text-2xl font-light leading-tight tracking-editorial text-charcoal sm:text-3xl">
                  Special shoot <span className="italic font-light text-champagne-600">requests</span>
                </h2>
                <p className="mt-2 text-sm text-muted">Custom requests you sent and quotes from the studio.</p>
              </div>
              <div className="mt-6 grid gap-4">
                {(specialRequests ?? []).map((r) => (
                  <div key={r.id} className="overflow-hidden rounded-2xl border border-line bg-white p-5 shadow-card sm:p-6">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
                      <div className="flex min-w-0 gap-4">
                        {r.reference_image_url ? (
                          <img
                            src={r.reference_image_url}
                            alt={r.shoot_type}
                            className="h-20 w-20 shrink-0 rounded-xl object-cover ring-1 ring-line sm:h-24 sm:w-24"
                          />
                        ) : null}
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <h3 className="font-display text-xl font-light tracking-editorial text-charcoal">
                              {r.shoot_type}
                            </h3>
                            <span
                              className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] ${
                                r.status === 'quoted'
                                  ? 'bg-blue-50 text-blue-700'
                                  : r.status === 'accepted'
                                    ? 'bg-success-light text-success-dark'
                                    : r.status === 'declined'
                                      ? 'bg-error-light text-error-dark'
                                      : r.status === 'closed'
                                        ? 'bg-ivory-200 text-charcoal-700'
                                        : 'bg-amber-50 text-amber-700'
                              }`}
                            >
                              {r.status}
                            </span>
                          </div>
                          <p className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-muted">{r.description}</p>
                          {r.admin_note && (
                            <p className="mt-2.5 text-[13px] leading-relaxed text-charcoal-700">
                              <span className="font-semibold">Studio reply:</span> {r.admin_note}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="shrink-0 border-t border-line pt-4 sm:border-0 sm:pt-0 sm:text-right">
                        {r.quoted_price_pence != null ? (
                          <p className="font-display text-2xl font-light leading-none text-charcoal">
                            {formatPrice(r.quoted_price_pence, r.currency)}
                          </p>
                        ) : (
                          <p className="text-sm text-muted">Awaiting quote</p>
                        )}
                        <p className="mt-2 text-xs uppercase tracking-[0.16em] text-muted">
                          {r.preferred_date ? formatDate(r.preferred_date) : 'No date requested'}
                        </p>
                      </div>
                    </div>
                    {r.status === 'accepted' && (
                      <div className="mt-4 flex items-start gap-3 rounded-xl border border-success/20 bg-success-light/50 p-3">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success-dark" />
                        <div>
                          <p className="text-[13px] font-semibold text-success-dark">Your request was accepted</p>
                          <p className="mt-0.5 text-xs leading-5 text-charcoal-700">
                            The studio has approved your custom shoot.{' '}
                            {r.admin_note
                              ? 'See the studio reply above for next steps.'
                              : 'They will be in touch to arrange the booking.'}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {cancelError && (
            <p
              className="mt-6 break-words rounded-xl border border-error/20 bg-error-light px-4 py-3 text-sm text-error-dark"
              role="alert"
            >
              {cancelError}
            </p>
          )}
        </div>

        <ConfirmDialog
          open={Boolean(cancelTarget)}
          onClose={() => {
            setCancelTarget(null);
            setCancelError('');
          }}
          onConfirm={cancelBooking}
          title="Cancel this booking?"
          message={
            cancelTarget
              ? `Booking ${cancelTarget.booking_reference} on ${formatDate(cancelTarget.booking_date)} will be cancelled. Refund eligibility depends on the cancellation policy.`
              : ''
          }
          confirmLabel="Cancel booking"
          destructive
          loading={cancelling}
        />
      </div>
    </motion.div>
  );
}
