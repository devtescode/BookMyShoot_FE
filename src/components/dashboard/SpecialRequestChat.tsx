import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Check, CheckCheck, Clock, Loader2, Send, AlertCircle, MessageSquare, ShieldCheck } from 'lucide-react';
import { Lightbox, useImageViewer } from '@/components/Lightbox';
import { formatDateTime } from '@/lib/format';
import type { SpecialRequestMessage } from '@/lib/types';
import { getAdminSocketBus, getCustomerSocketBus } from '@/lib/realtime';

type Role = 'admin' | 'customer';

interface Props {
  requestId: string;
  viewerRole: Role;
  viewerName: string;
  otherName: string;
  otherAvatarUrl?: string | null;
  messages: SpecialRequestMessage[] | undefined;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  onSend: (message: string) => Promise<SpecialRequestMessage>;
  onMarkRead: () => Promise<void>;
  queryKey: unknown[];
  unreadSummaryKey: unknown[];
}

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase() || '?';
}

function StatusTicks({ status }: { status: SpecialRequestMessage['status'] | 'sending' }) {
  if (status === 'sending') return <span className="inline-flex items-center gap-1 text-xs text-muted"><Clock className="h-3 w-3" aria-hidden="true" />Sending</span>;
  if (status === 'sent') return <span className="inline-flex items-center gap-1 text-xs text-muted"><Check className="h-3 w-3" aria-hidden="true" />Sent</span>;
  if (status === 'delivered') return <span className="inline-flex items-center gap-1 text-xs text-muted"><CheckCheck className="h-3 w-3" aria-hidden="true" />Delivered</span>;
  return <span className="inline-flex items-center gap-1 text-xs text-terracotta"><CheckCheck className="h-3 w-3" aria-hidden="true" />Read</span>;
}

