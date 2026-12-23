import { ChevronLeft, ChevronRight } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';

interface PaginationProps {
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;
}

const controlBase =
  'flex h-10 w-10 items-center justify-center rounded-full border transition-[border-color,color,box-shadow] duration-200 ease-out focus-visible:outline-champagne-400 disabled:cursor-not-allowed disabled:opacity-35';
const controlIdle =
  'border-line bg-white text-charcoal enabled:hover:border-champagne-400 enabled:hover:text-champagne-600';

export function Pagination({ page, pageCount, onPageChange }: PaginationProps) {
  const reduceMotion = useReducedMotion();

  if (pageCount <= 1) return null;

  const pages = Array.from({ length: pageCount }, (_, i) => i + 1).filter(
    (p) => p === 1 || p === pageCount || Math.abs(p - page) <= 1
  );

  const hover = reduceMotion ? undefined : { y: -1 };
  const tap = reduceMotion ? undefined : { scale: 0.96 };

  return (
    <nav
      className="mt-10 flex flex-wrap items-center justify-center gap-1.5 border-t border-line pt-8"
      aria-label="Pagination"
    >
      <motion.button
        onClick={() => onPageChange(page - 1)}
        disabled={page === 1}
        className={`${controlBase} ${controlIdle}`}
        whileHover={page === 1 ? undefined : hover}
        whileTap={page === 1 ? undefined : tap}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        aria-label="Previous page"
      >
        <ChevronLeft className="h-4 w-4" />
      </motion.button>
      {pages.map((p, idx) => {
        const prev = pages[idx - 1];
        const gap = prev && p - prev > 1;
        const active = p === page;
        return (
          <span key={p} className="flex items-center gap-1.5">
            {gap && <span className="px-1 text-xs text-muted">…</span>}
            <motion.button
              onClick={() => onPageChange(p)}
              aria-current={active ? 'page' : undefined}
              className={`${controlBase} relative ${
                active
                  ? 'border-ink text-ivory-100'
                  : controlIdle
              }`}
              whileHover={active ? undefined : hover}
              whileTap={active ? undefined : tap}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            >
              {active && (
                <motion.span
                  layoutId={reduceMotion ? undefined : 'pagination-active'}
                  className="absolute inset-0 rounded-full bg-ink"
                  transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                />
              )}
              <span className="relative z-10 text-xs font-medium tracking-wide2">{p}</span>
            </motion.button>
          </span>
        );
      })}
      <motion.button
        onClick={() => onPageChange(page + 1)}
        disabled={page === pageCount}
        className={`${controlBase} ${controlIdle}`}
        whileHover={page === pageCount ? undefined : hover}
        whileTap={page === pageCount ? undefined : tap}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        aria-label="Next page"
      >
        <ChevronRight className="h-4 w-4" />
      </motion.button>
    </nav>
  );
}

export function Stars({ rating, className = '' }: { rating: number; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-0.5 ${className}`} aria-label={`${rating} out of 5 stars`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <svg
          key={i}
          viewBox="0 0 20 20"
          aria-hidden="true"
          className={`h-4 w-4 ${i < rating ? 'fill-champagne-500' : 'fill-ivory-300'}`}
        >
          <path d="M10 1.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L10 14.9l-5.2 2.7 1-5.8L1.5 7.7l5.9-.9L10 1.5z" />
        </svg>
      ))}
    </span>
  );
}
