import { ButtonLink } from '@/components/ui/Button';
import { Aperture } from 'lucide-react';

export function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-ivory-100 px-6 text-center">
      <span className="mb-6 flex h-14 w-14 items-center justify-center rounded-full bg-charcoal text-champagne-400">
        <Aperture className="h-7 w-7" />
      </span>
      <p className="eyebrow">404</p>
      <h1 className="mt-3 font-display text-4xl font-semibold text-charcoal">
        This frame is missing
      </h1>
      <p className="mt-3 max-w-sm text-sm text-muted">
        The page you are looking for doesn't exist or has moved.
      </p>
      <div className="mt-8">
        <ButtonLink to="/">Back to Home</ButtonLink>
      </div>
    </div>
  );
}
