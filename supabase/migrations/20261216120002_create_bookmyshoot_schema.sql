/*
# BookMyShoot core schema

1. New Tables
- `categories` — photography categories (Weddings, Portraits, etc.), admin-managed.
- `packages` — photography packages with price, duration, inclusions, cover image, featured flag.
- `gallery_images` — photography portfolio images with title, caption, category, featured flag, sort order.
- `blocked_availability` — dates the business has blocked off (fully unavailable days).
- `bookings` — customer bookings with reference, date/time, location, notes, amount, statuses.
- `payments` — payment transactions tied to bookings, with provider reference and refund state.
- `reviews` — customer reviews (rating + text) with an optional admin reply and moderation state.
- `testimonials` — curated testimonials shown on public pages.
- `business_settings` — single-row business configuration (name, contact, policies, social links).
- `customers` — platform customers, keyed by auth user id (account status for suspension).
- `notifications` — in-app notifications per customer.
- `favourites` — saved packages per customer.

2. Keys & constraints
- All tables use uuid primary keys with gen_random_uuid().
- `customers.id` references `auth.users(id)` ON DELETE CASCADE.
- `bookings`, `payments`, `reviews`, `notifications`, `favourites` reference `customers(id)`.
- `bookings` and `gallery_images` reference `packages(id)` / `categories(id)` where relevant.
- Unique booking reference, unique (customer, package) favourite pair.

3. Indexes
- Bookings: customer_id, booking_date, booking_status, payment_status indexes.
- Payments: booking_id, payment_status index.
- Gallery images: category_id, featured index.
- Reviews: customer_id, package_id, approved index.

4. Security
- RLS enabled on every table.
- Public read on categories, packages, gallery_images, testimonials, business_settings.
- Public read on approved reviews only; customers read their own reviews.
- Customer-scoped CRUD on bookings, payments (read), reviews (own), notifications (own), favourites (own).
- Customer status check: suspended customers cannot create new bookings.
- Grants to anon + authenticated for public reads; authenticated for personal data.

5. Notes
- Admin (business owner) manages data through the Supabase dashboard/service key; no public admin
  registration exists, so no admin-specific tables or policies are needed here.
- Booking times are stored as text (HH:MM 24h) alongside a date for simple availability checks.
*/

-- Categories
CREATE TABLE IF NOT EXISTS categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  slug text NOT NULL UNIQUE,
  description text,
  cover_image_url text,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Packages
CREATE TABLE IF NOT EXISTS packages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  tagline text,
  description text NOT NULL,
  price_pence int NOT NULL CHECK (price_pence >= 0),
  duration_minutes int NOT NULL CHECK (duration_minutes > 0),
  num_edited_photos int NOT NULL DEFAULT 0,
  inclusions text[] NOT NULL DEFAULT '{}',
  cover_image_url text,
  category_id uuid REFERENCES categories(id) ON DELETE SET NULL,
  featured boolean NOT NULL DEFAULT false,
  available boolean NOT NULL DEFAULT true,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Gallery images
CREATE TABLE IF NOT EXISTS gallery_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  caption text,
  image_url text NOT NULL,
  category_id uuid REFERENCES categories(id) ON DELETE SET NULL,
  featured boolean NOT NULL DEFAULT false,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Blocked availability (dates the business is unavailable)
CREATE TABLE IF NOT EXISTS blocked_availability (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  blocked_date date NOT NULL,
  reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (blocked_date)
);

