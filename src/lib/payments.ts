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

export interface BankTransferAddress {
  type?: string | null;
  sort_code?: {
    account_number?: string;
    sort_code?: string;
    account_holder_name?: string;
    bank_name?: string;
  } | null;
  iban?: {
    iban?: string;
    bic?: string;
    account_holder_name?: string;
    bank_name?: string;
  } | null;
  // Flattened fallback shape
  account_number?: string;
  account_holder_name?: string;
}

export interface BankTransferInstructions {
  type?: string | null;
  reference?: string | null;
  amount_remaining?: number | null;
  currency?: string | null;
  financial_addresses?: BankTransferAddress[];
  hosted_instructions_url?: string | null;
}

export interface BankInstructionsResponse {
  available: boolean;
  reason?: string | null;
  session_status?: string | null;
  hosted_url?: string | null;
  instructions?: BankTransferInstructions | null;
  payment?: Payment | null;
}

export interface BookingPaymentStatusResponse {
  booking: Booking;
  payment: Payment | null;
}

export interface VerifyPaymentResponse {
  paid: boolean;
  status?: string;
  payment_status?: string;
  bank_transfer_pending?: boolean;
  booking_reference?: string | null;
  payment_id?: string;
  bank_transfer_instructions?: BankTransferInstructions | null;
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

/** Returns current booking/payment status for a booking. */
export function getBookingPaymentStatus(bookingId: string) {
  return apiClient.get<BookingPaymentStatusResponse>(`/payments/booking/${bookingId}`);
}

/** Fetches Stripe's bank details and instructions for a pending UK bank transfer. */
export function getBankInstructions(paymentId: string) {
  return apiClient.get<BankInstructionsResponse>(`/payments/${paymentId}/bank-instructions`);
}

/** Redirects the browser to Stripe's hosted checkout page. */
export function redirectToCheckout(url: string) {
  window.location.assign(url);
}


export type SpecialRequestCheckoutResponse = {
  url?: string;
  sessionId?: string;
  special_request_id: string;
  payment_id?: string;
  amount_pence: number;
  currency?: string;
  already_paid?: boolean;
  special_request?: any;
  payment?: any;
};

export type SpecialRequestPaymentState = {
  special_request: any;
  payment: any | null;
};

export async function startSpecialRequestCheckout(specialRequestId: string) {
  return apiClient.post<SpecialRequestCheckoutResponse>('/payments/special-request-checkout', { special_request_id: specialRequestId });
}

export async function fetchSpecialRequestPayment(specialRequestId: string) {
  return apiClient.get<SpecialRequestPaymentState>(`/payments/special-request/${specialRequestId}`);
}
