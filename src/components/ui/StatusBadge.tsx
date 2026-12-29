import type { BookingStatus, PaymentStatus } from '@/lib/types';

const badgeBase =
  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium uppercase tracking-[0.14em] whitespace-nowrap before:content-[''] before:h-1.5 before:w-1.5 before:rounded-full before:bg-current before:opacity-70";

const fallbackStyle = 'border-line bg-blush-100 text-espresso';

const bookingStyles: Record<BookingStatus, string> = {
  pending: 'border-blush-300 bg-blush-100 text-terracotta-700',
  awaiting_payment: 'border-terracotta-200 bg-terracotta-50 text-terracotta-700',
  confirmed: 'border-success/30 bg-success-light text-success-dark',
  completed: 'border-blush-200 bg-blush text-espresso',
  cancelled: 'border-line bg-cream text-muted',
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
  unpaid: 'border-blush-300 bg-blush-100 text-terracotta-700',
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
    pending: 'border-blush-300 bg-blush-100 text-terracotta-700',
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
