import type { BookingStatus, PaymentStatus } from '@/lib/types';

const bookingStyles: Record<BookingStatus, string> = {
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  awaiting_payment: 'bg-sky-50 text-sky-700 border-sky-200',
  confirmed: 'bg-success-light text-success-dark border-success/20',
  completed: 'bg-ivory-200 text-charcoal-700 border-ivory-300',
  cancelled: 'bg-ivory-200 text-muted border-ivory-300',
  rejected: 'bg-error-light text-error-dark border-error/20',
  refunded: 'bg-error-light text-error border-error/20',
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
    <span
      className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium capitalize ${bookingStyles[status] ?? 'bg-ivory-200 text-charcoal border-line'}`}
    >
      {bookingLabels[status] ?? status}
    </span>
  );
}

const paymentStyles: Record<PaymentStatus, string> = {
  unpaid: 'bg-amber-50 text-amber-700 border-amber-200',
  paid: 'bg-success-light text-success-dark border-success/20',
  refunded: 'bg-error-light text-error border-error/20',
  failed: 'bg-error-light text-error-dark border-error/20',
};

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium capitalize ${paymentStyles[status] ?? 'bg-ivory-200 text-charcoal border-line'}`}
    >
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
    pending: 'bg-amber-50 text-amber-700 border-amber-200',
    successful: 'bg-success-light text-success-dark border-success/20',
    failed: 'bg-error-light text-error-dark border-error/20',
    refunded: 'bg-error-light text-error border-error/20',
  };
  return (
    <span
      className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium capitalize ${styles[status] ?? 'bg-ivory-200 text-charcoal border-line'}`}
    >
      {status}
    </span>
  );
}
