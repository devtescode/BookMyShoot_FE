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
} from '@/lib/types';

export function useCustomerBookings(customerId?: string) {
  return useQuery({
    queryKey: ['customer-bookings', customerId],
    enabled: Boolean(customerId),
    queryFn: () => apiClient.get<Booking[]>('/bookings/mine'),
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
