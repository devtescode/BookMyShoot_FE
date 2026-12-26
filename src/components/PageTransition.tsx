import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useRouterState, Outlet } from '@tanstack/react-router';

const ease = [0.22, 1, 0.36, 1] as const;

/**
 * Cinematic page transition applied at the root route.
 * Keyed by pathname so each navigation cross-fades with a gentle lift.
 * Fully neutralised when the visitor prefers reduced motion.
 */
export function PageTransition() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const reduce = useReducedMotion();

  if (reduce) return <Outlet />;

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={pathname}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -6 }}
        transition={{ duration: 0.28, ease }}
      >
        <Outlet />
      </motion.div>
    </AnimatePresence>
  );
}
