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
  return (
    <Link
      to={to}
      params={{ slug: pkg.slug }}
      className="group block"
    >
      <div className="relative aspect-[3/4] overflow-hidden rounded-3xl bg-ivory-200">
        {pkg.cover_image_url ? (
          <img
            src={pkg.cover_image_url}
            alt={pkg.name}
            loading={index < 3 ? 'eager' : 'lazy'}
            className="h-full w-full object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-[1.06]"
          />
        ) : (
          <div className="h-full w-full bg-ivory-300" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-charcoal-950/80 via-charcoal-950/10 to-transparent opacity-90 transition-opacity duration-500 group-hover:opacity-100" />
        {pkg.featured && (
          <span className="absolute left-5 top-5 rounded-full border border-ivory-100/30 bg-charcoal-950/40 px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-wide3 text-champagne-300 backdrop-blur-md">
            Featured
          </span>
        )}
        <div className="absolute inset-x-0 bottom-0 p-6">
          {pkg.categories && (
            <p className="text-[10px] font-semibold uppercase tracking-wide3 text-champagne-300">
              {pkg.categories.name}
            </p>
          )}
          <div className="mt-1.5 flex items-end justify-between gap-3">
            <h3 className="font-display text-2xl font-medium leading-tight text-ivory-100">
              {pkg.name}
            </h3>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-ivory-100/30 text-ivory-100 transition-all duration-300 group-hover:border-champagne-400 group-hover:bg-champagne-400 group-hover:text-charcoal">
              <ArrowRight className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3 flex items-center gap-3 text-xs text-ivory-200/75">
            <span>{formatDuration(pkg.duration_minutes)}</span>
            <span className="h-1 w-1 rounded-full bg-champagne-400" />
            <span>{pkg.num_edited_photos} edited photos</span>
          </div>
        </div>
      </div>
      <div className="mt-4 flex items-baseline justify-between px-1">
        <p className="font-display text-lg font-semibold text-charcoal">{formatPrice(pkg.price_pence)}</p>
        <p className="text-[11px] uppercase tracking-wide2 text-muted transition-colors group-hover:text-champagne-700">
          View package
        </p>
      </div>
    </Link>
  );
}
