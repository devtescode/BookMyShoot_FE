import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import type {
  Category,
  GalleryImage,
  Package,
  Testimonial,
  BusinessSettings,
} from '@/lib/types';

export function useCategories() {
  return useQuery({
    queryKey: ['categories'],
    queryFn: () => apiClient.get<Category[]>('/categories'),
  });
}

export function usePackages() {
  return useQuery({
    queryKey: ['packages'],
    queryFn: () => apiClient.get<Package[]>('/packages'),
  });
}

export function usePackageDetail(slug?: string) {
  return useQuery({
    queryKey: ['package', slug],
    enabled: Boolean(slug),
    queryFn: () => apiClient.get<Package | null>(`/packages/${slug}`),
  });
}

export function useGallery() {
  return useQuery({
    queryKey: ['gallery'],
    queryFn: () => apiClient.get<GalleryImage[]>('/gallery'),
  });
}

export function useTestimonials() {
  return useQuery({
    queryKey: ['testimonials'],
    queryFn: () => apiClient.get<Testimonial[]>('/testimonials'),
  });
}

export function useBusinessSettings() {
  return useQuery({
    queryKey: ['business-settings'],
    queryFn: () => apiClient.get<BusinessSettings | null>('/settings'),
  });
}

export function useApprovedReviews() {
  return useQuery({
    queryKey: ['approved-reviews'],
    queryFn: () => apiClient.get<unknown[]>('/reviews?approved=true'),
  });
}
