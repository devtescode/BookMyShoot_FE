import { useState } from 'react';
import { ArrowDownLeft, ArrowLeft, Check, Printer, Receipt, Search } from 'lucide-react';
import { useCustomerPayments } from '@/lib/dashboardQueries';
import { useAuthStore } from '@/stores/authStore';
import { useBusinessSettings } from '@/lib/publicQueries';
import { formatPrice, formatDateTime } from '@/lib/format';
import { TableSkeleton, EmptyState } from '@/components/ui/Feedback';
import { Button } from '@/components/ui/Button';

const STEP = 10;
const focusRing =
  'focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-terracotta';
const card = 'overflow-hidden rounded-lg border border-line bg-white';

export function ReceiptsPage() {
  const customer = useAuthStore((s) => s.customer);
  const { data: settings } = useBusinessSettings();
  const { data: payments, isLoading, isError, refetch } = useCustomerPayments(customer?.id);
  const [selected, setSelected] = useState<string | null>(() =>
    new URLSearchParams(window.location.search).get('payment'),
  );
  const [limit, setLimit] = useState(STEP);
  const [search, setSearch] = useState('');
  const [type, setType] = useState('all');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  // Refunded payments are included because Payments links to their receipts too.
  const receipts = (payments ?? [])
    .filter((p) => p.payment_status === 'successful' || p.payment_status === 'refunded')
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
  const found = receipts.find((p) => p.id === selected);
  const titleOf = (p: (typeof receipts)[number]) => {
    if (p.payment_type === 'special_request' || p.special_request_id) {
      const shoot = (p.special_requests as { shoot_type?: string } | null)?.shoot_type;
      return `Special request · ${shoot || (p.special_request_id || p.id).slice(0, 8)}`;
    }
    const ref = (p.bookings as { booking_reference?: string } | null)?.booking_reference;
    return `Package booking · ${ref ?? p.id.slice(0, 8)}`;
  };

  const typeOf = (p: (typeof receipts)[number]) => {
    const special = p.special_requests as { shoot_type?: string } | null;
    const booking = p.bookings as { shoot_type?: string } | null;
    return special?.shoot_type || booking?.shoot_type
      || (p.payment_type === 'special_request' || p.special_request_id ? 'Special request' : 'Package booking');
  };
  const types = Array.from(new Set(receipts.map(typeOf))).sort();
  // The customer's own calendar date, as YYYY-MM-DD, to compare with the date boxes.
  const dayOf = (iso: string) => new Date(iso).toLocaleDateString('en-CA');

  const q = search.trim().toLowerCase();
  const matches = receipts.filter(
    (p) =>
      (type === 'all' || typeOf(p) === type) &&
      (!from || dayOf(p.created_at) >= from) &&
      (!to || dayOf(p.created_at) <= to) &&
      (!q || `${titleOf(p)} ${typeOf(p)} ${p.id}`.toLowerCase().includes(q)),
  );
  const filtering = Boolean(q || from || to || type !== 'all');
  const clear = () => { setSearch(''); setType('all'); setFrom(''); setTo(''); setLimit(STEP); };

  // Totals follow the filters, leave out refunds and never mix currencies.
  const sums = new Map<string, number>();
  for (const p of matches.filter((x) => x.payment_status === 'successful')) {
    sums.set(p.currency, (sums.get(p.currency) ?? 0) + p.amount_pence);
  }
  const totalPaid = sums.size
    ? Array.from(sums, ([currency, amount]) => formatPrice(amount, currency)).join(' + ')
    : formatPrice(0, receipts[0]?.currency);

  const months = new Map<string, typeof receipts>();
  for (const p of matches.slice(0, limit)) {
    const month = new Date(p.created_at).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
    months.set(month, [...(months.get(month) ?? []), p]);
  }

  // The open receipt is kept in the address, so links from Payments still work.
  const open = (id: string | null) => {
    setSelected(id);
    const query = id ? `?payment=${encodeURIComponent(id)}` : '';
    window.history.replaceState({}, '', `${window.location.pathname}${query}`);
    window.scrollTo(0, 0);
  };

  if (isLoading) return <div className="mx-auto w-full max-w-xl"><TableSkeleton rows={4} /></div>;

  const business = settings?.business_name ?? 'BookMyShoot';
  const refunded = found?.payment_status === 'refunded';
  const name = `${customer?.first_name ?? ''} ${customer?.last_name ?? ''}`.trim();

  if (found && !isError) {
    return (
      <div className="mx-auto w-full max-w-xl space-y-3">
        <button type="button" onClick={() => open(null)}
          className={`flex min-h-11 items-center gap-2 text-sm font-semibold text-espresso print:hidden ${focusRing}`}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> All receipts
        </button>

        <article className={`${card} p-3 text-charcoal print:border-0`}>
          <div className="text-center">
            <span className={`mx-auto flex h-10 w-10 items-center justify-center rounded-full ${refunded ? 'bg-blush text-espresso' : 'bg-success-light text-success-dark'}`}>
              {refunded ? <ArrowDownLeft className="h-6 w-6" aria-hidden="true" /> : <Check className="h-6 w-6" aria-hidden="true" />}
            </span>
            <h1 className="mt-3 text-sm text-muted">{refunded ? 'Payment refunded' : 'Payment successful'}</h1>
            <p className="mt-1 break-words text-3xl font-semibold tabular-nums">{formatPrice(found.amount_pence, found.currency)}</p>
            <p className="mt-1 text-sm text-muted">{business}</p>
          </div>
          <dl className="mt-3 divide-y divide-line border-t border-line text-sm">
            {[
              ['For', titleOf(found)],
              ['Shoot type', typeOf(found).replace(/_/g, ' ')],
              ['Date', formatDateTime(found.created_at)],
              ['Method', found.method || 'Not recorded'],
              ['Billed to', name || 'Not provided'],
              ['Email', customer?.email ?? 'Not provided'],
              ['Receipt number', found.id.slice(0, 12)],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between gap-4 py-2">
                <dt className="shrink-0 text-muted">{label}</dt>
                <dd className="min-w-0 break-words text-right font-medium">{value}</dd>
              </div>
            ))}
          </dl>
        </article>

        <Button className="w-full print:hidden" onClick={() => window.print()}>
          <Printer className="h-4 w-4" aria-hidden="true" /> Print or save PDF
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w- space-y-3">
      <h1 className="text-xl font-semibold text-charcoal">Receipts</h1>

      {isError ? (
        <EmptyState title="We couldn’t load your receipts" description="Please try again in a moment."
          action={<Button onClick={() => refetch()}>Try again</Button>} />
      ) : receipts.length === 0 ? (
        <EmptyState icon={<Receipt className="h-6 w-6" />} title="No receipts yet"
          description="Receipts appear here after a successful payment." />
      ) : (
        <>
          {selected && (
            <p role="status" className="rounded-xl bg-blush p-3 text-sm text-espresso">We couldn’t find that receipt. Choose one below.</p>
          )}

          <div className="overflow-hidden rounded-xl border border-espresso bg-white">
            <div className="flex items-end justify-between gap-3 bg-espresso px-3 py-2 text-cream">
              <p className="min-w-0">
                <span className="block text-xs text-cream/70">{filtering ? 'Paid in this view' : 'Total paid'}</span>
                <span className="block break-words font-display text-2xl tabular-nums">{totalPaid}</span>
              </p>
              <p className="text-xs text-cream/70" aria-live="polite">{matches.length} of {receipts.length}</p>
            </div>

            <div className="space-y-2 p-2">
              <label className="relative block">
                <span className="sr-only">Search receipts</span>
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
                <input type="search" value={search} placeholder="Search receipts"
                  onChange={(e) => { setSearch(e.target.value); setLimit(STEP); }}
                  className={`min-h-11 w-full rounded-lg bg-ivory-100 pl-9 pr-3 text-base text-espresso sm:text-sm ${focusRing}`} />
              </label>
              <div className="flex gap-1 overflow-x-auto" role="group" aria-label="Filter by shoot type">
                {['all', ...types].map((t) => (
                  <button key={t} type="button" aria-pressed={type === t} onClick={() => { setType(t); setLimit(STEP); }}
                    className={`min-h-11 whitespace-nowrap rounded-full px-3 text-sm font-medium capitalize ${focusRing} ${type === t ? 'bg-terracotta text-white' : 'bg-blush text-espresso'}`}>
                    {t === 'all' ? 'All shoots' : t.replace(/_/g, ' ')}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {([['From', from, setFrom], ['To', to, setTo]] as const).map(([label, value, set]) => (
                  <label key={label} className="min-w-0 text-xs font-semibold text-muted">
                    {label}
                    <input type="date" value={value} onChange={(e) => { set(e.target.value); setLimit(STEP); }}
                      className={`mt-1 block min-h-11 w-full min-w-0 rounded-lg border border-line bg-white px-2 text-base text-espresso sm:text-sm ${focusRing}`} />
                  </label>
                ))}
              </div>
              {filtering && (
                <button type="button" onClick={clear} className={`min-h-11 text-sm font-semibold text-terracotta underline ${focusRing}`}>Clear filters</button>
              )}
            </div>
          </div>

          {matches.length === 0 && <p role="status" className="py-4 text-center text-sm text-muted">No receipts match these filters.</p>}

          {Array.from(months, ([month, rows]) => (
            <section key={month}>
              <h2 className="mb-1 font-display text-lg text-charcoal">{month}</h2>
              {/* A timeline: each date sits on the line, its receipt beside it. */}
              <ul className="ml-5 border-l-2 border-champagne-400">
                {rows.map((p) => {
                  const date = new Date(p.created_at);
                  const back = p.payment_status === 'refunded';
                  return (
                    <li key={p.id} className="relative pb-2 pl-8">
                      <time dateTime={p.created_at}
                        className={`absolute -left-[21px] top-1 flex h-10 w-10 flex-col items-center justify-center rounded-full border-2 bg-white leading-none ${back ? 'border-champagne-400 text-muted' : 'border-espresso text-espresso'}`}>
                        <span className="text-sm font-semibold">{date.getDate()}</span>
                        <span className="text-[10px] uppercase">{date.toLocaleDateString('en-GB', { month: 'short' })}</span>
                      </time>
                      <button type="button" onClick={() => open(p.id)}
                        className={`flex w-full items-center gap-2 rounded-lg border border-line bg-white px-3 py-2 text-left hover:border-terracotta ${focusRing}`}>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold capitalize text-charcoal">{typeOf(p).replace(/_/g, ' ')}</span>
                          <span className="block truncate text-xs text-muted">{titleOf(p)}</span>
                          <span className="block text-xs text-muted">{formatDateTime(p.created_at)}</span>
                        </span>
                        <span className="shrink-0 text-right">
                          <span className="block text-sm font-semibold tabular-nums text-charcoal">{formatPrice(p.amount_pence, p.currency)}</span>
                          <span className={`text-xs font-semibold ${back ? 'text-muted' : 'text-success-dark'}`}>{back ? 'Refunded' : 'Paid'}</span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}

          {matches.length > limit && (
            <Button variant="secondary" className="w-full" onClick={() => setLimit(limit + STEP)}>Show more</Button>
          )}
        </>
      )}
    </div>
  );
}