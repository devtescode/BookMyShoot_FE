import { useState } from 'react';
import { CreditCard, FileText, Search } from 'lucide-react';
import { useCustomerPayments } from '@/lib/dashboardQueries';
import { useAuthStore } from '@/stores/authStore';
import { formatPrice, formatDateTime } from '@/lib/format';
import { TransactionStatusBadge } from '@/components/ui/StatusBadge';
import { TableSkeleton, EmptyState } from '@/components/ui/Feedback';
import { Button, ButtonLink } from '@/components/ui/Button';

const STEP = 10;
const focusRing = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta';

export function PaymentsPage() {
  const customer = useAuthStore((s) => s.customer);
  const { data: payments, isLoading, isError, refetch } = useCustomerPayments(customer?.id);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [limit, setLimit] = useState(STEP);

  const all = [...(payments ?? [])].sort((a, b) => b.created_at.localeCompare(a.created_at));
  type Payment = (typeof all)[number];

  // A plain-language name for each payment.
  const titleOf = (p: Payment) => {
    if (p.payment_type === 'special_request' || p.special_request_id) {
      const shoot = (p.special_requests as { shoot_type?: string } | null)?.shoot_type;
      return `Special request · ${shoot || (p.special_request_id || p.id).slice(0, 8)}`;
    }
    const ref = (p.bookings as { booking_reference?: string } | null)?.booking_reference;
    return `Package booking · ${ref ?? p.id.slice(0, 8)}`;
  };

  const statuses = Array.from(new Set(all.map((p) => p.payment_status)));
  const q = search.trim().toLowerCase();
  const filtered = all.filter(
    (p) =>
      (status === 'all' || p.payment_status === status) &&
      (!q || titleOf(p).toLowerCase().includes(q) || p.id.toLowerCase().includes(q)),
  );

  // Never adds different currencies together.
  const sums = new Map<string, number>();
  for (const p of all.filter((x) => x.payment_status === 'successful')) {
    sums.set(p.currency, (sums.get(p.currency) ?? 0) + p.amount_pence);
  }
  const totalPaid = sums.size
    ? Array.from(sums, ([currency, amount]) => formatPrice(amount, currency)).join(' + ')
    : formatPrice(0, all[0]?.currency);

  const choose = (next: string) => {
    setStatus(next);
    setLimit(STEP);
  };

  const ready = !isLoading && !isError && all.length > 0;
  const rows = filtered.slice(0, limit);
  const count = (s: string) => all.filter((p) => p.payment_status === s).length;
  const card = 'rounded-xl border border-line bg-white';
  const columns = 'md:grid md:grid-cols-[minmax(0,1fr)_8rem_8rem_7rem] md:items-center md:gap-4';
  const receipt = (p: Payment) =>
    (p.payment_status === 'successful' || p.payment_status === 'refunded') && (
      <button type="button" aria-label={`View receipt for ${titleOf(p)}`}
        className={`inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-terracotta hover:bg-blush ${focusRing}`}
        onClick={() => window.location.assign(`/dashboard/receipts?payment=${encodeURIComponent(p.id)}`)}>
        <FileText className="h-4 w-4" aria-hidden="true" /> Receipt
      </button>
    );

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4">
      <h1 className="text-2xl font-semibold text-charcoal">Payments</h1>

      {ready && (
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {[['Total paid', totalPaid], ['Successful', count('successful')], ['All transactions', all.length]].map(([name, value], i) => (
            <div key={name} className={`${card} p-4 ${i === 0 ? 'col-span-2 sm:col-span-1' : ''}`}>
              <dt className="text-sm text-muted">{name}</dt>
              <dd className="mt-1 break-words text-2xl font-semibold tabular-nums text-charcoal">{value}</dd>
            </div>
          ))}
        </dl>
      )}

      {isLoading ? (
        <TableSkeleton rows={5} />
      ) : isError ? (
        <EmptyState title="We couldn’t load your payments" description="Please try again in a moment."
          action={<Button onClick={() => refetch()}>Try again</Button>} />
      ) : all.length === 0 ? (
        <EmptyState icon={<CreditCard className="h-6 w-6" />} title="No payments yet"
          description="Payments appear here after your first booking."
          action={<ButtonLink to="/packages">Book a shoot</ButtonLink>} />
      ) : (
        <div className={card}>
          <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row">
            <label className="relative block flex-1">
              <span className="sr-only">Search payments</span>
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
              <input type="search" value={search} placeholder="Search by reference or shoot type"
                onChange={(e) => { setSearch(e.target.value); setLimit(STEP); }}
                className={`min-h-11 w-full rounded-lg border border-line bg-white pl-9 pr-3 text-base text-espresso sm:text-sm ${focusRing}`} />
            </label>
            <select aria-label="Filter by status" value={status} onChange={(e) => choose(e.target.value)}
              className={`min-h-11 rounded-lg border border-line bg-white px-3 text-base capitalize text-espresso sm:text-sm ${focusRing}`}>
              <option value="all">All statuses</option>
              {statuses.map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ')} ({count(s)})</option>)}
            </select>
          </div>

          {rows.length === 0 ? (
            <div className="p-4">
              <EmptyState title="No payments match" description="Try another search or status."
                action={<Button variant="secondary" onClick={() => { setSearch(''); choose('all'); }}>Clear filters</Button>} />
            </div>
          ) : (
            <>
              <div className={`hidden border-b border-line px-4 py-2 text-xs font-semibold text-muted ${columns}`} aria-hidden="true">
                <span>Payment</span><span>Status</span><span className="text-right">Amount</span><span />
              </div>
              <ul className="divide-y divide-line">
                {rows.map((p) => (
                  <li key={p.id} className={`flex flex-wrap items-center justify-between gap-2 px-4 py-3 ${columns}`}>
                    <div className="w-full min-w-0 md:w-auto">
                      <p className="break-words text-sm font-medium text-charcoal">{titleOf(p)}</p>
                      <p className="text-sm text-muted">
                        {formatDateTime(p.created_at)}
                        {p.method && <span className="capitalize"> · {p.method}</span>}
                      </p>
                    </div>
                    <div><TransactionStatusBadge status={p.payment_status} /></div>
                    <p className="text-sm font-semibold tabular-nums text-charcoal md:text-right">{formatPrice(p.amount_pence, p.currency)}</p>
                    <div className="md:text-right">{receipt(p)}</div>
                  </li>
                ))}
              </ul>
            </>
          )}

          {filtered.length > limit && (
            <div className="border-t border-line p-4 text-center">
              <Button variant="secondary" onClick={() => setLimit(limit + STEP)}>Show more ({filtered.length - limit} left)</Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}