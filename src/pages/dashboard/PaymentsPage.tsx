import { useState } from 'react';
import { ArrowDownLeft, Check, Clock, CreditCard, Search, X } from 'lucide-react';
import { useCustomerPayments } from '@/lib/dashboardQueries';
import { useAuthStore } from '@/stores/authStore';
import { formatPrice, formatDateTime } from '@/lib/format';
import { TransactionStatusBadge } from '@/components/ui/StatusBadge';
import { TableSkeleton, EmptyState } from '@/components/ui/Feedback';
import { Button, ButtonLink } from '@/components/ui/Button';

const PAGE_SIZE = 4;
const control =
  'min-h-11 rounded-full border border-line bg-white px-4 text-base text-espresso transition-colors hover:border-terracotta/40 focus:border-terracotta focus:outline-none focus:ring-2 focus:ring-terracotta/20 sm:text-sm';

export function PaymentsPage() {
  const customer = useAuthStore((s) => s.customer);
  const { data: payments, isLoading, isError, refetch } = useCustomerPayments(customer?.id);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);

  const all = [...(payments ?? [])].sort((a, b) => b.created_at.localeCompare(a.created_at));
  const isSpecialRequest = (p: (typeof all)[number]) =>
    (p.payment_type === 'special_request' || Boolean(p.special_request_id));
  const referenceOf = (p: (typeof all)[number]) =>
    isSpecialRequest(p)
      ? ((p.special_requests as { shoot_type?: string } | null)?.shoot_type
        ? `Special Request · ${(p.special_requests as { shoot_type?: string }).shoot_type}`
        : `Special Request · ${(p.special_request_id || p.id).slice(0, 8)}`)
      : (p.bookings as { booking_reference?: string } | null)?.booking_reference ?? p.id.slice(0, 8);

  const statuses = Array.from(new Set(all.map((p) => p.payment_status)));
  const q = search.trim().toLowerCase();
  const filtered = all.filter(
    (p) =>
      (status === 'all' || p.payment_status === status) &&
      (!q || referenceOf(p).toLowerCase().includes(q) || p.id.toLowerCase().includes(q)),
  );
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const visible = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  // Totals cover every payment (not just the filtered ones) and never mix currencies.
  const total = (wanted: string) => {
    const sums = new Map<string, number>();
    for (const p of all.filter((x) => x.payment_status === wanted)) {
      sums.set(p.currency, (sums.get(p.currency) ?? 0) + p.amount_pence);
    }
    if (sums.size === 0) return formatPrice(0, all[0]?.currency);
    return Array.from(sums, ([currency, amount]) => formatPrice(amount, currency)).join(' + ');
  };

  const months = new Map<string, typeof visible>();
  for (const p of visible) {
    const month = new Date(p.created_at).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
    months.set(month, [...(months.get(month) ?? []), p]);
  }
  const latest = all.find((p) => p.payment_status === 'successful');

  const iconFor = (s: string) =>
    s === 'successful' ? { Icon: Check, tone: 'bg-success-light text-success-dark' }
    : s === 'refunded' ? { Icon: ArrowDownLeft, tone: 'bg-blush text-espresso' }
    : s === 'failed' ? { Icon: X, tone: 'bg-error-light text-error-dark' }
    : { Icon: Clock, tone: 'bg-blush-100 text-terracotta-700' };

  const clear = () => {
    setSearch('');
    setStatus('all');
    setPage(1);
  };

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6">
      <h1 className="font-display text-4xl font-light text-charcoal sm:text-5xl">Payments</h1>

      {!isLoading && !isError && all.length > 0 && (
        <dl className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-3xl border border-line bg-white p-6 shadow-card sm:col-span-2 sm:p-8">
            <dt className="text-sm font-medium text-muted">Total paid</dt>
            <dd className="mt-3 break-words font-display text-5xl font-light tabular-nums text-espresso sm:text-6xl">{total('successful')}</dd>
            {latest && (
              <dd className="mt-6 text-sm text-muted">
                Last payment: {formatPrice(latest.amount_pence, latest.currency)} on {formatDateTime(latest.created_at)}
              </dd>
            )}
          </div>
          <div className="flex flex-col justify-center rounded-3xl border border-blush-300 bg-blush p-5 sm:p-6">
            <dt className="text-sm text-charcoal">Transactions</dt>
            <dd className="mt-1 font-display text-3xl font-light tabular-nums text-charcoal">{all.length}</dd>
          </div>
        </dl>
      )}

      {all.length > 0 && (
        <div className="space-y-3">
          <label className="relative block">
            <span className="sr-only">Search by reference</span>
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search by reference"
              className={`${control} w-full pl-11`}
            />
          </label>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by status">
            {['all', ...statuses].map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={status === s}
                onClick={() => { setStatus(s); setPage(1); }}
                className={`${control} capitalize ${status === s ? '!border-blush-300 !bg-blush font-semibold !text-espresso' : ''}`}
              >
                {s === 'all' ? 'All' : s.replace(/_/g, ' ')}
              </button>
            ))}
          </div>
        </div>
      )}

      {isLoading ? (
        <TableSkeleton rows={5} />
      ) : isError ? (
        <EmptyState
          title="We couldn’t load your payments"
          description="Please try again in a moment."
          action={<Button onClick={() => refetch()}>Try again</Button>}
        />
      ) : all.length === 0 ? (
        <EmptyState
          icon={<CreditCard className="h-6 w-6" />}
          title="No payments yet"
          description="Payments appear here after your first booking."
          action={<ButtonLink to="/packages">Book a shoot</ButtonLink>}
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No payments match"
          description="Try another reference or status."
          action={<Button variant="secondary" onClick={clear}>Clear filters</Button>}
        />
      ) : (
        <>
          {Array.from(months, ([month, rows]) => (
            <section key={month}>
              <h2 className="mb-3 font-display text-xl font-light text-charcoal">{month}</h2>
              <ul className="rounded-3xl bg-white px-4 shadow-card sm:px-6">
                {rows.map((p) => {
                  const { Icon, tone } = iconFor(p.payment_status);
                  return (
                    <li key={p.id} className="flex items-start gap-3 py-5 sm:gap-4">
                      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${tone}`}>
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="break-all font-medium text-charcoal">{referenceOf(p)}</p>
                        <p className="mt-1 text-xs">
                          {isSpecialRequest(p) ? (
                            <span className="rounded-full bg-violet-100 px-2 py-0.5 font-semibold uppercase tracking-wide text-violet-800">Special Request Payment</span>
                          ) : (
                            <span className="rounded-full bg-stone-100 px-2 py-0.5 font-semibold uppercase tracking-wide text-stone-700">Package Payment</span>
                          )}
                        </p>
                        <p className="text-sm text-muted">{formatDateTime(p.created_at)}</p>
                        {p.method && <p className="text-sm capitalize text-muted">{p.method}</p>}
                        {(p.payment_status === 'successful' || p.payment_status === 'refunded') && (
                          <button
                            type="button"
                            className="min-h-11 text-sm font-semibold text-terracotta underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-terracotta"
                            onClick={() => window.location.assign(`/dashboard/receipts?payment=${encodeURIComponent(p.id)}`)}
                          >
                            View receipt
                          </button>
                        )}
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-2">
                        <p className="font-display text-xl tabular-nums text-charcoal sm:text-2xl">{formatPrice(p.amount_pence, p.currency)}</p>
                        <TransactionStatusBadge status={p.payment_status} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}

          <nav aria-label="Payment pages" className="flex flex-wrap items-center justify-between gap-3">
            <button type="button" className={`${control} disabled:opacity-40`} disabled={current === 1} onClick={() => setPage(current - 1)}>Previous</button>
            <p className="text-sm text-muted" aria-live="polite">Page {current} of {pages}</p>
            <button type="button" className={`${control} disabled:opacity-40`} disabled={current === pages} onClick={() => setPage(current + 1)}>Next</button>
          </nav>
        </>
      )}
    </div>
  );
}