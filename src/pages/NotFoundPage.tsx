import { motion, useReducedMotion } from 'framer-motion';
import { ButtonLink } from '@/components/ui/Button';

export function NotFoundPage() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div className="film-grain relative flex min-h-screen overflow-hidden bg-cream text-espresso">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_20%,rgba(243,221,208,0.85),transparent_60%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_right,rgba(243,221,208,0.45),transparent_55%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 top-16 h-72 w-72 rounded-full bg-blush/60 blur-3xl sm:h-[28rem] sm:w-[28rem]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 bottom-10 h-72 w-72 rounded-full bg-terracotta/[0.06] blur-3xl sm:h-[26rem] sm:w-[26rem]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-terracotta/30 to-transparent"
      />

      <div className="container-app relative z-10 flex min-h-screen w-full items-center justify-center py-28 sm:py-32">
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.9, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto flex w-full max-w-5xl flex-col items-center text-center"
        >
          <div className="flex items-center gap-4">
            <span aria-hidden="true" className="h-px w-8 bg-terracotta sm:w-12" />
            <p className="eyebrow-dark">Error 404</p>
            <span aria-hidden="true" className="h-px w-8 bg-terracotta sm:w-12" />
          </div>

          <div className="relative mt-8 w-full">
            <p
              aria-hidden="true"
              className="select-none font-display text-[clamp(7rem,24vw,18rem)] font-light leading-[0.78] tracking-[-0.06em] text-blush"
            >
              404
            </p>
            <div className="absolute inset-0 flex items-end justify-center pb-[clamp(0.5rem,2vw,2rem)]">
              <p className="font-display text-[clamp(4.5rem,14vw,10.5rem)] font-light leading-[0.82] tracking-[-0.05em] text-espresso">
                404
              </p>
            </div>
          </div>

          <div className="mt-8 flex items-center gap-4 sm:mt-10" aria-hidden="true">
            <span className="h-px w-10 bg-terracotta/35 sm:w-16" />
            <span className="h-1.5 w-1.5 rotate-45 border border-terracotta/60 bg-terracotta/10" />
            <span className="h-px w-10 bg-terracotta/35 sm:w-16" />
          </div>

          <h1 className="display-lg mt-8 max-w-3xl text-balance text-espresso">
            This frame is <span className="italic font-light text-terracotta">missing.</span>
          </h1>
          <p className="mt-6 max-w-md text-sm leading-relaxed text-muted sm:text-[15px]">
            The page you were looking for has drifted out of frame. The story, thankfully, is still here.
          </p>

          <div className="mt-10 flex flex-col items-center gap-4 sm:flex-row sm:gap-5">
            <ButtonLink to="/" size="lg">
              Back to Home
            </ButtonLink>
            <ButtonLink to="/gallery" variant="secondary" size="lg">
              View the gallery
            </ButtonLink>
            <ButtonLink to="/packages" variant="ghost" size="lg">
              Book a shoot
            </ButtonLink>
          </div>

          <p className="mt-12 text-xs uppercase tracking-[0.24em] text-muted">
            BookMyShoot &middot; Manchester
          </p>
        </motion.div>
      </div>
    </div>
  );
}
