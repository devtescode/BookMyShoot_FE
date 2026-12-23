import { Link } from '@tanstack/react-router';
import { Aperture, Instagram, Facebook, Twitter, Mail, Phone, MapPin } from 'lucide-react';
import { useBusinessSettings } from '@/lib/publicQueries';

const exploreLinks = [
  ['Home', '/'],
  ['Explore', '/explore'],
  ['Gallery', '/gallery'],
  ['Packages', '/packages'],
] as const;

const companyLinks = [
  ['About', '/about'],
  ['Contact', '/contact'],
  ['FAQ', '/faq'],
  ['Policies', '/policies'],
] as const;

export function Footer() {
  const { data: settings } = useBusinessSettings();

  return (
    <footer className="film-grain relative overflow-hidden bg-ink text-ivory-200">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-champagne-400/50 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-40 h-[420px] w-[420px] rounded-full bg-champagne-400/[0.06] blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 -left-24 h-[360px] w-[360px] rounded-full bg-champagne-600/[0.05] blur-3xl"
      />

      <div className="container-app pb-10 pt-16 sm:pt-20 lg:pt-24">
        <div className="flex flex-col gap-6 border-b border-hairline pb-10 sm:flex-row sm:items-center sm:justify-between">
          <Link to="/" className="group inline-flex items-center gap-3.5 self-start">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-champagne-400/40 bg-champagne-400/5 text-champagne-300 transition-colors duration-500 group-hover:border-champagne-300 group-hover:bg-champagne-400/10">
              <Aperture className="h-5 w-5" />
            </span>
            <span className="font-display text-2xl font-medium tracking-tight text-ivory-100 transition-colors duration-500 group-hover:text-champagne-200">
              BookMyShoot
            </span>
          </Link>
          <p className="eyebrow">Discover · Capture · Book</p>
        </div>

        <div className="grid gap-10 border-b border-hairline py-14 lg:grid-cols-12 lg:items-end lg:gap-12 lg:py-20">
          <div className="min-w-0 lg:col-span-8">
            <p className="display-xl max-w-4xl text-ivory-100">
              The Art of <span className="font-light italic text-champagne-300">Being Seen</span>
            </p>
          </div>

          <div className="min-w-0 lg:col-span-4 lg:pb-2">
            <p className="max-w-sm text-sm leading-relaxed text-ivory-200/70">
              Premium photography, booked in minutes. Based in Manchester, capturing weddings,
              portraits and everything worth remembering.
            </p>

            {(settings?.instagram_url || settings?.facebook_url || settings?.twitter_url) && (
              <div className="mt-7">
                <p className="eyebrow mb-4">Follow</p>
                <div className="flex flex-wrap gap-3">
                  {settings?.instagram_url && (
                    <a
                      href={settings.instagram_url}
                      target="_blank"
                      rel="noreferrer"
                      aria-label="Instagram"
                      className="flex h-11 w-11 items-center justify-center rounded-full border border-champagne-400/40 bg-champagne-400/[0.06] text-champagne-300 transition-all duration-500 hover:border-champagne-300 hover:bg-champagne-400 hover:text-ink"
                    >
                      <Instagram className="h-[18px] w-[18px]" />
                    </a>
                  )}
                  {settings?.facebook_url && (
                    <a
                      href={settings.facebook_url}
                      target="_blank"
                      rel="noreferrer"
                      aria-label="Facebook"
                      className="flex h-11 w-11 items-center justify-center rounded-full border border-champagne-400/40 bg-champagne-400/[0.06] text-champagne-300 transition-all duration-500 hover:border-champagne-300 hover:bg-champagne-400 hover:text-ink"
                    >
                      <Facebook className="h-[18px] w-[18px]" />
                    </a>
                  )}
                  {settings?.twitter_url && (
                    <a
                      href={settings.twitter_url}
                      target="_blank"
                      rel="noreferrer"
                      aria-label="X"
                      className="flex h-11 w-11 items-center justify-center rounded-full border border-champagne-400/40 bg-champagne-400/[0.06] text-champagne-300 transition-all duration-500 hover:border-champagne-300 hover:bg-champagne-400 hover:text-ink"
                    >
                      <Twitter className="h-[18px] w-[18px]" />
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-12 lg:gap-10 lg:py-16">
          <nav aria-label="Explore" className="min-w-0 border-t border-hairline pt-6 lg:col-span-3">
            <div className="mb-6 flex items-baseline gap-3">
              <span className="font-display text-sm italic text-champagne-400/80">01</span>
              <h3 className="eyebrow">Explore</h3>
            </div>
            <ul className="text-sm">
              {exploreLinks.map(([label, to]) => (
                <li key={to} className="border-b border-hairline/70 last:border-b-0">
                  <Link
                    to={to}
                    className="flex min-h-[44px] items-center text-ivory-200/75 transition-colors duration-300 hover:text-champagne-300"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Company" className="min-w-0 border-t border-hairline pt-6 lg:col-span-3">
            <div className="mb-6 flex items-baseline gap-3">
              <span className="font-display text-sm italic text-champagne-400/80">02</span>
              <h3 className="eyebrow">Company</h3>
            </div>
            <ul className="text-sm">
              {companyLinks.map(([label, to]) => (
                <li key={to} className="border-b border-hairline/70 last:border-b-0">
                  <Link
                    to={to}
                    className="flex min-h-[44px] items-center text-ivory-200/75 transition-colors duration-300 hover:text-champagne-300"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="min-w-0 border-t border-hairline pt-6 sm:col-span-2 lg:col-span-6">
            <div className="mb-6 flex items-baseline gap-3">
              <span className="font-display text-sm italic text-champagne-400/80">03</span>
              <h3 className="eyebrow">Contact</h3>
            </div>
            <ul className="divide-y divide-hairline/70 text-sm text-ivory-200/75">
              <li className="flex items-start gap-4 py-3.5 first:pt-0">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-champagne-400/25 text-champagne-400">
                  <MapPin className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-[10px] font-medium uppercase tracking-wide2 text-stone/70">Location</p>
                  <p className="mt-1.5 break-words text-ivory-200/85">
                    {settings?.business_location ?? 'Manchester, United Kingdom'}
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-4 py-3.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-champagne-400/25 text-champagne-400">
                  <Mail className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-[10px] font-medium uppercase tracking-wide2 text-stone/70">Enquiries</p>
                  <p className="mt-1.5 break-words text-ivory-200/85">
                    {settings?.business_email ?? 'hello@bookmyshoot.co.uk'}
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-4 py-3.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-champagne-400/25 text-champagne-400">
                  <Phone className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-[10px] font-medium uppercase tracking-wide2 text-stone/70">Telephone</p>
                  <p className="mt-1.5 break-words text-ivory-200/85">
                    {settings?.contact_phone ?? '+44 161 000 0000'}
                  </p>
                </div>
              </li>
            </ul>
          </div>
        </div>
      </div>

      <div aria-hidden="true" className="pointer-events-none select-none overflow-hidden">
        <p className="-mb-[0.12em] whitespace-nowrap text-center font-display text-[clamp(2.75rem,12vw,11.5rem)] font-light uppercase leading-[0.8] tracking-[0.04em] text-ivory-100/[0.035]">
          BookMyShoot
        </p>
      </div>

      <div className="border-t border-hairline">
        <div className="container-app flex flex-col items-center justify-between gap-3 py-6 text-xs text-ivory-200/50 sm:flex-row">
          <p>© {new Date().getFullYear()} BookMyShoot. All rights reserved.</p>
          <p>Registered in Manchester, United Kingdom</p>
        </div>
      </div>
    </footer>
  );
}
