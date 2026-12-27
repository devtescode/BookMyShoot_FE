import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient, adminApiClient } from '@/lib/api';
import type {
  Booking,
  Payment,
  Review,
  Notification,
  AdminAnnouncement,
  Favourite,
  Customer,
  SpecialRequest,
  SpecialRequestMessage,
  UnreadSummary,
  AdminNotification,
} from '@/lib/types';

export function useCustomerBookings(customerId?: string) {
  return useQuery({
    queryKey: ['customer-bookings', customerId],
    enabled: Boolean(customerId),
    queryFn: () => apiClient.get<Booking[]>('/bookings/mine'),
    // Poll only while a booking is awaiting payment (e.g. asynchronous UK bank transfer settlement).
    refetchInterval: (query) =>
      query.state.data?.some(
        (b) => ['pending', 'awaiting_payment'].includes(b.booking_status) && b.payment_status !== 'paid'
      )
        ? 15_000
        : false,
  });
}

export function useCustomerPayments(customerId?: string) {
  return useQuery({
    queryKey: ['customer-payments', customerId],
    enabled: Boolean(customerId),
    queryFn: () => apiClient.get<Payment[]>('/payments/mine'),
  });
}

export function useCustomerNotifications(customerId?: string) {
  return useQuery({
    queryKey: ['customer-notifications', customerId],
    enabled: Boolean(customerId),
    queryFn: () => apiClient.get<Notification[]>('/notifications'),
  });
}

export function useCustomerFavourites(customerId?: string) {
  return useQuery({
    queryKey: ['customer-favourites', customerId],
    enabled: Boolean(customerId),
    queryFn: () => apiClient.get<Favourite[]>('/favourites'),
  });
}

export function useCustomerReviews(customerId?: string) {
  return useQuery({
    queryKey: ['customer-reviews', customerId],
    enabled: Boolean(customerId),
    queryFn: () => apiClient.get<Review[]>('/reviews/mine'),
  });
}

export function useAllBookingsForAdmin() {
  return useQuery({
    queryKey: ['admin-bookings'],
    queryFn: () => adminApiClient.get<Booking[]>('/admin/bookings'),
    refetchInterval: 10000,
    refetchIntervalInBackground: false,
  });
}

export function useAllPaymentsForAdmin() {
  return useQuery({
    queryKey: ['admin-payments'],
    queryFn: () => adminApiClient.get<Payment[]>('/admin/payments'),
    refetchInterval: 15000,
  });
}

export function useAdminAnnouncements() {
  return useQuery({
    queryKey: ['admin-notifications'],
    queryFn: () => adminApiClient.get<AdminAnnouncement[]>('/admin/notifications'),
    refetchInterval: 30000,
  });
}

export function useAllCustomersForAdmin() {
  return useQuery({
    queryKey: ['admin-customers'],
    queryFn: () => adminApiClient.get<Customer[]>('/admin/customers'),
    refetchInterval: 15000,
  });
}

export function useAllReviewsForAdmin() {
  return useQuery({
    queryKey: ['admin-reviews'],
    queryFn: () => adminApiClient.get<Review[]>('/admin/reviews'),
    refetchInterval: 15000,
  });
}

export function useToggleFavourite(customerId?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ packageId, favourited }: { packageId: string; favourited: boolean }) => {
      if (!customerId) throw new Error('Sign in to save favourites');
      return apiClient.post<{ favourited: boolean }>('/favourites/toggle', { packageId, favourited });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customer-favourites', customerId] });
    },
  });
}

export function useMySpecialRequests(customerId?: string) {
  return useQuery({
    queryKey: ['my-special-requests', customerId],
    enabled: Boolean(customerId),
    queryFn: () => apiClient.get<SpecialRequest[]>('/special-requests/mine'),
    refetchInterval: 15000,
    refetchIntervalInBackground: false,
  });
}

export function useAdminSpecialRequests() {
  return useQuery({
    queryKey: ['admin-special-requests'],
    queryFn: () => adminApiClient.get<SpecialRequest[]>('/admin/special-requests'),
    refetchInterval: 15000,
  });
}


export function useCustomerSpecialRequestMessages(requestId?: string, enabled = true) {
  return useQuery({
    queryKey: ['special-request-messages', requestId],
    enabled: Boolean(requestId) && enabled,
    queryFn: () => apiClient.get<SpecialRequestMessage[]>(`/special-requests/${requestId}/messages`),
    refetchInterval: 5000,
  });
}

export function useAdminSpecialRequestMessages(requestId?: string, enabled = true) {
  return useQuery({
    queryKey: ['admin-special-request-messages', requestId],
    enabled: Boolean(requestId) && enabled,
    queryFn: () => adminApiClient.get<SpecialRequestMessage[]>(`/admin/special-requests/${requestId}/messages`),
    refetchInterval: 5000,
  });
}

export function useCustomerMessageUnreadSummary(customerId?: string) {
  return useQuery({
    queryKey: ['special-request-unread-summary', customerId],
    enabled: Boolean(customerId),
    queryFn: () => apiClient.get<UnreadSummary>('/special-requests/unread-summary'),
    refetchInterval: 10000,
  });
}

export function useAdminMessageUnreadSummary() {
  return useQuery({
    queryKey: ['admin-special-request-unread-summary'],
    queryFn: () => adminApiClient.get<UnreadSummary>('/admin/messages/unread-summary'),
    refetchInterval: 10000,
  });
}

export function useAdminNotifications() {
  return useQuery({
    queryKey: ['admin-inbox-notifications'],
    queryFn: () => adminApiClient.get<AdminNotification[]>('/admin/message-notifications'),
    refetchInterval: 15000,
  });
}