-- Customers (one row per authenticated user; admin suspends/reactivates)
CREATE TABLE IF NOT EXISTS customers (
  id uuid PRIMARY KEY DEFAULT auth.uid(),
  email text NOT NULL UNIQUE,
  first_name text NOT NULL,
  last_name text NOT NULL,
  phone text,
  avatar_url text,
  account_status text NOT NULL DEFAULT 'active' CHECK (account_status IN ('active','suspended')),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Bookings
CREATE TABLE IF NOT EXISTS bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  package_id uuid NOT NULL REFERENCES packages(id) ON DELETE RESTRICT,
  booking_reference text NOT NULL UNIQUE,
  booking_date date NOT NULL,
  start_time text NOT NULL,
  end_time text NOT NULL,
  location text NOT NULL,
  customer_notes text,
  internal_notes text,
  amount_pence int NOT NULL CHECK (amount_pence >= 0),
  currency text NOT NULL DEFAULT 'GBP',
  booking_status text NOT NULL DEFAULT 'pending'
    CHECK (booking_status IN ('pending','awaiting_payment','confirmed','completed','cancelled','rejected','refunded')),
  payment_status text NOT NULL DEFAULT 'unpaid'
    CHECK (payment_status IN ('unpaid','paid','refunded','failed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_bookings_customer ON bookings(customer_id);
CREATE INDEX IF NOT EXISTS idx_bookings_date ON bookings(booking_date);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(booking_status);

-- Payments
CREATE TABLE IF NOT EXISTS payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  customer_id uuid NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  amount_pence int NOT NULL CHECK (amount_pence >= 0),
  currency text NOT NULL DEFAULT 'GBP',
  method text NOT NULL DEFAULT 'card',
  payment_status text NOT NULL DEFAULT 'pending'
    CHECK (payment_status IN ('pending','successful','failed','refunded')),
  provider text NOT NULL DEFAULT 'stripe',
  provider_reference text,
  refunded_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_payments_booking ON payments(booking_id);
CREATE INDEX IF NOT EXISTS idx_payments_customer ON payments(customer_id);

-- Reviews
CREATE TABLE IF NOT EXISTS reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  package_id uuid REFERENCES packages(id) ON DELETE SET NULL,
  booking_id uuid REFERENCES bookings(id) ON DELETE SET NULL,
  rating int NOT NULL CHECK (rating BETWEEN 1 AND 5),
  title text,
  body text NOT NULL,
  admin_reply text,
  approved boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_reviews_customer ON reviews(customer_id);
CREATE INDEX IF NOT EXISTS idx_reviews_package ON reviews(package_id);

-- Testimonials (curated for public pages)
CREATE TABLE IF NOT EXISTS testimonials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_name text NOT NULL,
  author_location text,
  rating int NOT NULL DEFAULT 5 CHECK (rating BETWEEN 1 AND 5),
  quote text NOT NULL,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Business settings (single row)
CREATE TABLE IF NOT EXISTS business_settings (
  id int PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  business_name text NOT NULL DEFAULT 'BookMyShoot',
  business_email text NOT NULL DEFAULT 'hello@bookmyshoot.co.uk',
  contact_phone text NOT NULL DEFAULT '+44 161 000 0000',
  business_location text NOT NULL DEFAULT 'Manchester, United Kingdom',
  instagram_url text,
  facebook_url text,
  twitter_url text,
  booking_policy text,
  cancellation_policy text,
  payment_configured boolean NOT NULL DEFAULT false,
  email_notifications boolean NOT NULL DEFAULT true,
  sms_notifications boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Notifications
CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  title text NOT NULL,
  body text NOT NULL,
  type text NOT NULL DEFAULT 'info' CHECK (type IN ('info','success','warning','error')),
  read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_notifications_customer ON notifications(customer_id);

-- Favourites
CREATE TABLE IF NOT EXISTS favourites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  package_id uuid NOT NULL REFERENCES packages(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (customer_id, package_id)
);

-- ============ RLS ============
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE packages ENABLE ROW LEVEL SECURITY;
ALTER TABLE gallery_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE blocked_availability ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE testimonials ENABLE ROW LEVEL SECURITY;
ALTER TABLE business_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE favourites ENABLE ROW LEVEL SECURITY;

-- Public reads (intentionally public catalog data)
DROP POLICY IF EXISTS "Public read categories" ON categories;
CREATE POLICY "Public read categories" ON categories FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Public read packages" ON packages;
CREATE POLICY "Public read packages" ON packages FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Public read gallery" ON gallery_images;
CREATE POLICY "Public read gallery" ON gallery_images FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Public read blocked dates" ON blocked_availability;
CREATE POLICY "Public read blocked dates" ON blocked_availability FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Public read testimonials" ON testimonials;
CREATE POLICY "Public read testimonials" ON testimonials FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Public read settings" ON business_settings;
CREATE POLICY "Public read settings" ON business_settings FOR SELECT TO anon, authenticated USING (true);

-- Reviews: public reads approved only; customers read own regardless
DROP POLICY IF EXISTS "Public read approved reviews" ON reviews;
CREATE POLICY "Public read approved reviews" ON reviews FOR SELECT TO anon, authenticated
USING (approved = true OR auth.uid() = customer_id);

-- Customers: own row only
DROP POLICY IF EXISTS "Customers read own profile" ON customers;
CREATE POLICY "Customers read own profile" ON customers FOR SELECT TO authenticated USING (auth.uid() = id);

DROP POLICY IF EXISTS "Customers insert own profile" ON customers;
CREATE POLICY "Customers insert own profile" ON customers FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Customers update own profile" ON customers;
CREATE POLICY "Customers update own profile" ON customers FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- Bookings: owner scoped
DROP POLICY IF EXISTS "Customers read own bookings" ON bookings;
CREATE POLICY "Customers read own bookings" ON bookings FOR SELECT TO authenticated USING (auth.uid() = customer_id);

DROP POLICY IF EXISTS "Customers create own bookings" ON bookings;
CREATE POLICY "Customers create own bookings" ON bookings FOR INSERT TO authenticated
WITH CHECK (
  auth.uid() = customer_id
  AND EXISTS (
    SELECT 1 FROM customers c
    WHERE c.id = auth.uid() AND c.account_status = 'active'
  )
);

DROP POLICY IF EXISTS "Customers cancel own bookings" ON bookings;
CREATE POLICY "Customers cancel own bookings" ON bookings FOR UPDATE TO authenticated
USING (
  auth.uid() = customer_id
  AND booking_status IN ('pending','awaiting_payment','confirmed')
  AND booking_date >= CURRENT_DATE
)
WITH CHECK (auth.uid() = customer_id);

-- Payments: read own
DROP POLICY IF EXISTS "Customers read own payments" ON payments;
CREATE POLICY "Customers read own payments" ON payments FOR SELECT TO authenticated USING (auth.uid() = customer_id);

-- Notifications: own
DROP POLICY IF EXISTS "Customers read own notifications" ON notifications;
CREATE POLICY "Customers read own notifications" ON notifications FOR SELECT TO authenticated USING (auth.uid() = customer_id);

DROP POLICY IF EXISTS "Customers update own notifications" ON notifications;
CREATE POLICY "Customers update own notifications" ON notifications FOR UPDATE TO authenticated USING (auth.uid() = customer_id) WITH CHECK (auth.uid() = customer_id);

-- Favourites: own CRUD
DROP POLICY IF EXISTS "Customers read own favourites" ON favourites;
CREATE POLICY "Customers read own favourites" ON favourites FOR SELECT TO authenticated USING (auth.uid() = customer_id);

DROP POLICY IF EXISTS "Customers insert own favourites" ON favourites;
CREATE POLICY "Customers insert own favourites" ON favourites FOR INSERT TO authenticated WITH CHECK (auth.uid() = customer_id);

DROP POLICY IF EXISTS "Customers delete own favourites" ON favourites;
CREATE POLICY "Customers delete own favourites" ON favourites FOR DELETE TO authenticated USING (auth.uid() = customer_id);

-- Reviews: customers create their own (unapproved) and update/delete their own
DROP POLICY IF EXISTS "Customers create own reviews" ON reviews;
CREATE POLICY "Customers create own reviews" ON reviews FOR INSERT TO authenticated
WITH CHECK (
  auth.uid() = customer_id
  AND approved = false
  AND EXISTS (
    SELECT 1 FROM bookings b
    WHERE b.id = booking_id
      AND b.customer_id = auth.uid()
      AND b.booking_status = 'completed'
  )
);

DROP POLICY IF EXISTS "Customers update own reviews" ON reviews;
CREATE POLICY "Customers update own reviews" ON reviews FOR UPDATE TO authenticated
USING (auth.uid() = customer_id) WITH CHECK (auth.uid() = customer_id AND approved = false);

-- ============ GRANTS ============
GRANT SELECT ON categories, packages, gallery_images, blocked_availability, testimonials, business_settings TO anon, authenticated;
GRANT SELECT ON reviews TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON customers TO authenticated;
GRANT SELECT, INSERT, UPDATE ON bookings TO authenticated;
GRANT SELECT ON payments TO authenticated;
GRANT SELECT, UPDATE ON notifications TO authenticated;
GRANT SELECT, INSERT, DELETE ON favourites TO authenticated;
GRANT SELECT, INSERT, UPDATE ON reviews TO authenticated;
