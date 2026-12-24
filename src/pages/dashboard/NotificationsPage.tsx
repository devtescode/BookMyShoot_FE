import { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Bell, CheckCheck, Check, Info, CircleCheck, AlertTriangle, CircleX, Inbox, ArrowUpRight } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';

import { useCustomerNotifications } from '@/lib/dashboardQueries';
import { useAuthStore } from '@/stores/authStore';
import { apiClient } from '@/lib/api';
import { formatDateTime } from '@/lib/format';
import { TableSkeleton, EmptyState } from '@/components/ui/Feedback';

const typeConfig: Record<string, { icon: typeof Bell; label: string; badge: string; iconTone: string }> = {
  info: {
    icon: Info,
    label: 'Update',
    badge: 'border-line bg-white text-charcoal-700',
    iconTone: 'border-line bg-white text-charcoal-700',
  },
  success: {
    icon: CircleCheck,
    label: 'Confirmed',
    badge: 'border-success/20 bg-success-light text-success-dark',
    iconTone: 'border-success/20 bg-success-light text-success-dark',
  },
  warning: {
    icon: AlertTriangle,
    label: 'Attention',
    badge: 'border-amber-200/70 bg-amber-50 text-amber-700',
    iconTone: 'border-amber-200/70 bg-amber-50 text-amber-700',
  },
  error: {
    icon: CircleX,
    label: 'Action needed',
    badge: 'border-error/20 bg-error-light text-error-dark',
    iconTone: 'border-error/20 bg-error-light text-error-dark',
  },
};

