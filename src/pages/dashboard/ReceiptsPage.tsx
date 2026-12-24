import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Receipt, Printer, FileText } from 'lucide-react';
import { useCustomerPayments } from '@/lib/dashboardQueries';
import { useAuthStore } from '@/stores/authStore';
import { useBusinessSettings } from '@/lib/publicQueries';
import { formatPrice, formatDateTime } from '@/lib/format';
import { TableSkeleton, EmptyState } from '@/components/ui/Feedback';
import { Button } from '@/components/ui/Button';

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function ReceiptsPage() {
  const customer = useAuthStore((s) => s.customer);
  const { data: settings } = useBusinessSettings();
  const { data: payments, isLoading } = useCustomerPayments(customer?.id);
  const [selected, setSelected] = useState<string | null>(null);
  const reduceMotion = useReducedMotion();

  const successful = (payments ?? []).filter((p) => p.payment_status === 'successful');
  const receipt = successful.find((p) => p.id === selected) ?? null;
  const printReceipt = () => window.print();

  if (isLoading)
    return (
      <div className="mx-auto w-full max-w-6xl overflow-x-hidden">
        <div className="rounded-[28px] border border-line bg-ivory p-5 sm:p-8">
          <TableSkeleton rows={4} />
        </div>
      </div>
    );

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28 }}
      className="mx-auto w-full max-w-6xl overflow-x-hidden"
    >
      <div className="overflow-hidden rounded-[28px] border border-line bg-ivory">
        {/* Ink editorial masthead */}
        <header className="film-grain relative overflow-hidden bg-ink px-5 py-8 text-ivory-100 sm:px-8 sm:py-10 lg:px-11 print:hidden">
          <div
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(199,167,122,0.16),transparent_60%)]"
            aria-hidden="true"
          />
          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between sm:gap-8">
            <div className="min-w-0">
              <p className="eyebrow">Receipts</p>
              <h1 className="mt-4 font-display text-[2.5rem] font-light leading-[0.95] tracking-editorial text-ivory-50 sm:text-5xl lg:text-6xl">
                Your receipt <span className="italic font-light text-champagne-300">book</span>.
              </h1>
              <p className="mt-4 max-w-md text-sm leading-7 text-ivory-300/80">
                Download or print a receipt for any successful payment — kept in order, ready whenever you need them.
              </p>
            </div>
            <p
              aria-live="polite"
              className="shrink-0 text-[10px] font-semibold uppercase tracking-wide4 text-champagne-400 sm:pb-2"
            >
              {`${successful.length} ${successful.length === 1 ? 'receipt' : 'receipts'}`}
            </p>
          </div>
        </header>

        <div className="px-5 py-7 sm:px-8 sm:py-8 lg:px-11 print:p-0">
          {successful.length === 0 ? (
            <EmptyState
              icon={<Receipt className="h-6 w-6" />}
              title="No receipts yet"
              description="Downloadable receipts appear here after successful payments."
            />
          ) : (
            <div
              className={`grid gap-6 lg:gap-8 ${
                receipt ? 'lg:grid-cols-[minmax(0,19rem)_minmax(0,1fr)]' : ''
              }`}
            >
              {/* Receipt index */}
              <nav
                aria-label="Receipt index"
                className="min-w-0 print:hidden"
              >
                <p className="eyebrow-dark border-b border-line pb-3">Receipt index</p>
                <ul className="divide-y divide-line">
                  {successful.map((p, i) => {
                    const isActive = selected === p.id;
                    return (
                      <motion.li
                        key={p.id}
                        initial={reduceMotion ? false : { opacity: 0, y: 10 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, amount: 0.4 }}
                        transition={{
                          duration: reduceMotion ? 0 : 0.5,
                          delay: reduceMotion ? 0 : Math.min(i * 0.05, 0.2),
                          ease: EASE,
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => setSelected(p.id)}
                          aria-pressed={isActive}
                          className={`relative flex w-full min-h-12 items-center gap-3.5 py-3.5 pl-4 pr-3 text-left transition-colors duration-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-champagne-400 ${
                            isActive ? 'bg-white' : 'hover:bg-white/60'
                          }`}
                        >
                          {isActive && (
                            <span
                              aria-hidden="true"
                              className="absolute inset-y-0 left-0 w-0.5 bg-champagne-400"
                            />
                          )}
                          <span
                            aria-hidden="true"
                            className={`shrink-0 text-[11px] font-medium tracking-[0.18em] ${
                              isActive ? 'text-champagne-600' : 'text-muted'
                            }`}
                          >
                            {String(i + 1).padStart(2, '0')}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-display text-base leading-snug text-charcoal">
                              {(p.bookings as { booking_reference?: string } | null)?.booking_reference ??
                                'Receipt'}
                            </span>
                            <span className="mt-0.5 block text-xs text-muted">
                              {formatDateTime(p.created_at)}
                            </span>
                          </span>
                          <span className="shrink-0 font-display text-base font-light tabular-nums text-charcoal">
                            {formatPrice(p.amount_pence, p.currency)}
                          </span>
                        </button>
                      </motion.li>
                    );
                  })}
                </ul>
              </nav>

              {/* The receipt itself — a private statement document */}
              {receipt && (
                <motion.article
                  key={receipt.id}
                  initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: reduceMotion ? 0 : 0.5, ease: EASE }}
                  className="min-w-0 overflow-hidden rounded-2xl border border-line bg-white shadow-card"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line px-6 py-5 sm:px-8">
                    <div className="flex min-w-0 items-start gap-3.5">
                      <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-champagne-300/70 bg-champagne-50 text-champagne-600">
                        <FileText className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[10px] font-semibold uppercase tracking-wide4 text-champagne-600">
                          Receipt
                        </p>
                        <p className="mt-2 font-display text-xl font-light leading-tight text-charcoal sm:text-2xl">
                          {(receipt.bookings as { booking_reference?: string } | null)?.booking_reference ??
                            'Payment receipt'}
                        </p>
                        <p className="mt-1.5 break-words text-xs text-muted">
                          {settings?.business_name ?? 'BookMyShoot'}
                        </p>
                      </div>
                    </div>
                    <Button variant="secondary" size="sm" onClick={printReceipt} className="print:hidden">
                      <Printer className="h-4 w-4" aria-hidden="true" /> Print / Save PDF
                    </Button>
                  </div>

                  <dl className="grid gap-x-10 px-6 py-4 sm:grid-cols-2 sm:px-8">
                    {[
                      ['Billed to', `${customer?.first_name ?? ''} ${customer?.last_name ?? ''}`.trim() || '—'],
                      ['Email', customer?.email ?? '—'],
                      ['Business', settings?.business_name ?? 'BookMyShoot'],
                      ['Payment date', formatDateTime(receipt.created_at)],
                      ['Payment method', receipt.method],
                      ['Status', receipt.payment_status === 'refunded' ? 'Refunded' : 'Paid in full'],
                      ['Amount paid', formatPrice(receipt.amount_pence, receipt.currency)],
                    ].map(([label, value]) => (
                      <div
                        key={label}
                        className={`border-b border-line/70 py-3.5 last:border-b-0 ${
                          label === 'Amount paid' ? 'sm:col-span-2' : ''
                        }`}
                      >
                        <dt className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
                          {label}
                        </dt>
                        <dd
                          className={
                            label === 'Amount paid'
                              ? 'mt-2 font-display text-3xl font-light leading-none tabular-nums text-charcoal'
                              : 'mt-1.5 break-words text-sm font-medium text-charcoal'
                          }
                        >
                          {value}
                        </dd>
                      </div>
                    ))}
                  </dl>

                  <p className="border-t border-line px-6 py-5 text-xs leading-relaxed text-muted sm:px-8">
                    Thank you for booking with {settings?.business_name ?? 'BookMyShoot'}. Receipt reference:{' '}
                    {receipt.id.slice(0, 12)}.
                  </p>
                </motion.article>
              )}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
