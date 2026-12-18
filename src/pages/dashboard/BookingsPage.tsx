import { useMemo, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { motion, useReducedMotion } from 'framer-motion';
import { Search, CalendarSearch, MapPin, Clock, CheckCircle2 } from 'lucide-react';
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
    <motion.div initial={reduceMotion ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.28 }} className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`rounded-full px-4 py-2 text-[12px] font-medium transition-all ${
              tab === t.key ? 'bg-charcoal text-ivory-100 shadow-sm' : 'border border-line bg-white text-charcoal-700 hover:border-champagne-300 hover:text-charcoal'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by booking reference..."
            className="min-h-11 w-full rounded-xl border border-line bg-white py-2.5 pl-11 pr-4 text-[13px] placeholder:text-muted/60 focus:border-champagne-400 focus:outline-none focus:ring-2 focus:ring-champagne-200"
          />
        </div>
        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="min-h-11 rounded-xl border border-line bg-white px-4 py-2.5 text-[13px] text-charcoal focus:border-champagne-400 focus:outline-none focus:ring-2 focus:ring-champagne-200 sm:w-48"
          aria-label="Filter by date"
        />
      </div>

      {isLoading ? (
        <TableSkeleton rows={4} />
      ) : filtered.length === 0 ? (
        <EmptyState icon={<CalendarSearch className="h-6 w-6" />} title="No bookings found" description="Try a different tab or clear your filters." />
      ) : (
        <div className="space-y-4">
          {filtered.map((b) => (
            <motion.div key={b.id} initial={reduceMotion ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl border border-line bg-white p-5 shadow-card sm:p-6">
              <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                <div className="flex gap-4 min-w-0">
                  {b.packages?.cover_image_url && (
                    <img src={b.packages.cover_image_url} alt={b.packages?.name ?? 'Package'} className="h-20 w-20 shrink-0 rounded-xl object-cover ring-1 ring-line" />
                  )}
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-display text-lg font-semibold text-charcoal">{b.packages?.name ?? 'Photoshoot'}</p>
                      <BookingStatusBadge status={b.booking_status} />
                    </div>
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted">
                      <span className="inline-flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" />{formatDate(b.booking_date)} · {formatTime(b.start_time)} - {formatTime(b.end_time)}</span>
                      <span className="inline-flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" />{b.location}</span>
                    </div>
                    <p className="mt-2 text-xs text-muted">Ref: <span className="font-medium text-charcoal-700">{b.booking_reference}</span></p>
                    {b.customer_notes && <p className="mt-2 text-xs leading-relaxed text-muted">“{b.customer_notes}”</p>}
                  </div>
                </div>
                <div className="flex items-center justify-between gap-4 border-t border-line pt-4 md:flex-col md:items-end md:border-0 md:pt-0">
                  <p className="font-display text-lg font-semibold text-charcoal">{formatPrice(b.amount_pence, b.currency)}</p>
                  <div className="flex gap-2">
                    {['pending', 'awaiting_payment', 'confirmed'].includes(b.booking_status) && b.booking_date >= new Date().toISOString().slice(0, 10) && (
                      <Button variant="ghost" size="sm" onClick={() => setCancelTarget(b)} className="text-error hover:bg-error-light hover:text-error-dark">Cancel</Button>
                    )}
                    {['completed', 'cancelled'].includes(b.booking_status) && b.packages?.slug && (
                      <Button variant="secondary" size="sm" onClick={() => rebook(b)}>Book again</Button>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {(specialRequests ?? []).length > 0 && (
        <div className="space-y-4 pt-2">
          <div>
            <h2 className="font-display text-xl font-semibold text-charcoal">Special shoot requests</h2>
            <p className="mt-1 text-sm text-muted">Custom requests you sent and quotes from the studio.</p>
          </div>
          <div className="grid gap-4">
            {(specialRequests ?? []).map((r) => (
              <div key={r.id} className="rounded-2xl border border-line bg-white p-5 shadow-card">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex gap-4 min-w-0">
                    {r.reference_image_url ? (
                      <img src={r.reference_image_url} alt={r.shoot_type} className="h-20 w-20 shrink-0 rounded-xl object-cover ring-1 ring-line" />
                    ) : null}
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-display text-lg font-semibold text-charcoal">{r.shoot_type}</p>
                        <span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] ${
                          r.status === 'quoted' ? 'bg-blue-50 text-blue-700' :
                          r.status === 'accepted' ? 'bg-success-light text-success-dark' :
                          r.status === 'declined' ? 'bg-error-light text-error-dark' :
                          r.status === 'closed' ? 'bg-ivory-200 text-charcoal-700' :
                          'bg-amber-50 text-amber-700'
                        }`}>{r.status}</span>
                      </div>
                      <p className="mt-2 line-clamp-2 text-[13px] text-muted">{r.description}</p>
                      {r.admin_note && <p className="mt-2 text-[13px] text-charcoal-700"><span className="font-medium">Studio reply:</span> {r.admin_note}</p>}
                    </div>
                  </div>
                  <div className="shrink-0 text-left sm:text-right">
                    {r.quoted_price_pence != null ? (
                      <p className="font-display text-lg font-semibold text-charcoal">{formatPrice(r.quoted_price_pence, r.currency)}</p>
                    ) : (
                      <p className="text-sm text-muted">Awaiting quote</p>
                    )}
                    <p className="mt-1 text-xs text-muted">{r.preferred_date ? formatDate(r.preferred_date) : 'No date requested'}</p>
                  </div>
                </div>
                {r.status === 'accepted' && (
                  <div className="mt-4 flex items-start gap-3 rounded-xl border border-success/20 bg-success-light/50 p-3">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success-dark" />
                    <div>
                      <p className="text-[13px] font-semibold text-success-dark">Your request was accepted</p>
                      <p className="mt-0.5 text-xs leading-5 text-charcoal-700">
                        The studio has approved your custom shoot. {r.admin_note ? 'See the studio reply above for next steps.' : 'They will be in touch to arrange the booking.'}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <ConfirmDialog open={Boolean(cancelTarget)} onClose={() => { setCancelTarget(null); setCancelError(''); }} onConfirm={cancelBooking} title="Cancel this booking?" message={cancelTarget ? `Booking ${cancelTarget.booking_reference} on ${formatDate(cancelTarget.booking_date)} will be cancelled. Refund eligibility depends on the cancellation policy.` : ''} confirmLabel="Cancel booking" destructive loading={cancelling} />
      {cancelError && <p className="rounded-xl border border-error/20 bg-error-light px-4 py-3 text-sm text-error-dark" role="alert">{cancelError}</p>}
    </motion.div>
  );
}

