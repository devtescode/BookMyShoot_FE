import { useParams, Link } from '@tanstack/react-router';
import { motion } from 'framer-motion';
import {
  Clock,
  Images,
  MapPin,
  Check,
  ArrowLeft,
  ShieldCheck,
  CalendarX,
  MonitorSmartphone,
  MessagesSquare,
  Camera,
  PackageOpen,
} from 'lucide-react';
import { usePackageDetail, usePackages } from '@/lib/publicQueries';
import { formatPrice, formatDuration } from '@/lib/format';
import { PackageCard } from '@/components/PackageCard';
import { EmptyState } from '@/components/ui/Feedback';
import { ButtonLink } from '@/components/ui/Button';

const expectations = [
  {
    icon: MessagesSquare,
    title: 'Consultation',
    text: 'Before your shoot we talk through mood, wardrobe and locations so nothing is left to chance on the day.',
  },
  {
    icon: Camera,
    title: 'The shoot',
    text: 'Relaxed, unhurried direction. You are guided through every pose and moment — no stiff smiling required.',
  },
  {
    icon: PackageOpen,
    title: 'Delivery',
    text: 'Your edited photographs arrive in a private online gallery, ready to download, share and print.',
  },
];

const trust = [
  { icon: ShieldCheck, label: 'Secure Stripe payment' },
  { icon: CalendarX, label: 'Free cancellation up to 14 days' },
  { icon: MonitorSmartphone, label: 'Private online gallery' },
];

export function PackageDetailPage() {
  const params = useParams({ strict: false }) as { slug?: string };
  const { data: pkg, isLoading } = usePackageDetail(params.slug);
  const { data: allPackages } = usePackages();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center pt-20">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-ivory-300 border-t-champagne-500" />
      </div>
    );
  }

  if (!pkg) {
    return (
      <div className="pt-40">
        <div className="container-app pb-24">
          <EmptyState
            title="Package not found"
            description="This package may have been removed or renamed."
            action={<ButtonLink to={( (typeof window !== 'undefined' && window.location.pathname.startsWith('/dashboard')) ? '/dashboard/services' : '/packages') as never}>Browse all packages</ButtonLink>}
          />
        </div>
      </div>
    );
  }

  const related = (allPackages ?? [])
    .filter((p) => p.id !== pkg.id && p.category_id === pkg.category_id)
    .slice(0, 3);
  const relatedList = related.length > 0
    ? related
    : (allPackages ?? []).filter((p) => p.id !== pkg.id).slice(0, 3);

  return (
    <div>
      <section className="bg-charcoal pb-16 pt-40">
        <div className="container-app">
          <Link
            to="/packages"
            className="inline-flex items-center gap-2 text-sm text-ivory-200/70 transition-colors hover:text-champagne-300"
          >
            <ArrowLeft className="h-4 w-4" /> All packages
          </Link>
        </div>
      </section>

      <section className="py-14">
        <div className="container-app grid gap-12 lg:grid-cols-2 lg:items-start">
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
            className="overflow-hidden rounded-3xl bg-ivory-200 shadow-luxury"
          >
            {pkg.cover_image_url ? (
              <img src={pkg.cover_image_url} alt={pkg.name} className="aspect-[4/5] w-full object-cover" />
            ) : (
              <div className="flex aspect-[4/5] items-center justify-center text-muted">
                <Images className="h-10 w-10" />
              </div>
            )}
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
          >
            {pkg.categories && <p className="eyebrow">{pkg.categories.name}</p>}
            <h1 className="mt-3 font-display text-4xl font-semibold tracking-tightest text-charcoal sm:text-5xl">
              {pkg.name}
            </h1>
            {pkg.tagline && <p className="mt-3 text-lg text-muted">{pkg.tagline}</p>}
            <p className="mt-6 text-3xl font-semibold text-charcoal">{formatPrice(pkg.price_pence)}</p>

            <div className="mt-6 flex flex-wrap gap-6 text-sm text-charcoal-700">
              <span className="inline-flex items-center gap-2">
                <Clock className="h-4 w-4 text-champagne-600" /> {formatDuration(pkg.duration_minutes)}
              </span>
              <span className="inline-flex items-center gap-2">
                <Images className="h-4 w-4 text-champagne-600" /> {pkg.num_edited_photos} edited photographs
              </span>
              <span className="inline-flex items-center gap-2">
                <MapPin className="h-4 w-4 text-champagne-600" /> Manchester & surrounding
              </span>
            </div>

            <p className="mt-6 text-sm leading-relaxed text-charcoal-700">{pkg.description}</p>

            <div className="mt-8 rounded-2xl border border-line bg-white p-6 shadow-card">
              <h2 className="eyebrow mb-4">What's included</h2>
              <ul className="grid gap-3 sm:grid-cols-2">
                {pkg.inclusions.map((inc) => (
                  <li key={inc} className="flex items-start gap-2.5 text-sm text-charcoal-700">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                    {inc}
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-8 flex flex-wrap gap-4">
              <ButtonLink to="/book/$slug" params={{ slug: pkg.slug }} size="lg">
                Book This Package
              </ButtonLink>
              <ButtonLink to="/contact" variant="ghost" size="lg">
                Ask a question
              </ButtonLink>
            </div>
          </motion.div>
        </div>
      </section>

      <section className="py-16">
        <div className="container-app">
          <div className="mb-10 text-center">
            <p className="eyebrow">The Experience</p>
            <h2 className="mt-3 font-display text-3xl font-semibold text-charcoal">What to expect</h2>
            <div className="section-line mt-6" />
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {expectations.map((e, i) => (
              <motion.div
                key={e.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08, duration: 0.4 }}
                className="rounded-2xl border border-line bg-white p-7 text-center shadow-card"
              >
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-champagne-100 text-champagne-600">
                  <e.icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 font-display text-lg font-semibold text-charcoal">{e.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{e.text}</p>
              </motion.div>
            ))}
          </div>
          <div className="mt-12 flex flex-wrap justify-center gap-8 border-t border-line pt-10 text-sm text-charcoal-700">
            {trust.map((t) => (
              <span key={t.label} className="inline-flex items-center gap-2">
                <t.icon className="h-4 w-4 text-champagne-600" /> {t.label}
              </span>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-white py-16">
        <div className="container-app">
          <div className="mb-10 text-center">
            <p className="eyebrow">Keep Exploring</p>
            <h2 className="mt-3 font-display text-3xl font-semibold text-charcoal">You may also like</h2>
          </div>
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {relatedList.map((p, i) => (
              <PackageCard key={p.id} pkg={p} index={i} />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
