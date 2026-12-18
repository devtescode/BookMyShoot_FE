import { useState } from 'react';
import { Star, Reply, Trash2, Check } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { useAllReviewsForAdmin } from '@/lib/dashboardQueries';
import { adminApiClient as apiClient } from '@/lib/api';
import { formatDateTime } from '@/lib/format';
import type { Review } from '@/lib/types';
import { Stars } from '@/components/ui/Pagination';
import { TableSkeleton, EmptyState } from '@/components/ui/Feedback';
import { Button, Textarea } from '@/components/ui/Button';
import { Modal, ConfirmDialog } from '@/components/ui/Modal';

export function AdminReviewsPage() {
  const { data: reviews, isLoading } = useAllReviewsForAdmin();
  const queryClient = useQueryClient();
  const [replyTarget, setReplyTarget] = useState<Review | null>(null);
  const [replyText, setReplyText] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Review | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const saveReply = async () => {
    if (!replyTarget) return;
    setSaving(true);
    setError('');
    try {
      await apiClient.patch(`/admin/reviews/${replyTarget.id}`, { admin_reply: replyText.trim() || null });
      setReplyTarget(null);
      setReplyText('');
      queryClient.invalidateQueries({ queryKey: ['admin-reviews'] });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the reply. Try again.');
    } finally {
      setSaving(false);
    }
  };

  const approve = async (r: Review) => {
    await apiClient.patch(`/admin/reviews/${r.id}`, { approved: !r.approved });
    queryClient.invalidateQueries({ queryKey: ['admin-reviews'] });
  };

  const deleteReview = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await apiClient.del(`/admin/reviews/${deleteTarget.id}`);
      setDeleteTarget(null);
      queryClient.invalidateQueries({ queryKey: ['admin-reviews'] });
    } finally {
      setSaving(false);
    }
  };

  const avgRating = (reviews ?? []).length > 0
    ? ((reviews ?? []).reduce((s, r) => s + r.rating, 0) / (reviews ?? []).length).toFixed(1)
    : '—';

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="font-display text-3xl font-semibold text-charcoal">Reviews</h1>
        <p className="mt-1 text-sm text-muted">Average rating {avgRating} · {(reviews ?? []).length} total</p>
      </div>

      {isLoading ? <TableSkeleton rows={4} /> : (reviews ?? []).length === 0 ? (
        <EmptyState icon={<Star className="h-6 w-6" />} title="No reviews yet" description="Customer reviews will appear here for moderation." />
      ) : (
        <ul className="space-y-4">
          {(reviews ?? []).map((r) => (
            <li key={r.id} className="rounded-2xl border border-line bg-white p-6 shadow-card">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <Stars rating={r.rating} />
                  <p className="mt-2 text-sm font-semibold text-charcoal">
                    {r.customers ? `${r.customers.first_name} ${r.customers.last_name}` : 'Customer'}
                    {r.packages?.name && <span className="ml-2 font-normal text-muted">· {r.packages.name}</span>}
                  </p>
                  <p className="text-xs text-muted">{formatDateTime(r.created_at)}</p>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-medium ${r.approved ? 'bg-success-light text-success-dark' : 'bg-amber-50 text-amber-700'}`}>
                  {r.approved ? 'Published' : 'Pending approval'}
                </span>
              </div>
              {r.title && <p className="mt-3 font-medium text-charcoal">{r.title}</p>}
              <p className="mt-1 text-sm leading-relaxed text-charcoal-700">{r.body}</p>
              {r.admin_reply && (
                <div className="mt-4 rounded-xl bg-ivory-200/70 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide2 text-charcoal">Studio reply</p>
                  <p className="mt-1 text-sm text-charcoal-700">{r.admin_reply}</p>
                </div>
              )}
              <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
                <Button size="sm" variant="ghost" onClick={() => { setReplyTarget(r); setReplyText(r.admin_reply ?? ''); }}>
                  <Reply className="h-4 w-4" /> {r.admin_reply ? 'Edit reply' : 'Reply'}
                </Button>
                <Button size="sm" variant="secondary" onClick={() => approve(r)}>
                  <Check className="h-4 w-4" /> {r.approved ? 'Unpublish' : 'Approve'}
                </Button>
                <Button size="sm" variant="danger" onClick={() => setDeleteTarget(r)}>
                  <Trash2 className="h-4 w-4" /> Remove
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Modal open={Boolean(replyTarget)} onClose={() => setReplyTarget(null)} title="Reply to review">
        <div className="space-y-5">
          {replyTarget && <p className="rounded-xl bg-ivory-200/70 p-4 text-sm italic text-charcoal-700">"{replyTarget.body}"</p>}
          <Textarea label="Your reply (shown publicly)" rows={4} value={replyText} onChange={(e) => setReplyText(e.target.value)} placeholder="Thank you for your kind words…" />
          {error && <p className="rounded-xl bg-error-light px-4 py-3 text-sm text-error-dark">{error}</p>}
          <Button onClick={saveReply} loading={saving} className="w-full">Save reply</Button>
        </div>
      </Modal>

      <ConfirmDialog open={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)} onConfirm={deleteReview} title="Remove this review?" message="The review will be permanently deleted and cannot be recovered." confirmLabel="Remove" destructive loading={saving} />
    </div>
  );
}
