import { useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Check, CheckCheck, Clock, Loader2, Send, AlertCircle, MessageSquare } from 'lucide-react';
import { formatDateTime } from '@/lib/format';
import type { SpecialRequestMessage } from '@/lib/types';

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

function initials(name: string) {
  const parts = name.trim().split(/s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase() || '?';
}

function StatusTicks({ status }: { status: SpecialRequestMessage['status'] | 'sending' }) {
  if (status === 'sending') return <span className="inline-flex items-center gap-1 text-[10px] text-ivory-100/60"><Clock className="h-3 w-3" />Sending</span>;
  if (status === 'sent') return <span className="inline-flex items-center gap-1 text-[10px] text-ivory-100/70"><Check className="h-3 w-3" />Sent</span>;
  if (status === 'delivered') return <span className="inline-flex items-center gap-1 text-[10px] text-ivory-100/80"><CheckCheck className="h-3 w-3" />Delivered</span>;
  return <span className="inline-flex items-center gap-1 text-[10px] text-champagne-200"><CheckCheck className="h-3 w-3" />Read</span>;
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
  const [draft, setDraft] = useState('');
  const [sendError, setSendError] = useState('');
  const [pending, setPending] = useState<Array<{ id: string; message: string; created_at: string }>>([]);
  const listRef = useRef<HTMLDivElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const lastMarkedRef = useRef<string>('');

  const items = useMemo(() => messages ?? [], [messages]);

  // Auto-scroll on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [items.length, pending.length, requestId]);

  // Mark read when conversation is open and there are unread incoming messages
  useEffect(() => {
    const hasUnreadIncoming = items.some((m) => m.sender_role !== viewerRole && m.status !== 'read');
    const key = `${requestId}:${items.length}:${hasUnreadIncoming ? 'u' : 'r'}`;
    if (!requestId || !hasUnreadIncoming || lastMarkedRef.current === key) return;
    lastMarkedRef.current = key;
    void onMarkRead().then(() => {
      queryClient.invalidateQueries({ queryKey });
      queryClient.invalidateQueries({ queryKey: unreadSummaryKey });
    }).catch(() => { /* ignore */ });
  }, [items, requestId, viewerRole, onMarkRead, queryClient, queryKey, unreadSummaryKey]);

  const sendMutation = useMutation({
    mutationFn: async (message: string) => onSend(message),
    onSuccess: () => {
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

  return (
    <div className="flex min-h-[420px] flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
      <div className="flex items-center justify-between gap-3 border-b border-line bg-ivory-50/80 px-4 py-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-champagne-100 text-champagne-800 ring-1 ring-champagne-200 overflow-hidden">
            {otherAvatarUrl ? <img src={otherAvatarUrl} alt={otherName} className="h-full w-full object-cover" /> : <span className="text-[11px] font-semibold">{initials(otherName)}</span>}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-charcoal">{otherName}</p>
            <p className="text-[11px] text-muted">Special request conversation</p>
          </div>
        </div>
        <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-[10px] font-medium text-muted ring-1 ring-line">
          <span className="h-1.5 w-1.5 rounded-full bg-green-500" /> Private
        </span>
      </div>

      <div ref={listRef} className="flex-1 space-y-4 overflow-y-auto bg-[linear-gradient(180deg,#fcfaf7_0%,#ffffff_100%)] px-4 py-4" aria-live="polite">
        {isLoading ? (
          <div className="space-y-3">
            {[1,2,3].map((i) => (
              <div key={i} className={`flex ${i % 2 === 0 ? 'justify-end' : 'justify-start'}`}>
                <div className={`h-16 rounded-2xl bg-ivory-200/80 animate-pulse ${i % 2 === 0 ? 'w-2/3' : 'w-3/4'}`} />
              </div>
            ))}
          </div>
        ) : isError ? (
          <div className="flex flex-col items-center justify-center gap-3 py-10 text-center">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-error-light text-error-dark"><AlertCircle className="h-5 w-5" /></span>
            <div>
              <p className="text-sm font-medium text-charcoal">Couldn't load messages</p>
              <p className="mt-1 text-xs text-muted">Check your connection and try again.</p>
            </div>
            <button type="button" onClick={onRetry} className="rounded-full border border-line bg-white px-4 py-2 text-xs font-medium text-charcoal hover:border-champagne-300">Try again</button>
          </div>
        ) : items.length === 0 && pending.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-champagne-50 text-champagne-700 ring-1 ring-champagne-100"><MessageSquare className="h-5 w-5" /></span>
            <div>
              <p className="text-sm font-medium text-charcoal">No messages yet</p>
              <p className="mt-1 max-w-xs text-xs leading-5 text-muted">Start the conversation. Messages here stay attached to this special request.</p>
            </div>
          </div>
        ) : (
          <>
            {items.map((m) => {
              const mine = m.sender_role === viewerRole;
              return (
                <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[85%] sm:max-w-[75%] ${mine ? 'items-end' : 'items-start'} flex flex-col gap-1`}>
                    <p className={`px-1 text-[10px] font-medium uppercase tracking-[0.12em] ${mine ? 'text-champagne-700' : 'text-muted'}`}>
                      {mine ? 'You' : otherName}
                    </p>
                    <div className={`rounded-2xl px-4 py-3 shadow-sm ${mine ? 'rounded-br-md bg-charcoal text-ivory-100' : 'rounded-bl-md border border-line bg-white text-charcoal'}`}>
                      <p className="whitespace-pre-wrap break-words text-[13px] leading-6">{m.message}</p>
                    </div>
                    <div className={`flex items-center gap-2 px-1 text-[10px] ${mine ? 'text-muted' : 'text-muted'}`}>
                      <span>{formatDateTime(m.created_at)}</span>
                      {mine && <StatusTicks status={m.status} />}
                    </div>
                  </div>
                </div>
              );
            })}
            {pending.map((m) => (
              <div key={m.id} className="flex justify-end">
                <div className="max-w-[85%] sm:max-w-[75%] flex flex-col items-end gap-1">
                  <p className="px-1 text-[10px] font-medium uppercase tracking-[0.12em] text-champagne-700">You</p>
                  <div className="rounded-2xl rounded-br-md bg-charcoal/80 text-ivory-100 px-4 py-3 shadow-sm">
                    <p className="whitespace-pre-wrap break-words text-[13px] leading-6">{m.message}</p>
                  </div>
                  <div className="flex items-center gap-2 px-1 text-[10px] text-muted">
                    <span>{formatDateTime(m.created_at)}</span>
                    <span className="inline-flex items-center gap-1 text-[10px] text-muted"><Loader2 className="h-3 w-3 animate-spin" />Sending</span>
                  </div>
                </div>
              </div>
            ))}
          </>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="border-t border-line bg-white p-3 sm:p-4">
        {sendError && <p className="mb-2 rounded-lg bg-error-light px-3 py-2 text-xs text-error-dark">{sendError}</p>}
        <div className="flex items-end gap-2">
          <label className="block flex-1">
            <span className="sr-only">Type a message</span>
            <textarea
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
              placeholder={viewerRole === 'admin' ? 'Write a reply to the customer...' : 'Write a message to the studio...'}
              className="min-h-[52px] w-full resize-none rounded-2xl border border-line bg-ivory-50 px-4 py-3 text-sm text-charcoal placeholder:text-muted/70 focus:border-champagne-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-champagne-200"
            />
          </label>
          <button
            type="button"
            onClick={() => void handleSend()}
            disabled={sendMutation.isPending || !draft.trim()}
            className="inline-flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-2xl bg-charcoal text-ivory-100 transition-colors hover:bg-charcoal-800 disabled:cursor-not-allowed disabled:opacity-50"
            aria-label="Send message"
            title="Send message"
          >
            {sendMutation.isPending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />}
          </button>
        </div>
        <div className="mt-2 flex items-center justify-between gap-3 px-1">
          <p className="text-[10px] text-muted">Enter to send · Shift + Enter for a new line</p>
          <p className="text-[10px] text-muted">{draft.length}/2000</p>
        </div>
      </div>
    </div>
  );
}
