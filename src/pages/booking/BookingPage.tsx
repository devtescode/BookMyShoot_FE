import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from '@tanstack/react-router';
import { motion } from 'framer-motion';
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
} from 'lucide-react';
import { usePackageDetail, usePackages } from '@/lib/publicQueries';
import { useCustomerBookings } from '@/lib/dashboardQueries';
import { apiClient } from '@/lib/api';
import { useAuthStore } from '@/stores/authStore';
import { useBookingStore } from '@/stores/bookingStore';
import { formatPrice, formatDuration, formatTime, formatDateTime, generateBookingReference, todayISO } from '@/lib/format';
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

export function BookingPage() {
  const params = useParams({ strict: false }) as { slug?: string };
  const { data: pkg, isLoading } = usePackageDetail(params.slug);
  const { data: allPackages } = usePackages();
  const customer = useAuthStore((s) => s.customer);
  const draft = useBookingStore();
  const navigate = useNavigate();

  const [step, setStep] = useState(draft.packageId === params.slug ? 2 : 1);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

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

  const submitBooking = async () => {
    if (!customer || !pkg || !draft.date || !draft.startTime) return;
    setSubmitting(true);
    setSubmitError('');
    try {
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

      draft.reset();
      navigate({ to: '/dashboard/bookings', search: { created: booking.booking_reference } });
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Could not complete the booking. Please try again.'
      );
    } finally {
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

  return (
    <div className="min-h-screen bg-ivory-100 pb-24 pt-28">
      <div className="container-app max-w-3xl">
        <Link
          to="/dashboard/services/$slug"
          params={{ slug: pkg.slug }}
          className="inline-flex items-center gap-2 text-sm text-muted transition-colors hover:text-charcoal"
        >
          <ArrowLeft className="h-4 w-4" /> Back to package
        </Link>

        <h1 className="mt-6 font-display text-3xl font-semibold text-charcoal sm:text-4xl">
          Book your shoot
        </h1>

        <div className="mt-8 flex items-center gap-2">
          {stepDefs.map((label, i) => {
            const n = i + 1;
            const done = step > n;
            const current = step === n;
            return (
              <div key={label} className="flex flex-1 items-center gap-2">
                <div
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold transition-colors ${
                    done
                      ? 'bg-success text-white'
                      : current
                        ? 'bg-charcoal text-ivory-100'
                        : 'bg-ivory-300 text-muted'
                  }`}
                >
                  {done ? <Check className="h-4 w-4" /> : n}
                </div>
                <span className={`hidden text-xs font-medium sm:block ${current ? 'text-charcoal' : 'text-muted'}`}>
                  {label}
                </span>
                {n < stepDefs.length && <div className="h-px flex-1 bg-ivory-300" />}
              </div>
            );
          })}
        </div>

        <div className="mt-8 rounded-3xl border border-line bg-white p-8 shadow-card">
          {step === 1 && (
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
              <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-charcoal">
                <CalendarDays className="h-5 w-5 text-champagne-600" /> Choose your package
              </h2>
              <div className="mt-6 space-y-3">
                {(allPackages ?? []).map((p) => (
                  <button
                    key={p.id}
                    onClick={() => {
                      draft.setPackage(p.slug);
                      draft.setSlot('', '');
                      setStep(2);
                    }}
                    className={`flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition-all ${
                      p.id === pkg.id
                        ? 'border-champagne-400 bg-champagne-50'
                        : 'border-line hover:border-champagne-300'
                    }`}
                  >
                    {p.cover_image_url && (
                      <img src={p.cover_image_url} alt="" className="h-16 w-16 rounded-xl object-cover" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-charcoal">{p.name}</p>
                      <p className="text-xs text-muted">
                        {formatDuration(p.duration_minutes)} · {p.num_edited_photos} photos
                      </p>
                    </div>
                    <p className="font-semibold text-charcoal">{formatPrice(p.price_pence)}</p>
                  </button>
                ))}
              </div>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
              <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-charcoal">
                <CalendarDays className="h-5 w-5 text-champagne-600" /> Pick a date & time
              </h2>
              <div className="mt-6">
                <Input
                  label="Photoshoot date"
                  type="date"
                  min={minDate}
                  max={maxDate}
                  value={draft.date ?? ''}
                  onChange={(e) => draft.setSlot(e.target.value, '')}
                />
              </div>
              {draft.date && (
                <div className="mt-6">
                  <p className="mb-3 flex items-center gap-2 text-sm font-medium text-charcoal-700">
                    <Clock className="h-4 w-4 text-champagne-600" /> Available start times
                  </p>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {slots.map((s) => (
                      <button
                        key={s.start}
                        disabled={!s.available}
                        onClick={() => draft.setSlot(draft.date!, s.start)}
                        className={`rounded-xl border px-3 py-3 text-sm transition-colors ${
                          draft.startTime === s.start
                            ? 'border-charcoal bg-charcoal text-ivory-100'
                            : s.available
                              ? 'border-line bg-white text-charcoal hover:border-champagne-400'
                              : 'cursor-not-allowed border-line bg-ivory-200/60 text-muted/50 line-through'
                        }`}
                      >
                        {formatTime(s.start)} – {formatTime(s.end)}
                      </button>
                    ))}
                  </div>
                  <p className="mt-3 text-xs text-muted">
                    Times shown in 2-hour blocks fitting the {formatDuration(pkg.duration_minutes)}{' '}
                    session, within working hours (9am – 7pm).
                  </p>
                </div>
              )}
              <div className="mt-8 flex justify-between">
                <Button variant="ghost" onClick={() => setStep(1)}>Back</Button>
                <Button disabled={!draft.startTime} onClick={() => setStep(3)}>
                  Continue <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
              <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-charcoal">
                <MapPin className="h-5 w-5 text-champagne-600" /> Your details
              </h2>
              <div className="mt-6 space-y-5">
                <Input label="Photoshoot location" value={draft.location} onChange={(e) => draft.setDetails(e.target.value, draft.notes)} placeholder="e.g. Manchester Town Hall, Albert Square" />
                <Textarea
                  label="Additional notes (optional)"
                  rows={4}
                  value={draft.notes}
                  onChange={(e) => draft.setDetails(draft.location, e.target.value)}
                  placeholder="Anything the photographer should know — occasion, people count, shot ideas…"
                />
              </div>
              <div className="mt-8 flex justify-between">
                <Button variant="ghost" onClick={() => setStep(2)}>Back</Button>
                <Button disabled={!canProceedDetails} onClick={() => setStep(4)}>
                  Review booking <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </motion.div>
          )}

          {step === 4 && (
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
              <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-charcoal">
                <CreditCard className="h-5 w-5 text-champagne-600" /> Review & confirm
              </h2>
              <dl className="mt-6 divide-y divide-line rounded-2xl border border-line">
                {[
                  ['Package', pkg.name],
                  ['Date', draft.date ? formatDateTime(draft.date) : ''],
                  ['Time', `${formatTime(draft.startTime ?? '')} – ${formatTime(addMinutes(draft.startTime ?? '', pkg.duration_minutes))}`],
                  ['Location', draft.location],
                  ['Notes', draft.notes || '—'],
                  ['Amount due', formatPrice(pkg.price_pence)],
                ].map(([label, value]) => (
                  <div key={label} className="flex items-start justify-between gap-6 px-5 py-3.5">
                    <dt className="text-sm text-muted">{label}</dt>
                    <dd className="text-right text-sm font-medium text-charcoal">{value}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-4 flex items-start gap-2 text-xs text-muted">
                <StickyNote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-champagne-600" />
                Payment is taken after the booking is created — your slot is reserved the moment
                you confirm.
              </p>
              {submitError && (
                <p className="mt-4 rounded-xl bg-error-light px-4 py-3 text-sm text-error-dark">{submitError}</p>
              )}
              <div className="mt-8 flex justify-between">
                <Button variant="ghost" onClick={() => setStep(3)} disabled={submitting}>Back</Button>
                <Button onClick={submitBooking} loading={submitting} size="lg">
                  Confirm booking
                </Button>
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}
