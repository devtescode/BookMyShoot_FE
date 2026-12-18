import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Receipt, Printer, FileText } from 'lucide-react';
import { useCustomerPayments } from '@/lib/dashboardQueries';
import { useAuthStore } from '@/stores/authStore';
import { useBusinessSettings } from '@/lib/publicQueries';
import { formatPrice, formatDateTime } from '@/lib/format';
import { TableSkeleton, EmptyState } from '@/components/ui/Feedback';
import { Button } from '@/components/ui/Button';

export function ReceiptsPage() {
  const customer = useAuthStore((s) => s.customer);
  const { data: settings } = useBusinessSettings();
  const { data: payments, isLoading } = useCustomerPayments(customer?.id);
  const [selected, setSelected] = useState<string | null>(null);
  const reduceMotion = useReducedMotion();

  const successful = (payments ?? []).filter((p) => p.payment_status === 'successful');
  const receipt = successful.find((p) => p.id === selected) ?? null;
  const printReceipt = () => window.print();

  if (isLoading) return <div className="mx-auto max-w-6xl"><TableSkeleton rows={4} /></div>;

  return (
    <motion.div initial={reduceMotion ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.28 }} className="mx-auto max-w-6xl space-y-6">
      {successful.length === 0 ? (
        <EmptyState icon={<Receipt className="h-6 w-6" />} title="No receipts yet" description="Downloadable receipts appear here after successful payments." />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {successful.map((p) => (
              <button
                key={p.id}
                onClick={() => setSelected(p.id)}
                className={`flex items-center gap-4 rounded-2xl border p-5 text-left shadow-card transition-all ${
                  selected === p.id ? 'border-champagne-400 bg-champagne-50/40 ring-1 ring-champagne-300' : 'border-line bg-white hover:border-champagne-300'
                }`}
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-ivory-100 text-charcoal-700 ring-1 ring-line">
                  <FileText className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-medium text-charcoal">
                    {(p.bookings as { booking_reference?: string } | null)?.booking_reference ?? 'Receipt'}
                  </p>
                  <p className="mt-0.5 text-xs text-muted">{formatDateTime(p.created_at)}</p>
                </div>
                <p className="text-[13px] font-semibold text-charcoal">{formatPrice(p.amount_pence, p.currency)}</p>
              </button>
            ))}
          </div>

          {receipt && (
            <motion.div initial={reduceMotion ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl border border-line bg-white p-6 shadow-card sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-5">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-champagne-700">Receipt</p>
                  <p className="mt-2 font-display text-xl font-semibold text-charcoal">
                    {(receipt.bookings as { booking_reference?: string } | null)?.booking_reference ?? 'Payment receipt'}
                  </p>
                </div>
                <Button variant="secondary" size="sm" onClick={printReceipt} className="print:hidden">
                  <Printer className="h-4 w-4" /> Print / Save PDF
                </Button>
              </div>
              <dl className="mt-6 grid gap-3 text-[13px] sm:grid-cols-2">
                {[
                  ['Billed to', `${customer?.first_name ?? ''} ${customer?.last_name ?? ''}`.trim() || '—'],
                  ['Email', customer?.email ?? '—'],
                  ['Business', settings?.business_name ?? 'BookMyShoot'],
                  ['Payment date', formatDateTime(receipt.created_at)],
                  ['Payment method', receipt.method],
                  ['Amount paid', formatPrice(receipt.amount_pence, receipt.currency)],
                  ['Status', receipt.payment_status === 'refunded' ? 'Refunded' : 'Paid in full'],
                ].map(([label, value]) => (
                  <div key={label} className="flex items-baseline justify-between gap-4 border-b border-line/60 py-2 last:border-0 sm:block sm:border-0 sm:py-0">
                    <dt className="text-xs uppercase tracking-[0.12em] text-muted">{label}</dt>
                    <dd className="mt-0 text-right font-medium text-charcoal sm:mt-1 sm:text-left">{value}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-6 border-t border-line pt-4 text-xs leading-relaxed text-muted">
                Thank you for booking with {settings?.business_name ?? 'BookMyShoot'}. Receipt reference: {receipt.id.slice(0, 12)}.
              </p>
            </motion.div>
          )}
        </>
      )}
    </motion.div>
  );
}
