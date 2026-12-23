import { useReducedMotion } from 'framer-motion';
import { Link } from '@tanstack/react-router';
import type { GalleryImage } from '@/lib/types';

interface GalleryThumbProps {
  image: GalleryImage;
  onOpen: (image: GalleryImage) => void;
  eager?: boolean;
}

export function GalleryThumb({ image, onOpen, eager }: GalleryThumbProps) {
  const reduce = useReducedMotion();

  return (
    <button
      type="button"
      onClick={() => onOpen(image)}
      className="group relative mb-4 block w-full break-inside-avoid overflow-hidden bg-charcoal-800 text-left focus:outline-none focus:ring-2 focus:ring-champagne-400"
      aria-label={`View ${image.title}`}
    >
      <img
        src={image.image_url}
        alt={image.caption ?? image.title}
        loading={eager ? 'eager' : 'lazy'}
        className={`block w-full object-cover transition-[transform,filter] duration-[1100ms] ease-out ${
          reduce ? '' : 'group-hover:scale-[1.04] group-hover:brightness-[0.94]'
        }`}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-charcoal-950/85 via-charcoal-950/20 to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100 group-focus-visible:opacity-100"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 p-4 opacity-0 transition-opacity duration-500 group-hover:opacity-100 group-focus-visible:opacity-100 sm:p-5"
      >
        <span className="mb-2.5 block h-px w-8 bg-champagne-400" />
        <p className="font-display text-lg font-light leading-tight tracking-tightest text-ivory-100 sm:text-xl">
          {image.title}
        </p>
        {image.caption && (
          <p className="mt-1 text-[10px] uppercase tracking-wide2 text-ivory-200/75">
            {image.caption}
          </p>
        )}
      </div>
      <Link
        to="/gallery"
        className="sr-only"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
      />
    </button>
  );
}
