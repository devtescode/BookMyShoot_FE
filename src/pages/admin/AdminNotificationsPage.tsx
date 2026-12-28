import { useMemo, useState } from 'react';
import {
  Bell, Send, Info, CircleCheck, AlertTriangle, CircleX,
  Users, Check, X, Pencil, Trash2,
} from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { useAdminAnnouncements, useAllCustomersForAdmin, useAdminNotifications } from '@/lib/dashboardQueries';
import { adminApiClient as apiClient } from '@/lib/api';
import type { AdminAnnouncement } from '@/lib/types';
import { formatDateTime } from '@/lib/format';
import { EmptyState } from '@/components/ui/Feedback';
import { Button, Input, Textarea, Select } from '@/components/ui/Button';

const TYPES = [
  { value: 'info', label: 'Info', icon: Info, tone: 'bg-blue-50 text-blue-700' },
  { value: 'success', label: 'Success', icon: CircleCheck, tone: 'bg-success-light text-success-dark' },
  { value: 'warning', label: 'Warning', icon: AlertTriangle, tone: 'bg-amber-50 text-amber-700' },
  { value: 'error', label: 'Alert', icon: CircleX, tone: 'bg-error-light text-error-dark' },
] as const;

type NotificationType = AdminAnnouncement['type'];

