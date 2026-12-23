import { AlertCircle, Camera, CheckCircle2, Info, X } from 'lucide-react';

export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse rounded-lg bg-ivory-200/60 ${className}`} />;
}

export function CardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-ivory-50 shadow-card">
      <Skeleton className="aspect-[3/4] rounded-none" />
      <div className="space-y-3 p-7">
        <Skeleton className="h-3 w-20" />
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="h-3 w-1/2" />
      </div>
    </div>
  );
}

export function PackageGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, i) => (
        <CardSkeleton key={i} />
      ))}
    </div>
  );
}

export function GallerySkeleton({ count = 9 }: { count?: number }) {
  return (
    <div className="columns-2 gap-5 sm:columns-3 lg:columns-4">
      {Array.from({ length: count }).map((_, i) => (
        <Skeleton
          key={i}
          className={`mb-5 w-full ${i % 3 === 0 ? 'aspect-[3/4]' : i % 3 === 1 ? 'aspect-square' : 'aspect-[4/5]'}`}
        />
      ))}
    </div>
  );
}

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-ivory-50 shadow-card">
      <div className="space-y-3 p-6">
        <Skeleton className="h-4 w-1/3" />
        {Array.from({ length: rows }).map((_, i) => (
          <Skeleton key={i} className="h-10 w-full" />
        ))}
      </div>
    </div>
  );
}

export function DashboardStatsSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: count }).map((_, i) => (
        <Skeleton key={i} className="h-28 rounded-xl" />
      ))}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="relative flex flex-col items-center justify-center overflow-hidden rounded-2xl border border-line bg-ivory-50 px-6 py-20 text-center shadow-card">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-champagne-400/70 to-transparent"
        aria-hidden="true"
      />
      <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-full border border-champagne-300/70 bg-champagne-50 text-champagne-600 ring-4 ring-champagne-100/40">
        {icon ?? <Camera className="h-6 w-6" strokeWidth={1.5} />}
      </div>
      <h3 className="font-display text-3xl font-light leading-tight tracking-editorial text-charcoal">
        {title}
      </h3>
      <div className="mt-4 h-px w-10 bg-champagne-400/70" aria-hidden="true" />
      {description && (
        <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted">{description}</p>
      )}
      {action && <div className="mt-8">{action}</div>}
    </div>
  );
}

export function Notice({
  tone = 'info',
  title,
  message,
  onDismiss,
}: {
  tone?: 'success' | 'error' | 'info';
  title?: string;
  message: string;
  onDismiss?: () => void;
}) {
  const styles = {
    success: 'border-success/25 bg-success-light text-success-dark',
    error: 'border-error/25 bg-error-light text-error-dark',
    info: 'border-champagne-200 bg-champagne-50 text-charcoal-700',
  }[tone];
  const Icon = tone === 'success' ? CheckCircle2 : tone === 'error' ? AlertCircle : Info;
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      aria-live={tone === 'error' ? 'assertive' : 'polite'}
      className={`flex items-start gap-3.5 rounded-xl border px-5 py-4 shadow-card ${styles}`}
    >
      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/60">
        <Icon className="h-3.5 w-3.5" />
      </span>
      <div className="min-w-0 flex-1">
        {title && <p className="text-sm font-semibold">{title}</p>}
        <p className={`text-sm leading-relaxed ${title ? 'mt-0.5' : ''}`}>{message}</p>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="-mr-2 -mt-2 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-current opacity-60 transition-opacity hover:opacity-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-current"
          aria-label="Dismiss message"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

export function ProfilePageSkeleton() {
  return (
    <div className="space-y-8">
      <Skeleton className="h-24 rounded-2xl" />
      <div className="space-y-4">
        <Skeleton className="h-4 w-32" />
        <div className="grid gap-4 sm:grid-cols-2">
          <Skeleton className="h-14 rounded-xl" />
          <Skeleton className="h-14 rounded-xl" />
        </div>
        <Skeleton className="h-14 rounded-xl" />
        <Skeleton className="h-32 rounded-xl" />
      </div>
    </div>
  );
}

export function Spinner({ className = '' }: { className?: string }) {
  return (
    <div role="status" className={`flex items-center justify-center py-16 ${className}`}>
      <span className="sr-only">Loading</span>
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-ivory-300 border-t-champagne-400" />
    </div>
  );
}