export function NotificationsPage() {
  const customer = useAuthStore((s) => s.customer);
  const queryClient = useQueryClient();
  const { data: notifications, isLoading } = useCustomerNotifications(customer?.id);
  const reduceMotion = useReducedMotion();
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [busyAll, setBusyAll] = useState(false);

  const list = useMemo(() => notifications ?? [], [notifications]);
  const isUnread = (n: { read?: boolean; is_read?: boolean }) => !(n.read ?? n.is_read);
  const unread = list.filter(isUnread).length;
  const visible = filter === 'unread' ? list.filter(isUnread) : list;

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['customer-notifications', customer?.id] });

  const markAllRead = async () => {
    if (!customer || unread === 0) return;
    setBusyAll(true);
    try {
      await apiClient.patch('/notifications/read-all', {});
      refresh();
    } finally {
      setBusyAll(false);
    }
  };

  const markOneRead = async (id: string) => {
    setBusyId(id);
    try {
      await apiClient.patch(`/notifications/${id}/read`, {});
      refresh();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="mx-auto w-full max-w-5xl"
    >
      <div className="overflow-hidden rounded-[28px] border border-line bg-ivory">
        {/* Editorial page heading */}
        <header className="flex flex-col gap-6 px-5 pb-7 pt-8 sm:flex-row sm:items-end sm:justify-between sm:px-8 sm:pb-8 sm:pt-10 lg:px-11">
          <div className="min-w-0">
            <p className="eyebrow-dark">Your correspondence</p>
            <h1 className="mt-4 font-display text-[2.5rem] font-light leading-[0.95] tracking-editorial text-charcoal sm:text-5xl lg:text-6xl">
              Notes from the{' '}
              <span className="italic font-light text-champagne-600">studio</span>.
            </h1>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-muted">
              {unread > 0 ? (
                <>
                  <span className="font-medium text-charcoal">{unread}</span> unread message
                  {unread === 1 ? '' : 's'} from the studio.
                </>
              ) : (
                'You are all caught up. New updates from the studio will appear here.'
              )}
            </p>
          </div>
          {unread > 0 && (
            <button
              type="button"
              onClick={markAllRead}
              disabled={busyAll}
              className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 self-start rounded-full border border-ink bg-ink px-6 py-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-ivory-100 transition-colors duration-300 hover:bg-charcoal-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-champagne-400 disabled:cursor-not-allowed disabled:opacity-60 sm:self-auto"
            >
              <CheckCheck className="h-4 w-4 text-champagne-300" aria-hidden="true" />
              {busyAll ? 'Marking…' : 'Mark all read'}
            </button>
          )}
        </header>

        {/* Refined hairline filter bar */}
        <div className="border-y border-line">
          <div className="flex flex-wrap items-center justify-between gap-x-6 px-5 sm:px-8 lg:px-11">
            <nav aria-label="Filter notifications" className="flex gap-6">
              {(['all', 'unread'] as const).map((v) => {
                const active = filter === v;
                const count = v === 'all' ? list.length : unread;
                return (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setFilter(v)}
                    aria-pressed={active}
                    className={`relative -mb-px flex min-h-12 items-center gap-2 border-b-2 text-[11px] font-semibold uppercase tracking-[0.18em] transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-champagne-400 ${
                      active
                        ? 'border-champagne-400 text-charcoal'
                        : 'border-transparent text-muted hover:text-charcoal'
                    }`}
                  >
                    <span>{v === 'all' ? 'All' : 'Unread'}</span>
                    <span className={`tabular-nums ${active ? 'text-champagne-700' : 'text-muted/80'}`}>
                      ({count})
                    </span>
                  </button>
                );
              })}
            </nav>
            <p
              aria-live="polite"
              className="hidden shrink-0 text-[10px] font-semibold uppercase tracking-wide4 text-muted sm:block"
            >
              {visible.length} {visible.length === 1 ? 'item' : 'items'}
            </p>
          </div>
        </div>

        {/* Hairline-ruled correspondence */}
        {isLoading ? (
          <div className="px-5 py-7 sm:px-8 sm:py-8 lg:px-11">
            <TableSkeleton rows={4} />
          </div>
        ) : visible.length === 0 ? (
          <div className="px-5 py-7 sm:px-8 sm:py-8 lg:px-11">
            <EmptyState
              icon={<Inbox className="h-6 w-6" />}
              title={filter === 'unread' ? 'No unread messages' : 'No notifications yet'}
              description={
                filter === 'unread'
                  ? 'New updates from the studio will appear here when they arrive.'
                  : 'Messages, booking updates, and studio notes will appear here.'
              }
            />
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {visible.map((n, i) => {
              const cfg = typeConfig[n.type] ?? typeConfig.info;
              const Icon = cfg.icon;
              const busy = busyId === n.id;
              const unreadItem = isUnread(n);
              return (
                <motion.li
                  key={n.id}
                  initial={reduceMotion ? false : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: reduceMotion ? 0 : 0.4,
                    delay: reduceMotion ? 0 : Math.min(i * 0.04, 0.24),
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className={`relative transition-colors duration-200 ${
                    unreadItem ? 'bg-white/70' : 'hover:bg-white/45'
                  }`}
                >
                  {unreadItem && (
                    <span
                      className="absolute inset-y-0 left-0 w-[2px] bg-champagne-400"
                      aria-hidden="true"
                    />
                  )}
                  <div className="flex flex-col gap-4 px-5 py-6 sm:px-8 sm:py-7 lg:flex-row lg:items-start lg:gap-7 lg:px-11">
                    <div className="flex min-w-0 flex-1 gap-4">
                      <span
                        className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border ${cfg.iconTone}`}
                        aria-hidden="true"
                      >
                        <Icon className="h-4 w-4" strokeWidth={1.6} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-2">
                          <div className="flex min-w-0 items-center gap-2.5">
                            {unreadItem && (
                              <>
                                <span
                                  className="h-1.5 w-1.5 shrink-0 rounded-full bg-champagne-500"
                                  aria-hidden="true"
                                />
                                <span className="sr-only">Unread:</span>
                              </>
                            )}
                            <p
                              className={`break-words text-[15px] leading-6 ${
                                unreadItem ? 'font-medium text-charcoal' : 'font-normal text-charcoal-800'
                              }`}
                            >
                              {n.title}
                            </p>
                          </div>
                          <span
                            className={`inline-flex items-center border px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.16em] ${cfg.badge}`}
                          >
                            {cfg.label}
                          </span>
                        </div>
                        <p className="mt-3 max-w-3xl break-words text-[13px] leading-7 text-charcoal-700">
                          {n.body}
                        </p>

                        <div className="mt-3 flex flex-wrap items-center gap-x-6">
                          {n.link && (
                            <a
                              href={n.link}
                              onClick={() => {
                                if (unreadItem) void markOneRead(n.id);
                              }}
                              className="group inline-flex min-h-10 items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-charcoal transition-colors hover:text-champagne-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-champagne-400"
                            >
                              <span className="border-b border-charcoal/30 pb-0.5 transition-colors group-hover:border-champagne-500">
                                Open conversation
                              </span>
                              <ArrowUpRight
                                className="h-3.5 w-3.5 text-champagne-600 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                                aria-hidden="true"
                              />
                            </a>
                          )}
                          {unreadItem && (
                            <button
                              type="button"
                              onClick={() => markOneRead(n.id)}
                              disabled={busy}
                              className="inline-flex min-h-10 items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-muted transition-colors hover:text-charcoal focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-champagne-400 disabled:opacity-60"
                            >
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              {busy ? 'Saving…' : 'Mark read'}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center justify-between gap-4 border-t border-line pt-3 lg:w-40 lg:flex-col lg:items-end lg:justify-start lg:border-t-0 lg:pt-1">
                      <p className="text-[11px] uppercase tracking-[0.14em] text-muted tabular-nums">
                        {formatDateTime(n.created_at)}
                      </p>
                      <span
                        className={`text-[10px] font-semibold uppercase tracking-[0.2em] ${
                          unreadItem ? 'text-champagne-700' : 'text-muted/70'
                        }`}
                      >
                        {unreadItem ? 'New' : 'Read'}
                      </span>
                    </div>
                  </div>
                </motion.li>
              );
            })}
          </ul>
        )}
      </div>
    </motion.div>
  );
}
