import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { Camera, Search, Images, CalendarDays, Clock3, MapPin, CheckCircle2 } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { useCustomerBookings, useMySpecialRequests } from '@/lib/dashboardQueries';
import { useAuthStore } from '@/stores/authStore';
import { useBookingStore } from '@/stores/bookingStore';
import { apiClient } from '@/lib/api';
import {
  getBankInstructions,
  getBookingPaymentStatus,
  redirectToCheckout,
  startBookingCheckout,
  verifyBookingPayment,
} from '@/lib/payments';
import type { BankInstructionsResponse, BankTransferInstructions } from '@/lib/payments';
import { formatPrice, formatDate, formatTime } from '@/lib/format';
import type { Booking, BookingStatus, GalleryImage } from '@/lib/types';
import { BookingStatusBadge } from '@/components/ui/StatusBadge';
import { TableSkeleton, EmptyState } from '@/components/ui/Feedback';
import { ConfirmDialog, Modal } from '@/components/ui/Modal';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Lightbox } from '@/components/Lightbox';

const TABS: { key: 'all' | BookingStatus; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'awaiting_payment', label: 'Awaiting payment' },
  { key: 'pending', label: 'Pending' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'cancelled', label: 'Cancelled' },
];

const PAGE_SIZE = 5;
const ACTIVE = ['pending', 'awaiting_payment', 'confirmed'];
const field =
  'h-12 min-w-0 appearance-none rounded-xl border border-line bg-white px-4 text-base font-normal text-espresso outline-none transition-colors focus:border-terracotta focus:ring-2 focus:ring-terracotta/20 focus-visible:border-terracotta focus-visible:ring-2 focus-visible:ring-terracotta/20 sm:text-sm';

