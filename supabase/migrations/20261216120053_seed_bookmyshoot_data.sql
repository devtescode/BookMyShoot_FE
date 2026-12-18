/*
# Seed BookMyShoot starter data

1. Data
- 8 photography categories, 6 packages, 18 gallery images, 4 testimonials, business settings row.
2. Notes
- Rows referenced by stable slugs/names, safe to re-run.
*/

INSERT INTO categories (name, slug, description, sort_order) VALUES
  ('Weddings', 'weddings', 'Your day, remembered forever', 1),
  ('Portraits', 'portraits', 'Portraits with character', 2),
  ('Birthdays', 'birthdays', 'Every milestone deserves the frame', 3),
  ('Fashion', 'fashion', 'Editorial looks, campaign ready', 4),
  ('Events', 'events', 'Corporate and private events', 5),
  ('Graduation', 'graduation', 'Mark the achievement', 6),
  ('Family', 'family', 'Growing together, captured together', 7),
  ('Commercial', 'commercial', 'Images that sell your brand', 8)
ON CONFLICT (name) DO NOTHING;

INSERT INTO packages (name, slug, tagline, description, price_pence, duration_minutes, num_edited_photos, inclusions, cover_image_url, category_id, featured, available, sort_order)
SELECT v.name, v.slug, v.tagline, v.description, v.price_pence, v.duration_minutes, v.num_edited_photos,
       v.inclusions, v.cover_image_url, c.id, v.featured, true, v.sort_order
