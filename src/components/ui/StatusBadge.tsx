import type { BookingStatus, PaymentStatus } from '@/lib/types';

const badgeBase =
  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.14em] whitespace-nowrap before:content-[''] before:h-1.5 before:w-1.5 before:rounded-full before:bg-current before:opacity-70";

const fallbackStyle = 'border-line bg-ivory-200 text-charcoal-700';

const bookingStyles: Record<BookingStatus, string> = {
  pending: 'border-champagne-200 bg-champagne-50 text-champagne-700',
  awaiting_payment: 'border-ivory-300 bg-ivory-50 text-charcoal-600',
  confirmed: 'border-success/30 bg-success-light text-success-dark',
  completed: 'border-charcoal-200 bg-ivory-100 text-charcoal-700',
  cancelled: 'border-line bg-ivory-50 text-muted',
  rejected: 'border-error/30 bg-error-light text-error-dark',
  refunded: 'border-error/25 bg-error-light/70 text-error',
};

const bookingLabels: Record<BookingStatus, string> = {
  pending: 'Pending',
  awaiting_payment: 'Awaiting payment',
  confirmed: 'Confirmed',
  completed: 'Completed',
  cancelled: 'Cancelled',
  rejected: 'Rejected',
  refunded: 'Refunded',
};

export function BookingStatusBadge({ status }: { status: BookingStatus }) {
  return (
    <span className={`${badgeBase} ${bookingStyles[status] ?? fallbackStyle}`}>
      {bookingLabels[status] ?? status}
    </span>
  );
}

const paymentStyles: Record<PaymentStatus, string> = {
  unpaid: 'border-champagne-200 bg-champagne-50 text-champagne-700',
  paid: 'border-success/30 bg-success-light text-success-dark',
  refunded: 'border-error/25 bg-error-light/70 text-error',
  failed: 'border-error/30 bg-error-light text-error-dark',
};

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  return (
    <span className={`${badgeBase} ${paymentStyles[status] ?? fallbackStyle}`}>
      {status}
    </span>
  );
}

export function TransactionStatusBadge({
  status,
}: {
  status: 'pending' | 'successful' | 'failed' | 'refunded';
}) {
  const styles: Record<string, string> = {
    pending: 'border-champagne-200 bg-champagne-50 text-champagne-700',
    successful: 'border-success/30 bg-success-light text-success-dark',
    failed: 'border-error/30 bg-error-light text-error-dark',
    refunded: 'border-error/25 bg-error-light/70 text-error',
  };
  return (
    <span className={`${badgeBase} ${styles[status] ?? fallbackStyle}`}>
      {status}
    </span>
  );
}
