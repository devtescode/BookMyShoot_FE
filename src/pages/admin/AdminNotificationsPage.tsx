import { useMemo, useState } from 'react';
import { Bell, Send } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { useAllCustomersForAdmin } from '@/lib/dashboardQueries';
import { adminApiClient as apiClient } from '@/lib/api';
import { formatDateTime } from '@/lib/format';
import { TableSkeleton, EmptyState } from '@/components/ui/Feedback';
import { Button, Input, Textarea, Select } from '@/components/ui/Button';

interface SentNotification {
  id: string;
  title: string;
  body: string;
  created_at: string;
  recipients: number;
}

export function AdminNotificationsPage() {
  const { data: customers, isLoading } = useAllCustomersForAdmin();
  const queryClient = useQueryClient();
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [type, setType] = useState<'info' | 'success' | 'warning' | 'error'>('info');
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [sentLog, setSentLog] = useState<SentNotification[]>([]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) { setError('A title and message are required'); return; }
    if ((customers ?? []).length === 0) { setError('There are no customers to notify yet.'); return; }
    setSending(true); setError('');
    try {
      await apiClient.post('/admin/notifications/broadcast', { title: title.trim(), body: body.trim(), type });
      setSentLog((log) => [{ id: `${Date.now()}`, title: title.trim(), body: body.trim(), created_at: new Date().toISOString(), recipients: (customers ?? []).length }, ...log]);
      setTitle(''); setBody(''); setType('info');
      setMessage(`Sent to ${(customers ?? []).length} customer${(customers ?? []).length === 1 ? '' : 's'}.`);
      queryClient.invalidateQueries({ queryKey: ['customer-notifications'] });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send the notification. Try again.');
    } finally { setSending(false); }
  };

  const recent = useMemo(() => sentLog.slice(0, 5), [sentLog]);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-3xl font-semibold text-charcoal">Notifications</h1>
        <p className="mt-1 text-sm text-muted">Send in-app announcements to your customers.</p>
      </div>
      <form onSubmit={send} className="space-y-5 rounded-2xl border border-line bg-white p-8 shadow-card">
        <div className="grid gap-5 sm:grid-cols-3">
          <div className="sm:col-span-2"><Input label="Title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Spring offer now live" /></div>
          <Select label="Type" value={type} onChange={(e) => setType(e.target.value as typeof type)}>
            <option value="info">Info</option><option value="success">Success</option><option value="warning">Warning</option><option value="error">Error</option>
          </Select>
        </div>
        <Textarea label="Message" rows={4} value={body} onChange={(e) => setBody(e.target.value)} placeholder="What should customers know?" />
        {message && <p className="rounded-xl bg-success-light px-4 py-3 text-sm text-success-dark">{message}</p>}
        {error && <p className="rounded-xl bg-error-light px-4 py-3 text-sm text-error-dark">{error}</p>}
        <Button type="submit" loading={sending}><Send className="h-4 w-4" /> Send to all customers</Button>
      </form>
      <section className="rounded-2xl border border-line bg-white p-6 shadow-card">
        <h2 className="font-display text-lg font-semibold text-charcoal">Recently sent</h2>
        {recent.length === 0 ? <div className="mt-4"><EmptyState icon={<Bell className="h-6 w-6" />} title="Nothing sent yet" description="Announcements you send appear here and in every customer's notification centre." /></div> : (
          <ul className="mt-4 divide-y divide-line">{recent.map((n) => (<li key={n.id} className="py-3"><div className="flex items-center justify-between gap-4"><p className="text-sm font-medium text-charcoal">{n.title}</p><p className="text-xs text-muted">{n.recipients} recipients</p></div><p className="mt-0.5 text-xs text-muted">{formatDateTime(n.created_at)}</p></li>))}</ul>
        )}
      </section>
      {isLoading && <TableSkeleton rows={2} />}
    </div>
  );
}
