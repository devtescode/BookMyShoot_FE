import { useMemo, useState } from 'react';
import { Search, UserRound } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { useAllCustomersForAdmin, useAllBookingsForAdmin, useAllPaymentsForAdmin } from '@/lib/dashboardQueries';
import { adminApiClient as apiClient } from '@/lib/api';
import { formatPrice, formatDateTime } from '@/lib/format';
import type { Customer } from '@/lib/types';
import { TableSkeleton, EmptyState } from '@/components/ui/Feedback';
import { Button } from '@/components/ui/Button';
import { Modal, ConfirmDialog } from '@/components/ui/Modal';
import { Lightbox, useImageViewer } from '@/components/Lightbox';

function initialsFor(customer: Pick<Customer, 'first_name' | 'last_name'>) {
  return `${customer.first_name?.[0] ?? ''}${customer.last_name?.[0] ?? ''}`.toUpperCase() || '?';
}

function CustomerAvatar({
  customer,
  className = 'h-10 w-10 text-xs',
  onPreview,
}: {
  customer: Pick<Customer, 'first_name' | 'last_name' | 'avatar_url'>;
  className?: string;
  onPreview?: () => void;
}) {
  const [broken, setBroken] = useState(false);
  const src = customer.avatar_url?.trim();
  const name = [customer.first_name, customer.last_name].filter(Boolean).join(' ');
  if (src && !broken) {
    const img = (
      <img
        key={src}
        src={src}
        alt={name}
        onError={() => setBroken(true)}
        className={`${className} rounded-full border border-line object-cover bg-blush-100`}
      />
    );
    if (onPreview) {
      return (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onPreview();
          }}
          onKeyDown={(e) => e.stopPropagation()}
          aria-label={`View ${name || 'customer'}'s photo`}
          className="shrink-0 cursor-zoom-in rounded-full transition-shadow hover:ring-2 hover:ring-terracotta/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-terracotta"
        >
          {img}
        </button>
      );
    }
    return img;
  }
  return (
    <div className={`${className} flex items-center justify-center rounded-full border border-blush-300 bg-blush font-semibold text-espresso`}>
      {initialsFor(customer) || <UserRound className="h-4 w-4" />}
    </div>
  );
}

