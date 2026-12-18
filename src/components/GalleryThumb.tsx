import { Link } from '@tanstack/react-router';
import type { GalleryImage } from '@/lib/types';

interface GalleryThumbProps {
  image: GalleryImage;
  onOpen: (image: GalleryImage) => void;
  eager?: boolean;
}

export function GalleryThumb({ image, onOpen, eager }: GalleryThumbProps) {
  return (
    <button
      onClick={() => onOpen(image)}
      className="group relative mb-4 block w-full break-inside-avoid overflow-hidden rounded-xl bg-ivory-200 focus:outline-none focus:ring-2 focus:ring-champagne-400"
      aria-label={`View ${image.title}`}
    >
      <img
        src={image.image_url}
        alt={image.caption ?? image.title}
        loading={eager ? 'eager' : 'lazy'}
        className="w-full object-cover transition-transform duration-700 group-hover:scale-105"
      />
      <div className="absolute inset-0 flex items-end bg-gradient-to-t from-charcoal-950/70 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100">
        <div className="p-4 text-left">
          <p className="font-display text-sm font-semibold text-ivory-100">{image.title}</p>
          {image.caption && <p className="mt-0.5 text-xs text-ivory-200/80">{image.caption}</p>}
        </div>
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
