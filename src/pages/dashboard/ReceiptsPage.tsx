import { useRef, useState } from 'react';
import { Printer, Receipt } from 'lucide-react';
import { useCustomerPayments } from '@/lib/dashboardQueries';
import { useAuthStore } from '@/stores/authStore';
import { useBusinessSettings } from '@/lib/publicQueries';
import { formatPrice, formatDateTime } from '@/lib/format';
import { TableSkeleton, EmptyState } from '@/components/ui/Feedback';
import { Button } from '@/components/ui/Button';

const PAGE_SIZE = 4;
const focusRing =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta';

export function ReceiptsPage() {
  const customer = useAuthStore((s) => s.customer);
  const { data: settings } = useBusinessSettings();
  const { data: payments, isLoading, isError, refetch } = useCustomerPayments(customer?.id);
  const [selected, setSelected] = useState<string | null>(() =>
    new URLSearchParams(window.location.search).get('payment'),
  );
  const [page, setPage] = useState<number | null>(null);
  const receiptRef = useRef<HTMLElement>(null);

  // Refunded payments are included because Payments links to their receipts too.
  const receipts = (payments ?? [])
    .filter((p) => p.payment_status === 'successful' || p.payment_status === 'refunded')
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
  const found = receipts.find((p) => p.id === selected);
  const receipt = found ?? receipts[0];
  const isSpecialRequest = (p: (typeof receipts)[number]) =>
    p.payment_type === 'special_request' || Boolean(p.special_request_id);
  const referenceOf = (p: (typeof receipts)[number]) =>
    isSpecialRequest(p)
      ? ((p.special_requests as { shoot_type?: string } | null)?.shoot_type
        ? `Special Request · ${(p.special_requests as { shoot_type?: string }).shoot_type}`
        : `Special Request · ${(p.special_request_id || p.id).slice(0, 8)}`)
      : (p.bookings as { booking_reference?: string } | null)?.booking_reference ?? p.id.slice(0, 8);

  const pages = Math.max(1, Math.ceil(receipts.length / PAGE_SIZE));
  // Until the customer changes page, show the page holding the open receipt.
  const selectedPage = Math.floor(Math.max(0, receipts.findIndex((p) => p.id === receipt?.id)) / PAGE_SIZE) + 1;
  const current = Math.min(page ?? selectedPage, pages);
  const visible = receipts.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  const open = (id: string) => {
    setSelected(id);
    setPage(current);
    window.history.replaceState({}, '', `${window.location.pathname}?payment=${encodeURIComponent(id)}`);
    if (window.matchMedia('(max-width: 1023px)').matches) {
      receiptRef.current?.scrollIntoView({ block: 'start' });
    }
  };

  if (isLoading) return <div className="mx-auto max-w-5xl"><TableSkeleton rows={4} /></div>;

  const business = settings?.business_name ?? 'BookMyShoot';
  const refunded = receipt?.payment_status === 'refunded';
  const name = `${customer?.first_name ?? ''} ${customer?.last_name ?? ''}`.trim();

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 print:space-y-0">
      <header className="print:hidden">
        <h1 className="font-display text-4xl font-light text-charcoal sm:text-5xl">Receipts</h1>
        <p className="mt-2 text-sm text-muted">Choose a payment, then print it or save it as a PDF.</p>
      </header>

      {isError ? (
        <EmptyState
          title="We couldn’t load your receipts"
          description="Please try again in a moment."
          action={<Button onClick={() => refetch()}>Try again</Button>}
        />
      ) : !receipt ? (
        <EmptyState
          icon={<Receipt className="h-6 w-6" />}
          title="No receipts yet"
          description="Receipts appear here after a successful payment."
        />
      ) : (
        <>
          {selected && !found && (
            <p role="status" className="rounded-2xl border border-blush-300 bg-blush p-4 text-sm text-espresso print:hidden">
              We couldn’t find that receipt, so your latest one is shown.
            </p>
          )}

          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] print:block">
            <nav aria-label="Your receipts" className="min-w-0 space-y-3 print:hidden">
              <ul className="space-y-2">
                {visible.map((p) => {
                  const active = p.id === receipt.id;
                  return (
                    <li key={p.id}>
                      <button
                        type="button"
                        aria-pressed={active}
                        onClick={() => open(p.id)}
                        className={`flex w-full items-center justify-between gap-3 rounded-2xl p-4 text-left transition-colors ${focusRing} ${
                          active ? 'border border-terracotta/40 bg-blush text-espresso shadow-card' : 'border border-line bg-white text-espresso shadow-card hover:bg-blush-100'
                        }`}
                      >
                        <span className="min-w-0">
                          <span className="block truncate font-medium">{referenceOf(p)}</span>
                          <span className="block text-xs opacity-75">{formatDateTime(p.created_at)}</span>
                        </span>
                        <span className="shrink-0 text-right">
                          <span className="block font-display text-lg tabular-nums">{formatPrice(p.amount_pence, p.currency)}</span>
                          {p.payment_status === 'refunded' && <span className="block text-xs opacity-75">Refunded</span>}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              {pages > 1 && (
                <div className="flex items-center justify-between gap-2">
                  <Button variant="ghost" size="sm" disabled={current === 1} onClick={() => setPage(current - 1)}>Previous</Button>
                  <p className="text-sm text-muted" aria-live="polite">{current} of {pages}</p>
                  <Button variant="ghost" size="sm" disabled={current === pages} onClick={() => setPage(current + 1)}>Next</Button>
                </div>
              )}
            </nav>

            {/* White on screen and on paper, so nothing vanishes when backgrounds are not printed. */}
            <article ref={receiptRef} className="min-w-0 scroll-mt-6 rounded-3xl bg-white p-6 text-charcoal shadow-card sm:p-10 print:p-0 print:shadow-none">
              <div className="text-center">
                <p className="font-display text-2xl">{business}</p>
                <p className="mt-1 text-sm text-muted">{refunded ? 'Refunded payment' : 'Payment receipt'}</p>
                <p className="mt-6 break-words font-display text-5xl font-light tabular-nums sm:text-6xl">
                  {formatPrice(receipt.amount_pence, receipt.currency)}
                </p>
                <p className={`mt-3 inline-block rounded-full px-4 py-1 text-sm font-semibold ${refunded ? 'bg-blush text-espresso' : 'bg-success-light text-success-dark'}`}>
                  {refunded ? 'Refunded' : 'Paid'}
                </p>
              </div>

              <dl className="my-8 space-y-4 border-y-2 border-dashed border-line py-6 text-sm">
                {[
                  [isSpecialRequest(receipt) ? 'Special request payment' : 'Booking reference', referenceOf(receipt)],
                  ['Billed to', name || 'Not provided'],
                  ['Email', customer?.email ?? 'Not provided'],
                  ['Payment date', formatDateTime(receipt.created_at)],
                  ['Payment method', receipt.method || 'Not recorded'],
                  ['Receipt number', receipt.id.slice(0, 12)],
                ].map(([label, value]) => (
                  <div key={label} className="flex justify-between gap-6">
                    <dt className="text-muted">{label}</dt>
                    <dd className="min-w-0 break-all text-right font-medium">{value}</dd>
                  </div>
                ))}
              </dl>

              <p className="text-center text-sm text-muted">Thank you for booking with {business}.</p>
              <div className="mt-6 flex justify-center print:hidden">
                <Button onClick={() => window.print()}>
                  <Printer className="h-4 w-4" aria-hidden="true" /> Print or save PDF
                </Button>
              </div>
            </article>
          </div>
        </>
      )}
    </div>
  );
}