export function AdminCustomersPage() {
  const { data: customers, isLoading } = useAllCustomersForAdmin();
  const { data: bookings } = useAllBookingsForAdmin();
  const { data: payments } = useAllPaymentsForAdmin();
  const queryClient = useQueryClient();
  const { viewerProps, openViewer } = useImageViewer();

  const [search, setSearch] = useState('');
  const [regFrom, setRegFrom] = useState('');
  const [detail, setDetail] = useState<Customer | null>(null);
  const [suspendTarget, setSuspendTarget] = useState<Customer | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const filtered = useMemo(() => {
    let list = [...(customers ?? [])];
    const q = search.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (c) =>
          `${c.first_name} ${c.last_name}`.toLowerCase().includes(q) ||
          c.email.toLowerCase().includes(q)
      );
    }
    if (regFrom) list = list.filter((c) => c.created_at.slice(0, 10) >= regFrom);
    return list;
  }, [customers, search, regFrom]);

  const customerBookings = useMemo(
    () => (detail ? (bookings ?? []).filter((b) => b.customer_id === detail.id) : []),
    [bookings, detail]
  );
  const customerPayments = useMemo(
    () => (detail ? (payments ?? []).filter((p) => p.customer_id === detail.id) : []),
    [payments, detail]
  );
  const customerSpend = customerPayments
    .filter((p) => p.payment_status === 'successful')
    .reduce((s, p) => s + p.amount_pence, 0);

  const previewAvatar = (customer: Customer, list: Customer[]) => {
    const toImage = (c: Customer) => ({
      id: c.id,
      image_url: c.avatar_url!.trim(),
      title: [c.first_name, c.last_name].filter(Boolean).join(' ') || 'Customer',
      caption: c.email || undefined,
    });
    const images = list.filter((c) => c.avatar_url?.trim()).map(toImage);
    let index = images.findIndex((x) => x.id === customer.id);
    if (index < 0 && customer.avatar_url?.trim()) {
      images.unshift(toImage(customer));
      index = 0;
    }
    if (index >= 0) openViewer(images, index);
  };

  const openDetailPreview = detail ? () => previewAvatar(detail, filtered) : undefined;

  const toggleSuspension = async () => {
    if (!suspendTarget) return;
    setSaving(true);
    setError('');
    const next = suspendTarget.account_status === 'active' ? 'suspended' : 'active';
    try {
      await apiClient.patch(`/admin/customers/${suspendTarget.id}`, { account_status: next });
      setSuspendTarget(null);
      setDetail(null);
      queryClient.invalidateQueries({ queryKey: ['admin-customers'] });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update the account. Try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="font-display text-3xl font-semibold text-espresso">Customers</h1>
        <p className="mt-1 text-sm text-muted">Everyone registered with the studio.</p>
      </div>

      <div className="flex flex-wrap items-end gap-4">
        <div className="relative min-w-56 flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or email…"
            className="w-full rounded-xl border border-line bg-white py-3 pl-11 pr-4 text-sm text-espresso placeholder:text-muted focus:border-terracotta focus:outline-none focus:ring-2 focus:ring-terracotta/20"
          />
        </div>
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-espresso">Registered from</span>
          <input
            type="date"
            value={regFrom}
            onChange={(e) => setRegFrom(e.target.value)}
            className="rounded-xl border border-line bg-white px-4 py-3 text-sm text-espresso focus:border-terracotta focus:outline-none focus:ring-2 focus:ring-terracotta/20"
          />
        </label>
      </div>

      {isLoading ? (
        <TableSkeleton rows={5} />
      ) : filtered.length === 0 ? (
        <EmptyState title="No customers found" description="Adjust the search or registration filter." />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-line bg-white text-espresso shadow-card">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-line bg-cream text-xs uppercase tracking-wide2 text-muted">
                <th className="px-6 py-4 font-medium">Customer</th>
                <th className="px-6 py-4 font-medium">Email</th>
                <th className="px-6 py-4 font-medium">Registered</th>
                <th className="px-6 py-4 font-medium">Bookings</th>
                <th className="px-6 py-4 font-medium">Status</th>
                <th className="px-6 py-4 font-medium text-right">Manage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {filtered.map((c) => {
                const count = (bookings ?? []).filter((b) => b.customer_id === c.id).length;
                return (
                  <tr key={c.id} className="hover:bg-ivory-100/60">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <CustomerAvatar customer={c} onPreview={() => previewAvatar(c, filtered)} />
                        <span className="font-medium text-espresso">{c.first_name} {c.last_name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-espresso">{c.email}</td>
                    <td className="px-6 py-4 text-espresso">{formatDateTime(c.created_at)}</td>
                    <td className="px-6 py-4 text-espresso">{count}</td>
                    <td className="px-6 py-4">
                      <span className={`rounded-full border px-3 py-1 text-xs font-medium ${c.account_status === 'active' ? 'border-success/20 bg-success-light text-success-dark' : 'border-error/20 bg-error-light text-error-dark'}`}>
                        {c.account_status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button onClick={() => setDetail(c)} className="text-sm font-medium text-terracotta hover:text-terracotta-600 hover:underline">View</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={Boolean(detail)} onClose={() => setDetail(null)} title={detail ? `${detail.first_name} ${detail.last_name}` : ''} maxWidth="max-w-2xl">
        {detail && (
          <div className="space-y-6">
            <div className="flex items-center gap-4 rounded-2xl bg-ivory-100 p-5">
              <CustomerAvatar key={detail.id} customer={detail} className="h-16 w-16 text-base" onPreview={openDetailPreview} />
              <div className="min-w-0">
                <p className="font-display text-xl font-semibold text-espresso">{detail.first_name} {detail.last_name}</p>
                <p className="truncate text-sm text-muted">{detail.email}</p>
              </div>
            </div>
            <div className="grid gap-x-8 gap-y-2 rounded-2xl bg-ivory-100 p-5 text-sm sm:grid-cols-2">
              {[
                ['Email', detail.email],
                ['Phone', detail.phone ?? '—'],
                ['Registered', formatDateTime(detail.created_at)],
                ['Status', detail.account_status],
                ['Total bookings', String(customerBookings.length)],
                ['Total spend', formatPrice(customerSpend)],
              ].map(([label, value]) => (
                <div key={label}>
                  <p className="text-xs uppercase tracking-wide2 text-muted">{label}</p>
                  <p className="mt-0.5 font-medium capitalize text-espresso">{value}</p>
                </div>
              ))}
            </div>
            <div>
              <p className="eyebrow-dark mb-3">Booking history</p>
              {customerBookings.length === 0 ? <p className="text-sm text-muted">No bookings yet.</p> : (
                <ul className="divide-y divide-line rounded-2xl border border-line">
                  {customerBookings.map((b) => (
                    <li key={b.id} className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
                      <div>
                        <p className="font-medium text-espresso">{b.packages?.name ?? 'Photoshoot'}</p>
                        <p className="text-xs text-muted">{formatDateTime(b.created_at)} · {b.booking_reference}</p>
                      </div>
                      <span className="text-xs capitalize text-espresso">{b.booking_status.replace('_', ' ')}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div>
              <p className="eyebrow-dark mb-3">Payment history</p>
              {customerPayments.length === 0 ? <p className="text-sm text-muted">No payments yet.</p> : (
                <ul className="divide-y divide-line rounded-2xl border border-line">
                  {customerPayments.map((p) => (
                    <li key={p.id} className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
                      <span className="text-espresso">{formatDateTime(p.created_at)}</span>
                      <span className="flex items-center gap-3">
                        <span className="font-medium text-espresso">{formatPrice(p.amount_pence, p.currency)}</span>
                        <span className="text-xs capitalize text-espresso">{p.payment_status}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            {error && <p className="rounded-xl bg-error-light px-4 py-3 text-sm text-error-dark">{error}</p>}
            <div className="flex justify-end border-t border-line pt-4">
              <Button variant={detail.account_status === 'active' ? 'danger' : 'secondary'} onClick={() => setSuspendTarget(detail)}>
                {detail.account_status === 'active' ? 'Suspend account' : 'Reactivate account'}
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(suspendTarget)}
        onClose={() => setSuspendTarget(null)}
        onConfirm={toggleSuspension}
        title={suspendTarget?.account_status === 'active' ? 'Suspend account?' : 'Reactivate account?'}
        message={suspendTarget?.account_status === 'active' ? 'A suspended customer cannot sign in or create new bookings. Their existing data is preserved.' : 'The customer will regain full access to their account.'}
        confirmLabel={suspendTarget?.account_status === 'active' ? 'Suspend' : 'Reactivate'}
        destructive={suspendTarget?.account_status === 'active'}
        loading={saving}
      />

      <Lightbox {...viewerProps} />
    </div>
  );
}
