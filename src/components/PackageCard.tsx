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
      className="group flex h-full min-w-0 flex-col border border-hairline bg-charcoal/95 text-ivory-100 transition-colors duration-500 hover:border-champagne-400/40"
    >
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-charcoal-800">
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
          <div className="h-full w-full bg-charcoal-700" />
        )}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-editorial-fade opacity-55 transition-opacity duration-700 group-hover:opacity-25"
        />
        {pkg.featured && (
          <span className="absolute left-4 top-4 border border-champagne-300/40 bg-charcoal-950/50 px-2.5 py-1.5 text-[9px] font-medium uppercase tracking-wide4 text-champagne-300 backdrop-blur-sm">
            Featured
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col px-5 pb-5 pt-5 sm:px-6 sm:pb-6">
        {pkg.categories && (
          <p className="eyebrow">{pkg.categories.name}</p>
        )}

        <h3 className="mt-2.5 font-display text-[1.9rem] font-light leading-[1.05] tracking-tightest text-ivory-100 sm:text-[2.25rem]">
          {pkg.name}
        </h3>

        <div className="mt-5 h-px w-full bg-hairline" />

        <div className="mt-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
          <p className="font-display text-2xl font-medium tracking-tight text-ivory-100">
            {formatPrice(pkg.price_pence)}
          </p>
          <div className="flex flex-wrap items-center gap-2 text-[11px] uppercase tracking-wide2 text-stone">
            <span>{formatDuration(pkg.duration_minutes)}</span>
            <span aria-hidden="true" className="h-1 w-1 rounded-full bg-champagne-400" />
            <span>{pkg.num_edited_photos} edited photos</span>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-hairline pt-4">
          <span className="text-[10px] font-medium uppercase tracking-wide4 text-stone transition-colors duration-500 group-hover:text-champagne-300">
            View package
          </span>
          <span
            aria-hidden="true"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-hairline text-ivory-100 transition-all duration-500 group-hover:border-champagne-400 group-hover:bg-champagne-400 group-hover:text-charcoal"
          >
            <ArrowRight className={`h-4 w-4 ${reduce ? '' : 'transition-transform duration-500 group-hover:translate-x-0.5'}`} />
          </span>
        </div>
      </div>
    </Link>
  );
}