FROM (VALUES
  ('The Elopement', 'elopement', 'Intimate weddings, beautifully told',
   'A focused, quietly luxurious package for small weddings and city elopements. Ideal for ceremonies at Manchester Town Hall or an intimate venue of your choice.',
   89900, 180, 75, ARRAY['3 hours of continuous coverage','75 fully edited photographs','Private online gallery','Sneak peek within 48 hours','Travel within Greater Manchester'],
   'https://images.pexels.com/photos/27039560/pexels-photo-27039560.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 'weddings', true, 1),
  ('Full Wedding Story', 'full-wedding-story', 'Complete coverage of your wedding day',
   'From morning preparations to the first dance — full, unhurried coverage of your entire day, delivered as a curated editorial gallery.',
   189900, 600, 400, ARRAY['Up to 10 hours of coverage','400+ fully edited photographs','Second photographer included','Fine-art online gallery','Sneak peek within 24 hours','Travel within the UK'],
   'https://images.pexels.com/photos/31965857/pexels-photo-31965857.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 'weddings', true, 2),
  ('Signature Portrait', 'signature-portrait', 'A portrait session built around you',
   'A relaxed studio or location portrait session in Manchester city centre. Perfect for personal branding, social presence, or a timeless gift.',
   24900, 90, 25, ARRAY['90-minute session','25 fully edited photographs','Studio or Manchester location','Wardrobe consultation','Private online gallery'],
   'https://images.pexels.com/photos/41329918/pexels-photo-41329918.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 'portraits', true, 3),
  ('Editorial Fashion', 'editorial-fashion', 'Campaign-grade fashion photography',
   'A directed fashion or lookbook session with professional lighting and retouching. Suitable for designers, boutiques, and model portfolios.',
   39900, 150, 40, ARRAY['2.5 hour session','40 fully retouched images','Professional lighting team','Hair and makeup artist available','Mood board development'],
   'https://images.pexels.com/photos/13327309/pexels-photo-13327309.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 'fashion', false, 4),
  ('Milestone Birthday', 'milestone-birthday', 'Birthday celebrations worth remembering',
   'Documentary-style coverage of your celebration — the candles, the speeches, the dance floor. For 18ths, 21sts, 30ths, and everything after.',
   34900, 180, 60, ARRAY['3 hours of coverage','60 fully edited photographs','Online event gallery','Sneak peek within 48 hours'],
   'https://images.pexels.com/photos/7826328/pexels-photo-7826328.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 'birthdays', false, 5),
  ('Graduation & Family', 'graduation-family', 'Celebrate the achievement together',
   'Family and graduation portraits on campus or at home — relaxed, natural, and joyful. Includes group combinations and individual portraits.',
   19900, 60, 20, ARRAY['1 hour session','20 fully edited photographs','Location of your choice','Immediate family included','Private online gallery'],
   'https://images.pexels.com/photos/31040287/pexels-photo-31040287.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 'graduation', false, 6)
) AS v(name, slug, tagline, description, price_pence, duration_minutes, num_edited_photos, inclusions, cover_image_url, cat_slug, featured, sort_order)
JOIN categories c ON c.slug = v.cat_slug
ON CONFLICT (slug) DO NOTHING;

INSERT INTO gallery_images (title, caption, image_url, category_id, featured, sort_order)
SELECT v.title, v.caption, v.image_url, c.id, v.featured, v.sort_order
FROM (VALUES
  ('Golden Hour Vows', 'Golden-hour wedding portraits in the Peak District', 'https://images.pexels.com/photos/27039560/pexels-photo-27039560.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 'weddings', true, 1),
  ('The Quiet Moment', 'A private pause between ceremony and celebration', 'https://images.pexels.com/photos/3673464/pexels-photo-3673464.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 'weddings', true, 2),
  ('First Look', 'Anticipation, captured', 'https://images.pexels.com/photos/16998628/pexels-photo-16998628.png?auto=compress&cs=tinysrgb&h=650&w=940', 'weddings', false, 3),
  ('Monochrome Joy', 'Laughter on the wedding day, in black and white', 'https://images.pexels.com/photos/39447668/pexels-photo-39447668.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 'weddings', false, 4),
  ('Columned Elegance', 'A classic wedding portrait against historic columns', 'https://images.pexels.com/photos/34206662/pexels-photo-34206662.png?auto=compress&cs=tinysrgb&h=650&w=940', 'weddings', false, 5),
  ('Chiaroscuro', 'Studio portrait in dramatic single-light setup', 'https://images.pexels.com/photos/1296198/pexels-photo-1296198.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 'portraits', true, 6),
  ('In Thought', 'Contemplative studio portrait', 'https://images.pexels.com/photos/41329918/pexels-photo-41329918.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 'portraits', false, 7),
  ('Motion Study', 'Long-exposure portrait study', 'https://images.pexels.com/photos/7699976/pexels-photo-7699976.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 'portraits', false, 8),
  ('Half Light', 'Split-lighting portrait in red and blue', 'https://images.pexels.com/photos/1559487/pexels-photo-1559487.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 'portraits', false, 9),
  ('The Celebration', 'Confetti, laughter and golden decorations', 'https://images.pexels.com/photos/7826328/pexels-photo-7826328.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 'birthdays', true, 10),
  ('Golden Balloons', 'A 50th, in full colour', 'https://images.pexels.com/photos/7826341/pexels-photo-7826341.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 'birthdays', false, 11),
  ('Confetti Shower', 'Friends and confetti — the perfect chaos', 'https://images.pexels.com/photos/32333365/pexels-photo-32333365.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 'birthdays', false, 12),
  ('Atelier', 'Studio fashion, high contrast', 'https://images.pexels.com/photos/13327309/pexels-photo-13327309.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 'fashion', true, 13),
  ('Crimson', 'Leather and crimson — editorial study', 'https://images.pexels.com/photos/40955765/pexels-photo-40955765.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 'fashion', false, 14),
  ('Urban Mood', 'Fashion in the urban environment', 'https://images.pexels.com/photos/852854/pexels-photo-852854.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 'fashion', false, 15),
  ('The Graduate', 'Cap, gown and the people who got you there', 'https://images.pexels.com/photos/31040287/pexels-photo-31040287.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 'graduation', true, 16),
  ('Proud Parents', 'The graduation embrace', 'https://images.pexels.com/photos/41520076/pexels-photo-41520076.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 'graduation', false, 17),
  ('In Bloom', 'Diploma and bouquet in the winter sun', 'https://images.pexels.com/photos/34787367/pexels-photo-34787367.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 'graduation', false, 18)
) AS v(title, caption, image_url, cat_slug, featured, sort_order)
JOIN categories c ON c.slug = v.cat_slug
ON CONFLICT DO NOTHING;

INSERT INTO testimonials (author_name, author_location, rating, quote, sort_order) VALUES
  ('Charlotte & James', 'Didsbury, Manchester', 5, 'We were nervous about being photographed — but within ten minutes we forgot the camera was there. The gallery made us cry. Worth every penny.', 1),
  ('Amara O.', 'Northern Quarter, Manchester', 5, 'The portrait session completely changed how I present my business. Professional, calm, and the retouching is flawless.', 2),
  ('Priya S.', 'Chorlton, Manchester', 5, 'Booked for my mother''s 60th. He blended into the party and captured moments we didn''t even know happened. The album is a family treasure.', 3),
  ('Daniel R.', 'Altrincham', 5, 'From booking to delivery, everything was seamless. The gallery arrived early and the photographs are stunning.', 4)
ON CONFLICT DO NOTHING;

INSERT INTO business_settings (
  id, business_name, business_email, contact_phone, business_location,
  instagram_url, facebook_url, twitter_url,
  booking_policy, cancellation_policy, payment_configured
) VALUES (
  1, 'BookMyShoot', 'hello@bookmyshoot.co.uk', '+44 161 794 0288',
  'Manchester, United Kingdom',
  'https://instagram.com/bookmyshoot', 'https://facebook.com/bookmyshoot', 'https://x.com/bookmyshoot',
  'Bookings are confirmed once payment is received. A temporary hold is placed on your chosen time slot during checkout.',
  'Free cancellation up to 14 days before your shoot. 50% refund within 7-13 days. Non-refundable within 7 days of the shoot.',
  true
) ON CONFLICT (id) DO NOTHING;
