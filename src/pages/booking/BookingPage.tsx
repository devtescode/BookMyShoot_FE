import { useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from '@tanstack/react-router';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Clock,
  MapPin,
  StickyNote,
  Check,
  CreditCard,
  Loader2,
  Timer,
} from 'lucide-react';
import { usePackageDetail, usePackages } from '@/lib/publicQueries';
import { useCustomerBookings } from '@/lib/dashboardQueries';
import { apiClient } from '@/lib/api';
import { redirectToCheckout, startBookingCheckout } from '@/lib/payments';
import { useAuthStore } from '@/stores/authStore';
import { useBookingStore } from '@/stores/bookingStore';
import {
  formatPrice,
  formatDuration,
  formatTime,
  formatDateTime,
  formatDate,
  generateBookingReference,
  todayISO,
} from '@/lib/format';
import { Input, Textarea, Button, ButtonLink } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/Feedback';
import { SignInPrompt } from '@/components/layout/RequireAuth';

const WORK_START = 9;
const WORK_END = 19;
const SLOT_MINUTES = 120;

function addMinutes(hhmm: string, minutes: number): string {
  const [h, m] = hhmm.split(':').map(Number);
  const total = h * 60 + m + minutes;
  const h2 = Math.floor(total / 60);
  const m2 = total % 60;
  return `${String(h2).padStart(2, '0')}:${String(m2).padStart(2, '0')}`;
}

const stepDefs = ['Package', 'Date & time', 'Your details', 'Review'];

type IconType = React.ComponentType<{ className?: string }>;

function StepHeader({
  n,
  title,
  description,
}: {
  n: number;
  title: string;
  description?: string;
}) {
  return (
    <header className="min-w-0">
      <p className="eyebrow-dark">
        0{n} — {stepDefs[n - 1]}
      </p>
      <h2 className="mt-4 font-display text-3xl font-medium leading-tight tracking-tight text-charcoal sm:text-4xl">
        {title}
      </h2>
      {description && (
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted">{description}</p>
      )}
    </header>
  );
}

function SummaryRow({
  icon: Icon,
  label,
  value,
}: {
  icon: IconType;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-champagne-400" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <dt className="text-xs font-medium uppercase tracking-[0.2em] text-stone">{label}</dt>
        <dd className="mt-1 break-words text-sm text-ivory-100">{value}</dd>
      </div>
    </div>
  );
}

