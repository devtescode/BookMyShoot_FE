import { motion } from 'framer-motion';

export function PageHero({
  eyebrow,
  title,
  description,
  align = 'left',
  image,
  children,
}: {
  eyebrow: string;
  title: React.ReactNode;
  description?: string;
  align?: 'left' | 'center';
  image?: string;
  children?: React.ReactNode;
}) {
  return (
    <section className={`relative overflow-hidden bg-charcoal ${image ? '' : 'pb-24 pt-44'} ${image ? 'min-h-[55vh]' : ''}`}>
      {image && (
        <>
          <img src={image} alt="" className="absolute inset-0 h-full w-full object-cover opacity-40" />
          <div className="absolute inset-0 bg-gradient-to-t from-charcoal-950 via-charcoal-950/40 to-charcoal-950/60" />
        </>
      )}
      <div className={`container-app relative z-10 ${image ? 'flex min-h-[55vh] items-end pb-20 pt-44' : ''} ${align === 'center' ? 'text-center' : ''}`}>
        <motion.div
          initial={{ opacity: 0, y: 28 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: 'easeOut' }}
          className={align === 'center' ? 'mx-auto' : ''}
        >
          <p className="text-[11px] font-semibold uppercase tracking-wide3 text-champagne-300">
            {eyebrow}
          </p>
          <h1 className="mt-5 max-w-3xl font-display text-5xl font-medium leading-[1.05] tracking-tightest text-ivory-100 sm:text-6xl">
            {title}
          </h1>
          {description && (
            <p className={`mt-5 max-w-lg text-[15px] leading-relaxed text-ivory-200/75 ${align === 'center' ? 'mx-auto' : ''}`}>
              {description}
            </p>
          )}
        </motion.div>
      </div>
    </section>
  );
}