// Local calendar date (toISOString() is UTC and can be a day off).
function localToday() {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// Stripe returns sort codes as 6 digits (e.g. "200000"); display in the UK XX-XX-XX format.
function formatSortCode(code: string) {
  const digits = code.replace(/\D/g, '');
  return digits.length === 6 ? `${digits.slice(0, 2)}-${digits.slice(2, 4)}-${digits.slice(4)}` : code;
}

export function BookingsPage() {
  const customer = useAuthStore((s) => s.customer);
  const { data: bookings, isLoading, isError, refetch } = useCustomerBookings(customer?.id);
  const { data: specialRequests } = useMySpecialRequests(customer?.id);
  const setPackage = useBookingStore((s) => s.setPackage);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<'all' | BookingStatus>('all');
  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'success' | 'info' | 'error'; text: string } | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [payingId, setPayingId] = useState<string | null>(null);
  const [payError, setPayError] = useState<{ id: string; text: string } | null>(null);
  const [instructionsFor, setInstructionsFor] = useState<{
    bookingRef: string;
    data: Partial<BankInstructionsResponse> & { instructions?: BankTransferInstructions | null };
  } | null>(null);
  const [loadingInstructionsId, setLoadingInstructionsId] = useState<string | null>(null);
  const [view, setView] = useState<'upcoming' | 'completed' | 'past'>('upcoming');
  const [photoViewer, setPhotoViewer] = useState<{ images: GalleryImage[]; index: number } | null>(null);
  const [page, setPage] = useState(1);
  const listTop = useRef<HTMLDivElement>(null);
  const returnHandled = useRef(false);

  const refresh = useCallback(() => {
    if (!customer?.id) return;
    queryClient.invalidateQueries({ queryKey: ['customer-bookings', customer.id] });
    queryClient.invalidateQueries({ queryKey: ['customer-payments', customer.id] });
  }, [queryClient, customer?.id]);

  // Handle return from Stripe Checkout: always verify server-side before showing success.
  useEffect(() => {
    if (returnHandled.current) return;
    returnHandled.current = true;
    const params = new URLSearchParams(window.location.search);
    const payment = params.get('payment');
    const sessionId = params.get('session_id');
    const created = params.get('created');
    const clearQuery = () => window.history.replaceState({}, '', '/dashboard/bookings');

    if (payment === 'success' && sessionId) {
      setVerifying(true);
      verifyBookingPayment(sessionId)
        .then((result) => {
          if (result.paid) {
            refresh();
            setNotice({ tone: 'success', text: 'Payment verified. Your booking is confirmed.' });
            clearQuery();
          } else if (result.bank_transfer_pending) {
            refresh();
            setNotice({
              tone: 'info',
              text: result.bank_transfer_instructions
                ? 'Bank transfer selected. Send the exact amount using the reference shown; your booking will be confirmed automatically once Stripe receives the funds.'
                : 'Bank transfer selected. Open "Bank transfer details" on your booking to view the instructions sent by Stripe.',
            });
            if (result.bank_transfer_instructions) {
              setInstructionsFor({
                bookingRef: result.booking_reference || '',
                data: { available: true, instructions: result.bank_transfer_instructions },
              });
            }
            clearQuery();
          } else {
            setNotice({ tone: 'error', text: 'We could not confirm this payment yet. Check your bookings or contact the studio.' });
            clearQuery();
          }
        })
        .catch((err) => {
          // Keep ?session_id in the URL so reloading can retry verification.
          setNotice({ tone: 'error', text: err instanceof Error ? err.message : 'Could not verify your payment.' });
        })
        .finally(() => {
          setVerifying(false);
        });
    } else if (payment === 'cancelled') {
      setNotice({ tone: 'info', text: 'Payment was cancelled. Your booking is saved, and you can pay at any time.' });
      clearQuery();
    } else if (created) {
      setNotice({ tone: 'info', text: `Booking ${created} created. Complete payment to confirm your slot.` });
      clearQuery();
    }
  }, [customer?.id, refresh]);

  const today = localToday();
  const all = bookings ?? [];
  const q = search.trim().toLowerCase();
  const matchesSearch = (b: Booking) =>
    (!q || b.booking_reference.toLowerCase().includes(q) || (b.packages?.name ?? '').toLowerCase().includes(q) || b.location.toLowerCase().includes(q)) &&
    (!dateFilter || b.booking_date === dateFilter);

  const isUpcoming = (b: Booking) => ACTIVE.includes(b.booking_status) && b.booking_date >= today;
  const isCompleted = (b: Booking) => b.booking_status === 'completed';

  const byView = {
    upcoming: all.filter((b) => isUpcoming(b) && matchesSearch(b) && (tab === 'all' || b.booking_status === tab)).sort((a, b) => a.booking_date.localeCompare(b.booking_date)),
    completed: all.filter((b) => isCompleted(b) && matchesSearch(b)).sort((a, b) => b.booking_date.localeCompare(a.booking_date)),
    past: all.filter((b) => !isUpcoming(b) && !isCompleted(b) && matchesSearch(b) && (tab === 'all' || b.booking_status === tab)).sort((a, b) => b.booking_date.localeCompare(a.booking_date)),
  };

  const list = byView[view];
  const pageCount = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  const current = Math.min(page, pageCount);
  const start = (current - 1) * PAGE_SIZE;
  const visible = list.slice(start, start + PAGE_SIZE);
  const counts = { upcoming: byView.upcoming.length, completed: byView.completed.length, past: byView.past.length };

  const goToPage = (n: number) => {
    setPage(n);
    listTop.current?.scrollIntoView({ block: 'start' });
  };

  const showView = (v: 'upcoming' | 'completed' | 'past') => {
    setView(v);
    setPage(1);
    if (v === 'completed') setTab('all');
  };

  const clearFilters = () => {
    setTab('all');
    setSearch('');
    setDateFilter('');
    setPage(1);
  };

  const cancelBooking = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    setNotice(null);
    try {
      await apiClient.patch(`/bookings/${cancelTarget.id}/cancel`, {});
      setNotice({ tone: 'success', text: `Booking ${cancelTarget.booking_reference} was cancelled.` });
      refresh();
    } catch {
      setNotice({ tone: 'error', text: 'This booking can no longer be cancelled online. Please contact the studio.' });
    } finally {
      setCancelling(false);
      setCancelTarget(null);
      window.scrollTo({ top: 0 });
    }
  };

  const viewBankInstructions = async (booking: Booking) => {
    if (loadingInstructionsId) return;
    setLoadingInstructionsId(booking.id);
    setPayError(null);
    try {
      const status = await getBookingPaymentStatus(booking.id);
      const paymentId = status.payment?.id;
      if (!paymentId) {
        setPayError({ id: booking.id, text: 'No payment record was found for this booking yet.' });
        return;
      }
      const data = await getBankInstructions(paymentId);
      setInstructionsFor({ bookingRef: booking.booking_reference, data });
    } catch (err) {
      setPayError({ id: booking.id, text: err instanceof Error ? err.message : 'Could not load bank transfer instructions.' });
    } finally {
      setLoadingInstructionsId(null);
    }
  };

  const payBooking = async (booking: Booking) => {
    if (payingId) return;
    setPayingId(booking.id);
    setPayError(null);
    setNotice(null);
    try {
      const checkout = await startBookingCheckout(booking.id);
      if (checkout.already_paid) {
        refresh();
        setNotice({ tone: 'info', text: 'This booking has already been paid.' });
        return;
      }
      if (!checkout.url) {
        throw new Error('Stripe did not return a checkout URL. Please try again.');
      }
      redirectToCheckout(checkout.url);
    } catch (err) {
      setPayError({ id: booking.id, text: err instanceof Error ? err.message : 'Could not start payment. Please try again.' });
    } finally {
      setPayingId(null);
    }
  };

  const rebook = (booking: Booking) => {
    if (booking.packages?.slug) {
      setPackage(booking.packages.slug);
      navigate({ to: '/book/$slug', params: { slug: booking.packages.slug } });
    }
  };

  const [specialRequestPage, setSpecialRequestPage] = useState(1);

