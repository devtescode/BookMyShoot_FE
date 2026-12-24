import { useEffect, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  CalendarDays,
  Clock3,
  Image as ImageIcon,
  MapPin,
  MessageSquareText,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  MessageCircle,
  Wallet,
} from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';

import { Button, ButtonLink, Input, Textarea } from '@/components/ui/Button';
import { EmptyState, Notice, TableSkeleton } from '@/components/ui/Feedback';
import { ConfirmDialog, Modal } from '@/components/ui/Modal';
import { useAuthStore } from '@/stores/authStore';
import { api, apiClient } from '@/lib/api';
import { SpecialRequestChat } from '@/components/dashboard/SpecialRequestChat';
import { useMySpecialRequests, useCustomerSpecialRequestMessages, useCustomerMessageUnreadSummary } from '@/lib/dashboardQueries';
import { formatDateTime, formatPrice } from '@/lib/format';
import type { SpecialRequest, SpecialRequestStatus } from '@/lib/types';

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const SHOOT_TYPES = [
  'Portrait session',
  'Couple / engagement',
  'Family',
  'Birthday / celebration',
  'Maternity',
  'Brand / content',
  'Event coverage',
  'Other (describe below)',
];

const FILTERS: Array<{ value: 'all' | SpecialRequestStatus; label: string }> = [
  { value: 'all', label: 'All requests' },
  { value: 'pending', label: 'Pending' },
  { value: 'quoted', label: 'Quoted' },
  { value: 'accepted', label: 'Accepted' },
  { value: 'completed', label: 'Completed' },
  { value: 'declined', label: 'Declined' },
  { value: 'closed', label: 'Closed' },
];

const STATUS_META: Record<SpecialRequestStatus, { label: string; classes: string; dot: string }> = {
  pending: { label: 'Pending review', classes: 'bg-amber-50 text-amber-700 ring-amber-200', dot: 'bg-amber-500' },
  quoted: { label: 'Quote ready', classes: 'bg-blue-50 text-blue-700 ring-blue-200', dot: 'bg-blue-500' },
  accepted: { label: 'Accepted', classes: 'bg-success-light text-success-dark ring-green-200', dot: 'bg-green-500' },
  declined: { label: 'Declined', classes: 'bg-error-light text-error-dark ring-red-200', dot: 'bg-red-500' },
  closed: { label: 'Withdrawn', classes: 'bg-ivory-200 text-charcoal-700 ring-line', dot: 'bg-charcoal-400' },
  completed: { label: 'Completed', classes: 'bg-champagne-100 text-champagne-800 ring-champagne-200', dot: 'bg-champagne-600' },
};

interface EditForm {
  shoot_type: string;
  custom_type: string;
  preferred_date: string;
  preferred_time: string;
  location: string;
  description: string;
  budget_note: string;
  image: File | null;
}

function toEditForm(request: SpecialRequest): EditForm {
  const known = SHOOT_TYPES.includes(request.shoot_type);
  return {
    shoot_type: known ? request.shoot_type : 'Other (describe below)',
    custom_type: known ? '' : request.shoot_type,
    preferred_date: request.preferred_date ?? '',
    preferred_time: request.preferred_time ?? '',
    location: request.location ?? '',
    description: request.description,
    budget_note: request.budget_note ?? '',
    image: null,
  };
}