export function BookingPage() {
  const params = useParams({ strict: false }) as { slug?: string };
  const { data: pkg, isLoading } = usePackageDetail(params.slug);
  const { data: allPackages } = usePackages();
  const customer = useAuthStore((s) => s.customer);
  const draft = useBookingStore();
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();

  const [step, setStep] = useState(draft.packageId === params.slug ? 2 : 1);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  // Keep the created booking so a checkout failure can be retried without creating a duplicate booking.
  const [createdBooking, setCreatedBooking] = useState<{ id: string; booking_reference: string } | null>(null);
  const submittingRef = useRef(false);

  const { data: myBookings } = useCustomerBookings(customer?.id);

  const takenSlots = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const b of myBookings ?? []) {
      if (['cancelled', 'rejected', 'refunded'].includes(b.booking_status)) continue;
      const list = map.get(b.booking_date) ?? [];
      list.push(`${b.start_time}-${b.end_time}`);
      map.set(b.booking_date, list);
    }
    return map;
  }, [myBookings]);

  const minDate = todayISO();
  const maxDate = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 120);
    return d.toISOString().slice(0, 10);
  }, []);

  const slots = useMemo(() => {
    if (!pkg || !draft.date) return [];
    const result: { start: string; end: string; available: boolean }[] = [];
    for (let t = WORK_START * 60; t + pkg.duration_minutes <= WORK_END * 60; t += SLOT_MINUTES) {
      const start = `${String(Math.floor(t / 60)).padStart(2, '0')}:00`;
      const end = addMinutes(start, pkg.duration_minutes);
      const booked = takenSlots.get(draft.date) ?? [];
      const overlaps = booked.some((range) => {
        const [bs, be] = range.split('-');
        return start < be && end > bs;
      });
      result.push({ start, end, available: !overlaps });
    }
    return result;
  }, [pkg, draft.date, takenSlots]);

  const canProceedDetails = draft.location.trim().length >= 3;

  const redirectToStripe = async (bookingId: string) => {
    const checkout = await startBookingCheckout(bookingId);
    if (checkout.already_paid || !checkout.url) {
      draft.reset();
      navigate({ to: '/dashboard/bookings' });
      return;
    }
    draft.reset();
    redirectToCheckout(checkout.url);
  };

  const submitBooking = async () => {
    if (!customer || !pkg || !draft.date || !draft.startTime || submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    setSubmitError('');
    try {
      let bookingId = createdBooking?.id;
      if (!bookingId) {
        const end = addMinutes(draft.startTime, pkg.duration_minutes);
        const booking = await apiClient.post<{ id: string; booking_reference: string }>('/bookings', {
          package_id: pkg.id,
          booking_reference: generateBookingReference(),
          booking_date: draft.date,
          start_time: draft.startTime,
          end_time: end,
          location: draft.location.trim(),
          customer_notes: draft.notes.trim() || null,
          amount_pence: pkg.price_pence,
          currency: 'GBP',
        });
        bookingId = booking.id;
        setCreatedBooking({ id: booking.id, booking_reference: booking.booking_reference });
      }
      await redirectToStripe(bookingId);
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Could not start secure payment. Please try again.'
      );
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ivory-100">
        <Loader2 className="h-8 w-8 animate-spin text-champagne-500" />
      </div>
    );
  }

  if (!pkg) {
    return (
      <div className="min-h-screen bg-ivory-100 pt-40 pb-24">
        <div className="container-app">
          <EmptyState
            title="Package not found"
            description="This package may have been removed."
            action={<ButtonLink to={customer ? '/dashboard/services' : '/packages'}>Browse packages</ButtonLink>}
          />
        </div>
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="min-h-screen bg-ivory-100 pt-32 pb-24">
        <SignInPrompt message={`Sign in to book the ${pkg.name} package.`} />
      </div>
    );
  }

  const stepTransition = {
    duration: reduceMotion ? 0.15 : 0.55,
    ease: [0.22, 1, 0.36, 1] as const,
  };

  return (
    <div className="min-h-screen overflow-x-[clip] bg-ivory-100">
      {/* ── Dark cinematic editorial header ─────────────────────────── */}
      <header className="film-grain relative overflow-hidden bg-ink">
        {pkg.cover_image_url && (
          <img
            src={pkg.cover_image_url}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 h-full w-full object-cover object-center opacity-40"
          />
        )}
        <div aria-hidden="true" className="absolute inset-0 bg-hero-vignette" />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-ink/95 via-ink/85 to-ink/55"
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-champagne-400/40 to-transparent"
        />

        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.8, ease: [0.22, 1, 0.36, 1] as const }}
          className="container-app relative z-10 pb-12 pt-32 sm:pt-40"
        >
          <Link
            to="/dashboard/services/$slug"
            params={{ slug: pkg.slug }}
            className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.2em] text-ivory-200/70 transition-colors hover:text-champagne-300"
          >
            <ArrowLeft className="h-4 w-4" /> Back to package
          </Link>

          <div className="mt-10 flex items-center gap-3">
            <span aria-hidden="true" className="h-px w-8 shrink-0 bg-champagne-400" />
            <p className="eyebrow">Session booking</p>
          </div>

          <h1 className="display-lg mt-6 max-w-3xl text-ivory-100 [text-shadow:0_2px_24px_rgba(11,11,10,0.45)]">
            Book your <span className="font-light italic text-champagne-300">shoot</span>
          </h1>

          <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ivory-200/75 sm:text-sm">
            <span className="min-w-0 break-words text-ivory-100">{pkg.name}</span>
            <span aria-hidden="true" className="h-1 w-1 rounded-full bg-champagne-400" />
            <span>{formatDuration(pkg.duration_minutes)} session</span>
            <span aria-hidden="true" className="h-1 w-1 rounded-full bg-champagne-400" />
            <span className="text-champagne-300">{formatPrice(pkg.price_pence)}</span>
          </div>

          {/* Refined step progress indicator */}
          <nav aria-label="Booking progress" className="mt-12 border-t border-hairline pt-6">
            <ol className="flex items-start gap-2 sm:gap-5">
              {stepDefs.map((label, i) => {
                const n = i + 1;
                const done = step > n;
                const current = step === n;
                return (
                  <li key={label} className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
                    <span
                      aria-current={current ? 'step' : undefined}
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold transition-colors ${
                        current
                          ? 'bg-champagne-400 text-ink'
                          : done
                            ? 'border border-champagne-400/60 text-champagne-300'
                            : 'border border-hairline text-stone'
                      }`}
                    >
                      {done ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : `0${n}`}
                    </span>
                    <span
                      className={`hidden text-xs font-medium uppercase tracking-[0.18em] sm:block ${
                        current ? 'text-ivory-100' : done ? 'text-champagne-300' : 'text-stone'
                      }`}
                    >
                      {label}
                    </span>
                    {n < stepDefs.length && (
                      <span
                        aria-hidden="true"
                        className={`h-px min-w-4 flex-1 ${done ? 'bg-champagne-400/50' : 'bg-hairline'}`}
                      />
                    )}
                  </li>
                );
              })}
            </ol>
            <p className="mt-4 text-xs font-medium uppercase tracking-[0.24em] text-champagne-300 sm:hidden">
              Step 0{step} / 04 · {stepDefs[step - 1]}
            </p>
          </nav>
        </motion.div>
      </header>

      {/* ── Warm ivory booking surface ──────────────────────────────── */}
      <main className="container-app pb-40 pt-10 lg:pb-24 lg:pt-14">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem] xl:gap-12 xl:grid-cols-[minmax(0,1fr)_24rem]">
          {/* Focused step — one at a time */}
          <div className="min-w-0">
            <AnimatePresence mode="wait">
              <motion.article
                key={step}
                initial={reduceMotion ? false : { opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -12 }}
                transition={stepTransition}
                className="min-w-0 rounded-[2px] border border-line bg-white p-6 shadow-card sm:p-9"
              >
                {step === 1 && (
                  <div className="min-w-0">
                    <StepHeader
                      n={1}
                      title="Choose your package"
                      description="Every session includes professionally edited photos. You can switch packages before you confirm."
                    />
                    <ul className="mt-8 space-y-3">
                      {(allPackages ?? []).map((p) => {
                        const selected = p.id === pkg.id;
                        return (
                          <li key={p.id}>
                            <button
                              onClick={() => {
                                draft.setPackage(p.slug);
                                draft.setSlot('', '');
                                setStep(2);
                              }}
                              aria-pressed={selected}
                              className={`group flex w-full items-center gap-4 rounded-[2px] border p-3 text-left transition-all sm:p-4 ${
                                selected
                                  ? 'border-champagne-400 bg-champagne-50 shadow-[0_10px_28px_rgba(199,167,122,0.14)]'
                                  : 'border-line bg-white hover:border-champagne-300 hover:bg-champagne-50/50'
                              }`}
                            >
                              {p.cover_image_url ? (
                                <span className="block h-16 w-24 shrink-0 overflow-hidden sm:h-20 sm:w-32">
                                  <img
                                    src={p.cover_image_url}
                                    alt=""
                                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                                  />
                                </span>
                              ) : (
                                <span className="block h-16 w-24 shrink-0 bg-ivory-200 sm:h-20 sm:w-32" />
                              )}
                              <span className="min-w-0 flex-1">
                                <span className="flex items-center gap-2">
                                  <span className="truncate font-display text-lg font-medium text-charcoal">
                                    {p.name}
                                  </span>
                                  {selected && (
                                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-champagne-400">
                                      <Check className="h-3 w-3 text-ink" aria-hidden="true" />
                                    </span>
                                  )}
                                </span>
                                <span className="mt-1 block text-xs text-muted">
                                  {formatDuration(p.duration_minutes)} · {p.num_edited_photos} photos
                                </span>
                              </span>
                              <span className="shrink-0 font-display text-xl font-medium text-charcoal">
                                {formatPrice(p.price_pence)}
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}

                {step === 2 && (
                  <div className="min-w-0">
                    <StepHeader
                      n={2}
                      title="Pick a date & time"
                      description={`Choose a date between today and ${formatDate(maxDate)}, then select an available start time.`}
                    />

                    <div className="mt-8">
                      <Input
                        label="Photoshoot date"
                        type="date"
                        min={minDate}
                        max={maxDate}
                        value={draft.date ?? ''}
                        onChange={(e) => draft.setSlot(e.target.value, '')}
                        className="!min-h-14 !text-base"
                        hint={`Open for booking from today up to ${formatDate(maxDate)}.`}
                      />
                    </div>

                    {draft.date ? (
                      <div className="mt-7 border-l-2 border-champagne-400 pl-5">
                        <p className="eyebrow-dark">Selected date</p>
                        <p className="mt-2 font-display text-3xl font-medium text-charcoal sm:text-4xl">
                          {formatDate(draft.date)}
                        </p>
                      </div>
                    ) : (
                      <p className="mt-7 text-sm text-muted">
                        Choose a date to see the available start times.
                      </p>
                    )}

                    {draft.date && (
                      <div className="mt-8">
                        <h3 className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-charcoal-700">
                          <Clock className="h-4 w-4 text-champagne-600" aria-hidden="true" />
                          Available start times
                        </h3>
                        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-4">
                          {slots.map((s) => (
                            <button
                              key={s.start}
                              disabled={!s.available}
                              onClick={() => draft.setSlot(draft.date!, s.start)}
                              aria-pressed={draft.startTime === s.start}
                              className={`flex min-h-12 items-center justify-center rounded-full border px-4 py-3 text-center text-sm font-medium transition-all ${
                                draft.startTime === s.start
                                  ? 'border-champagne-400 bg-champagne-400 text-ink shadow-[0_10px_28px_rgba(199,167,122,0.25)]'
                                  : s.available
                                    ? 'border-line bg-white text-charcoal hover:border-champagne-400 hover:bg-champagne-50'
                                    : 'cursor-not-allowed border-line bg-ivory-200/60 text-muted/50 line-through'
                              }`}
                            >
                              {formatTime(s.start)} – {formatTime(s.end)}
                            </button>
                          ))}
                        </div>
                        <p className="mt-4 text-xs leading-relaxed text-muted">
                          Times shown in 2-hour blocks fitting the {formatDuration(pkg.duration_minutes)}{' '}
                          session, within working hours (9am – 7pm).
                        </p>
                      </div>
                    )}

                    <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
                      <Button variant="ghost" onClick={() => setStep(1)}>
                        <ArrowLeft className="h-4 w-4" /> Back
                      </Button>
                      <Button disabled={!draft.startTime} onClick={() => setStep(3)}>
                        Continue <ArrowRight className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                )}

                {step === 3 && (
                  <div className="min-w-0">
                    <StepHeader
                      n={3}
                      title="Your details"
                      description="Tell us where the shoot happens and anything your photographer should know before the day."
                    />
                    <div className="mt-8 space-y-5">
                      <Input
                        label="Photoshoot location"
                        value={draft.location}
                        onChange={(e) => draft.setDetails(e.target.value, draft.notes)}
                        placeholder="e.g. Manchester Town Hall, Albert Square"
                        hint="Where should your photographer meet you?"
                      />
                      <Textarea
                        label="Additional notes (optional)"
                        rows={4}
                        value={draft.notes}
                        onChange={(e) => draft.setDetails(draft.location, e.target.value)}
                        placeholder="Anything the photographer should know — occasion, people count, shot ideas…"
                      />
                    </div>
                    {!canProceedDetails && (
                      <p className="mt-4 text-xs text-muted">
                        Add a location of at least 3 characters to continue.
                      </p>
                    )}
                    <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
                      <Button variant="ghost" onClick={() => setStep(2)}>
                        <ArrowLeft className="h-4 w-4" /> Back
                      </Button>
                      <Button disabled={!canProceedDetails} onClick={() => setStep(4)}>
                        Review booking <ArrowRight className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                )}

                {step === 4 && (
                  <div className="min-w-0">
                    <StepHeader
                      n={4}
                      title="Review & confirm"
                      description="One last look — your slot is held while you complete secure payment with Stripe."
                    />

                    <dl className="mt-8 divide-y divide-line border-y border-line">
                      {[
                        ['Package', pkg.name],
                        ['Date', draft.date ? formatDateTime(draft.date) : ''],
                        ['Time', `${formatTime(draft.startTime ?? '')} – ${formatTime(addMinutes(draft.startTime ?? '', pkg.duration_minutes))}`],
                        ['Location', draft.location],
                        ['Notes', draft.notes || '—'],
                      ].map(([label, value]) => (
                        <div key={label} className="flex items-start justify-between gap-6 py-4">
                          <dt className="shrink-0 text-xs font-medium uppercase tracking-[0.14em] text-muted">
                            {label}
                          </dt>
                          <dd className="min-w-0 break-words text-right text-sm font-medium text-charcoal">
                            {value}
                          </dd>
                        </div>
                      ))}
                    </dl>

                    {/* Transparent pricing breakdown */}
                    <div className="mt-6 rounded-[2px] border border-line bg-ivory-50 p-5">
                      <p className="eyebrow-dark">Pricing</p>
                      <dl className="mt-4 space-y-3">
                        <div className="flex items-baseline justify-between gap-4">
                          <dt className="text-sm text-muted">
                            Package price · {formatDuration(pkg.duration_minutes)} session
                          </dt>
                          <dd className="text-sm font-medium text-charcoal">
                            {formatPrice(pkg.price_pence)}
                          </dd>
                        </div>
                        <div className="flex items-baseline justify-between gap-4">
                          <dt className="text-sm text-muted">Additional fees</dt>
                          <dd className="text-sm font-medium text-charcoal">None</dd>
                        </div>
                        <div className="flex items-baseline justify-between gap-4 border-t border-line pt-4">
                          <dt className="text-xs font-medium uppercase tracking-[0.14em] text-charcoal-700">
                            Total due
                          </dt>
                          <dd className="font-display text-3xl font-medium text-charcoal">
                            {formatPrice(pkg.price_pence)}
                          </dd>
                        </div>
                      </dl>
                      <p className="mt-3 text-xs leading-relaxed text-muted">
                        All prices in GBP. The total shown is the full amount for this booking —
                        no extra charges are added later.
                      </p>
                    </div>

                    <p className="mt-5 flex items-start gap-2 text-xs leading-relaxed text-muted">
                      <StickyNote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-champagne-600" />
                      You'll be redirected to Stripe to pay securely by card or UK bank transfer.
                      Your slot is held during checkout and confirmed once payment is received.
                    </p>
                    {submitError && (
                      <div className="mt-4 rounded-xl bg-error-light px-4 py-3 text-sm text-error-dark" role="alert">
                        <p>{submitError}</p>
                        {createdBooking && (
                          <p className="mt-1 text-xs">
                            Booking {createdBooking.booking_reference} is saved as awaiting payment —
                            press the button again to retry payment without creating a duplicate booking.
                          </p>
                        )}
                      </div>
                    )}

                    <div className="mt-10 flex flex-col gap-4 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
                      <Button variant="ghost" onClick={() => setStep(3)} disabled={submitting}>
                        <ArrowLeft className="h-4 w-4" /> Back
                      </Button>
                      <Button
                        onClick={submitBooking}
                        loading={submitting}
                        size="lg"
                        className="w-full sm:w-auto sm:min-w-64"
                      >
                        <CreditCard className="h-4 w-4" /> Continue to payment
                      </Button>
                    </div>
                  </div>
                )}
              </motion.article>
            </AnimatePresence>
          </div>

          {/* ── Sticky dark booking summary rail ────────────────────── */}
          <aside className="min-w-0">
            <div className="lg:sticky lg:top-28">
              <div className="film-grain overflow-hidden rounded-[2px] border border-hairline bg-charcoal text-ivory-100">
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-charcoal-700">
                  {pkg.cover_image_url && (
                    <img
                      src={pkg.cover_image_url}
                      alt={pkg.name}
                      className="h-full w-full object-cover"
                    />
                  )}
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-charcoal via-charcoal/45 to-transparent"
                  />
                  <div className="absolute inset-x-0 bottom-0 p-5">
                    <p className="eyebrow">Booking summary</p>
                    <h3 className="mt-2 font-display text-2xl font-medium leading-tight text-ivory-100">
                      {pkg.name}
                    </h3>
                    {pkg.tagline && (
                      <p className="mt-1 text-xs text-ivory-200/70">{pkg.tagline}</p>
                    )}
                  </div>
                </div>

                <div className="p-5">
                  <p className="text-xs font-medium uppercase tracking-[0.24em] text-stone">
                    Step 0{step} / 04 · {stepDefs[step - 1]}
                  </p>

                  <dl className="mt-5 space-y-4">
                    <SummaryRow
                      icon={CalendarDays}
                      label="Date"
                      value={draft.date ? formatDate(draft.date) : 'Not selected yet'}
                    />
                    <SummaryRow
                      icon={Clock}
                      label="Time"
                      value={
                        draft.startTime
                          ? `${formatTime(draft.startTime)} – ${formatTime(addMinutes(draft.startTime, pkg.duration_minutes))}`
                          : 'Not selected yet'
                      }
                    />
                    <SummaryRow
                      icon={MapPin}
                      label="Location"
                      value={draft.location.trim() || 'Not added yet'}
                    />
                    <SummaryRow
                      icon={Timer}
                      label="Duration"
                      value={formatDuration(pkg.duration_minutes)}
                    />
                  </dl>

                  <div className="mt-5 flex items-end justify-between gap-3 border-t border-hairline pt-5">
                    <div className="min-w-0">
                      <p className="text-xs font-medium uppercase tracking-[0.24em] text-stone">
                        Total
                      </p>
                      <p className="mt-1 text-xs text-stone/80">Full amount · GBP</p>
                    </div>
                    <p className="shrink-0 font-display text-4xl font-medium text-ivory-100">
                      {formatPrice(pkg.price_pence)}
                    </p>
                  </div>

                  {pkg.inclusions.length > 0 && (
                    <div className="mt-5 border-t border-hairline pt-5">
                      <p className="text-xs font-medium uppercase tracking-[0.24em] text-stone">
                        Inclusions
                      </p>
                      <ul className="mt-3 space-y-2">
                        {pkg.inclusions.map((item) => (
                          <li key={item} className="flex items-start gap-2.5 text-xs leading-relaxed text-ivory-200/85">
                            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-champagne-400" aria-hidden="true" />
                            <span className="min-w-0 break-words">{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="mt-5 space-y-2 border-t border-hairline pt-5">
                    {[
                      'Pay securely by card or UK bank transfer via Stripe.',
                      'Your slot is held during checkout.',
                      'Total shown is the full amount — all prices in GBP.',
                    ].map((note) => (
                      <p key={note} className="flex items-start gap-2.5 text-xs leading-relaxed text-stone">
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-champagne-400" aria-hidden="true" />
                        <span className="min-w-0">{note}</span>
                      </p>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </main>

      {/* ── Mobile sticky summary / CTA bar ─────────────────────────── */}
      {step > 1 && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-hairline bg-ink/95 backdrop-blur-md lg:hidden">
          <div className="flex items-center justify-between gap-4 px-5 py-3">
            <div className="min-w-0">
              <p className="truncate text-xs font-medium uppercase tracking-[0.2em] text-stone">
                {pkg.name}
              </p>
              <p className="font-display text-2xl font-medium text-ivory-100">
                {formatPrice(pkg.price_pence)}
              </p>
            </div>
            {step === 2 && (
              <Button size="sm" disabled={!draft.startTime} onClick={() => setStep(3)}>
                Continue <ArrowRight className="h-4 w-4" />
              </Button>
            )}
            {step === 3 && (
              <Button size="sm" disabled={!canProceedDetails} onClick={() => setStep(4)}>
                Review <ArrowRight className="h-4 w-4" />
              </Button>
            )}
            {step === 4 && (
              <Button size="sm" onClick={submitBooking} loading={submitting}>
                Pay securely
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
