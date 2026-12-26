import { apiClient } from '@/lib/api';
import type { Booking, Payment } from '@/lib/types';

export interface CheckoutSessionResponse {
  sessionId: string;
  url: string | null;
  payment_id: string;
  booking_id: string;
  amount_pence: number;
  currency: string;
  already_paid?: boolean;
  booking?: Booking;
  payment?: Payment;
}

export interface VerifyPaymentResponse {
  paid: boolean;
  status?: string;
  payment_status?: string;
  booking?: Booking;
  payment?: Payment;
}

/** Creates (or reuses) a server-side Stripe Checkout Session for a booking. */
export function startBookingCheckout(bookingId: string) {
  return apiClient.post<CheckoutSessionResponse>('/payments/checkout', { booking_id: bookingId });
}

/** Confirms payment status with the backend, which verifies the session directly with Stripe. */
export function verifyBookingPayment(sessionId: string) {
  return apiClient.post<VerifyPaymentResponse>('/payments/verify', { session_id: sessionId });
}

/** Redirects the browser to Stripe's hosted checkout page. */
export function redirectToCheckout(url: string) {
  window.location.assign(url);
}
