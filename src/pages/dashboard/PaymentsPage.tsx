import { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Search, CreditCard } from 'lucide-react';
import { useCustomerPayments } from '@/lib/dashboardQueries';
import { useAuthStore } from '@/stores/authStore';
import { formatPrice, formatDateTime } from '@/lib/format';
import { TransactionStatusBadge } from '@/components/ui/StatusBadge';
import { TableSkeleton, EmptyState } from '@/components/ui/Feedback';
import { Button } from '@/components/ui/Button';

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const columnLabel = 'text-[10px] font-semibold uppercase tracking-[0.16em] text-muted';

export function PaymentsPage() {
  const customer = useAuthStore((s) => s.customer);
  const { data: payments, isLoading } = useCustomerPayments(customer?.id);
  const [search, setSearch] = useState('');
  const reduceMotion = useReducedMotion();

  const filtered = useMemo(() => {
    const list = [...(payments ?? [])];
    const q = search.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (p) =>
        p.id.toLowerCase().includes(q) ||
        ((p.bookings as { booking_reference?: string } | null)?.booking_reference ?? '').toLowerCase().includes(q)
    );
  }, [payments, search]);

  const downloadReceipt = (paymentId: string) => {
    window.location.hash = `#/dashboard/receipts?payment=${paymentId}`;
  };

  // Statement totals for the entries currently shown — derived from real data only.
  const settledTotal = filtered
    .filter((p) => p.payment_status === 'successful')
    .reduce((sum, p) => sum + p.amount_pence, 0);
  const refundedTotal = filtered
    .filter((p) => p.payment_status === 'refunded')
    .reduce((sum, p) => sum + p.amount_pence, 0);
  const statementCurrency = (filtered.find((p) => p.payment_status === 'successful') ?? filtered[0])?.currency;
  const summary = [
    { label: 'Transactions', value: String(filtered.length) },
    { label: 'Settled', value: formatPrice(settledTotal, statementCurrency) },
    { label: 'Refunded', value: refundedTotal > 0 ? formatPrice(refundedTotal, statementCurrency) : '—' },
  ];

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28 }}
      className="mx-auto w-full max-w-6xl overflow-x-hidden"
    >
      <div className="overflow-hidden rounded-[28px] border border-line bg-ivory">
        {/* Ink editorial masthead */}
        <header className="film-grain relative overflow-hidden bg-ink px-5 py-8 text-ivory-100 sm:px-8 sm:py-10 lg:px-11">
          <div
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(199,167,122,0.16),transparent_60%)]"
            aria-hidden="true"
          />
          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between sm:gap-8">
            <div className="min-w-0">
              <p className="eyebrow">Payments</p>
              <h1 className="mt-4 font-display text-[2.5rem] font-light leading-[0.95] tracking-editorial text-ivory-50 sm:text-5xl lg:text-6xl">
                Your private <span className="italic font-light text-champagne-300">ledger</span>.
              </h1>
              <p className="mt-4 max-w-md text-sm leading-7 text-ivory-300/80">
                Every transaction between you and the studio, recorded like a statement you can trust.
              </p>
            </div>
            <p
              aria-live="polite"
              className="shrink-0 text-[10px] font-semibold uppercase tracking-wide4 text-champagne-400 sm:pb-2"
            >
              {isLoading
                ? 'Loading'
                : `${filtered.length} ${filtered.length === 1 ? 'entry' : 'entries'}`}
            </p>
          </div>
        </header>

        <div className="px-5 py-7 sm:px-8 sm:py-8 lg:px-11">
          {/* Reference search */}
          <div className="relative max-w-md">
            <label htmlFor="payment-search" className="sr-only">
              Search by reference
            </label>
            <Search
              className="pointer-events-none absolute left-0 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <input
              id="payment-search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by reference..."
              className="min-h-11 w-full border-0 border-b border-line bg-transparent py-2.5 pl-7 pr-3 text-[13px] text-charcoal placeholder:text-muted/70 focus:border-champagne-500 focus:outline-none"
            />
          </div>

          {isLoading ? (
            <div className="mt-7">
              <TableSkeleton rows={5} />
            </div>
          ) : filtered.length === 0 ? (
            <div className="mt-7">
              <EmptyState
                icon={<CreditCard className="h-6 w-6" />}
                title="No payments yet"
                description="Transactions appear here after your first booking."
              />
            </div>
          ) : (
            <>
              {/* Statement totals */}
              <section aria-label="Statement totals" className="mt-7 border-t border-b border-line">
                <div className="grid gap-px bg-line sm:grid-cols-3">
                  {summary.map((s) => (
                    <div key={s.label} className="bg-ivory-50 px-5 py-5 sm:px-6 sm:py-6">
                      <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-muted">{s.label}</p>
                      <p className="mt-3 font-display text-[1.75rem] font-light leading-none tracking-tight text-charcoal tabular-nums sm:text-[2rem]">
                        {s.value}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              {/* Private ledger */}
              <div className="mt-7 overflow-hidden rounded-2xl border border-line bg-white shadow-card">
                <div className="hidden border-b border-line bg-ivory-50/70 px-6 py-3.5 sm:grid sm:grid-cols-12 sm:gap-4">
                  <span className={`sm:col-span-4 ${columnLabel}`}>Reference</span>
                  <span className={`sm:col-span-2 ${columnLabel}`}>Method</span>
                  <span className={`sm:col-span-2 ${columnLabel}`}>Status</span>
                  <span className={`sm:col-span-2 text-right ${columnLabel}`}>Amount</span>
                  <span className={`sm:col-span-2 text-right ${columnLabel}`}>Receipt</span>
                </div>
                <ul className="divide-y divide-line">
                  {filtered.map((p, i) => (
                    <motion.li
                      key={p.id}
                      initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.4 }}
                      transition={{
                        duration: reduceMotion ? 0 : 0.55,
                        delay: reduceMotion ? 0 : Math.min(i * 0.05, 0.25),
                        ease: EASE,
                      }}
                      className="grid grid-cols-2 gap-x-4 gap-y-3 px-5 py-5 sm:grid-cols-12 sm:items-center sm:gap-4 sm:px-6 sm:py-4"
                    >
                      {/* Reference + date */}
                      <div className="col-span-2 flex min-w-0 items-baseline gap-3 sm:col-span-4">
                        <span
                          aria-hidden="true"
                          className="shrink-0 text-[11px] font-medium tracking-[0.18em] text-champagne-600"
                        >
                          {String(i + 1).padStart(2, '0')}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-display text-lg leading-snug text-charcoal">
                            {(p.bookings as { booking_reference?: string } | null)?.booking_reference ??
                              p.id.slice(0, 8)}
                          </p>
                          <p className="mt-0.5 text-xs text-muted sm:hidden">
                            {formatDateTime(p.created_at)} · <span className="capitalize">{p.method}</span>
                          </p>
                          <p className="mt-0.5 hidden text-xs text-muted sm:block">
                            {formatDateTime(p.created_at)}
                          </p>
                        </div>
                      </div>

                      {/* Method */}
                      <div className="hidden text-[13px] capitalize text-charcoal-700 sm:col-span-2 sm:block">
                        {p.method}
                      </div>

                      {/* Status */}
                      <div className="min-w-0 sm:col-span-2">
                        <TransactionStatusBadge status={p.payment_status} />
                      </div>

                      {/* Amount */}
                      <div className="text-right sm:col-span-2">
                        <span className="font-display text-xl font-light tabular-nums text-charcoal">
                          {formatPrice(p.amount_pence, p.currency)}
                        </span>
                      </div>

                      {/* Receipt action */}
                      <div className="col-span-2 flex justify-end sm:col-span-2">
                        <Button variant="ghost" size="sm" onClick={() => downloadReceipt(p.id)}>
                          View
                        </Button>
                      </div>
                    </motion.li>
                  ))}
                </ul>
              </div>
            </>
          )}
        </div>
      </div>
    </motion.div>
  );
}