export function AdminNotificationsPage() {
  const { data: customers, isLoading } = useAllCustomersForAdmin();
  const { data: announcements, isLoading: loadingAnnouncements } = useAdminAnnouncements();
  const { data: inboxNotifications } = useAdminNotifications();
  const queryClient = useQueryClient();

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [type, setType] = useState<NotificationType>('info');
  const [audience, setAudience] = useState<'all' | 'selected'>('all');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [resultLimit, setResultLimit] = useState(8);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [notifPage, setNotifPage] = useState(1);

  const query = search.trim().toLowerCase();
  const matches = useMemo(() => {
    if (!query) return [];
    return (customers ?? []).filter((c) =>
      `${c.first_name} ${c.last_name} ${c.email}`.toLowerCase().includes(query)
    );
  }, [customers, query]);
  const shownCustomers = matches.slice(0, resultLimit);
  const selectedCustomers = (customers ?? []).filter((c) => selectedIds.includes(c.id));
  const editingAnnouncement = announcements?.find((a) => a.id === editingId);

  const audienceLabel = audience === 'all'
    ? `All customers (${(customers ?? []).length})`
    : `${selectedCustomers.length} selected customer${selectedCustomers.length === 1 ? '' : 's'}`;

  const updateSearch = (value: string) => {
    setSearch(value);
    setResultLimit(8);
  };

  const toggleCustomer = (id: string) => {
    setSelectedIds((ids) => ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]);
    setMessage('');
    setError('');
  };

  const selectAllMatches = () => {
    setSelectedIds((ids) => Array.from(new Set([...ids, ...matches.map((c) => c.id)])));
    setMessage('');
    setError('');
  };

  const resetForm = () => {
    setTitle('');
    setBody('');
    setType('info');
    setAudience('all');
    setSelectedIds([]);
    setSearch('');
    setResultLimit(8);
    setEditingId(null);
  };

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-notifications'] });
    queryClient.invalidateQueries({ queryKey: ['customer-notifications'] });
  };

  const startEdit = (item: AdminAnnouncement) => {
    setEditingId(item.id);
    setTitle(item.title);
    setBody(item.body);
    setType(item.type);
    setMessage('');
    setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    if (!title.trim()) { setError('A title is required'); return; }
    if (!body.trim()) { setError('A message is required'); return; }
    if (!editingId && audience === 'selected' && selectedIds.length === 0) {
      setError('Select at least one customer');
      return;
    }

    setSending(true);
    try {
      if (editingId) {
        await apiClient.patch(`/admin/notifications/${editingId}`, {
          title: title.trim(),
          body: body.trim(),
          type,
        });
        setMessage('Announcement updated in every recipient’s inbox.');
      } else {
        const payload = audience === 'all'
          ? { title: title.trim(), body: body.trim(), type, all: true }
          : { title: title.trim(), body: body.trim(), type, customer_ids: selectedIds };
        const res = await apiClient.post<{ ok: boolean; recipients: number }>('/admin/notifications/send', payload);
        setMessage(`Sent to ${res.recipients} customer${res.recipients === 1 ? '' : 's'}.`);
      }
      resetForm();
      refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the notification. Try again.');
    } finally {
      setSending(false);
    }
  };

  const remove = async (item: AdminAnnouncement) => {
    if (!window.confirm(`Delete "${item.title}"? It will be removed from every recipient's inbox.`)) return;
    setError('');
    setMessage('');
    try {
      await apiClient.del(`/admin/notifications/${item.id}`);
      if (editingId === item.id) resetForm();
      setMessage('Announcement deleted.');
      refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete the announcement. Try again.');
    }
  };

  const activeType = TYPES.find((t) => t.value === type) ?? TYPES[0];
  const TypeIcon = activeType.icon;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-champagne-700">Customer messaging</p>
          <h1 className="mt-2 font-display text-3xl font-semibold text-charcoal">Notifications</h1>
          <p className="mt-1 text-sm text-muted">Send, edit, and remove in-app announcements for your customers.</p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-4 py-2 text-xs text-muted shadow-sm">
          <Users className="h-4 w-4 text-champagne-600" />
          {isLoading ? 'Loading customers...' : `${(customers ?? []).length} customers`}
        </div>
      </div>

      {message && <p className="rounded-xl bg-success-light px-4 py-3 text-sm text-success-dark">{message}</p>}
      {error && <p className="rounded-xl bg-error-light px-4 py-3 text-sm text-error-dark">{error}</p>}

            <div className="rounded-[24px] border border-line bg-white p-6 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-champagne-700">Inbox</p>
            <h2 className="mt-2 font-display text-xl font-semibold text-charcoal">Admin notifications</h2>
            <p className="mt-1 text-sm text-muted">Unread alerts are highlighted. Special request chats stay inside each request.</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-ivory-100 px-3 py-1.5 text-xs font-medium text-charcoal ring-1 ring-line">
              {(inboxNotifications ?? []).filter((n) => !n.is_read).length} unread
            </span>
            <button type="button" onClick={async () => { await apiClient.post('/admin/message-notifications/read-all', {}); queryClient.invalidateQueries({ queryKey: ['admin-inbox-notifications'] }); }} className="rounded-full border border-line bg-white px-4 py-2 text-xs font-medium text-charcoal hover:border-champagne-300">Mark all read</button>
          </div>
        </div>
        <div className="mt-4 space-y-3">
          {(() => {
            const all = [...(inboxNotifications ?? [])].sort((a,b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
            const pageSize = 4;
            const totalPages = Math.max(1, Math.ceil(all.length / pageSize));
            const page = Math.min(notifPage, totalPages);
            const items = all.slice((page - 1) * pageSize, page * pageSize);
            if (all.length === 0) {
              return <p className="rounded-xl border border-dashed border-line bg-ivory-50 px-4 py-6 text-sm text-muted">No notifications right now.</p>;
            }
            return (
              <>
                {items.map((n) => (
                  <div key={n.id} className={`flex flex-wrap items-start justify-between gap-3 rounded-xl border px-4 py-4 transition-colors ${n.is_read ? 'border-line bg-white' : 'border-champagne-300 bg-champagne-50/50 shadow-sm'}`}>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        {!n.is_read && <span className="mt-0.5 h-2 w-2 shrink-0 rounded-full bg-champagne-500" aria-hidden="true" />}
                        <p className={`text-sm ${n.is_read ? 'font-medium text-charcoal-800' : 'font-semibold text-charcoal'}`}>{n.title}</p>
                        {!n.is_read && <span className="rounded-full bg-champagne-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide2 text-champagne-800">Unread</span>}
                      </div>
                      <p className="mt-1 text-xs leading-5 text-muted">{n.body}</p>
                      <p className="mt-1.5 text-[11px] text-muted">{formatDateTime(n.created_at)}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      {n.link && <a href={n.link} onClick={async () => { if (!n.is_read) { await apiClient.patch(`/admin/message-notifications/${n.id}/read`, {}); queryClient.invalidateQueries({ queryKey: ['admin-inbox-notifications'] }); } }} className="rounded-full bg-charcoal px-3 py-1.5 text-[11px] font-medium text-ivory-100 hover:bg-charcoal-800">Open</a>}
                      {!n.is_read && <button type="button" onClick={async () => { await apiClient.patch(`/admin/message-notifications/${n.id}/read`, {}); queryClient.invalidateQueries({ queryKey: ['admin-inbox-notifications'] }); }} className="rounded-full border border-line px-3 py-1.5 text-[11px] font-medium text-charcoal hover:border-champagne-300">Mark read</button>}
                    </div>
                  </div>
                ))}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
                  <p className="text-xs text-muted">Showing {(page - 1) * pageSize + 1}-{Math.min(page * pageSize, all.length)} of {all.length}</p>
                  <div className="flex items-center gap-2">
                    <button type="button" disabled={page <= 1} onClick={() => setNotifPage((p) => Math.max(1, p - 1))} className="rounded-full border border-line px-3 py-1.5 text-xs font-medium text-charcoal disabled:opacity-40">Previous</button>
                    <span className="text-xs text-muted">Page {page} / {totalPages}</span>
                    <button type="button" disabled={page >= totalPages} onClick={() => setNotifPage((p) => Math.min(totalPages, p + 1))} className="rounded-full border border-line px-3 py-1.5 text-xs font-medium text-charcoal disabled:opacity-40">Next</button>
                  </div>
                </div>
              </>
            );
          })()}
        </div>
      </div>

<div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <form onSubmit={submit} className="space-y-5 rounded-[24px] border border-line bg-white p-6 shadow-card sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-champagne-700">
                {editingId ? 'Edit announcement' : 'Compose'}
              </p>
              <h2 className="mt-2 font-display text-xl font-semibold text-charcoal">
                {editingId ? 'Update announcement' : 'New announcement'}
              </h2>
            </div>
            {editingId && (
              <button
                type="button"
                onClick={() => { resetForm(); setMessage(''); setError(''); }}
                className="rounded-full border border-line px-4 py-2 text-xs font-medium text-muted transition-colors hover:border-champagne-300 hover:text-charcoal"
              >
                Cancel edit
              </button>
            )}
          </div>

          {editingId ? (
            <div className="rounded-xl border border-champagne-200 bg-champagne-50/50 p-4 text-xs leading-6 text-charcoal-700">
              You are editing an existing announcement. Recipients cannot be changed, but your edits will update the message for all{' '}
              <span className="font-semibold">{editingAnnouncement?.recipient_count ?? 0}</span> recipients.
            </div>
          ) : (
            <div>
              <label className="mb-2 block text-sm font-medium text-charcoal">Audience</label>
              <div className="grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => { setAudience('all'); setMessage(''); setError(''); }}
                  className={`rounded-xl border p-4 text-left transition-all ${audience === 'all' ? 'border-champagne-400 bg-champagne-50/50 ring-1 ring-champagne-300' : 'border-line bg-white hover:border-champagne-300'}`}
                >
                  <p className="text-sm font-medium text-charcoal">Everyone</p>
                  <p className="mt-1 text-xs text-muted">Send to all {(customers ?? []).length} customers</p>
                </button>
                <button
                  type="button"
                  onClick={() => { setAudience('selected'); setMessage(''); setError(''); }}
                  className={`rounded-xl border p-4 text-left transition-all ${audience === 'selected' ? 'border-champagne-400 bg-champagne-50/50 ring-1 ring-champagne-300' : 'border-line bg-white hover:border-champagne-300'}`}
                >
                  <p className="text-sm font-medium text-charcoal">Selected customers</p>
                  <p className="mt-1 text-xs text-muted">Choose specific recipients below</p>
                </button>
              </div>
            </div>
          )}

          {!editingId && audience === 'selected' && (
            <div className="rounded-xl border border-line bg-ivory-50/60 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-sm font-medium text-charcoal">Recipients</label>
                <div className="flex items-center gap-3">
                  {selectedCustomers.length > 0 && (
                    <button
                      type="button"
                      onClick={() => { setSelectedIds([]); setMessage(''); setError(''); }}
                      className="text-xs font-medium text-muted underline-offset-2 hover:text-error hover:underline"
                    >
                      Clear selection
                    </button>
                  )}
                  <span className="text-xs text-muted">{selectedCustomers.length} selected</span>
                </div>
              </div>

              {selectedCustomers.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {selectedCustomers.map((c) => (
                    <span key={c.id} className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-champagne-300 bg-white py-1 pl-3 pr-1.5 text-xs text-charcoal">
                      <span className="truncate">{c.first_name} {c.last_name}</span>
                      <button
                        type="button"
                        onClick={() => toggleCustomer(c.id)}
                        aria-label={`Remove ${c.first_name} ${c.last_name}`}
                        className="flex h-5 w-5 items-center justify-center rounded-full text-muted transition-colors hover:bg-error-light hover:text-error"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              <div className="mt-4">
                <Input
                  label="Find a customer"
                  value={search}
                  onChange={(e) => updateSearch(e.target.value)}
                  placeholder="Type a name or email to search..."
                />
              </div>

              {!query ? (
                <p className="mt-3 rounded-lg border border-dashed border-line bg-white/70 px-4 py-5 text-center text-xs text-muted">
                  Type a name or email above to find customers.
                </p>
              ) : (
                <>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs text-muted">
                      {matches.length === 0
                        ? 'No customers match your search.'
                        : `Showing ${Math.min(shownCustomers.length, matches.length)} of ${matches.length} match${matches.length === 1 ? '' : 'es'}`}
                    </p>
                    {matches.length > 0 && (
                      <button
                        type="button"
                        onClick={selectAllMatches}
                        className="text-xs font-medium text-champagne-800 underline-offset-2 hover:underline"
                      >
                        Select all {matches.length} match{matches.length === 1 ? '' : 'es'}
                      </button>
                    )}
                  </div>

                  {shownCustomers.length > 0 && (
                    <>
                      <div className="mt-2 max-h-56 space-y-2 overflow-y-auto pr-1">
                        {shownCustomers.map((c) => {
                          const checked = selectedIds.includes(c.id);
                          return (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() => toggleCustomer(c.id)}
                              className={`flex w-full items-center gap-3 rounded-lg border p-3 text-left transition-colors ${checked ? 'border-champagne-300 bg-white' : 'border-transparent bg-white/70 hover:border-line'}`}
                            >
                              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border text-xs font-semibold ${checked ? 'border-champagne-400 bg-champagne-50 text-champagne-800' : 'border-line text-charcoal-700'}`}>
                                {checked ? <Check className="h-4 w-4" /> : `${c.first_name[0] ?? ''}${c.last_name[0] ?? ''}`.toUpperCase()}
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-sm font-medium text-charcoal">{c.first_name} {c.last_name}</span>
                                <span className="block truncate text-xs text-muted">{c.email}</span>
                              </span>
                            </button>
                          );
                        })}
                      </div>
                      {matches.length > shownCustomers.length && (
                        <button
                          type="button"
                          onClick={() => setResultLimit((n) => n + 8)}
                          className="mt-3 w-full rounded-lg border border-line bg-white py-2 text-xs font-medium text-charcoal transition-colors hover:border-champagne-300"
                        >
                          Show more ({matches.length - shownCustomers.length} remaining)
                        </button>
                      )}
                    </>
                  )}
                </>
              )}
            </div>
          )}

          <div className="grid gap-5 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <Input label="Title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Spring offer now live" />
            </div>
            <Select label="Type" value={type} onChange={(e) => { setType(e.target.value as NotificationType); setMessage(''); setError(''); }}>
              {TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
            </Select>
          </div>

          <Textarea label="Message" rows={4} value={body} onChange={(e) => setBody(e.target.value)} placeholder="What should customers know?" />

          <div className="flex flex-col gap-3 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-muted">
              {editingId ? 'Applies to all recipients' : 'Recipients'}:{' '}
              <span className="font-medium text-charcoal">{editingId ? 'Existing recipients' : audienceLabel}</span>
            </p>
            <Button type="submit" loading={sending} className="sm:min-w-[200px]">
              {editingId ? <Pencil className="h-4 w-4" /> : <Send className="h-4 w-4" />}
              {editingId ? 'Save changes' : 'Send notification'}
            </Button>
          </div>
        </form>

        <aside className="space-y-5">
          <div className="rounded-[24px] border border-line bg-white p-6 shadow-card">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-champagne-700">Live preview</p>
            <p className="mt-2 text-sm text-muted">This is how it will look in the customer dashboard.</p>
            <div className="mt-5 rounded-2xl border border-line bg-ivory-50/50 p-4">
              <div className="flex items-start gap-3">
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${activeType.tone}`}>
                  <TypeIcon className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-charcoal">{title.trim() || 'Notification title'}</p>
                  <p className="mt-1 text-sm leading-6 text-muted">{body.trim() || 'Your message will appear here.'}</p>
                  <p className="mt-2 text-xs text-muted">Just now</p>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-[24px] border border-line bg-white p-6 shadow-card">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-lg font-semibold text-charcoal">Sent announcements</h2>
              {announcements && announcements.length > 0 && (
                <span className="rounded-full bg-ivory-200 px-2 py-0.5 text-xs font-medium text-charcoal-700">
                  {announcements.length}
                </span>
              )}
            </div>

            {loadingAnnouncements ? (
              <p className="mt-4 text-sm text-muted">Loading announcements...</p>
            ) : !announcements || announcements.length === 0 ? (
              <div className="mt-4">
                <EmptyState icon={<Bell className="h-6 w-6" />} title="Nothing sent yet" description="Announcements you send appear here and in every recipient's inbox." />
              </div>
            ) : (
              <ul className="mt-4 divide-y divide-line">
                {announcements.slice(0, 8).map((n) => {
                  const cfg = TYPES.find((t) => t.value === n.type) ?? TYPES[0];
                  const Icon = cfg.icon;
                  return (
                    <li key={n.id} className={`py-3 ${editingId === n.id ? 'rounded-lg bg-champagne-50/70 px-2' : ''}`}>
                      <div className="flex items-start gap-3">
                        <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${cfg.tone}`}>
                          <Icon className="h-3.5 w-3.5" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-charcoal">{n.title}</p>
                          <p className="mt-0.5 line-clamp-2 text-xs leading-5 text-muted">{n.body}</p>
                          <p className="mt-1 text-xs text-muted">
                            {n.audience === 'all' ? 'Everyone' : `${n.recipient_count} selected`} · {n.recipient_count} sent · {formatDateTime(n.created_at)}
                          </p>
                        </div>
                      </div>
                      <div className="mt-2 flex items-center gap-2 pl-11">
                        <button
                          type="button"
                          onClick={() => startEdit(n)}
                          className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium text-charcoal transition-colors hover:bg-ivory-200"
                        >
                          <Pencil className="h-3 w-3" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => remove(n)}
                          className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium text-muted transition-colors hover:bg-error-light hover:text-error"
                        >
                          <Trash2 className="h-3 w-3" /> Delete
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