export function MySpecialRequestsPage() {
  const customer = useAuthStore((s) => s.customer);
  const queryClient = useQueryClient();
  const reduceMotion = useReducedMotion();
  const { data, isLoading, isError } = useMySpecialRequests(customer?.id);

  const [filter, setFilter] = useState<'all' | SpecialRequestStatus>('all');
  const [editing, setEditing] = useState<SpecialRequest | null>(null);
  const [editForm, setEditForm] = useState<EditForm | null>(null);
  const [revokeTarget, setRevokeTarget] = useState<SpecialRequest | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [chatRequest, setChatRequest] = useState<SpecialRequest | null>(null);
  const { data: unreadSummary } = useCustomerMessageUnreadSummary(customer?.id);
  const chatQuery = useCustomerSpecialRequestMessages(chatRequest?.id, Boolean(chatRequest?.id));

  const requests = useMemo(() => {
    const list = [...(data ?? [])].sort((a, b) => b.created_at.localeCompare(a.created_at));
    return filter === 'all' ? list : list.filter((item) => item.status === filter);
  }, [data, filter]);

  const counts = useMemo(() => {
    const all = data ?? [];
    return {
      all: all.length,
      pending: all.filter((item) => item.status === 'pending').length,
      quoted: all.filter((item) => item.status === 'quoted').length,
      accepted: all.filter((item) => item.status === 'accepted').length,
      completed: all.filter((item) => item.status === 'completed').length,
    };
  }, [data]);

  // Deep link: /dashboard/special-requests?request=<id>
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('request');
    const list = data ?? [];
    if (!id || !list.length) return;
    const found = list.find((r) => r.id === id);
    if (found) setChatRequest(found);
  }, [data]);

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['my-special-requests', customer?.id] });
    queryClient.invalidateQueries({ queryKey: ['customer-notifications', customer?.id] });
  };

  const openEdit = (request: SpecialRequest) => {
    setError('');
    setNotice('');
    setEditing(request);
    setEditForm(toEditForm(request));
  };

  const handleEdit = async () => {
    if (!editing || !editForm) return;
    const shootType = editForm.shoot_type === 'Other (describe below)' ? editForm.custom_type.trim() : editForm.shoot_type;
    if (!shootType) {
      setError('Please enter a shoot type.');
      return;
    }
    if (editForm.description.trim().length < 10) {
      setError('Please describe your shoot in at least 10 characters.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('shoot_type', shootType);
      fd.append('preferred_date', editForm.preferred_date);
      fd.append('preferred_time', editForm.preferred_time);
      fd.append('location', editForm.location.trim());
      fd.append('description', editForm.description.trim());
      fd.append('budget_note', editForm.budget_note.trim());
      if (editForm.image) fd.append('image', editForm.image);
      await api<SpecialRequest>(`/special-requests/${editing.id}`, { method: 'PATCH', body: fd });
      setEditing(null);
      setEditForm(null);
      setNotice('Your special request has been updated.');
      refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update this request.');
    } finally {
      setSaving(false);
    }
  };

  const handleRevoke = async () => {
    if (!revokeTarget) return;
    setSaving(true);
    setError('');
    try {
      await apiClient.del<{ success: boolean }>(`/special-requests/${revokeTarget.id}`);
      setRevokeTarget(null);
      setNotice('Your special request has been withdrawn.');
      refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not withdraw this request.');
    } finally {
      setSaving(false);
    }
  };

  const canManage = (item: SpecialRequest) => item.status === 'pending' || item.status === 'quoted';

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: EASE }}
      className="mx-auto w-full max-w-7xl overflow-x-hidden"
    >
      {/* Warm ivory editorial canvas */}
      <div className="overflow-hidden rounded-[30px] border border-line bg-ivory shadow-card">
        {/* Editorial header */}
        <header className="relative overflow-hidden px-6 pb-8 pt-9 sm:px-10 sm:pb-9 sm:pt-11">
          <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-champagne-200/40 blur-3xl" aria-hidden="true" />
          <div className="relative flex flex-col gap-7 lg:flex-row lg:items-end lg:justify-between">
            <div className="min-w-0 max-w-2xl">
              <p className="eyebrow-dark">Special requests</p>
              <h1 className="mt-4 font-display text-[2.5rem] font-light leading-[0.95] tracking-editorial text-charcoal sm:text-5xl lg:text-6xl">
                Every custom idea, <span className="font-light italic text-champagne-600">in one place</span>.
              </h1>
              <p className="mt-4 text-sm leading-7 text-muted">
                Track the studio’s response, review your quote, and update or withdraw a request before it is finalised.
              </p>
            </div>
            <div className="flex shrink-0 flex-col gap-3 sm:flex-row lg:items-end">
              <div className="border border-line bg-white/70 px-5 py-4">
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">Awaiting review</p>
                <p className="mt-1 font-display text-3xl font-light leading-none text-charcoal">{counts.pending}</p>
              </div>
              <div className="border border-champagne-200/70 bg-champagne-50/70 px-5 py-4">
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-champagne-800">Quotes ready</p>
                <p className="mt-1 font-display text-3xl font-light leading-none text-champagne-700">{counts.quoted}</p>
              </div>
              <ButtonLink to="/dashboard/special-request" size="sm" className="self-start sm:self-auto">
                <Plus className="h-4 w-4" aria-hidden="true" /> New request
              </ButtonLink>
            </div>
          </div>
        </header>

        {/* Hairline filter tabs */}
        <div className="border-y border-line px-6 sm:px-10">
          <nav aria-label="Filter special requests by status" className="flex flex-wrap items-stretch gap-x-5 sm:gap-x-7">
            {FILTERS.map((item) => {
              const active = filter === item.value;
              const count = item.value === 'all' ? counts.all : (counts as Record<string, number>)[item.value];
              return (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setFilter(item.value)}
                  aria-pressed={active}
                  className={`-mb-px flex min-h-11 items-center gap-2 border-b-2 text-[11px] font-semibold uppercase tracking-[0.16em] transition-colors duration-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-champagne-400 ${
                    active ? 'border-champagne-400 text-charcoal' : 'border-transparent text-muted hover:text-charcoal'
                  }`}
                >
                  {item.label}
                  {typeof count === 'number' && count > 0 ? (
                    <span className={`inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${active ? 'bg-champagne-100 text-champagne-700' : 'bg-ivory-200 text-charcoal-600'}`}>
                      {count}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Content */}
        <div className="space-y-6 px-6 py-7 sm:px-10 sm:py-9">
          {notice && <Notice tone="success" title="Done" message={notice} onDismiss={() => setNotice('')} />}
          {error && !editing && <Notice tone="error" title="Something went wrong" message={error} onDismiss={() => setError('')} />}

          {isLoading ? (
            <TableSkeleton rows={4} />
          ) : isError ? (
            <EmptyState
              title="We couldn’t load your requests"
              description="Please try again in a moment."
              action={<Button onClick={() => refresh()}>Try again</Button>}
            />
          ) : requests.length === 0 ? (
            <EmptyState
              icon={<Sparkles className="h-6 w-6" />}
              title={filter === 'all' ? 'No special requests yet' : `No ${filter} requests`}
              description="Have something unique in mind? Send the studio your idea and receive a personalised quote."
              action={<ButtonLink to="/dashboard/special-request"><Plus className="h-4 w-4" /> Create a special request</ButtonLink>}
            />
          ) : (
            <div className="space-y-5">
              {requests.map((item, index) => {
                const status = STATUS_META[item.status];
                const editable = canManage(item);
                const unread = unreadSummary?.byRequest?.[item.id] ?? 0;
                return (
                  <motion.article
                    key={item.id}
                    initial={reduceMotion ? false : { opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: reduceMotion ? 0 : 0.55, ease: EASE, delay: reduceMotion ? 0 : Math.min(index * 0.05, 0.25) }}
                    className="group overflow-hidden rounded-2xl border border-line bg-white shadow-card transition-shadow duration-500 hover:shadow-card-hover"
                  >
                    {/* Image-led editorial row */}
                    <div className="grid md:grid-cols-[14rem_minmax(0,1fr)]">
                      <div className="relative aspect-[16/10] overflow-hidden bg-ivory-100 md:aspect-auto md:min-h-[15rem]">
                        {item.reference_image_url ? (
                          <img
                            src={item.reference_image_url}
                            alt={`Reference for ${item.shoot_type}`}
                            loading="lazy"
                            className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                          />
                        ) : (
                          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-gradient-to-br from-ivory-200 to-ivory-300/70">
                            <ImageIcon className="h-6 w-6 text-champagne-600" strokeWidth={1.25} aria-hidden="true" />
                            <span className="text-[10px] font-semibold uppercase tracking-wide4 text-muted">Reference</span>
                          </div>
                        )}
                        {/* Status ribbon over the image */}
                        <span className={`absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold ring-1 backdrop-blur-sm ${status.classes}`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${status.dot}`} aria-hidden="true" />
                          {status.label}
                        </span>
                      </div>

                      <div className="flex min-w-0 flex-col p-5 sm:p-7">
                        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
                          <div className="min-w-0">
                            <p className="flex flex-wrap items-center gap-3 text-[10px] font-semibold uppercase tracking-wide4 text-muted">
                              <span className="text-champagne-600">{String(index + 1).padStart(2, '0')}</span>
                              <span aria-hidden="true" className="h-px w-6 bg-champagne-400/60" />
                              <span>Custom shoot · Sent {formatDateTime(item.created_at)}</span>
                            </p>
                            <h2 className="mt-3 break-words font-display text-2xl font-light leading-tight tracking-editorial text-charcoal sm:text-[1.75rem]">
                              {item.shoot_type}
                            </h2>
                          </div>
                          {/* Quoted price prominence */}
                          <div className="shrink-0 text-right">
                            {item.quoted_price_pence !== null ? (
                              <>
                                <p className="flex items-center justify-end gap-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-champagne-700">
                                  <Wallet className="h-3.5 w-3.5" aria-hidden="true" /> Studio quote
                                </p>
                                <p className="mt-1.5 font-display text-3xl font-light leading-none text-charcoal">
                                  {formatPrice(item.quoted_price_pence, item.currency)}
                                </p>
                              </>
                            ) : (
                              <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted">Awaiting quote</p>
                            )}
                          </div>
                        </div>

                        <p className="mt-4 break-words text-sm leading-relaxed text-charcoal-700">{item.description}</p>

                        {/* Meta hairline row */}
                        <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-line pt-4 text-xs text-charcoal-700">
                          <span className="inline-flex items-center gap-1.5">
                            <CalendarDays className="h-3.5 w-3.5 shrink-0 text-champagne-600" aria-hidden="true" />
                            {item.preferred_date ? formatDateTime(`${item.preferred_date}T00:00:00`) : 'Flexible date'}
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <Clock3 className="h-3.5 w-3.5 shrink-0 text-champagne-600" aria-hidden="true" />
                            {item.preferred_time ? item.preferred_time : 'Flexible time'}
                          </span>
                          <span className="inline-flex min-w-0 items-start gap-1.5">
                            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-champagne-600" aria-hidden="true" />
                            <span className="min-w-0 break-words">{item.location || 'Location to be arranged'}</span>
                          </span>
                        </div>

                        {item.quoted_price_pence !== null && item.admin_note && (
                          <p className="mt-4 flex items-start gap-2 break-words border-l border-champagne-400/70 pl-4 font-display text-[15px] italic leading-relaxed text-charcoal-700">
                            <MessageSquareText className="mt-1 h-4 w-4 shrink-0 text-champagne-600" aria-hidden="true" />
                            <span>{item.admin_note}</span>
                          </p>
                        )}

                        {!editable && item.status === 'declined' && (
                          <p className="mt-4 text-xs leading-relaxed text-muted">
                            This request was declined. Create a new request if you’d like the studio to reconsider a revised idea.
                          </p>
                        )}
                        {item.status === 'accepted' && (
                          <div className="mt-4 rounded-xl border border-success/20 bg-success-light/50 px-4 py-3">
                            <p className="text-sm font-medium text-success-dark">Accepted by the studio</p>
                            <p className="mt-1 text-xs leading-relaxed text-success-dark/80">
                              {item.accepted_at ? `Accepted on ${formatDateTime(item.accepted_at)}.` : 'Your request was accepted.'} Contact the studio if you need to change any details.
                            </p>
                          </div>
                        )}
                        {item.status === 'completed' && (
                          <div className="mt-4 rounded-xl border border-champagne-200 bg-champagne-50/70 px-4 py-3">
                            <p className="text-sm font-medium text-champagne-900">Completed</p>
                            <p className="mt-1 text-xs leading-relaxed text-champagne-800/80">
                              {item.completed_at ? `Marked completed on ${formatDateTime(item.completed_at)}.` : 'This request has been completed.'}
                            </p>
                          </div>
                        )}

                        {/* Actions — clear conversation entry */}
                        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5 sm:mt-6">
                          <Button variant="secondary" size="sm" onClick={() => setChatRequest(item)} ariaLabel={unread > 0 ? `Message studio, ${unread} unread` : 'Message studio'}>
                            <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" /> Message studio
                            {unread > 0 && (
                              <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-champagne-400 px-1.5 py-0.5 text-[10px] font-semibold leading-none text-ink" aria-hidden="true">
                                {unread}
                              </span>
                            )}
                          </Button>
                          <div className="flex flex-wrap gap-2">
                            <ButtonLink to="/dashboard/special-request" variant="ghost" size="sm">
                              Send another <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </ButtonLink>
                            {editable && (
                              <>
                                <Button variant="ghost" size="sm" onClick={() => openEdit(item)}>
                                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" /> Edit
                                </Button>
                                <Button variant="danger" size="sm" onClick={() => { setError(''); setRevokeTarget(item); }}>
                                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" /> Withdraw
                                </Button>
                              </>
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
        </div>
      </div>

      <Modal open={Boolean(editing && editForm)} onClose={() => { setEditing(null); setEditForm(null); setError(''); }} title="Edit special request" maxWidth="max-w-2xl">
        {editForm && (
          <div className="space-y-5">
            <div>
              <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.16em] text-charcoal-700">Shoot type</label>
              <select
                value={editForm.shoot_type}
                onChange={(e) => setEditForm({ ...editForm, shoot_type: e.target.value })}
                aria-label="Shoot type"
                className="min-h-11 w-full rounded-xl border border-line bg-white px-4 py-3 text-sm text-charcoal focus:border-champagne-400 focus:outline-none focus:ring-2 focus:ring-champagne-200"
              >
                {SHOOT_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
              </select>
              {editForm.shoot_type === 'Other (describe below)' && (
                <div className="mt-3">
                  <Input label="Custom shoot type" value={editForm.custom_type} onChange={(e) => setEditForm({ ...editForm, custom_type: e.target.value })} placeholder="e.g. Surprise proposal" />
                </div>
              )}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Preferred date" type="date" value={editForm.preferred_date} onChange={(e) => setEditForm({ ...editForm, preferred_date: e.target.value })} />
              <Input label="Preferred time" type="time" value={editForm.preferred_time} onChange={(e) => setEditForm({ ...editForm, preferred_time: e.target.value })} />
            </div>
            <Input label="Location" value={editForm.location} onChange={(e) => setEditForm({ ...editForm, location: e.target.value })} placeholder="Studio, home, or outdoor location" />
            <Textarea label="Describe your shoot" rows={5} value={editForm.description} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} />
            <Input label="Budget note" value={editForm.budget_note} onChange={(e) => setEditForm({ ...editForm, budget_note: e.target.value })} placeholder="Optional budget guidance" />
            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.14em] text-charcoal/70">Reference image</label>
              {editing?.reference_image_url && !editForm.image && (
                <div className="mb-3 flex items-center gap-3 rounded-xl border border-line bg-ivory-50 p-3">
                  <img src={editing.reference_image_url} alt="Current reference" className="h-12 w-12 rounded-lg object-cover" />
                  <p className="text-xs text-muted">A new image will replace the current one.</p>
                </div>
              )}
              <label className="flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-ivory-300 bg-ivory-100/60 px-4 py-5 text-sm font-medium text-charcoal transition-colors hover:border-champagne-400 hover:bg-champagne-50">
                <ImageIcon className="h-4 w-4 text-champagne-700" aria-hidden="true" />
                {editForm.image ? editForm.image.name : 'Choose a new reference image (optional)'}
                <input type="file" accept="image/*" className="hidden" onChange={(e) => setEditForm({ ...editForm, image: e.target.files?.[0] ?? null })} />
              </label>
            </div>
            {error && <Notice tone="error" title="Couldn’t update request" message={error} />}
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <Button variant="ghost" onClick={() => { setEditing(null); setEditForm(null); setError(''); }}>Cancel</Button>
              <Button onClick={handleEdit} loading={saving}>Save changes</Button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(revokeTarget)}
        onClose={() => setRevokeTarget(null)}
        onConfirm={handleRevoke}
        title="Withdraw this special request?"
        message={`"${revokeTarget?.shoot_type ?? ''}" will be removed and the studio will no longer review it. This cannot be undone.`}
        confirmLabel="Withdraw request"
        destructive
        loading={saving}
      />

      <Modal
        open={Boolean(chatRequest)}
        onClose={() => setChatRequest(null)}
        title={chatRequest ? `Messages · ${chatRequest.shoot_type}` : 'Messages'}
        maxWidth="max-w-3xl"
      >
        {chatRequest && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-ivory-100 px-3 py-1 ring-1 ring-line">
                <span className="h-1.5 w-1.5 rounded-full bg-green-500" aria-hidden="true" />
                Conversation with BookMyShoot Studio
              </span>
              <span>Request: <span className="font-medium text-charcoal">{chatRequest.shoot_type}</span></span>
            </div>
            <SpecialRequestChat
              requestId={chatRequest.id}
              viewerRole="customer"
              viewerName={customer?.first_name ? `${customer.first_name} ${customer.last_name ?? ''}`.trim() : 'You'}
              otherName="BookMyShoot Studio"
              otherAvatarUrl={null}
              messages={chatQuery.data}
              isLoading={chatQuery.isLoading}
              isError={chatQuery.isError}
              onRetry={() => { void chatQuery.refetch(); }}
              onSend={async (message) => apiClient.post(`/special-requests/${chatRequest.id}/messages`, { message })}
              onMarkRead={async () => { await apiClient.post(`/special-requests/${chatRequest.id}/messages/read`, {}); }}
              queryKey={['special-request-messages', chatRequest.id]}
              unreadSummaryKey={['special-request-unread-summary', customer?.id]}
            />
          </div>
        )}
      </Modal>
    </motion.div>
  );
}
