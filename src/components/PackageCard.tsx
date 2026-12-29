import { useReducedMotion } from 'framer-motion';
import { Link } from '@tanstack/react-router';
import { formatPrice, formatDuration } from '@/lib/format';
import type { Package } from '@/lib/types';
import { ArrowRight } from 'lucide-react';

interface PackageCardProps {
  pkg: Package;
  index?: number;
  to?: '/packages/$slug' | '/dashboard/services/$slug';
}

export function PackageCard({ pkg, index = 0, to = '/packages/$slug' }: PackageCardProps) {
  const reduce = useReducedMotion();

  return (
    <Link
      to={to}
      params={{ slug: pkg.slug }}
      className="group flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-line bg-white text-espresso shadow-card transition-all duration-500 hover:-translate-y-1 hover:border-terracotta/30 hover:shadow-card-hover"
    >
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-blush-100">
        {pkg.cover_image_url ? (
          <img
            src={pkg.cover_image_url}
            alt={pkg.name}
            loading={index < 3 ? 'eager' : 'lazy'}
            className={`h-full w-full object-cover object-[50%_35%] transition-transform duration-[1400ms] ease-out ${
              reduce ? '' : 'group-hover:scale-[1.05]'
            }`}
          />
        ) : (
          <div className="h-full w-full bg-blush" />
        )}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-editorial-fade opacity-30 transition-opacity duration-700 group-hover:opacity-15"
        />
        {pkg.featured && (
          <span className="absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wide3 text-terracotta shadow-sm backdrop-blur-sm">
            Featured
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col px-5 pb-5 pt-5 sm:px-6 sm:pb-6">
        {pkg.categories && (
          <p className="eyebrow-dark">{pkg.categories.name}</p>
        )}

        <h3 className="mt-2.5 font-display text-[1.9rem] font-light leading-[1.05] tracking-tightest text-espresso transition-colors duration-300 group-hover:text-terracotta sm:text-[2.25rem]">
          {pkg.name}
        </h3>

        <div className="mt-5 h-px w-full bg-line" />

        <div className="mt-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
          <p className="font-display text-2xl font-semibold tracking-tight text-espresso">
            {formatPrice(pkg.price_pence)}
          </p>
          <div className="flex flex-wrap items-center gap-2 text-xs uppercase tracking-wide2 text-muted">
            <span>{formatDuration(pkg.duration_minutes)}</span>
            <span aria-hidden="true" className="h-1 w-1 rounded-full bg-terracotta" />
            <span>{pkg.num_edited_photos} edited photos</span>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-line pt-4">
          <span className="text-xs font-medium uppercase tracking-wide4 text-espresso transition-colors duration-500 group-hover:text-terracotta">
            View package
          </span>
          <span
            aria-hidden="true"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line bg-cream text-espresso transition-all duration-500 group-hover:border-terracotta group-hover:bg-terracotta group-hover:text-white"
          >
            <ArrowRight className={`h-4 w-4 ${reduce ? '' : 'transition-transform duration-500 group-hover:translate-x-0.5'}`} />
          </span>
        </div>
      </div>
    </Link>
  );
}
