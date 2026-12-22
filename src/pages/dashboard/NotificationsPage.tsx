import { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Bell, CheckCheck, Check, Info, CircleCheck, AlertTriangle, CircleX, Inbox } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';

import { useCustomerNotifications } from '@/lib/dashboardQueries';
import { useAuthStore } from '@/stores/authStore';
import { apiClient } from '@/lib/api';
import { formatDateTime } from '@/lib/format';
import { TableSkeleton, EmptyState } from '@/components/ui/Feedback';

const typeConfig: Record<string, { icon: typeof Bell; wrap: string }> = {
  info: { icon: Info, wrap: 'bg-blue-50 text-blue-700 ring-1 ring-blue-100' },
  success: { icon: CircleCheck, wrap: 'bg-success-light text-success-dark ring-1 ring-green-100' },
  warning: { icon: AlertTriangle, wrap: 'bg-amber-50 text-amber-700 ring-1 ring-amber-100' },
  error: { icon: CircleX, wrap: 'bg-error-light text-error-dark ring-1 ring-red-100' },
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
    try { await apiClient.patch('/notifications/read-all', {}); refresh(); } finally { setBusyAll(false); }
  };

  const markOneRead = async (id: string) => {
    setBusyId(id);
    try { await apiClient.patch(`/notifications/${id}/read`, {}); refresh(); } finally { setBusyId(null); }
  };

  return (
    <motion.div initial={reduceMotion ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.28 }} className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-col gap-4 rounded-[24px] border border-line bg-white p-5 shadow-card sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex items-start gap-4">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-charcoal text-champagne-300">
            <Bell className="h-5 w-5" />
          </span>
          <div>
            <p className="font-display text-xl font-semibold text-charcoal">Your inbox</p>
            <p className="mt-1 text-sm text-muted">
              {unread > 0 ? <><span className="font-semibold text-charcoal">{unread}</span> unread notification{unread === 1 ? '' : 's'}</> : 'You are all caught up.'}
            </p>
          </div>
        </div>
        {unread > 0 && (
          <button onClick={markAllRead} disabled={busyAll} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-full border border-line bg-white px-4 py-2 text-[12px] font-medium text-charcoal transition-colors hover:border-champagne-300 disabled:opacity-60">
            <CheckCheck className="h-4 w-4" /> Mark all read
          </button>
        )}
      </div>

      <div className="flex items-center gap-2">
        {(['all', 'unread'] as const).map((v) => (
          <button
            key={v}
            onClick={() => setFilter(v)}
            className={`rounded-full px-4 py-2 text-[12px] font-medium transition-all ${filter === v ? 'bg-charcoal text-ivory-100 shadow-sm' : 'border border-line bg-white text-charcoal-700 hover:border-champagne-300'}`}
          >
            {v === 'all' ? `All (${list.length})` : `Unread (${unread})`}
          </button>
        ))}
      </div>

      {isLoading ? (
        <TableSkeleton rows={4} />
      ) : visible.length === 0 ? (
        <EmptyState
          icon={<Inbox className="h-6 w-6" />}
          title={filter === 'unread' ? 'No unread notifications' : 'No notifications yet'}
          description={filter === 'unread' ? 'New updates from the studio will appear here.' : 'Messages and updates from the studio will appear here.'}
        />
      ) : (
        <ul className="space-y-3">
          {visible.map((n, i) => {
            const cfg = typeConfig[n.type] ?? typeConfig.info;
            const Icon = cfg.icon;
            const busy = busyId === n.id;
            return (
              <motion.li
                key={n.id}
                initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, delay: Math.min(i * 0.02, 0.2) }}
                className={`rounded-2xl border p-4 transition-all sm:p-5 ${!isUnread(n) ? 'border-line bg-white' : 'border-champagne-200/80 bg-gradient-to-r from-champagne-50/50 to-white shadow-sm'}`}
              >
                <div className="flex items-start gap-4">
                  <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${cfg.wrap}`}>
                    <Icon className="h-4.5 w-4.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className={`text-[14px] font-semibold ${!isUnread(n) ? 'text-charcoal-800' : 'text-charcoal'}`}>{n.title}</p>
                        {isUnread(n) && <span className="inline-flex items-center rounded-full bg-champagne-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-champagne-800">New</span>}
                      </div>
                      <p className="text-[11px] text-muted whitespace-nowrap">{formatDateTime(n.created_at)}</p>
                    </div>
                    <p className="mt-2 text-[13px] leading-7 text-charcoal-700">{n.body}</p>
                    <div className="mt-4 flex flex-wrap items-center gap-3">
                      {n.link && (
                        <a href={n.link} onClick={() => { if (isUnread(n)) void markOneRead(n.id); }} className="inline-flex items-center gap-1.5 rounded-full bg-charcoal px-3 py-1.5 text-[11px] font-medium text-ivory-100 transition-colors hover:bg-charcoal-800">
                          Open conversation
                        </a>
                      )}
                      {isUnread(n) && (
                        <button
                          onClick={() => markOneRead(n.id)}
                          disabled={busy}
                          className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1.5 text-[11px] font-medium text-charcoal transition-colors hover:border-champagne-300 disabled:opacity-60"
                        >
                          <Check className="h-3.5 w-3.5" /> Mark read
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </motion.li>
            );
          })}
        </ul>
      )}
    </motion.div>
  );
}
