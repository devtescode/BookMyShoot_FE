import { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Bell, CheckCheck, Check, Info, CircleCheck, AlertTriangle, CircleX, Inbox, ArrowUpRight } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';

import { useCustomerNotifications } from '@/lib/dashboardQueries';
import { useAuthStore } from '@/stores/authStore';
import { apiClient } from '@/lib/api';
import { formatDateTime } from '@/lib/format';
import { TableSkeleton, EmptyState } from '@/components/ui/Feedback';

const typeConfig: Record<string, { icon: typeof Bell; label: string; tone: string }> = {
  info: { icon: Info, label: 'Update', tone: 'text-charcoal-700 bg-ivory-100 ring-line' },
  success: { icon: CircleCheck, label: 'Confirmed', tone: 'text-success-dark bg-success-light/70 ring-success/15' },
  warning: { icon: AlertTriangle, label: 'Attention', tone: 'text-amber-800 bg-amber-50 ring-amber-200/70' },
  error: { icon: CircleX, label: 'Action needed', tone: 'text-error-dark bg-error-light/70 ring-error/15' },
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
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="mx-auto max-w-5xl space-y-8"
    >
      <header className="flex flex-col gap-6 border-b border-line pb-7 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="eyebrow-dark">Your correspondence</p>
          <h1 className="mt-4 font-display text-4xl font-light leading-none tracking-editorial text-charcoal sm:text-5xl">
            Notifications
          </h1>
          <p className="mt-4 max-w-xl text-sm leading-7 text-muted">
            {unread > 0 ? (
              <>
                <span className="font-medium text-charcoal">{unread}</span> unread message{unread === 1 ? '' : 's'} from the studio.
              </>
            ) : (
              'You are all caught up. New updates from the studio will appear here.'
            )}
          </p>
        </div>
        {unread > 0 && (
          <button
            onClick={markAllRead}
            disabled={busyAll}
            className="inline-flex min-h-11 items-center justify-center gap-2 self-start border border-line bg-transparent px-5 py-2.5 text-[11px] font-medium uppercase tracking-[0.18em] text-charcoal transition-colors duration-200 hover:border-champagne-400 hover:text-champagne-700 disabled:opacity-60 sm:self-auto"
          >
            <CheckCheck className="h-4 w-4 text-champagne-600" />
            {busyAll ? 'Marking…' : 'Mark all read'}
          </button>
        )}
      </header>

      <div className="flex flex-wrap items-center gap-3">
        {(['all', 'unread'] as const).map((v) => {
          const active = filter === v;
          const count = v === 'all' ? list.length : unread;
          return (
            <button
              key={v}
              onClick={() => setFilter(v)}
              className={`inline-flex min-h-11 items-center gap-2 border-b px-1 pb-2 text-[11px] font-medium uppercase tracking-[0.2em] transition-colors duration-200 ${
                active
                  ? 'border-champagne-500 text-charcoal'
                  : 'border-transparent text-muted hover:text-charcoal'
              }`}
              aria-pressed={active}
            >
              <span>{v === 'all' ? 'All' : 'Unread'}</span>
              <span className={`tabular-nums ${active ? 'text-champagne-700' : 'text-muted'}`}>({count})</span>
            </button>
          );
        })}
        <span className="ml-auto hidden text-[11px] uppercase tracking-[0.18em] text-muted sm:block">
          {visible.length} {visible.length === 1 ? 'item' : 'items'}
        </span>
      </div>

      {isLoading ? (
        <TableSkeleton rows={4} />
      ) : visible.length === 0 ? (
        <EmptyState
          icon={<Inbox className="h-6 w-6" />}
          title={filter === 'unread' ? 'No unread messages' : 'No notifications yet'}
          description={
            filter === 'unread'
              ? 'New updates from the studio will appear here when they arrive.'
              : 'Messages, booking updates, and studio notes will appear here.'
          }
        />
      ) : (
        <div className="overflow-hidden border border-line bg-white/70 shadow-card">
          <ul className="divide-y divide-line/80">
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
                  transition={{ duration: 0.28, delay: reduceMotion ? 0 : Math.min(i * 0.025, 0.2), ease: [0.22, 1, 0.36, 1] }}
                  className={`relative transition-colors duration-200 ${
                    unreadItem ? 'bg-ivory-50/80' : 'bg-transparent hover:bg-ivory-50/50'
                  }`}
                >
                  {unreadItem && (
                    <span
                      className="absolute inset-y-0 left-0 w-[2px] bg-champagne-500"
                      aria-hidden="true"
                    />
                  )}
                  <div className="flex flex-col gap-4 px-5 py-5 sm:px-7 sm:py-6 lg:flex-row lg:items-start lg:gap-6">
                    <div className="flex min-w-0 items-start gap-4 lg:flex-1">
                      <span
                        className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full ring-1 ${cfg.tone}`}
                      >
                        <Icon className="h-4 w-4" strokeWidth={1.6} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-start gap-x-3 gap-y-2">
                          <div className="flex min-w-0 items-center gap-2.5">
                            {unreadItem && (
                              <span
                                className="mt-0.5 h-1.5 w-1.5 shrink-0 rounded-full bg-champagne-500"
                                aria-label="Unread"
                              />
                            )}
                            <p
                              className={`text-[15px] leading-6 ${
                                unreadItem ? 'font-medium text-charcoal' : 'font-normal text-charcoal-800'
                              }`}
                            >
                              {n.title}
                            </p>
                          </div>
                          <span className="inline-flex items-center border border-line bg-white/70 px-2.5 py-1 text-[10px] uppercase tracking-[0.16em] text-muted">
                            {cfg.label}
                          </span>
                        </div>
                        <p className="mt-3 max-w-3xl text-[13px] leading-7 text-charcoal-700/90">{n.body}</p>

                        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3">
                          {n.link && (
                            <a
                              href={n.link}
                              onClick={() => {
                                if (unreadItem) void markOneRead(n.id);
                              }}
                              className="group inline-flex min-h-10 items-center gap-2 text-[11px] font-medium uppercase tracking-[0.18em] text-charcoal transition-colors hover:text-champagne-700"
                            >
                              <span className="border-b border-charcoal/30 pb-0.5 transition-colors group-hover:border-champagne-500">
                                Open conversation
                              </span>
                              <ArrowUpRight className="h-3.5 w-3.5 text-champagne-600 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                            </a>
                          )}
                          {unreadItem && (
                            <button
                              onClick={() => markOneRead(n.id)}
                              disabled={busy}
                              className="inline-flex min-h-10 items-center gap-2 text-[11px] font-medium uppercase tracking-[0.18em] text-muted transition-colors hover:text-charcoal disabled:opacity-60"
                            >
                              <Check className="h-3.5 w-3.5" />
                              {busy ? 'Saving…' : 'Mark read'}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center justify-between gap-4 border-t border-line/60 pt-3 lg:w-[180px] lg:flex-col lg:items-end lg:justify-start lg:border-t-0 lg:pt-0">
                      <p className="text-[11px] uppercase tracking-[0.14em] text-muted">
                        {formatDateTime(n.created_at)}
                      </p>
                      {unreadItem ? (
                        <span className="text-[10px] uppercase tracking-[0.2em] text-champagne-700">New</span>
                      ) : (
                        <span className="text-[10px] uppercase tracking-[0.2em] text-muted/70">Read</span>
                      )}
                    </div>
                  </div>
                </motion.li>
              );
            })}
          </ul>
        </div>
      )}
    </motion.div>
  );
}
