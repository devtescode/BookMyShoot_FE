import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Star, MessageSquareReply, Send } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { useCustomerReviews, useCustomerBookings } from '@/lib/dashboardQueries';
import { useAuthStore } from '@/stores/authStore';
import { apiClient } from '@/lib/api';
import { formatDateTime } from '@/lib/format';
import { Stars } from '@/components/ui/Pagination';
import { TableSkeleton, EmptyState } from '@/components/ui/Feedback';
import { Button, Input, Textarea } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';

export function ReviewsPage() {
  const customer = useAuthStore((s) => s.customer);
  const queryClient = useQueryClient();
  const { data: reviews, isLoading } = useCustomerReviews(customer?.id);
  const { data: bookings } = useCustomerBookings(customer?.id);
  const reduceMotion = useReducedMotion();
  const [writing, setWriting] = useState(false);
  const [targetBooking, setTargetBooking] = useState<string | null>(null);
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const completedBookings = (bookings ?? []).filter((b) => b.booking_status === 'completed' && !(reviews ?? []).some((r) => r.booking_id === b.id));

  const reviewList = reviews ?? [];
  const average = reviewList.length
    ? reviewList.reduce((sum, r) => sum + r.rating, 0) / reviewList.length
    : 0;
  const targetBookingDetail = targetBooking
    ? (bookings ?? []).find((b) => b.id === targetBooking) ?? null
    : null;

  const submitReview = async () => {
    if (!customer || !targetBooking) return;
    if (!body.trim()) { setError('Please write a few words about your experience.'); return; }
    setSaving(true);
    setError('');
    const booking = (bookings ?? []).find((b) => b.id === targetBooking);
    try {
      await apiClient.post('/reviews', { package_id: booking?.package_id ?? null, booking_id: targetBooking, rating, title: title.trim() || null, body: body.trim() });
      setWriting(false);
      setTargetBooking(null);
      setTitle('');
      setBody('');
      setRating(5);
      queryClient.invalidateQueries({ queryKey: ['customer-reviews', customer.id] });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit your review. Reviews can only be left for completed shoots.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.32, ease: [0.22, 1, 0.36, 1] }}
      className="mx-auto w-full max-w-4xl"
    >
      <div className="overflow-hidden rounded-[28px] border border-line bg-ivory">
        {/* Editorial page heading */}
        <header className="flex flex-col gap-6 px-5 pb-7 pt-8 sm:flex-row sm:items-end sm:justify-between sm:px-8 sm:pb-8 sm:pt-10 lg:px-11">
          <div className="min-w-0">
            <p className="eyebrow-dark">Your reviews</p>
            <h1 className="mt-4 font-display text-[2.5rem] font-light leading-[0.95] tracking-editorial text-charcoal sm:text-5xl lg:text-6xl">
              What the shoot{' '}
              <span className="italic font-light text-champagne-600">felt like</span>.
            </h1>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-muted">
              Your words, kept here — and shared once the studio has had a look.
            </p>
          </div>
          <div className="inline-flex shrink-0 items-center gap-2 self-start rounded-full border border-line bg-white px-4 py-2.5 text-[10px] font-semibold uppercase tracking-wide4 text-charcoal-700 shadow-card sm:self-auto">
            <Star className="h-3.5 w-3.5 fill-champagne-400 text-champagne-400" aria-hidden="true" />
            {reviewList.length > 0
              ? `${average.toFixed(1)} avg · ${reviewList.length} ${reviewList.length === 1 ? 'review' : 'reviews'}`
              : 'No reviews yet'}
          </div>
        </header>

        {/* Completed shoot awaiting review */}
        {completedBookings.length > 0 && (
          <div className="border-y border-champagne-400/40 bg-champagne-50/70 px-5 py-6 sm:px-8 sm:py-7 lg:px-11">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-wide4 text-champagne-700">
                  Awaiting your words
                </p>
                <p className="mt-2.5 font-display text-2xl font-light leading-tight tracking-editorial text-charcoal sm:text-[1.75rem]">
                  A completed shoot is ready for review.
                </p>
                <p className="mt-2 max-w-md text-[13px] leading-relaxed text-muted">
                  Share your experience — it helps the studio grow.
                </p>
              </div>
              <Button
                variant="primary"
                size="sm"
                onClick={() => { setTargetBooking(completedBookings[0].id); setWriting(true); }}
                className="w-full shrink-0 sm:w-auto"
              >
                <Star className="h-4 w-4" aria-hidden="true" /> Write a review
              </Button>
            </div>
          </div>
        )}

        {/* Review previews */}
        {isLoading ? (
          <div className="px-5 py-7 sm:px-8 sm:py-8 lg:px-11">
            <TableSkeleton rows={3} />
          </div>
        ) : reviewList.length === 0 ? (
          <div className="px-5 py-7 sm:px-8 sm:py-8 lg:px-11">
            <EmptyState
              icon={<Star className="h-6 w-6" />}
              title="No reviews yet"
              description="After a completed shoot you can leave a review here."
            />
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {reviewList.map((r, i) => (
              <motion.li
                key={r.id}
                initial={reduceMotion ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: reduceMotion ? 0 : 0.5,
                  delay: reduceMotion ? 0 : Math.min(i * 0.06, 0.3),
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="px-5 py-8 sm:px-8 sm:py-9 lg:px-11"
              >
                <article>
                  <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-3">
                        <span
                          className="text-[10px] font-semibold tracking-wide4 text-champagne-600"
                          aria-hidden="true"
                        >
                          {String(i + 1).padStart(2, '0')}
                        </span>
                        <span className="h-px w-6 bg-champagne-400/60" aria-hidden="true" />
                        <Stars rating={r.rating} />
                        <span className="text-[11px] font-semibold tabular-nums tracking-wide2 text-charcoal-700">
                          {r.rating}/5
                        </span>
                      </div>
                      {r.title && (
                        <h2 className="mt-4 break-words font-display text-2xl font-light leading-tight tracking-editorial text-charcoal sm:text-[1.75rem]">
                          {r.title}
                        </h2>
                      )}
                    </div>
                    <span
                      className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] ${
                        r.approved
                          ? 'border-success/20 bg-success-light text-success-dark'
                          : 'border-amber-200/70 bg-amber-50 text-amber-700'
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${r.approved ? 'bg-success' : 'bg-amber-500'}`}
                        aria-hidden="true"
                      />
                      {r.approved ? 'Published' : 'Pending approval'}
                    </span>
                  </div>

                  <p className="mt-4 max-w-2xl break-words font-display text-lg leading-8 text-charcoal-800 sm:text-xl sm:leading-9">
                    &ldquo;{r.body}&rdquo;
                  </p>

                  <p className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] font-semibold uppercase tracking-wide4 text-muted">
                    {r.packages?.name && (
                      <>
                        <span className="text-charcoal-700">{r.packages.name}</span>
                        <span className="h-px w-4 bg-champagne-400/60" aria-hidden="true" />
                      </>
                    )}
                    <span>{formatDateTime(r.created_at)}</span>
                  </p>

                  {r.admin_reply && (
                    <div className="mt-6 max-w-2xl border-l-2 border-champagne-400 bg-white/70 px-5 py-4">
                      <p className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wide4 text-champagne-700">
                        <MessageSquareReply className="h-3.5 w-3.5" aria-hidden="true" />
                        Studio reply
                      </p>
                      <p className="mt-2 break-words text-sm leading-relaxed text-charcoal-700">
                        {r.admin_reply}
                      </p>
                    </div>
                  )}
                </article>
              </motion.li>
            ))}
          </ul>
        )}
      </div>

      <Modal open={writing} onClose={() => setWriting(false)} title="Write a review" maxWidth="max-w-xl">
        <div className="space-y-6">
          {targetBookingDetail?.packages?.name && (
            <p className="text-[10px] font-semibold uppercase tracking-wide4 text-muted">
              For <span className="text-charcoal-700">{targetBookingDetail.packages.name}</span>
            </p>
          )}

          <div>
            <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.14em] text-charcoal-700">
              Your rating
            </p>
            <div
              role="radiogroup"
              aria-label="Your rating"
              className="flex flex-wrap items-center gap-1"
            >
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={rating === n}
                  aria-label={`${n} star${n === 1 ? '' : 's'}`}
                  onClick={() => setRating(n)}
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full transition-colors duration-200 hover:bg-champagne-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-champagne-400"
                >
                  <Star
                    className={`h-6 w-6 ${n <= rating ? 'fill-champagne-500 text-champagne-500' : 'fill-ivory-300 text-ivory-300'}`}
                    strokeWidth={1.25}
                  />
                </button>
              ))}
            </div>
            <p aria-live="polite" className="mt-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
              {rating} of 5 stars
            </p>
          </div>

          <Input
            label="Title (optional)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Sum up your experience"
          />
          <Textarea
            label="Your review"
            rows={5}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="What stood out about your shoot?"
            hint="A few honest sentences are plenty."
          />

          {error && (
            <p
              className="break-words rounded-xl border border-error/20 bg-error-light px-4 py-3 text-sm text-error-dark"
              role="alert"
            >
              {error}
            </p>
          )}

          {/* Live preview of the published review */}
          <div className="border-t border-line pt-5">
            <p className="eyebrow-dark">How it will appear</p>
            <div className="mt-3 rounded-xl border border-line bg-white p-5 shadow-card">
              <div className="flex items-center gap-3">
                <Stars rating={rating} />
                <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted tabular-nums">
                  {rating}/5
                </span>
              </div>
              <p className="mt-3 break-words font-display text-lg font-light leading-snug text-charcoal">
                {title.trim() || 'Your review title'}
              </p>
              <p className="mt-2 break-words text-sm leading-relaxed text-charcoal-700">
                {body.trim() || 'Your words will appear here as you write.'}
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <Button onClick={submitReview} loading={saving} className="w-full">
              <Send className="h-4 w-4" aria-hidden="true" /> Submit review
            </Button>
            <p className="text-center text-xs leading-relaxed text-muted">
              Reviews are published after a quick check by the studio.
            </p>
          </div>
        </div>
      </Modal>
    </motion.div>
  );
}
