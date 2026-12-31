import { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { CreditCard, Image as ImageIcon, MessageCircle, Plus } from 'lucide-react';
import { Button, ButtonLink, Input, Textarea } from '@/components/ui/Button';
import { EmptyState, Notice, TableSkeleton } from '@/components/ui/Feedback';
import { ConfirmDialog, Modal } from '@/components/ui/Modal';
import { SpecialRequestChat } from '@/components/dashboard/SpecialRequestChat';
import { useAuthStore } from '@/stores/authStore';
import { api, apiClient } from '@/lib/api';
import { useMySpecialRequests, useCustomerSpecialRequestMessages, useCustomerMessageUnreadSummary } from '@/lib/dashboardQueries';
import { formatDate, formatPrice } from '@/lib/format';
import { getBankInstructions, startSpecialRequestCheckout, verifyBookingPayment } from '@/lib/payments';
import type { SpecialRequest, SpecialRequestStatus } from '@/lib/types';

const PAGE_SIZE = 4;
const OTHER = 'Other (describe below)';
const SHOOT_TYPES = ['Portrait session', 'Couple / engagement', 'Family', 'Birthday / celebration', 'Maternity', 'Brand / content', 'Event coverage', OTHER];
const STATUS: Record<SpecialRequestStatus, { label: string; classes: string }> = {
  pending: { label: 'Request Submitted · Awaiting Admin Review', classes: 'bg-blush text-espresso' },
  under_review: { label: 'Under Admin Review', classes: 'bg-blush-100 text-terracotta-700 ring-1 ring-terracotta/20' },
  quoted: { label: 'Quote ready', classes: 'bg-blush-100 text-terracotta-700 ring-1 ring-terracotta/20' },
  awaiting_payment: { label: 'Request Accepted · Awaiting Payment', classes: 'bg-success-light text-success-dark ring-1 ring-success/30' },
  accepted: { label: 'Request Accepted · Awaiting Payment', classes: 'bg-success-light text-success-dark ring-1 ring-success/30' },
  paid: { label: 'Payment Successful', classes: 'bg-success-light text-success-dark ring-1 ring-success/30' },
  confirmed: { label: 'Confirmed', classes: 'bg-success-light text-success-dark' },
  in_progress: { label: 'In progress', classes: 'bg-blush-100 text-charcoal' },
  completed: { label: 'Completed', classes: 'bg-blush-300 text-espresso' },
  declined: { label: 'Request Declined', classes: 'bg-error-light text-error-dark' },
  rejected: { label: 'Request Declined', classes: 'bg-error-light text-error-dark' },
  closed: { label: 'Withdrawn', classes: 'bg-blush-100 text-charcoal-700' },
  cancelled: { label: 'Cancelled', classes: 'bg-blush-100 text-charcoal-700' },
};
const STEPS: SpecialRequestStatus[] = ['pending', 'under_review', 'awaiting_payment', 'paid', 'completed'];
const STEP_LABELS = ['Sent', 'Review', 'Accepted', 'Paid', 'Completed'];
const control = 'min-h-11 rounded-full border border-line bg-white px-4 text-sm text-espresso transition-colors hover:border-terracotta/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-terracotta';

const toForm = (r: SpecialRequest) => {
  const known = SHOOT_TYPES.includes(r.shoot_type);
  return {
    shoot_type: known ? r.shoot_type : OTHER,
    custom_type: known ? '' : r.shoot_type,
    preferred_date: r.preferred_date ?? '',
    preferred_time: r.preferred_time ?? '',
    location: r.location ?? '',
    description: r.description,
    image: null as File | null,
  };
};

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
function localToday() {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function MySpecialRequestsPage() {
  const customer = useAuthStore((s) => s.customer);
  const queryClient = useQueryClient();
  const { data, isLoading, isError } = useMySpecialRequests(customer?.id);
  const { data: unread } = useCustomerMessageUnreadSummary(customer?.id);

  const [filter, setFilter] = useState<'all' | SpecialRequestStatus>('all');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<SpecialRequest | null>(null);
  const [form, setForm] = useState<ReturnType<typeof toForm> | null>(null);
  const [revokeTarget, setRevokeTarget] = useState<SpecialRequest | null>(null);
  const [chat, setChat] = useState<SpecialRequest | null>(null);
  const [saving, setSaving] = useState(false);
  const [payingId, setPayingId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const linkHandled = useRef(false);
  const paymentReturnHandled = useRef(false);
  const chatQuery = useCustomerSpecialRequestMessages(chat?.id, Boolean(chat?.id));

  // Deep link ?request=<id>. Handled once, so a refetch cannot reopen a closed chat.
  useEffect(() => {
    if (linkHandled.current || !data) return;
    linkHandled.current = true;
    const id = new URLSearchParams(window.location.search).get('request');
    const found = data.find((r) => r.id === id);
    if (found) {
      setChat(found);
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, [data]);

  // Handle return from Stripe Checkout and refresh without a full site reload.
  useEffect(() => {
    if (paymentReturnHandled.current) return;
    const params = new URLSearchParams(window.location.search);
    const paymentState = params.get('payment');
    const sessionId = params.get('session_id');
    if (!paymentState) return;
    paymentReturnHandled.current = true;
    const cleanUrl = () => {
      const url = new URL(window.location.href);
      ['payment', 'session_id', 'request_id', 'booking_id'].forEach((k) => url.searchParams.delete(k));
      window.history.replaceState({}, '', url.toString());
    };
    const run = async () => {
      if (paymentState === 'cancelled') {
        setNotice('Payment was cancelled. Your request is still awaiting payment.');
        cleanUrl();
        return;
      }
      if (paymentState === 'success' && sessionId) {
        try {
          const result = await verifyBookingPayment(sessionId);
          if (result.paid) setNotice('Payment successful. Your special request has been confirmed.');
          else if (result.bank_transfer_pending) setNotice('Bank transfer details created. Your request will update automatically once Stripe confirms the transfer.');
          else setNotice('Payment is being processed. This page will update automatically.');
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Could not verify payment.');
        } finally {
          refresh();
          cleanUrl();
        }
      } else cleanUrl();
    };
    void run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Local preview of a newly picked picture, released when it changes.
  const [preview, setPreview] = useState('');
  const picked = form?.image;
  useEffect(() => {
    if (!picked) return setPreview('');
    const url = URL.createObjectURL(picked);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [picked]);

  const pickImage = (file?: File) => {
    if (!file || !form) return;
    if (!file.type.startsWith('image/')) return setError('Please use an image file.');
    setError('');
    setForm({ ...form, image: file });
  };
  const shownImage = preview || editing?.reference_image_url;

  const all = data ?? [];
  const count = (s: SpecialRequestStatus) => all.filter((r) => r.status === s).length;
  // Quotes waiting on the customer come first, then newest.
  const list = all
    .filter((r) => filter === 'all' || r.status === filter)
    .sort((a, b) => Number(b.status === 'quoted') - Number(a.status === 'quoted') || b.created_at.localeCompare(a.created_at));
  const pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const visible = list.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['my-special-requests', customer?.id] });
    queryClient.invalidateQueries({ queryKey: ['customer-notifications', customer?.id] });
    queryClient.invalidateQueries({ queryKey: ['customer-payments', customer?.id] });
  };
  const goTo = (n: number) => {
    setPage(n);
    window.scrollTo({ top: 0 });
  };
  const closeEdit = () => {
    setEditing(null);
    setForm(null);
    setError('');
  };

  const save = async () => {
    if (!editing || !form) return;
    const shootType = form.shoot_type === OTHER ? form.custom_type.trim() : form.shoot_type;
    if (!shootType) return setError('Please enter a shoot type.');
    if (form.description.trim().length < 10) return setError('Please describe your shoot in at least 10 characters.');
    if (!form.location.trim()) return setError('Preferred location is required.');
    if (!form.preferred_date || !DATE_RE.test(form.preferred_date) || form.preferred_date < localToday()) return setError('Enter a preferred date that is not in the past.');
    if (!form.preferred_time || !TIME_RE.test(form.preferred_time)) return setError('Enter a valid preferred time.');
    if (form.image && !form.image.type.startsWith('image/')) return setError('Please use an image file.');
    if (form.image && form.image.size > 10 * 1024 * 1024) return setError('Please choose an image under 10MB.');
    setSaving(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('shoot_type', shootType);
      fd.append('preferred_date', form.preferred_date);
      fd.append('preferred_time', form.preferred_time);
      fd.append('location', form.location.trim());
      fd.append('description', form.description.trim());
      if (form.image) fd.append('image', form.image);
      await api<SpecialRequest>(`/special-requests/${editing.id}`, { method: 'PATCH', body: fd });
      closeEdit();
      setNotice('Your special request has been updated.');
      refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update this request.');
    } finally {
      setSaving(false);
    }
  };

  const payNow = async (r: SpecialRequest) => {
    if (payingId) return;
    setError('');
    setNotice('');
    setPayingId(r.id);
    try {
      const result = await startSpecialRequestCheckout(r.id);
      if (result.already_paid) {
        setNotice('This special request has already been paid.');
        refresh();
        return;
      }
      if (!result.url) throw new Error('Stripe did not return a checkout URL.');
      window.location.assign(result.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start payment.');
      setPayingId(null);
    }
  };

  const showBankInstructions = async (r: SpecialRequest) => {
    setError('');
    setNotice('');
    try {
      const state = await api<{ payment: { id: string } | null }>(`/payments/special-request/${r.id}`);
      if (!state.payment?.id) {
        setNotice('Click Pay now to start checkout and choose UK bank transfer.');
        return;
      }
      const info = await getBankInstructions(state.payment.id);
      if (!info.available) {
        setNotice(info.reason || 'Bank transfer details are not available yet. Start checkout first.');
        return;
      }
      const ref = info.instructions?.reference || 'N/A';
      const hosted = info.instructions?.hosted_instructions_url || info.hosted_url;
      setNotice(`Bank transfer reference: ${ref}${hosted ? ` — instructions: ${hosted}` : ''}`);
      if (hosted) window.open(hosted, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load bank transfer details.');
    }
  };

  const withdraw = async () => {
    if (!revokeTarget) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await apiClient.del<{ success: boolean }>(`/special-requests/${revokeTarget.id}`);
      setNotice('Your special request has been withdrawn.');
      refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not withdraw this request.');
    } finally {
      setSaving(false);
      setRevokeTarget(null);
      window.scrollTo({ top: 0 });
    }
  };

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-light text-charcoal sm:text-5xl">Special requests</h1>
          <p className="mt-2 text-sm text-muted">
            {count('awaiting_payment') > 0
              ? `${count('awaiting_payment')} ${count('awaiting_payment') === 1 ? 'accepted request is' : 'accepted requests are'} waiting for payment.`
              : 'Follow your custom shoot ideas from request to shoot.'}
          </p>
        </div>
        <ButtonLink to="/dashboard/special-request" size="sm"><Plus className="h-4 w-4" aria-hidden="true" /> New request</ButtonLink>
      </header>

      {notice && <Notice tone="success" title="Done" message={notice} onDismiss={() => setNotice('')} />}
      {error && !editing && <Notice tone="error" title="Something went wrong" message={error} onDismiss={() => setError('')} />}

      <div className="flex flex-wrap gap-2" aria-label="Filter by status" role="group">
        {(['all', 'pending', 'under_review', 'awaiting_payment', 'paid', 'completed', 'declined', 'closed'] as Array<'all' | SpecialRequestStatus>).map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={filter === s}
            onClick={() => { setFilter(s); setPage(1); }}
            className={`${control} ${filter === s ? '!border-terracotta/40 !bg-blush font-semibold !text-espresso' : ''}`}
          >
            {s === 'all' ? 'All' : STATUS[s].label} ({s === 'all' ? all.length : count(s)})
          </button>
        ))}
      </div>

      {isLoading ? (
        <TableSkeleton rows={4} />
      ) : isError ? (
        <EmptyState title="We couldn’t load your requests" description="Please try again in a moment." action={<Button onClick={refresh}>Try again</Button>} />
      ) : visible.length === 0 ? (
        <EmptyState
          title={filter === 'all' ? 'No special requests yet' : `Nothing marked “${STATUS[filter].label}”`}
          description="Send the studio your idea and receive a personalised quote."
          action={<ButtonLink to="/dashboard/special-request">Create a request</ButtonLink>}
        />
      ) : (
        <ul className="space-y-1">
          {visible.map((r) => {
            const step = STEPS.indexOf(r.status);
            const editable = r.status === 'pending' || r.status === 'under_review' || r.status === 'quoted';
            const awaitingPayment = r.status === 'awaiting_payment' || (r.status === 'accepted' && Boolean(r.review_confirmed));
            const paid = ['paid', 'confirmed', 'in_progress', 'completed'].includes(r.status);
            const declined = r.status === 'declined' || r.status === 'rejected';
            const messages = unread?.byRequest?.[r.id] ?? 0;
            return (
              <li key={r.id} className={`rounded border bg-white p-5 shadow-card sm:p-6 ${awaitingPayment ? 'border-terracotta/40 ring-2 ring-terracotta/15' : 'border-line'}`}>
                <div className="flex gap-4">
                  {r.reference_image_url ? (
                    <img src={r.reference_image_url} alt={`Reference for ${r.shoot_type}`} loading="lazy" className="h-24 w-20 shrink-0 rounded-2xl object-cover sm:h-36 sm:w-28" />
                  ) : (
                    <div className="flex h-24 w-20 shrink-0 items-center justify-center rounded-2xl bg-blush-100 sm:h-36 sm:w-28">
                      <ImageIcon className="h-6 w-6 text-terracotta" aria-hidden="true" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <span className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${STATUS[r.status].classes}`}>{STATUS[r.status].label}</span>
                    <h2 className="mt-2 break-words font-display text-2xl font-light leading-tight text-charcoal">{r.shoot_type}</h2>
                    <p className="mt-1 text-sm text-charcoal">
                      {r.preferred_date ? formatDate(r.preferred_date) : 'Flexible date'}, {r.preferred_time || 'flexible time'}
                    </p>
                    <p className="break-words text-sm text-muted">{r.location || 'Location to be arranged'}</p>
                    <p className="mt-1 text-xs text-muted">Sent {formatDate(r.created_at.slice(0, 10))}</p>
                  </div>
                </div>

                {step >= 0 && (
                  <ol aria-label="Progress" className="mt-5 grid grid-cols-5 gap-1">
                    {STEP_LABELS.map((label, i) => (
                      <li key={label} aria-current={i === step ? 'step' : undefined} className={`border-t-4 pt-2 text-xs ${i <= step ? 'border-terracotta font-semibold text-charcoal' : 'border-line text-muted'}`}>
                        {label}
                      </li>
                    ))}
                  </ol>
                )}

                <p className="mt-4 line-clamp-3 break-words text-sm leading-6 text-charcoal-700">{r.description}</p>
                {r.admin_note && <p className="mt-3 break-words rounded-2xl bg-blush-100 p-4 text-sm text-espresso">Studio message: {r.admin_note}</p>}

                {r.status === 'pending' && (
                  <p className="mt-3 rounded-2xl bg-blush-100 p-3 text-sm text-espresso">Request Submitted · Awaiting Admin Review</p>
                )}
                {declined && (
                  <p className="mt-3 rounded-2xl bg-error-light p-3 text-sm text-error-dark">
                    Request Declined{r.admin_note ? ` — ${r.admin_note}` : ''}
                  </p>
                )}
                {paid && (
                  <p className="mt-3 rounded-2xl bg-success-light p-3 text-sm text-success-dark">
                    Payment Successful — {r.quoted_price_pence != null ? formatPrice(r.quoted_price_pence, r.currency) : 'Paid'}
                    {r.stripe_payment_intent || r.payment_id ? ` · Reference ${r.stripe_payment_intent || r.payment_id}` : ''}
                    {r.paid_at ? ` · ${formatDate(r.paid_at.slice(0, 10))}` : ''}
                  </p>
                )}

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4">
                  <p className="mr-auto font-display text-2xl text-charcoal">
                    {awaitingPayment && r.quoted_price_pence != null
                      ? <><span className="mr-1 font-sans text-xs font-semibold uppercase tracking-wider text-muted">Approved price</span>{formatPrice(r.quoted_price_pence, r.currency)}</>
                      : r.quoted_price_pence != null ? formatPrice(r.quoted_price_pence, r.currency) : <span className="text-base text-muted">No price set yet</span>}
                  </p>
                  {editable && (
                    <>
                      <Button variant="ghost" size="sm" onClick={() => { setError(''); setNotice(''); setEditing(r); setForm(toForm(r)); }}>Edit</Button>
                      <Button variant="ghost" size="sm" className="text-error" onClick={() => { setError(''); setRevokeTarget(r); }}>Withdraw</Button>
                    </>
                  )}
                  {awaitingPayment && (
                    <>
                      <Button size="sm" loading={payingId === r.id} disabled={Boolean(payingId)} onClick={() => void payNow(r)}>
                        <CreditCard className="h-4 w-4" aria-hidden="true" /> Pay now
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => void showBankInstructions(r)}>UK bank transfer details</Button>
                    </>
                  )}
                  <Button variant={awaitingPayment ? undefined : 'secondary'} size="sm" onClick={() => setChat(r)}>
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    {awaitingPayment ? 'Message studio' : 'Message'}
                    {messages > 0 && <span className="rounded-full bg-white px-2 text-xs font-semibold text-espresso">{messages} new</span>}
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {!isLoading && !isError && pages > 1 && (
        <nav aria-label="Request pages" className="flex items-center justify-between gap-3">
          <button type="button" className={`${control} disabled:opacity-40`} disabled={current === 1} onClick={() => goTo(current - 1)}>Previous</button>
          <p className="text-sm text-muted" aria-live="polite">Page {current} of {pages}</p>
          <button type="button" className={`${control} disabled:opacity-40`} disabled={current === pages} onClick={() => goTo(current + 1)}>Next</button>
        </nav>
      )}

      <Modal open={Boolean(editing && form)} onClose={closeEdit} title="Edit special request" maxWidth="max-w-4xl">
        {form && (
          <div className="space-y-6">
            <div className="grid gap-6 md:grid-cols-[17rem_minmax(0,1fr)]">
              <div>
                <p className="mb-2 text-sm font-semibold text-charcoal">Reference picture</p>
                <label
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => { e.preventDefault(); pickImage(e.dataTransfer.files[0]); }}
                  className="relative flex aspect-[4/3] cursor-pointer items-center justify-center overflow-hidden rounded-3xl bg-blush-100 focus-within:outline focus-within:outline-2 focus-within:outline-terracotta md:aspect-[4/5]"
                >
                  <input type="file" accept="image/*" className="sr-only" onChange={(e) => { pickImage(e.target.files?.[0]); e.target.value = ''; }} />
                  {shownImage ? (
                    <>
                      <img src={shownImage} alt="Reference picture" className="absolute inset-0 h-full w-full object-cover" />
                      <span className="absolute bottom-2 left-2 rounded bg-white px-3 py-2.5 text-xs font-semibold text-charcoal shadow-card">
                        Replace picture
                      </span>
                    </>
                  ) : (
                    <span className="flex flex-col items-center gap-3 p-4 text-center text-sm font-semibold text-charcoal">
                      <ImageIcon className="h-8 w-8 text-terracotta" strokeWidth={1.25} aria-hidden="true" />
                      Add a picture
                      <span className="font-normal text-muted">Click here or drop an image</span>
                    </span>
                  )}
                </label>
                {form.image && (
                  <div className="mt-3 flex items-center justify-between gap-3 text-sm">
                    <p className="text-muted" role="status">New picture, not saved yet</p>
                    <button type="button" className="min-h-11 font-semibold text-terracotta underline" onClick={() => setForm({ ...form, image: null })}>
                      Undo
                    </button>
                  </div>
                )}
              </div>

              <div className="min-w-0 space-y-5">
                <fieldset>
                  <legend className="mb-2 text-sm font-semibold text-charcoal">Shoot type</legend>
                  <div className="flex flex-wrap gap-2">
                    {SHOOT_TYPES.map((t) => (
                      <button
                        key={t}
                        type="button"
                        aria-pressed={form.shoot_type === t}
                        onClick={() => setForm({ ...form, shoot_type: t })}
                        className={`${control} ${form.shoot_type === t ? '!border-terracotta/40 !bg-blush font-semibold !text-espresso' : ''}`}
                      >
                        {t === OTHER ? 'Other' : t}
                      </button>
                    ))}
                  </div>
                </fieldset>
                {form.shoot_type === OTHER && <Input label="Custom shoot type" value={form.custom_type} onChange={(e) => setForm({ ...form, custom_type: e.target.value })} />}
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input label="Preferred date" type="date" value={form.preferred_date} onChange={(e) => setForm({ ...form, preferred_date: e.target.value })} />
                  <Input label="Preferred time" type="time" value={form.preferred_time} onChange={(e) => setForm({ ...form, preferred_time: e.target.value })} />
                </div>
                <Input label="Location" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
                <Textarea label="Describe your shoot" rows={5} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
            </div>

            {error && <Notice tone="error" title="Couldn’t update request" message={error} />}
            <div className="flex flex-col-reverse gap-3 border-t border-line pt-4 sm:flex-row sm:justify-end">
              <Button variant="ghost" onClick={closeEdit}>Cancel</Button>
              <Button onClick={save} loading={saving}>Save changes</Button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(revokeTarget)}
        onClose={() => setRevokeTarget(null)}
        onConfirm={withdraw}
        title="Withdraw this special request?"
        message={`“${revokeTarget?.shoot_type ?? ''}” will be removed and the studio will no longer review it. This cannot be undone.`}
        confirmLabel="Withdraw request"
        destructive
        loading={saving}
      />

      <Modal open={Boolean(chat)} onClose={() => setChat(null)} title={chat ? `Messages about ${chat.shoot_type}` : 'Messages'} maxWidth="max-w-3xl">
        {chat && (
          <SpecialRequestChat
            requestId={chat.id}
            viewerRole="customer"
            viewerName={customer?.first_name ? `${customer.first_name} ${customer.last_name ?? ''}`.trim() : 'You'}
            otherName="BookMyShoot Studio"
            otherAvatarUrl={null}
            messages={chatQuery.data}
            isLoading={chatQuery.isLoading}
            isError={chatQuery.isError}
            onRetry={() => { void chatQuery.refetch(); }}
            onSend={async (message) => apiClient.post(`/special-requests/${chat.id}/messages`, { message })}
            onMarkRead={async () => { await apiClient.post(`/special-requests/${chat.id}/messages/read`, {}); }}
            queryKey={['special-request-messages', chat.id]}
            unreadSummaryKey={['special-request-unread-summary', customer?.id]}
          />
        )}
      </Modal>
    </div>
  );
}