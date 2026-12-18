import { Link } from '@tanstack/react-router';
import { Aperture, Instagram, Facebook, Twitter, Mail, Phone, MapPin } from 'lucide-react';
import { useBusinessSettings } from '@/lib/publicQueries';

export function Footer() {
  const { data: settings } = useBusinessSettings();

  return (
    <footer className="bg-charcoal text-ivory-200">
      <div className="container-app grid gap-12 py-16 lg:grid-cols-12 lg:py-20">
        <div className="lg:col-span-5">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-ivory-100/10 text-champagne-300">
              <Aperture className="h-5 w-5" />
            </span>
            <span className="font-display text-xl font-semibold text-ivory-100">BookMyShoot</span>
          </Link>
          <p className="mt-5 max-w-sm font-display text-2xl italic leading-snug text-champagne-200">
            Discover. Capture. Book.
          </p>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-ivory-200/70">
            Premium photography, booked in minutes. Based in Manchester, capturing weddings,
            portraits and everything worth remembering.
          </p>
          <div className="mt-6 flex gap-3">
            {settings?.instagram_url && (
              <a
                href={settings.instagram_url}
                target="_blank"
                rel="noreferrer"
                aria-label="Instagram"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-ivory-100/15 text-ivory-200/80 transition-colors hover:border-champagne-400 hover:text-champagne-300"
              >
                <Instagram className="h-4 w-4" />
              </a>
            )}
            {settings?.facebook_url && (
              <a
                href={settings.facebook_url}
                target="_blank"
                rel="noreferrer"
                aria-label="Facebook"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-ivory-100/15 text-ivory-200/80 transition-colors hover:border-champagne-400 hover:text-champagne-300"
              >
                <Facebook className="h-4 w-4" />
              </a>
            )}
            {settings?.twitter_url && (
              <a
                href={settings.twitter_url}
                target="_blank"
                rel="noreferrer"
                aria-label="X"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-ivory-100/15 text-ivory-200/80 transition-colors hover:border-champagne-400 hover:text-champagne-300"
              >
                <Twitter className="h-4 w-4" />
              </a>
            )}
          </div>
        </div>

        <div className="lg:col-span-2">
          <h3 className="eyebrow mb-5">Explore</h3>
          <ul className="space-y-3 text-sm">
            {(
              [
                ['Home', '/'],
                ['Explore', '/explore'],
                ['Gallery', '/gallery'],
                ['Packages', '/packages'],
              ] as const
            ).map(([label, to]) => (
              <li key={to}>
                <Link to={to} className="text-ivory-200/70 transition-colors hover:text-champagne-300">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-2">
          <h3 className="eyebrow mb-5">Company</h3>
          <ul className="space-y-3 text-sm">
            {(
              [
                ['About', '/about'],
                ['Contact', '/contact'],
                ['FAQ', '/faq'],
                ['Policies', '/policies'],
              ] as const
            ).map(([label, to]) => (
              <li key={to}>
                <Link to={to} className="text-ivory-200/70 transition-colors hover:text-champagne-300">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-3">
          <h3 className="eyebrow mb-5">Contact</h3>
          <ul className="space-y-4 text-sm text-ivory-200/70">
            <li className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-champagne-400" />
              {settings?.business_location ?? 'Manchester, United Kingdom'}
            </li>
            <li className="flex items-start gap-3">
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-champagne-400" />
              {settings?.business_email ?? 'hello@bookmyshoot.co.uk'}
            </li>
            <li className="flex items-start gap-3">
              <Phone className="mt-0.5 h-4 w-4 shrink-0 text-champagne-400" />
              {settings?.contact_phone ?? '+44 161 000 0000'}
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-ivory-100/10">
        <div className="container-app flex flex-col items-center justify-between gap-3 py-6 text-xs text-ivory-200/50 sm:flex-row">
          <p>© {new Date().getFullYear()} BookMyShoot. All rights reserved.</p>
          <p>Registered in Manchester, United Kingdom</p>
        </div>
      </div>
    </footer>
  );
}
