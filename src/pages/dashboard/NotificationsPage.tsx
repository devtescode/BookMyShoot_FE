import { useState, type MouseEvent } from 'react';
import { Bell, CheckCheck, Info, CircleCheck, AlertTriangle, CircleX, Inbox } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { useCustomerNotifications } from '@/lib/dashboardQueries';
import { useAuthStore } from '@/stores/authStore';
import { apiClient } from '@/lib/api';
import { formatDateTime } from '@/lib/format';
import { TableSkeleton, EmptyState } from '@/components/ui/Feedback';
import { Button } from '@/components/ui/Button';

const PAGE_SIZE = 4;
const focusRing =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta';

const types: Record<string, { icon: typeof Bell; label: string; tone: string }> = {
  info: { icon: Info, label: 'Update', tone: 'bg-blush text-espresso' },
  success: { icon: CircleCheck, label: 'Confirmed', tone: 'bg-success-light text-success-dark' },
  warning: { icon: AlertTriangle, label: 'Attention', tone: 'bg-blush-100 text-terracotta-700' },
  error: { icon: CircleX, label: 'Action needed', tone: 'bg-error-light text-error-dark' },
};

export function NotificationsPage() {
  const customer = useAuthStore((s) => s.customer);
  const queryClient = useQueryClient();
  const { data: notifications, isLoading, isError, refetch } = useCustomerNotifications(customer?.id);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState('');

  const list = [...(notifications ?? [])].sort((a, b) => b.created_at.localeCompare(a.created_at));
  const isUnread = (n: { read?: boolean; is_read?: boolean }) => !(n.read ?? n.is_read);
  const unread = list.filter(isUnread).length;
  const filtered = filter === 'unread' ? list.filter(isUnread) : list;
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const visible = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  // `key` is a notification id, or 'all'.
  const markRead = async (key: string) => {
    setBusy(key);
    setError('');
    try {
      await apiClient.patch(key === 'all' ? '/notifications/read-all' : `/notifications/${key}/read`, {});
      await queryClient.invalidateQueries({ queryKey: ['customer-notifications', customer?.id] });
    } catch {
      setError('We couldn\'t mark that as read. Please try again.');
    } finally {
      setBusy(null);
    }
  };

  // Finish saving before leaving, so the page change doesn't cancel the request.
  const openLink = async (e: MouseEvent, id: string, link: string) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    await markRead(id);
    window.location.assign(link);
  };

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6">
      <header className="flex flex-col items-start gap-5 rounded-3xl border border-line bg-white p-6 shadow-card sm:flex-row sm:items-end sm:justify-between sm:p-10">
        <div>
          <h1 className="font-display text-4xl font-light text-espresso sm:text-5xl">Notifications</h1>
          <p className="mt-3 text-base text-muted" aria-live="polite">
            {isLoading || isError
              ? 'Updates from the studio.'
              : unread > 0
                ? `${unread} unread ${unread === 1 ? 'update' : 'updates'} from the studio.`
                : 'You\'re all caught up.'}
          </p>
        </div>
        {unread > 0 && (
          <Button size="sm" onClick={() => markRead('all')} loading={busy === 'all'} disabled={busy !== null}>
            <CheckCheck className="h-4 w-4" aria-hidden="true" /> Mark all read
          </Button>
        )}
      </header>

      <div className="flex gap-2" role="group" aria-label="Filter notifications">
        {(['all', 'unread'] as const).map((v) => (
          <button
            key={v}
            type="button"
            aria-pressed={filter === v}
            onClick={() => { setFilter(v); setPage(1); }}
            className={`min-h-11 rounded-full px-5 text-sm font-medium ${focusRing} ${filter === v ? 'border border-blush-300 bg-blush text-espresso' : 'border border-line bg-white text-espresso'}`}
          >
            {v === 'all' ? `All ${list.length}` : `Unread ${unread}`}
          </button>
        ))}
      </div>

      {error && <p role="alert" className="rounded-2xl bg-error-light p-4 text-sm text-error-dark">{error}</p>}

      {isLoading ? (
        <TableSkeleton rows={4} />
      ) : isError ? (
        <EmptyState
          title="We couldn't load your notifications"
          description="Please try again in a moment."
          action={<Button onClick={() => refetch()}>Try again</Button>}
        />
      ) : visible.length === 0 ? (
        <EmptyState
          icon={<Inbox className="h-6 w-6" />}
          title={filter === 'unread' ? 'No unread notifications' : 'No notifications yet'}
          description="Booking updates and studio messages appear here."
        />
      ) : (
        <ul className="space-y-3">
          {visible.map((n) => {
            const { icon: Icon, label, tone } = types[n.type] ?? types.info;
            const fresh = isUnread(n);
            return (
              <li key={n.id} className={`flex gap-4 rounded-3xl border p-5 sm:p-6 ${fresh ? 'border-blush-300 border-l-4 border-l-terracotta bg-blush-100' : 'border-line bg-white shadow-card'}`}>
                <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${tone}`}>
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <h2 className={`break-words text-base text-espresso ${fresh ? 'font-semibold' : 'font-normal'}`}>{n.title}</h2>
                    {fresh && <span className="shrink-0 rounded-full bg-terracotta px-3 py-1 text-xs font-semibold text-white">New</span>}
                  </div>
                  <p className="mt-1 text-xs text-muted">{label}, {formatDateTime(n.created_at)}</p>
                  <p className="mt-3 break-words text-sm leading-6 text-espresso">{n.body}</p>

                  {(n.link || fresh) && (
                    <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
                      {n.link && (
                        <a
                          href={n.link}
                          onClick={fresh ? (e) => void openLink(e, n.id, n.link as string) : undefined}
                          className={`inline-flex min-h-11 items-center rounded-full bg-terracotta px-5 text-sm font-semibold text-white hover:bg-terracotta-600 ${focusRing}`}
                        >
                          View details
                        </a>
                      )}
                      {fresh && (
                        <button
                          type="button"
                          onClick={() => markRead(n.id)}
                          disabled={busy !== null}
                          className={`min-h-11 text-sm font-semibold text-terracotta underline underline-offset-4 hover:text-terracotta-600 disabled:opacity-60 ${focusRing}`}
                        >
                          {busy === n.id ? 'Saving.' : 'Mark read'}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {!isLoading && !isError && pages > 1 && (
        <nav aria-label="Notification pages" className="flex items-center justify-between gap-3">
          <Button variant="ghost" size="sm" disabled={current === 1} onClick={() => setPage(current - 1)}>Previous</Button>
          <p className="text-sm text-muted" aria-live="polite">Page {current} of {pages}</p>
          <Button variant="ghost" size="sm" disabled={current === pages} onClick={() => setPage(current + 1)}>Next</Button>
        </nav>
      )}
    </div>
  );
}