export function SpecialRequestChat({
  requestId,
  viewerRole,
  viewerName,
  otherName,
  otherAvatarUrl,
  messages,
  isLoading,
  isError,
  onRetry,
  onSend,
  onMarkRead,
  queryKey,
  unreadSummaryKey,
}: Props) {
  const queryClient = useQueryClient();
  const reduce = useReducedMotion();
  const [draft, setDraft] = useState('');
  const [sendError, setSendError] = useState('');
  const [pending, setPending] = useState<Array<{ id: string; message: string; created_at: string }>>([]);
  const listRef = useRef<HTMLDivElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const lastMarkedRef = useRef<string>('');
  const composerId = useId();
  const errorId = useId();

  const items = useMemo(() => messages ?? [], [messages]);

  // Auto-scroll on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'end' });
  }, [items.length, pending.length, requestId, reduce]);

  // Join real-time room for this specific request (scoped by backend authorization)
  useEffect(() => {
    if (!requestId) return;
    const bus = viewerRole === 'admin' ? getAdminSocketBus() : getCustomerSocketBus();
    bus.joinRequest(requestId);
    return () => bus.leaveRequest(requestId);
  }, [requestId, viewerRole]);

  // Mark read only while the conversation is open and the browser tab is visible
  const [visibleTick, setVisibleTick] = useState(0);
  useEffect(() => {
    const onVisible = () => { if (document.visibilityState === 'visible') setVisibleTick((t) => t + 1); };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
    };
  }, []);

  useEffect(() => {
    if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
    const hasUnreadIncoming = items.some((m) => m.sender_role !== viewerRole && m.status !== 'read');
    const key = `${requestId}:${items.length}:${hasUnreadIncoming ? 'u' : 'r'}`;
    if (!requestId || !hasUnreadIncoming || lastMarkedRef.current === key) return;
    lastMarkedRef.current = key;
    void onMarkRead().then(() => {
      queryClient.invalidateQueries({ queryKey });
      queryClient.invalidateQueries({ queryKey: unreadSummaryKey });
    }).catch(() => {
      lastMarkedRef.current = '';
    });
  }, [items, requestId, viewerRole, onMarkRead, queryClient, queryKey, unreadSummaryKey, visibleTick]);

  const sendMutation = useMutation({
    mutationFn: async (message: string) => onSend(message),
    onSuccess: (saved) => {
      if (saved?.id) {
        queryClient.setQueryData<SpecialRequestMessage[]>(queryKey, (old) => {
          if (!old) return [saved];
          if (old.some((m) => m.id === saved.id)) return old;
          return [...old, saved];
        });
      }
      queryClient.invalidateQueries({ queryKey });
      queryClient.invalidateQueries({ queryKey: unreadSummaryKey });
    },
  });

  const handleSend = async () => {
    const message = draft.trim();
    if (!message || sendMutation.isPending) return;
    setSendError('');
    const tempId = `temp-${Date.now()}`;
    setPending((p) => [...p, { id: tempId, message, created_at: new Date().toISOString() }]);
    setDraft('');
    try {
      await sendMutation.mutateAsync(message);
      setPending((p) => p.filter((m) => m.id !== tempId));
    } catch (err) {
      setPending((p) => p.filter((m) => m.id !== tempId));
      setDraft(message);
      setSendError(err instanceof Error ? err.message : 'Could not send message.');
    }
  };

  const messageMotion = reduce
    ? {}
    : {
        initial: { opacity: 0, y: 14 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.45, ease: EASE } as const,
      };

  const { viewerProps, openViewer } = useImageViewer();

  return (
    <div className="flex min-h-[420px] max-h-[70vh] flex-col overflow-hidden rounded-2xl border border-line bg-white text-espresso shadow-card">
      {/* Warm editorial header */}
      <div className="relative flex shrink-0 items-center justify-between gap-3 overflow-hidden border-b border-line bg-white px-4 py-3.5 text-espresso sm:px-5">
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <div className="absolute -right-10 -top-12 h-32 w-32 rounded-full bg-blush/60 blur-2xl" />
        </div>
        <div className="relative flex min-w-0 items-center gap-3">
          {otherAvatarUrl ? (
            <button
              type="button"
              onClick={() => openViewer([{ id: `chat-avatar-${otherName}`, image_url: otherAvatarUrl, title: otherName, caption: 'Conversation participant' }], 0)}
              aria-label={`View ${otherName}'s photo full size`}
              className="flex h-10 w-10 shrink-0 cursor-zoom-in items-center justify-center overflow-hidden rounded-full bg-blush-100 text-terracotta ring-1 ring-blush-300 transition-shadow hover:ring-2 hover:ring-terracotta focus-visible:outline focus-visible:outline-2 focus-visible:outline-terracotta"
            >
              <img src={otherAvatarUrl} alt={otherName} className="h-full w-full object-cover" />
            </button>
          ) : (
            <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-blush-100 text-terracotta ring-1 ring-blush-300">
              <span className="text-xs font-semibold tracking-wide" aria-hidden="true">{initials(otherName)}</span>
            </div>
          )}
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-espresso">{otherName}</p>
            <p className="mt-0.5 truncate text-xs font-medium uppercase tracking-[0.18em] text-muted">
              Special request conversation
            </p>
          </div>
        </div>
        <span className="relative hidden shrink-0 items-center gap-1.5 rounded-full border border-line bg-blush-100 px-3 py-1 text-xs font-medium text-muted sm:inline-flex">
          <ShieldCheck className="h-3 w-3 text-terracotta" aria-hidden="true" /> Private
        </span>
      </div>

      {/* Message list */}
      <div
        ref={listRef}
        className="scrollbar-thin min-w-0 flex-1 space-y-4 overflow-y-auto overflow-x-hidden bg-cream px-4 py-4"
        aria-live="polite"
        aria-label={`Conversation with ${otherName}`}
      >
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className={`flex ${i % 2 === 0 ? 'justify-end' : 'justify-start'}`}>
                <div className={`h-16 rounded-2xl bg-blush-100 animate-pulse ${i % 2 === 0 ? 'w-2/3' : 'w-3/4'}`} />
              </div>
            ))}
          </div>
        ) : isError ? (
          <div className="flex flex-col items-center justify-center gap-3 py-10 text-center">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-error-light text-error-dark">
              <AlertCircle className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-medium text-espresso">Couldn&apos;t load messages</p>
              <p className="mt-1 text-xs text-muted">Check your connection and try again.</p>
            </div>
            <button
              type="button"
              onClick={onRetry}
              className="min-h-10 rounded-full border border-line bg-white px-4 py-2 text-xs font-medium text-espresso transition-colors hover:border-terracotta/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta"
            >
              Try again
            </button>
          </div>
        ) : items.length === 0 && pending.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blush-100 text-terracotta ring-1 ring-blush-200">
              <MessageSquare className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-medium text-espresso">No messages yet</p>
              <p className="mt-1 max-w-xs text-xs leading-5 text-muted">Start the conversation. Messages here stay attached to this special request.</p>
            </div>
          </div>
        ) : (
          <>
            {items.map((m) => {
              const mine = m.sender_role === viewerRole;
              return (
                <motion.div
                  key={m.id}
                  {...messageMotion}
                  className={`flex min-w-0 ${mine ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`flex min-w-0 max-w-[85%] flex-col gap-1 sm:max-w-[75%] ${mine ? 'items-end' : 'items-start'}`}>
                    <p className={`px-1 text-xs font-medium uppercase tracking-[0.14em] ${mine ? 'text-terracotta' : 'text-muted'}`}>
                      {mine ? (viewerRole === 'admin' ? viewerName : 'You') : otherName}
                    </p>
                    <div
                      className={`min-w-0 px-4 py-3 shadow-sm ${
                        mine
                          ? 'rounded-2xl rounded-br-md bg-terracotta text-white'
                          : 'rounded-2xl rounded-bl-md border border-blush-200 bg-blush-100 text-espresso'
                      }`}
                    >
                      <p className="whitespace-pre-wrap break-words text-[13px] leading-6">{m.message}</p>
                    </div>
                    <div className="flex max-w-full flex-wrap items-center gap-2 px-1 text-xs text-muted">
                      <span>{formatDateTime(m.created_at)}</span>
                      {mine && <StatusTicks status={m.status} />}
                    </div>
                  </div>
                </motion.div>
              );
            })}
            <AnimatePresence initial={false}>
              {pending.map((m) => (
                <motion.div
                  key={m.id}
                  initial={reduce ? false : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
                  transition={{ duration: reduce ? 0 : 0.35, ease: EASE }}
                  className="flex min-w-0 justify-end"
                >
                  <div className="flex min-w-0 max-w-[85%] flex-col items-end gap-1 sm:max-w-[75%]">
                    <p className="px-1 text-xs font-medium uppercase tracking-[0.14em] text-terracotta">
                      {viewerRole === 'admin' ? viewerName : 'You'}
                    </p>
                    <div className="min-w-0 rounded-2xl rounded-br-md bg-terracotta/85 px-4 py-3 text-white shadow-sm">
                      <p className="whitespace-pre-wrap break-words text-[13px] leading-6">{m.message}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 px-1 text-xs text-muted">
                      <span>{formatDateTime(m.created_at)}</span>
                      <span className="inline-flex items-center gap-1 text-xs text-muted">
                        <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" /> Sending
                      </span>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Accessible composer */}
      <div className="shrink-0 border-t border-line bg-white p-3 sm:p-4">
        {sendError && (
          <p id={errorId} role="alert" className="mb-2 rounded-xl bg-error-light px-4 py-2.5 text-xs text-error-dark">
            {sendError}
          </p>
        )}
        <div className="flex items-end gap-2 sm:gap-3">
          <label htmlFor={composerId} className="sr-only">
            {viewerRole === 'admin' ? 'Write a reply to the customer' : 'Write a message to the studio'}
          </label>
          <textarea
            id={composerId}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void handleSend();
              }
            }}
            rows={2}
            maxLength={2000}
            aria-describedby={sendError ? errorId : undefined}
            placeholder={viewerRole === 'admin' ? 'Write a reply to the customer...' : 'Write a message to the studio...'}
            className="min-h-[52px] w-full min-w-0 flex-1 resize-none rounded-2xl border border-line bg-white px-4 py-3 text-sm leading-6 text-espresso placeholder:text-muted transition-[border-color,background-color,box-shadow] duration-200 focus:border-terracotta focus:bg-white focus:outline-none focus:ring-2 focus:ring-terracotta/20"
          />
          <button
            type="button"
            onClick={() => void handleSend()}
            disabled={sendMutation.isPending || !draft.trim()}
            className="inline-flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-2xl bg-terracotta text-white transition-[background-color,transform] duration-200 hover:bg-terracotta-600 active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta disabled:cursor-not-allowed disabled:bg-blush-300 disabled:text-espresso/50"
            aria-label="Send message"
            title="Send message"
          >
            {sendMutation.isPending ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> : <Send className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-1">
          <p className="text-xs text-muted">Enter to send · Shift + Enter for a new line</p>
          <p className="text-xs text-muted" aria-hidden="true">{draft.length}/2000</p>
        </div>
      </div>
      <Lightbox {...viewerProps} />
    </div>
  );
}