const SPECIAL_REQUESTS_PER_PAGE = 4;

const totalSpecialRequestPages = Math.ceil(
  (specialRequests?.length ?? 0) / SPECIAL_REQUESTS_PER_PAGE
);

const paginatedSpecialRequests = (specialRequests ?? []).slice(
  (specialRequestPage - 1) * SPECIAL_REQUESTS_PER_PAGE,
  specialRequestPage * SPECIAL_REQUESTS_PER_PAGE
);

  const noticeStyles = {
    success: 'border-success/30 bg-success-light text-success-dark',
    info: 'border-blush-300 bg-blush-100 text-espresso',
    error: 'border-error/20 bg-error-light text-error-dark',
  };

  return (
    <div className="mx-auto w-full max-w-4xl space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-display text-4xl font-light text-charcoal sm:text-5xl">My bookings</h1>
        <ButtonLink to="/dashboard/services" size="sm">Book a shoot</ButtonLink>
      </header>

      {verifying && <p role="status" className="text-sm text-muted">Verifying your payment with Stripe…</p>}
      {notice && (
        <p role={notice.tone === 'error' ? 'alert' : 'status'} className={`rounded-xl border px-4 py-3 text-sm ${noticeStyles[notice.tone]}`}>
          {notice.text}
        </p>
      )}

      <div ref={listTop} className="scroll-mt-6 space-y-4">
        <div className="grid grid-cols-3 gap-1 rounded-2xl border border-line bg-white p-1 sm:rounded-full">
          {([
            { key: 'upcoming', label: 'Upcoming', count: counts.upcoming, active: 'bg-blush text-espresso shadow-sm' },
            { key: 'completed', label: 'Completed', count: counts.completed, active: 'bg-blush text-espresso shadow-sm' },
            { key: 'past', label: 'Past & cancelled', count: counts.past, active: 'bg-blush text-espresso shadow-sm' },
          ] as const).map((v) => (
            <button
              key={v.key}
              type="button"
              aria-pressed={view === v.key}
              onClick={() => showView(v.key)}
              className={`flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold transition-all duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-terracotta sm:rounded-full ${view === v.key ? v.active : 'text-charcoal hover:bg-white/80'}`}
            >
              <span>{v.label}</span>
              <span className={`inline-flex min-w-[1.35rem] items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] font-bold ${view === v.key ? 'bg-white text-terracotta' : 'bg-blush-100 text-espresso'}`}>
                {v.count}
              </span>
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <label className="relative flex-1">
            <span className="sr-only">Search bookings</span>
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
            <input type="search" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search reference, package or location" className={`${field} w-full pl-11`} />
          </label>
          {view !== 'completed' && (
            <select aria-label="Filter by status" value={tab} onChange={(e) => { setTab(e.target.value as 'all' | BookingStatus); setPage(1); }} className={field}>
              {TABS.map((t) => (
                <option key={t.key} value={t.key}>{t.key === 'all' ? 'All statuses' : t.label}</option>
              ))}
            </select>
          )}
          <input type="date" aria-label="Filter by date" value={dateFilter} onChange={(e) => { setDateFilter(e.target.value); setPage(1); }} className={field} />
        </div>
        {(specialRequests?.length ?? 0) > 0 && (
          <a href="#special-requests" className="inline-block text-sm text-terracotta underline underline-offset-4">
            See your {specialRequests?.length} special {specialRequests?.length === 1 ? 'request' : 'requests'}
          </a>
        )}
      </div>

      {isLoading ? (
        <TableSkeleton rows={4} />
      ) : isError ? (
        <div role="alert" className="py-8 text-center">
          <p className="mb-4 text-charcoal">We couldn’t load your bookings.</p>
          <Button size="sm" onClick={() => refetch()}>Try again</Button>
        </div>
      ) : all.length === 0 ? (
        <EmptyState title="No bookings yet" description="Sessions you book will appear here." />
      ) : list.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-line bg-white/60 px-6 py-14 text-center">
          <div className={`mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full ${view === 'completed' ? 'bg-success-light text-success-dark' : 'bg-ivory-200 text-charcoal-600'}`}>
            {view === 'completed' ? <CheckCircle2 className="h-6 w-6" /> : <CalendarDays className="h-6 w-6" />}
          </div>
          <p className="font-display text-2xl font-light text-charcoal">
            {view === 'upcoming' ? 'No upcoming bookings' : view === 'completed' ? 'No completed bookings yet' : 'No past or cancelled bookings'}
          </p>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">
            {tab !== 'all' || q || dateFilter
              ? 'Nothing matches these filters. Try clearing them to see more.'
              : view === 'completed'
                ? 'When a studio session is finished, it will appear here with its photo and details.'
                : view === 'upcoming'
                  ? 'Your next photoshoot will appear here once it is booked.'
                  : 'Cancelled and older bookings will appear here.'}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            {view !== 'upcoming' && byView.upcoming.length > 0 && (
              <Button size="sm" onClick={() => showView('upcoming')}>Show upcoming ({byView.upcoming.length})</Button>
            )}
            {view !== 'completed' && byView.completed.length > 0 && (
              <Button size="sm" variant="secondary" onClick={() => showView('completed')}>Show completed ({byView.completed.length})</Button>
            )}
            {(tab !== 'all' || q || dateFilter) && (
              <Button size="sm" variant="ghost" onClick={clearFilters}>Clear filters</Button>
            )}
          </div>
        </div>
      ) : (
        <>
          <ul className="space-y-2">
            {visible.map((b) => {
              const isDone = b.booking_status === 'completed';
              const imageUrl = b.packages?.cover_image_url ?? null;
              const galleryItems: GalleryImage[] = visible
                .filter((item) => Boolean(item.packages?.cover_image_url))
                .map((item) => ({
                  id: item.id,
                  title: item.packages?.name ?? 'Photoshoot',
                  caption: `${formatDate(item.booking_date)} · ${formatTime(item.start_time)} - ${formatTime(item.end_time)} · Ref ${item.booking_reference}`,
                  image_url: item.packages!.cover_image_url!,
                  category_id: null,
                  featured: false,
                  sort_order: 0,
                  created_at: item.created_at,
                }));
              const openPhoto = () => {
                if (!imageUrl) return;
                const idx = galleryItems.findIndex((item) => item.id === b.id);
                setPhotoViewer({ index: idx >= 0 ? idx : 0, images: galleryItems });
              };
              return (
                <li key={b.id} className={`group flex flex-col overflow-hidden rounded-2xl border bg-white shadow-card transition-shadow duration-300 hover:shadow-card-hover sm:flex-row ${isDone ? 'border-success/25 ring-1 ring-success/10' : 'border-line'}`}>
                  <div className="relative h-52 shrink-0 overflow-hidden bg-ivory-200 sm:h-auto sm:w-60">
                    {imageUrl ? (
                      <button
                        type="button"
                        onClick={openPhoto}
                        className="absolute inset-0 block h-full w-full text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-terracotta"
                        aria-label={`View photo for ${b.packages?.name ?? 'this booking'}`}
                      >
                        <img src={imageUrl} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]" />
                        <span className="absolute inset-0 bg-gradient-to-t from-charcoal-950/45 via-transparent to-charcoal-950/5" />
                        <span className="pointer-events-none absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-[11px] font-semibold text-espresso shadow-card backdrop-blur-sm">
                          <Images className="h-3.5 w-3.5 text-terracotta" />
                          View photo
                        </span>
                      </button>
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <Camera className="h-7 w-7 text-terracotta" aria-hidden="true" />
                      </div>
                    )}
                    <p className="pointer-events-none absolute left-3 top-3 rounded-2xl bg-white/95 px-3 py-2 text-center text-charcoal shadow-card backdrop-blur-sm">
                      <span className="block font-display text-3xl leading-none">{Number(b.booking_date.slice(8, 10))}</span>
                      <span className="text-xs">
                        {new Date(`${b.booking_date}T00:00:00`).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })}
                      </span>
                    </p>
                    {isDone && (
                      <p className="pointer-events-none absolute left-3 bottom-3 inline-flex items-center gap-1.5 rounded-full bg-success-dark px-3 py-1.5 text-[11px] font-semibold text-white shadow-sm">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Session completed
                      </p>
                    )}
                  </div>

                  <div className="min-w-0 flex-1 p-5 sm:p-6">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-terracotta">
                          {isDone ? 'Completed photoshoot' : 'Photoshoot booking'}
                        </p>
                        <h3 className="mt-1 font-display text-2xl font-light leading-tight text-charcoal sm:text-[1.7rem]">{b.packages?.name ?? 'Photoshoot'}</h3>
                      </div>
                      <BookingStatusBadge status={b.booking_status} />
                    </div>

                    <div className="mt-4 grid gap-2 text-sm text-charcoal-700 sm:grid-cols-2">
                      <p className="flex items-start gap-2">
                        <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-terracotta" aria-hidden="true" />
                        <span>{formatDate(b.booking_date)}</span>
                      </p>
                      <p className="flex items-start gap-2">
                        <Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-terracotta" aria-hidden="true" />
                        <span>{formatTime(b.start_time)} to {formatTime(b.end_time)}</span>
                      </p>
                      <p className="flex items-start gap-2 sm:col-span-2">
                        <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-terracotta" aria-hidden="true" />
                        <span className="break-words">{b.location}</span>
                      </p>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
                      <p className="break-all">Reference <span className="font-medium text-charcoal-700">{b.booking_reference}</span></p>
                      {isDone && <p className="text-success-dark">Your session is complete — thank you for booking with us.</p>}
                    </div>
                    {b.customer_notes && <p className="mt-3 break-words rounded-xl bg-ivory-50 px-3 py-2 text-sm italic text-muted">"{b.customer_notes}"</p>}

                    <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-line/70 pt-4">
                      <p className="mr-auto font-display text-2xl text-charcoal">{formatPrice(b.amount_pence, b.currency)}</p>
                      {imageUrl && (
                        <Button variant="ghost" size="sm" onClick={openPhoto} className="text-charcoal-700">
                          <Images className="h-4 w-4" />
                          View photo
                        </Button>
                      )}
                      {['pending', 'awaiting_payment'].includes(b.booking_status) && b.payment_status !== 'paid' && (
                        <>
                          <Button size="sm" onClick={() => payBooking(b)} loading={payingId === b.id}>
                            Complete payment
                          </Button>
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => viewBankInstructions(b)}
                            loading={loadingInstructionsId === b.id}
                          >
                            Bank transfer details
                          </Button>
                        </>
                      )}
                      {ACTIVE.includes(b.booking_status) && b.booking_date >= today && (
                        <Button variant="ghost" size="sm" onClick={() => setCancelTarget(b)} className="text-error hover:bg-error-light">
                          Cancel booking
                        </Button>
                      )}
                      {['completed', 'cancelled'].includes(b.booking_status) && b.packages?.slug && (
                        <Button variant={isDone ? 'primary' : 'secondary'} size="sm" onClick={() => rebook(b)}>Book again</Button>
                      )}
                    </div>
                    {payError?.id === b.id && <p role="alert" className="mt-2 text-sm text-error-dark">{payError.text}</p>}
                  </div>
                </li>
              );
            })}
          </ul>

          <nav aria-label="Booking pages" className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted" aria-live="polite">
              {start + 1} to {start + visible.length} of {list.length}
            </p>
            {pageCount > 1 && (
              <div className="flex flex-wrap items-center gap-1">
                <button type="button" disabled={current === 1} onClick={() => goToPage(current - 1)} className={`${field} disabled:opacity-40`}>
                  Previous
                </button>
                {Array.from({ length: pageCount }, (_, i) => i + 1)
                  .filter((n) => n === 1 || n === pageCount || Math.abs(n - current) <= 1)
                  .map((n, i, shown) => (
                    <span key={n} className="flex items-center gap-1">
                      {i > 0 && n - shown[i - 1] > 1 && <span className="px-1 text-muted">…</span>}
                      <button
                        type="button"
                        aria-label={`Page ${n}`}
                        aria-current={n === current ? 'page' : undefined}
                        onClick={() => goToPage(n)}
                        className={`h-11 w-11 rounded-full text-sm ${n === current ? 'bg-terracotta font-semibold text-white' : 'text-espresso hover:bg-blush-100'}`}
                      >
                        {n}
                      </button>
                    </span>
                  ))}
                <button type="button" disabled={current === pageCount} onClick={() => goToPage(current + 1)} className={`${field} disabled:opacity-40`}>
                  Next
                </button>
              </div>
            )}
          </nav>
        </>
      )}

      {(specialRequests?.length ?? 0) > 0 && (
        <section id="special-requests" className="scroll-mt-6 space-y-3">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-lg font-semibold text-charcoal">Special requests</h2>
            <p className="text-sm text-muted">{specialRequests?.length} sent</p>
          </div>

          <ul className="grid gap-3 lg:grid-cols-2">
            {paginatedSpecialRequests.map((r) => {
              const step = ['pending', 'quoted', 'accepted', 'completed'].indexOf(r.status);
              const tone =
                r.status === 'quoted' ? 'bg-blush text-espresso'
                  : r.status === 'accepted' || r.status === 'completed' ? 'bg-success-light text-success-dark'
                    : r.status === 'declined' ? 'bg-error-light text-error-dark'
                      : 'bg-cream text-muted';

              return (
                <li key={r.id} className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-card transition-shadow hover:shadow-card-hover">
                  {r.reference_image_url && (
                    <button
                      type="button"
                      onClick={() => setPhotoViewer({
                        index: 0,
                        images: [{
                          id: r.id,
                          title: r.shoot_type,
                          caption: r.preferred_date ? `Special request · ${formatDate(r.preferred_date)}` : 'Special request reference image',
                          image_url: r.reference_image_url!,
                          category_id: null,
                          featured: false,
                          sort_order: 0,
                          created_at: r.created_at,
                        }],
                      })}
                      aria-label={`View reference image for ${r.shoot_type}`}
                      className="group relative block h-40 w-full overflow-hidden bg-ivory-200 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-terracotta"
                    >
                      <img src={r.reference_image_url} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none" />
                      <span className="absolute bottom-3 left-3 flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-charcoal shadow-card">
                        <Images className="h-3.5 w-3.5" aria-hidden="true" /> View photo
                      </span>
                    </button>
                  )}

                  <div className="flex flex-1 flex-col p-4">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="min-w-0 break-words text-base font-semibold text-charcoal">{r.shoot_type}</h3>
                      <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold capitalize ${tone}`}>
                        {r.status === 'closed' ? 'Withdrawn' : r.status.replace(/_/g, ' ')}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-muted">
                      {r.preferred_date ? formatDate(r.preferred_date) : 'No date requested'}
                    </p>
                    <p className="mt-2 line-clamp-2 break-words text-sm text-charcoal">{r.description}</p>

                    {r.admin_note && (
                      <div className="mt-3 rounded-2xl rounded-tl-sm bg-ivory-100 p-3 text-sm text-charcoal">
                        <p className="text-xs font-semibold text-terracotta">Studio reply</p>
                        <p className="mt-0.5 break-words">{r.admin_note}</p>
                      </div>
                    )}
                    {r.status === 'accepted' && !r.admin_note && (
                      <p className="mt-3 text-sm text-success-dark">The studio will be in touch to arrange the booking.</p>
                    )}

                    <div className="mt-auto pt-4">
                      {step >= 0 && (
                        <ol aria-label="Progress" className="mb-3 grid grid-cols-4 gap-1">
                          {['Sent', 'Quoted', 'Accepted', 'Done'].map((label, i) => (
                            <li key={label} aria-current={i === step ? 'step' : undefined} className={`text-xs ${i <= step ? 'font-semibold text-charcoal' : 'text-muted'}`}>
                              <span className={`mb-1 block h-1.5 rounded-full ${i <= step ? 'bg-terracotta' : 'bg-blush'}`} />
                              {label}
                            </li>
                          ))}
                        </ol>
                      )}
                      <div className="flex items-center justify-between rounded-xl bg-ivory-100 px-3 py-2">
                        <span className="text-sm text-muted">Quote</span>
                        <span className="text-base font-semibold text-charcoal">
                          {r.quoted_price_pence != null ? formatPrice(r.quoted_price_pence, r.currency) : 'Awaiting quote'}
                        </span>
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
          {totalSpecialRequestPages > 1 && (
  <div className="flex flex-col items-center justify-between gap-3 border-t border-line pt-4 sm:flex-row">
    <p className="text-sm text-muted">
      Showing {(specialRequestPage - 1) * SPECIAL_REQUESTS_PER_PAGE + 1}
      {' – '}
      {Math.min(
        specialRequestPage * SPECIAL_REQUESTS_PER_PAGE,
        specialRequests?.length ?? 0
      )}
      {' of '}
      {specialRequests?.length ?? 0} special requests
    </p>

    <div className="flex items-center gap-2">
      <button
        type="button"
        disabled={specialRequestPage === 1}
        onClick={() => setSpecialRequestPage((p) => p - 1)}
        className="rounded-xl border border-line bg-white px-4 py-2 text-sm font-medium text-charcoal transition hover:bg-ivory-100 disabled:cursor-not-allowed disabled:opacity-40"
      >
        Previous
      </button>

      <span className="px-2 text-sm font-medium text-charcoal">
        {specialRequestPage} / {totalSpecialRequestPages}
      </span>

      <button
        type="button"
        disabled={specialRequestPage === totalSpecialRequestPages}
        onClick={() => setSpecialRequestPage((p) => p + 1)}
        className="rounded-xl border border-line bg-white px-4 py-2 text-sm font-medium text-charcoal transition hover:bg-ivory-100 disabled:cursor-not-allowed disabled:opacity-40"
      >
        Next
      </button>
    </div>
  </div>
)}
        </section>
      )}
      <Modal
        open={Boolean(instructionsFor)}
        onClose={() => setInstructionsFor(null)}
        title={instructionsFor?.bookingRef ? `Bank transfer details — ${instructionsFor.bookingRef}` : 'Bank transfer details'}
      >
        {instructionsFor && (() => {
          const d = instructionsFor.data;
          const ins = d?.instructions;
          if (!d?.available || !ins) {
            const reason = d?.reason === 'already_paid'
              ? 'This payment has already been received.'
              : d?.reason === 'no_stripe_reference'
                ? d?.payment?.payment_status === 'failed'
                  ? 'The previous Stripe checkout expired or was cancelled, so no bank transfer details are active. Click “Complete payment” to start a new checkout and select UK bank transfer; Stripe will then generate the bank details and payment reference.'
                  : 'Stripe checkout has not been started for this payment yet. Click “Complete payment” and select UK bank transfer; Stripe will then generate the bank details and payment reference.'
                : d?.hosted_url
                  ? 'Bank transfer details appear after you select UK bank transfer and submit the form in Stripe Checkout. Open the checkout page below, or click “Complete payment”.'
                  : 'Bank transfer instructions are not available yet. If you selected UK bank transfer in Stripe Checkout, reopen checkout or check again after the instructions are generated.';
            return (
              <div className="space-y-4 text-sm text-charcoal-700">
                <p>{reason}</p>
                {d?.hosted_url && (
                  <a className="inline-flex text-terracotta underline underline-offset-4" href={d.hosted_url} target="_blank" rel="noreferrer">
                    Open Stripe checkout page
                  </a>
                )}
              </div>
            );
          }
          const addrs = Array.isArray(ins.financial_addresses) ? ins.financial_addresses : [];
          return (
            <div className="space-y-5 text-sm">
              <p className="text-charcoal-700">
                Send the exact amount using UK bank transfer. Include the reference so Stripe can match your payment to this booking.
              </p>
              {(() => {
                const amountPence = Number(ins.amount_remaining ?? d?.payment?.amount_pence ?? NaN);
                const currency = String(ins.currency || d?.payment?.currency || 'GBP').toUpperCase();
                const amountText = Number.isFinite(amountPence)
                  && /^[A-Z]{3}$/.test(currency)
                  ? formatPrice(amountPence, currency)
                  : null;
                return (
                  <div className="rounded-2xl border border-blush-300 bg-blush-100 p-4">
                    <dl className="grid gap-3 sm:grid-cols-2">
                      <div><dt className="text-xs uppercase tracking-wide2 text-muted">Amount</dt><dd className="mt-1 font-medium text-charcoal">{amountText ?? 'See Stripe instructions'}</dd></div>
                      <div><dt className="text-xs uppercase tracking-wide2 text-muted">Reference</dt><dd className="mt-1 font-mono font-medium text-charcoal break-all">{ins.reference ?? '—'}</dd></div>
                    </dl>
                  </div>
                );
              })()}
              {addrs.length > 0 ? (
                <div className="space-y-3">
                  {addrs.map((addr, idx) => {
                    const sortCode = typeof addr.sort_code === 'object' ? addr.sort_code?.sort_code : addr.sort_code;
                    const accountNumber = typeof addr.sort_code === 'object' ? addr.sort_code?.account_number : addr.account_number;
                    const holder = typeof addr.sort_code === 'object' ? addr.sort_code?.account_holder_name : undefined;
                    const bankName = typeof addr.sort_code === 'object' ? addr.sort_code?.bank_name : undefined;
                    const iban = addr.iban;
                    const accountName = holder ?? iban?.account_holder_name;
                    return (
                      <div key={idx} className="rounded-2xl border border-line p-4">
                        <p className="text-xs uppercase tracking-wide2 text-muted">
                          {addr.type === 'sort_code' ? 'UK bank account' : addr.type === 'iban' ? 'IBAN' : addr.type || 'Bank details'}
                        </p>
                        <dl className="mt-3 grid gap-3 sm:grid-cols-2">
                          {accountNumber && <div><dt className="text-xs text-muted">Account number</dt><dd className="font-mono text-charcoal">{accountNumber}</dd></div>}
                          {sortCode && <div><dt className="text-xs text-muted">Sort code</dt><dd className="font-mono text-charcoal">{formatSortCode(sortCode)}</dd></div>}
                          {bankName && <div className="sm:col-span-2"><dt className="text-xs text-muted">Bank</dt><dd className="text-charcoal">{bankName}</dd></div>}
                          {iban?.iban && <div className="sm:col-span-2"><dt className="text-xs text-muted">IBAN</dt><dd className="font-mono text-charcoal break-all">{iban.iban}</dd></div>}
                          {iban?.bic && <div><dt className="text-xs text-muted">BIC / SWIFT</dt><dd className="font-mono text-charcoal">{iban.bic}</dd></div>}
                          {accountName && <div className="sm:col-span-2"><dt className="text-xs text-muted">Account name</dt><dd className="text-charcoal">{accountName}</dd></div>}
                        </dl>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-charcoal-700">No bank address details were returned yet. Please use the Stripe checkout page to view the full instructions.</p>
              )}
              {ins.hosted_instructions_url && (
                <a className="inline-flex text-terracotta underline underline-offset-4" href={ins.hosted_instructions_url} target="_blank" rel="noreferrer">
                  View instructions on Stripe
                </a>
              )}
              <p className="text-xs text-muted">Bank transfers can take time to clear. Your booking will be confirmed automatically once Stripe confirms the payment.</p>
            </div>
          );
        })()}
      </Modal>

      <Lightbox
        images={photoViewer?.images ?? []}
        index={photoViewer?.index ?? null}
        onClose={() => setPhotoViewer(null)}
        onNavigate={(index) => setPhotoViewer((prev) => prev ? { ...prev, index } : prev)}
      />

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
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
  );
}