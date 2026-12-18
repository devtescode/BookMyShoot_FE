import { useMemo } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Bell, CheckCheck } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { useCustomerNotifications } from '@/lib/dashboardQueries';
import { useAuthStore } from '@/stores/authStore';
import { apiClient } from '@/lib/api';
import { formatDateTime } from '@/lib/format';
import { TableSkeleton, EmptyState } from '@/components/ui/Feedback';

const typeStyles: Record<string, string> = {
  info: 'bg-ivory-200 text-charcoal-700',
  success: 'bg-success-light text-success-dark',
  warning: 'bg-amber-50 text-amber-700',
  error: 'bg-error-light text-error-dark',
};

export function NotificationsPage() {
  const customer = useAuthStore((s) => s.customer);
  const queryClient = useQueryClient();
  const { data: notifications, isLoading } = useCustomerNotifications(customer?.id);
  const reduceMotion = useReducedMotion();
  const list = useMemo(() => notifications ?? [], [notifications]);
  const unread = list.filter((n) => !n.read).length;

  const markAllRead = async () => {
    if (!customer || unread === 0) return;
    await apiClient.patch('/notifications/read-all', {});
    queryClient.invalidateQueries({ queryKey: ['customer-notifications', customer.id] });
  };

  return (
    <motion.div initial={reduceMotion ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.28 }} className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted">
          {unread > 0 ? (
            <span><span className="font-semibold text-charcoal">{unread}</span> unread notification{unread === 1 ? '' : 's'}</span>
          ) : (
            'You are all caught up.'
          )}
        </p>
        {unread > 0 && (
          <button onClick={markAllRead} className="inline-flex min-h-10 items-center justify-center gap-2 self-start rounded-full border border-line bg-white px-4 py-2 text-[12px] font-medium text-charcoal transition-colors hover:border-champagne-300">
            <CheckCheck className="h-4 w-4" /> Mark all read
          </button>
        )}
      </div>
      {isLoading ? (
        <TableSkeleton rows={4} />
      ) : list.length === 0 ? (
        <EmptyState icon={<Bell className="h-6 w-6" />} title="No notifications yet" description="Messages and updates from the studio will appear here." />
      ) : (
        <ul className="space-y-3">
          {list.map((n, i) => (
            <motion.li
              key={n.id}
              initial={reduceMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22, delay: i * 0.02 }}
              className={`flex items-start gap-4 rounded-2xl border p-5 transition-colors ${
                n.read ? 'border-line bg-white' : 'border-champagne-200 bg-champagne-50/40'
              }`}
            >
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${typeStyles[n.type] ?? typeStyles.info}`}>
                <Bell className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-3">
                  <p className={`text-[13px] font-semibold ${n.read ? 'text-charcoal-800' : 'text-charcoal'}`}>{n.title}</p>
                  <div className="flex items-center gap-2 shrink-0">
                    {!n.read && <span className="mt-1 h-2 w-2 rounded-full bg-champagne-500" aria-label="Unread" />}
                    <p className="text-[11px] text-muted whitespace-nowrap">{formatDateTime(n.created_at)}</p>
                  </div>
                </div>
                <p className="mt-1.5 text-[13px] leading-relaxed text-charcoal-700">{n.body}</p>
              </div>
            </motion.li>
          ))}
        </ul>
      )}
    </motion.div>
  );
}
