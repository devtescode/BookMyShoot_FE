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
    <motion.div initial={reduceMotion ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.28 }} className="mx-auto max-w-4xl space-y-6">
      {completedBookings.length > 0 && (
        <div className="rounded-2xl border border-champagne-200 bg-champagne-50/50 p-5 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-medium text-charcoal">You have a completed shoot awaiting review</p>
              <p className="mt-1 text-[13px] text-muted">Share your experience — it helps the studio grow.</p>
            </div>
            <Button variant="secondary" size="sm" onClick={() => { setTargetBooking(completedBookings[0].id); setWriting(true); }} className="w-full sm:w-auto">
              <Star className="h-4 w-4" /> Write a review
            </Button>
          </div>
        </div>
      )}

      {isLoading ? (
        <TableSkeleton rows={3} />
      ) : (reviews ?? []).length === 0 ? (
        <EmptyState icon={<Star className="h-6 w-6" />} title="No reviews yet" description="After a completed shoot you can leave a review here." />
      ) : (
        <ul className="space-y-4">
          {(reviews ?? []).map((r) => (
            <li key={r.id} className="rounded-2xl border border-line bg-white p-5 shadow-card sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <Stars rating={r.rating} />
                  {r.title && <p className="mt-2 text-[13px] font-semibold text-charcoal">{r.title}</p>}
                </div>
                <span className={`rounded-full px-3 py-1 text-[11px] font-medium ${r.approved ? 'bg-success-light text-success-dark' : 'bg-amber-50 text-amber-700'}`}>
                  {r.approved ? 'Published' : 'Pending approval'}
                </span>
              </div>
              <p className="mt-3 text-[13px] leading-relaxed text-charcoal-700">{r.body}</p>
              <p className="mt-3 text-xs text-muted">{r.packages?.name ? `${r.packages.name} · ` : ''}{formatDateTime(r.created_at)}</p>
              {r.admin_reply && (
                <div className="mt-4 flex gap-3 rounded-xl bg-ivory-100 p-4 ring-1 ring-line">
                  <MessageSquareReply className="mt-0.5 h-4 w-4 shrink-0 text-champagne-700" />
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-charcoal-700">Studio reply</p>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-charcoal-700">{r.admin_reply}</p>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      <Modal open={writing} onClose={() => setWriting(false)} title="Write a review">
        <div className="space-y-5">
          <div>
            <p className="mb-2 text-sm font-medium text-charcoal-700">Your rating</p>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} onClick={() => setRating(n)} aria-label={`${n} star${n === 1 ? '' : 's'}`} className="rounded-md p-1 transition-transform hover:scale-105">
                  <Star className={`h-7 w-7 ${n <= rating ? 'fill-champagne-500 text-champagne-500' : 'text-ivory-300'}`} />
                </button>
              ))}
            </div>
          </div>
          <Input label="Title (optional)" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Sum up your experience" />
          <Textarea label="Your review" rows={4} value={body} onChange={(e) => setBody(e.target.value)} placeholder="What stood out about your shoot?" />
          {error && <p className="rounded-xl border border-error/20 bg-error-light px-4 py-3 text-sm text-error-dark" role="alert">{error}</p>}
          <Button onClick={submitReview} loading={saving} className="w-full">
            <Send className="h-4 w-4" /> Submit review
          </Button>
          <p className="text-center text-xs text-muted">Reviews are published after a quick check by the studio.</p>
        </div>
      </Modal>
    </motion.div>
  );
}
