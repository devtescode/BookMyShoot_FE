import { useState } from 'react';
import { Star } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { useCustomerReviews, useCustomerBookings } from '@/lib/dashboardQueries';
import { useAuthStore } from '@/stores/authStore';
import { apiClient } from '@/lib/api';
import { formatDate, formatDateTime } from '@/lib/format';
import { Stars } from '@/components/ui/Pagination';
import { TableSkeleton, EmptyState } from '@/components/ui/Feedback';
import { Button, Input, Textarea } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';

const PAGE_SIZE = 4;
const RATING_WORDS = ['', 'Poor', 'Fair', 'Good', 'Very good', 'Excellent'];

export function ReviewsPage() {
  const customer = useAuthStore((s) => s.customer);
  const queryClient = useQueryClient();
  const { data: reviews, isLoading, isError, refetch } = useCustomerReviews(customer?.id);
  const { data: bookings } = useCustomerBookings(customer?.id);
  const [page, setPage] = useState(1);
  const [target, setTarget] = useState<string | null>(null);
  const [rating, setRating] = useState(0);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const list = [...(reviews ?? [])].sort((a, b) => b.created_at.localeCompare(a.created_at));
  // Wait for reviews, so reviewed shoots are never offered again while loading.
  const waiting = reviews
    ? (bookings ?? []).filter((b) => b.booking_status === 'completed' && !reviews.some((r) => r.booking_id === b.id))
    : [];
  const booking = (bookings ?? []).find((b) => b.id === target);
  const average = list.length ? list.reduce((sum, r) => sum + r.rating, 0) / list.length : 0;
  const pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const visible = list.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  // Each shoot starts with a clean form.
  const write = (id: string) => {
    if (id !== target) {
      setRating(0);
      setTitle('');
      setBody('');
    }
    setError('');
    setNotice('');
    setTarget(id);
  };
  const [open, setOpen] = useState(false);

  const submit = async () => {
    if (!customer || !booking) return;
    if (!rating) return setError('Please choose a star rating.');
    if (!body.trim()) return setError('Please write a few words about your experience.');
    setSaving(true);
    setError('');
    try {
      await apiClient.post('/reviews', {
        package_id: booking.package_id ?? null,
        booking_id: booking.id,
        rating,
        title: title.trim() || null,
        body: body.trim(),
      });
      await queryClient.invalidateQueries({ queryKey: ['customer-reviews', customer.id] });
      setOpen(false);
      setTarget(null);
      setPage(1);
      setNotice('Thank you. Your review was sent to the studio for approval.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit your review.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6">
      <header className="flex flex-col gap-6 rounded-3xl border border-line bg-white p-6 shadow-card sm:flex-row sm:items-end sm:justify-between sm:p-10">
        <div>
          <h1 className="font-display text-4xl font-light text-espresso sm:text-5xl">Reviews</h1>
          <p className="mt-3 text-base text-muted">Tell the studio how your shoot felt.</p>
        </div>
        {list.length > 0 && (
          <div className="text-espresso">
            <p className="font-display text-5xl font-light tabular-nums text-terracotta">{average.toFixed(1)}</p>
            <p className="text-sm">
              Your average from {list.length} {list.length === 1 ? 'review' : 'reviews'}
            </p>
          </div>
        )}
      </header>

      {notice && <p role="status" className="rounded-2xl bg-success-light p-4 text-sm text-success-dark">{notice}</p>}

      {waiting.length > 0 && (
        <section className="rounded-3xl border border-blush-300 bg-blush p-5 sm:p-6">
          <h2 className="font-display text-2xl font-light text-charcoal">Waiting for your review</h2>
          <ul className="mt-4 space-y-2">
            {waiting.map((b) => (
              <li key={b.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-4">
                <div>
                  <p className="font-medium text-charcoal">{b.packages?.name ?? 'Photoshoot'}</p>
                  <p className="text-sm text-muted">{formatDate(b.booking_date)}</p>
                </div>
                <Button size="sm" onClick={() => { write(b.id); setOpen(true); }}>Write a review</Button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {isLoading ? (
        <TableSkeleton rows={3} />
      ) : isError ? (
        <EmptyState
          title="We couldn’t load your reviews"
          description="Please try again in a moment."
          action={<Button onClick={() => refetch()}>Try again</Button>}
        />
      ) : list.length === 0 ? (
        <EmptyState
          icon={<Star className="h-6 w-6" />}
          title="No reviews yet"
          description="After a completed shoot you can leave a review here."
        />
      ) : (
        <ul className="space-y-4">
          {visible.map((r) => (
            <li key={r.id} className="rounded-3xl bg-white p-6 shadow-card sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Stars rating={r.rating} />
                  <span className="text-sm text-muted">{r.rating} of 5</span>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${r.approved ? 'bg-success-light text-success-dark' : 'bg-blush-100 text-terracotta-700'}`}>
                  {r.approved ? 'Published' : 'Pending approval'}
                </span>
              </div>
              {r.title && <h2 className="mt-4 break-words font-display text-2xl font-light text-charcoal">{r.title}</h2>}
              <p className="mt-3 break-words text-base leading-7 text-charcoal-700">{r.body}</p>
              <p className="mt-4 text-sm text-muted">
                {r.packages?.name ? `${r.packages.name}, ` : ''}{formatDateTime(r.created_at)}
              </p>
              {r.admin_reply && (
                <div className="mt-5 rounded-2xl bg-blush-100 p-4">
                  <p className="text-sm font-semibold text-charcoal">Studio reply</p>
                  <p className="mt-1 break-words text-sm leading-6 text-charcoal-700">{r.admin_reply}</p>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {pages > 1 && (
        <nav aria-label="Review pages" className="flex items-center justify-between gap-3">
          <Button variant="ghost" size="sm" disabled={current === 1} onClick={() => setPage(current - 1)}>Previous</Button>
          <p className="text-sm text-muted" aria-live="polite">Page {current} of {pages}</p>
          <Button variant="ghost" size="sm" disabled={current === pages} onClick={() => setPage(current + 1)}>Next</Button>
        </nav>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Write a review" maxWidth="max-w-xl">
        <div className="space-y-6">
          <fieldset className="rounded-3xl bg-blush-100 p-5 text-center">
            <legend className="sr-only">Your rating</legend>
            <p className="font-display text-xl text-charcoal">How was your {booking?.packages?.name ?? 'shoot'}?</p>
            <div className="mt-3 flex justify-center gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <label key={n} className="flex h-12 w-12 cursor-pointer items-center justify-center rounded-full focus-within:outline focus-within:outline-2 focus-within:outline-terracotta">
                  <input type="radio" name="rating" className="sr-only" checked={rating === n} onChange={() => setRating(n)} aria-label={`${n} of 5, ${RATING_WORDS[n]}`} />
                  <Star className={`h-8 w-8 ${n <= rating ? 'fill-terracotta text-terracotta' : 'text-terracotta/35'}`} strokeWidth={1.25} aria-hidden="true" />
                </label>
              ))}
            </div>
            <p aria-live="polite" className="mt-2 text-sm text-muted">{RATING_WORDS[rating] || 'Tap a star'}</p>
          </fieldset>

          <Input label="Title (optional)" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Sum up your experience" />
          <Textarea label="Your review" rows={5} value={body} onChange={(e) => setBody(e.target.value)} placeholder="What stood out about your shoot?" />

          {error && <p role="alert" className="rounded-2xl bg-error-light p-4 text-sm text-error-dark">{error}</p>}

          <div className="space-y-3">
            <Button onClick={submit} loading={saving} className="w-full">Submit review</Button>
            <p className="text-center text-xs text-muted">The studio checks reviews before publishing them.</p>
          </div>
        </div>
      </Modal>
    </div>
  );
}