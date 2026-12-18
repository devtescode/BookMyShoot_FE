/*
# Admin access policies

1. Purpose
- Lets the business owner (admin) manage all platform data from the admin dashboard.
- Admin status is read from the JWT app metadata: auth.jwt() -> 'app_metadata' ->> 'role' = 'admin'.
- app_metadata is server-only (users cannot edit it), so this is safe against tampering.

2. Changes
- Helper function is_bms_admin() (SECURITY DEFINER, stable) that reads the JWT app metadata.
- INSERT/UPDATE/DELETE policies on catalog tables: categories, packages, gallery_images,
  blocked_availability, testimonials, business_settings.
- Admin CRUD on bookings, payments (insert/update), reviews (update: approve/reply), customers
  (update: suspend/reactivate), notifications (insert).
- REVOKE EXECUTE on the helper from public; grant to authenticated.

3. Security
- Customers keep their existing owner-scoped policies; nothing is widened for them.
- New policies apply only to authenticated users carrying the admin app metadata flag.
- The first admin account gets the flag set through the Supabase dashboard (server-side action).
*/

CREATE OR REPLACE FUNCTION public.is_bms_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin';
$$;

REVOKE EXECUTE ON FUNCTION public.is_bms_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_bms_admin() TO authenticated;

-- Catalog tables: admin full write access
DROP POLICY IF EXISTS "Admin insert categories" ON categories;
CREATE POLICY "Admin insert categories" ON categories FOR INSERT TO authenticated WITH CHECK (public.is_bms_admin());
DROP POLICY IF EXISTS "Admin update categories" ON categories;
CREATE POLICY "Admin update categories" ON categories FOR UPDATE TO authenticated USING (public.is_bms_admin()) WITH CHECK (public.is_bms_admin());
DROP POLICY IF EXISTS "Admin delete categories" ON categories;
CREATE POLICY "Admin delete categories" ON categories FOR DELETE TO authenticated USING (public.is_bms_admin());

DROP POLICY IF EXISTS "Admin insert packages" ON packages;
CREATE POLICY "Admin insert packages" ON packages FOR INSERT TO authenticated WITH CHECK (public.is_bms_admin());
DROP POLICY IF EXISTS "Admin update packages" ON packages;
CREATE POLICY "Admin update packages" ON packages FOR UPDATE TO authenticated USING (public.is_bms_admin()) WITH CHECK (public.is_bms_admin());
DROP POLICY IF EXISTS "Admin delete packages" ON packages;
CREATE POLICY "Admin delete packages" ON packages FOR DELETE TO authenticated USING (public.is_bms_admin());

DROP POLICY IF EXISTS "Admin insert gallery" ON gallery_images;
CREATE POLICY "Admin insert gallery" ON gallery_images FOR INSERT TO authenticated WITH CHECK (public.is_bms_admin());
DROP POLICY IF EXISTS "Admin update gallery" ON gallery_images;
CREATE POLICY "Admin update gallery" ON gallery_images FOR UPDATE TO authenticated USING (public.is_bms_admin()) WITH CHECK (public.is_bms_admin());
DROP POLICY IF EXISTS "Admin delete gallery" ON gallery_images;
CREATE POLICY "Admin delete gallery" ON gallery_images FOR DELETE TO authenticated USING (public.is_bms_admin());

DROP POLICY IF EXISTS "Admin insert blocked dates" ON blocked_availability;
CREATE POLICY "Admin insert blocked dates" ON blocked_availability FOR INSERT TO authenticated WITH CHECK (public.is_bms_admin());
DROP POLICY IF EXISTS "Admin delete blocked dates" ON blocked_availability;
CREATE POLICY "Admin delete blocked dates" ON blocked_availability FOR DELETE TO authenticated USING (public.is_bms_admin());

DROP POLICY IF EXISTS "Admin insert testimonials" ON testimonials;
CREATE POLICY "Admin insert testimonials" ON testimonials FOR INSERT TO authenticated WITH CHECK (public.is_bms_admin());
DROP POLICY IF EXISTS "Admin update testimonials" ON testimonials;
CREATE POLICY "Admin update testimonials" ON testimonials FOR UPDATE TO authenticated USING (public.is_bms_admin()) WITH CHECK (public.is_bms_admin());
DROP POLICY IF EXISTS "Admin delete testimonials" ON testimonials;
CREATE POLICY "Admin delete testimonials" ON testimonials FOR DELETE TO authenticated USING (public.is_bms_admin());

DROP POLICY IF EXISTS "Admin update settings" ON business_settings;
CREATE POLICY "Admin update settings" ON business_settings FOR UPDATE TO authenticated USING (public.is_bms_admin()) WITH CHECK (public.is_bms_admin());

-- Bookings / payments / reviews / customers / notifications
DROP POLICY IF EXISTS "Admin update bookings" ON bookings;
CREATE POLICY "Admin update bookings" ON bookings FOR UPDATE TO authenticated USING (public.is_bms_admin()) WITH CHECK (public.is_bms_admin());
DROP POLICY IF EXISTS "Admin insert payments" ON payments;
CREATE POLICY "Admin insert payments" ON payments FOR INSERT TO authenticated WITH CHECK (public.is_bms_admin());
DROP POLICY IF EXISTS "Admin update payments" ON payments;
CREATE POLICY "Admin update payments" ON payments FOR UPDATE TO authenticated USING (public.is_bms_admin()) WITH CHECK (public.is_bms_admin());
DROP POLICY IF EXISTS "Admin update reviews" ON reviews;
CREATE POLICY "Admin update reviews" ON reviews FOR UPDATE TO authenticated USING (public.is_bms_admin()) WITH CHECK (public.is_bms_admin());
DROP POLICY IF EXISTS "Admin delete reviews" ON reviews;
CREATE POLICY "Admin delete reviews" ON reviews FOR DELETE TO authenticated USING (public.is_bms_admin());
DROP POLICY IF EXISTS "Admin update customers" ON customers;
CREATE POLICY "Admin update customers" ON customers FOR UPDATE TO authenticated USING (public.is_bms_admin()) WITH CHECK (public.is_bms_admin());
DROP POLICY IF EXISTS "Admin insert notifications" ON notifications;
CREATE POLICY "Admin insert notifications" ON notifications FOR INSERT TO authenticated WITH CHECK (public.is_bms_admin());
DROP POLICY IF EXISTS "Admin read all notifications" ON notifications;
CREATE POLICY "Admin read all notifications" ON notifications FOR SELECT TO authenticated USING (public.is_bms_admin());
