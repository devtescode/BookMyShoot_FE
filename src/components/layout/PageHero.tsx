import { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';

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
  const heroRef = useRef<HTMLElement>(null);
  const prefersReducedMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const imageY = useTransform(scrollYProgress, [0, 1], ['0%', '18%']);
  const centered = align === 'center';

  return (
    <section
      ref={heroRef}
      className={`relative flex overflow-hidden ${
        image
          ? 'film-grain border-b border-white/10 bg-espresso text-cream'
          : 'border-b border-line bg-cream text-espresso'
      } ${image ? 'min-h-[64vh] sm:min-h-[76vh]' : 'min-h-[52vh] sm:min-h-[60vh]'}`}
    >
      {image && (
        <motion.div
          aria-hidden="true"
          style={prefersReducedMotion ? undefined : { y: imageY }}
          className="absolute inset-x-0 -top-[12%] h-[128%] will-change-transform"
        >
          <img src={image} alt="" className="h-full w-full object-cover opacity-60" />
        </motion.div>
      )}

      {image ? (
        <>
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-hero-vignette" />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_25%,rgba(43,29,22,0.78)_100%)]"
          />
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 ${
              centered
                ? 'bg-gradient-to-b from-espresso/60 via-espresso/35 to-espresso/90'
                : 'bg-gradient-to-r from-espresso/85 via-espresso/45 to-espresso/20 sm:from-espresso/80 sm:via-espresso/35 sm:to-transparent'
            }`}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-40 top-10 h-[480px] w-[480px] rounded-full bg-honey-300/[0.05] blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-40 bottom-0 h-[380px] w-[380px] rounded-full bg-honey-300/[0.05] blur-3xl"
          />
        </>
      ) : (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-40 top-10 h-[480px] w-[480px] rounded-full bg-blush/70 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-40 bottom-0 h-[380px] w-[380px] rounded-full bg-blush-200/80 blur-3xl"
          />
        </>
      )}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent to-transparent ${
          image ? 'via-honey-300/30' : 'via-terracotta/30'
        }`}
      />

      <div className="container-app relative z-10 flex w-full items-end pb-16 pt-36 sm:pb-20 sm:pt-44 lg:pb-24 lg:pt-52">
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.8, ease: [0.22, 1, 0.36, 1] as const }}
          className={`min-w-0 ${centered ? 'mx-auto w-full text-center' : ''}`}
        >
          <div className={`flex items-center gap-3 ${centered ? 'justify-center' : ''}`}>
            <span
              aria-hidden="true"
              className={`h-px w-8 shrink-0 ${image ? 'bg-honey-300' : 'bg-terracotta'}`}
            />
            <p className={image ? 'eyebrow' : 'eyebrow-dark'}>{eyebrow}</p>
            {centered && (
              <span
                aria-hidden="true"
                className={`h-px w-8 shrink-0 ${image ? 'bg-honey-300' : 'bg-terracotta'}`}
              />
            )}
          </div>

          <h1
            className={`display-xl mt-6 max-w-4xl text-balance ${
              image
                ? 'text-cream [text-shadow:0_2px_24px_rgba(43,29,22,0.45)]'
                : 'text-espresso'
            } ${centered ? 'mx-auto' : ''}`}
          >
            {title}
          </h1>

          {description && (
            <p
              className={`mt-6 max-w-xl text-sm leading-relaxed sm:text-[15px] ${
                image
                  ? 'text-cream/85 [text-shadow:0_1px_12px_rgba(43,29,22,0.5)]'
                  : 'text-muted'
              } ${centered ? 'mx-auto' : ''}`}
            >
              {description}
            </p>
          )}

          {children && <div className={`mt-2 ${centered ? 'flex justify-center' : ''}`}>{children}</div>}
        </motion.div>
      </div>
    </section>
  );
}
