export type BookingStatus =
  | 'pending'
  | 'awaiting_payment'
  | 'confirmed'
  | 'completed'
  | 'cancelled'
  | 'rejected'
  | 'refunded';

export type PaymentStatus = 'unpaid' | 'paid' | 'refunded' | 'failed';

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  cover_image_url: string | null;
  cover_image_public_id?: string | null;
  sort_order: number;
}

export interface Package {
  id: string;
  name: string;
  slug: string;
  tagline: string | null;
  description: string;
  price_pence: number;
  duration_minutes: number;
  created_at?: string;
  num_edited_photos: number;
  inclusions: string[];
  cover_image_url: string | null;
  cover_image_public_id?: string | null;
  category_id: string | null;
  featured: boolean;
  available: boolean;
  sort_order: number;
  categories?: Category | null;
}

export interface GalleryImage {
  id: string;
  title: string;
  caption: string | null;
  image_url: string;
  featured: boolean;
  sort_order: number;
  created_at: string;
}

export interface Testimonial {
  id: string;
  author_name: string;
  author_location: string | null;
  rating: number;
  quote: string;
  sort_order: number;
}

export interface BusinessSettings {
  id: number;
  business_name: string;
  business_email: string;
  contact_phone: string;
  business_location: string;
  instagram_url: string | null;
  facebook_url: string | null;
  twitter_url: string | null;
  booking_policy: string | null;
  cancellation_policy: string | null;
  payment_configured: boolean;
}

export interface Customer {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  phone: string | null;
  avatar_url: string | null;
  avatar_public_id?: string | null;
  account_status: 'active' | 'suspended';
  billing_country?: string | null;
  created_at: string;
}

export interface Booking {
  id: string;
  customer_id: string;
  package_id: string;
  booking_reference: string;
  booking_date: string;
  start_time: string;
  end_time: string;
  location: string;
  customer_notes: string | null;
  internal_notes: string | null;
  amount_pence: number;
  currency: string;
  booking_status: BookingStatus;
  payment_status: PaymentStatus;
  created_at: string;
  updated_at: string;
  packages?: Package | null;
  customers?: Customer | null;
}

export interface Payment {
  id: string;
  payment_type?: 'package' | 'special_request';
  booking_id: string | null;
  special_request_id?: string | null;
  customer_id: string;
  amount_pence: number;
  currency: string;
  method: string;
  payment_status: 'pending' | 'successful' | 'failed' | 'refunded';
  provider: string;
  provider_reference: string | null;
  stripe_session_id?: string | null;
  stripe_payment_intent?: string | null;
  paid_at?: string | null;
  failure_reason?: string | null;
  refunded_at: string | null;
  created_at: string;
  bookings?: Booking | null;
  special_requests?: SpecialRequest | null;
}

export interface Review {
  id: string;
  customer_id: string;
  package_id: string | null;
  booking_id: string | null;
  rating: number;
  title: string | null;
  body: string;
  admin_reply: string | null;
  approved: boolean;
  created_at: string;
  customers?: Customer | null;
  packages?: Package | null;
}

export type NotificationType = 'info' | 'success' | 'warning' | 'error';

export interface AdminAnnouncement {
  id: string;
  title: string;
  body: string;
  type: NotificationType;
  audience: 'all' | 'selected';
  recipient_count: number;
  created_at: string;
  updated_at: string;
}

export interface Notification {
  id: string;
  customer_id: string;
  title: string;
  body: string;
  type: 'info' | 'success' | 'warning' | 'error';
  read?: boolean;
  is_read?: boolean;
  link?: string | null;
  created_at: string;
}

export type MessageStatus = 'sending' | 'sent' | 'delivered' | 'read';

export interface SpecialRequestMessage {
  id: string;
  special_request_id: string;
  customer_id: string;
  sender_id: string;
  sender_role: 'admin' | 'customer';
  message: string;
  status: Exclude<MessageStatus, 'sending'>;
  read_at: string | null;
  delivered_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface UnreadSummary {
  total: number;
  byRequest: Record<string, number>;
}

export interface AdminNotification {
  id: string;
  title: string;
  body: string;
  type: 'info' | 'success' | 'warning';
  is_read: boolean;
  link?: string | null;
  metadata?: Record<string, unknown> | null;
  created_at: string;
}

export interface Favourite {
  id: string;
  customer_id: string;
  package_id: string;
  created_at: string;
  packages?: Package | null;
}

export type SortOption = 'recommended' | 'newest' | 'price_asc' | 'price_desc';

export interface ExploreFilters {
  search: string;
  categoryId: string | null;
  minPrice: number | null;
  maxPrice: number | null;
  availableOnly: boolean;
  sort: SortOption;
  page: number;
  pageSize: number;
}

export interface AdminUser {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  role?: 'admin' | 'super_admin';
  avatar_url?: string | null;
  created_at?: string;
}

export type SpecialRequestStatus =
  | 'pending'
  | 'under_review'
  | 'quoted'
  | 'awaiting_payment'
  | 'accepted'
  | 'paid'
  | 'confirmed'
  | 'in_progress'
  | 'completed'
  | 'declined'
  | 'rejected'
  | 'closed'
  | 'cancelled';

export interface SpecialRequest {
  id: string;
  customer_id: string;
  shoot_type: string;
  preferred_date: string | null;
  preferred_time: string | null;
  location: string;
  description: string;
  reference_image_url: string | null;
  reference_image_public_id?: string | null;
  budget_note: string | null;
  status: SpecialRequestStatus;
  quoted_price_pence: number | null;
  currency: string;
  admin_note: string | null;
  rejection_reason?: string | null;
  review_confirmed?: boolean;
  reviewed_at?: string | null;
  reviewed_by?: string | null;
  accepted_at?: string | null;
  completed_at?: string | null;
  payment_status?: 'unpaid' | 'pending' | 'paid' | 'failed' | 'refunded';
  payment_id?: string | null;
  stripe_session_id?: string | null;
  stripe_payment_intent?: string | null;
  paid_amount_pence?: number | null;
  paid_at?: string | null;
  created_at: string;
  updated_at: string;
  customers?: Customer | null;
}
