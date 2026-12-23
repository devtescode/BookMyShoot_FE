import { useEffect, useState } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Aperture, Menu, X, LayoutDashboard, LogOut, ChevronDown } from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';
import { signOut } from '@/lib/authService';

const navLinks = [
  { label: 'Home', to: '/' },
  { label: 'Explore', to: '/explore' },
  { label: 'Gallery', to: '/gallery' },
  { label: 'Packages', to: '/packages' },
  { label: 'About', to: '/about' },
  { label: 'Contact', to: '/contact' },
] as const;

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const customer = useAuthStore((s) => s.customer);
  const setCustomer = useAuthStore((s) => s.setCustomer);
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = drawerOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [drawerOpen]);

  const handleSignOut = async () => {
    await signOut();
    setCustomer(null);
    setMenuOpen(false);
    navigate({ to: '/' });
  };

  const initials = customer
    ? `${customer.first_name[0] ?? ''}${customer.last_name[0] ?? ''}`.toUpperCase()
    : '';

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-40 transition-all duration-500 ${
          scrolled
            ? 'border-b border-hairline bg-ink/90 shadow-[0_12px_44px_rgba(0,0,0,0.32)] backdrop-blur-xl hairline-b'
            : 'border-b border-transparent bg-transparent'
        }`}
      >
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 bg-gradient-to-b from-charcoal-950/60 via-charcoal-950/20 to-transparent transition-opacity duration-500 ${
            scrolled ? 'opacity-0' : 'opacity-100'
          }`}
        />
        <div
          className={`container-app relative z-10 flex items-center justify-between gap-3 transition-[padding] duration-500 ${
            scrolled ? 'py-3' : 'py-4 sm:py-5'
          }`}
        >
          <Link
            to="/"
            onClick={() => setDrawerOpen(false)}
            className="group flex min-h-11 shrink-0 items-center gap-3"
            aria-label="BookMyShoot — The Art of Being Seen"
          >
            <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-champagne-400/50 transition-colors duration-500 group-hover:border-champagne-300/90">
              <Aperture
                className="h-[18px] w-[18px] text-champagne-300 transition-transform duration-700 group-hover:rotate-45"
                strokeWidth={1.25}
              />
            </span>
            <span className="flex min-w-0 flex-col leading-none">
              <span className="font-display text-[22px] font-medium tracking-editorial text-ivory-100 transition-colors duration-500 sm:text-2xl">
                BookMyShoot
              </span>
              <span className="mt-1.5 hidden text-[8px] font-medium uppercase tracking-wide4 text-champagne-300/85 md:block">
                The Art of Being Seen
              </span>
            </span>
          </Link>

          <nav aria-label="Primary" className="hidden items-center gap-5 lg:flex xl:gap-9">
            {navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className="group relative flex min-h-11 items-center text-[10px] font-medium uppercase tracking-wide3 text-ivory-100/75 transition-colors duration-300 hover:text-champagne-300 xl:text-[11px]"
                activeProps={{ className: '!text-champagne-300' }}
              >
                {link.label}
                <span className="pointer-events-none absolute inset-x-0 bottom-2 h-px origin-left scale-x-0 bg-champagne-400 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-x-100 group-data-[status=active]:scale-x-100" />
              </Link>
            ))}
          </nav>

          <div className="hidden items-center gap-3 lg:flex xl:gap-6">
            {customer ? (
              <div className="relative">
                <button
                  onClick={() => setMenuOpen((o) => !o)}
                  aria-expanded={menuOpen}
                  aria-label="Account menu"
                  className="flex min-h-11 items-center gap-2.5 text-xs font-medium text-ivory-100/90 transition-colors duration-300 hover:text-champagne-300"
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-full border border-champagne-400/70 bg-charcoal-700 text-[11px] font-semibold tracking-wide2 text-champagne-300">
                    {initials || 'C'}
                  </span>
                  <span className="hidden xl:block">{customer.first_name}</span>
                  <ChevronDown className="h-3.5 w-3.5 opacity-60" />
                </button>
                <AnimatePresence>
                  {menuOpen && (
                    <>
                      <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
                      <motion.div
                        initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
                        transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.2 }}
                        className="absolute right-0 z-20 mt-3 w-56 overflow-hidden rounded-sm border border-hairline bg-charcoal-900/95 shadow-luxury backdrop-blur-xl"
                      >
                        <Link
                          to="/dashboard"
                          onClick={() => setMenuOpen(false)}
                          className="flex min-h-11 items-center gap-3 px-5 py-3.5 text-xs uppercase tracking-wide2 text-ivory-100/90 transition-colors hover:bg-ivory-100/5 hover:text-champagne-300"
                        >
                          <LayoutDashboard className="h-4 w-4 text-champagne-400" />
                          Dashboard
                        </Link>
                        <button
                          onClick={handleSignOut}
                          className="flex min-h-11 w-full items-center gap-3 border-t border-hairline px-5 py-3.5 text-left text-xs uppercase tracking-wide2 text-ivory-100/90 transition-colors hover:bg-ivory-100/5 hover:text-champagne-300"
                        >
                          <LogOut className="h-4 w-4 text-champagne-400" />
                          Sign out
                        </button>
                      </motion.div>
                    </>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <Link
                to="/signin"
                className="flex min-h-10 items-center rounded-full border border-ivory-100/25 px-4 text-[10px] font-medium uppercase tracking-wide2 text-ivory-100/90 transition-colors duration-300 hover:border-champagne-400/70 hover:text-champagne-300 xl:px-5 xl:text-[11px]"
              >
                Sign In
              </Link>
            )}
            <Link
              to="/packages"
              className="flex min-h-10 items-center rounded-full border border-champagne-300/40 bg-champagne-400 px-5 text-[10px] font-semibold uppercase tracking-wide2 text-ink transition-all duration-300 hover:bg-champagne-300 hover:shadow-gold-glow xl:px-6 xl:text-[11px]"
            >
              Book a Session
            </Link>
          </div>

          <button
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-ivory-100/20 text-ivory-100 transition-colors duration-300 hover:border-champagne-400/70 hover:text-champagne-300 lg:hidden"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" strokeWidth={1.5} />
          </button>
        </div>
      </header>

      <AnimatePresence>
        {drawerOpen && (
          <motion.div
            className="fixed inset-0 z-50 overflow-hidden lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.25 }}
          >
            <div
              className="absolute inset-0 bg-charcoal-950/80 backdrop-blur-sm"
              onClick={() => setDrawerOpen(false)}
            />
            <motion.aside
              className="relative flex h-full w-full max-w-[420px] flex-col overflow-x-hidden bg-charcoal-950 shadow-luxury"
              initial={prefersReducedMotion ? { opacity: 0 } : { x: '100%' }}
              animate={prefersReducedMotion ? { opacity: 1 } : { x: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { x: '100%' }}
              transition={
                prefersReducedMotion
                  ? { duration: 0 }
                  : { type: 'tween', duration: 0.45, ease: [0.22, 1, 0.36, 1] }
              }
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-champagne-400/10 blur-3xl"
              />
              <div className="relative flex items-center justify-between border-b border-hairline px-7 py-6">
                <div className="flex flex-col leading-none">
                  <span className="eyebrow">Menu</span>
                  <span className="mt-2 font-display text-xl font-medium tracking-editorial text-ivory-100">
                    BookMyShoot
                  </span>
                </div>
                <button
                  onClick={() => setDrawerOpen(false)}
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-hairline text-ivory-100 transition-colors hover:border-champagne-400/70 hover:text-champagne-300"
                  aria-label="Close menu"
                >
                  <X className="h-5 w-5" strokeWidth={1.5} />
                </button>
              </div>

              <nav
                aria-label="Mobile"
                className="relative flex-1 overflow-y-auto overflow-x-hidden px-7 py-4 scrollbar-thin"
              >
                {navLinks.map((link, i) => (
                  <motion.div
                    key={link.to}
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 22 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={
                      prefersReducedMotion
                        ? { duration: 0 }
                        : { delay: 0.08 + i * 0.06, duration: 0.5, ease: [0.22, 1, 0.36, 1] }
                    }
                  >
                    <Link
                      to={link.to}
                      onClick={() => setDrawerOpen(false)}
                      className="group flex min-h-[68px] items-baseline gap-4 border-b border-hairline py-3 font-display text-4xl font-light leading-none tracking-editorial text-ivory-100 transition-colors duration-300 hover:text-champagne-300 data-[status=active]:border-champagne-400/60 sm:text-[2.75rem]"
                      activeProps={{ className: '!text-champagne-300' }}
                    >
                      <span className="font-sans text-[10px] font-medium tracking-wide3 text-champagne-400/70">
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <span className="min-w-0">{link.label}</span>
                    </Link>
                  </motion.div>
                ))}
              </nav>

              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={
                  prefersReducedMotion
                    ? { duration: 0 }
                    : { delay: 0.46, duration: 0.5, ease: [0.22, 1, 0.36, 1] }
                }
                className="relative border-t border-hairline px-7 py-6"
              >
                {customer ? (
                  <div className="space-y-3">
                    <Link
                      to="/dashboard"
                      onClick={() => setDrawerOpen(false)}
                      className="flex min-h-12 items-center justify-center rounded-full border border-champagne-300/40 bg-champagne-400 px-6 text-[11px] font-semibold uppercase tracking-wide2 text-ink transition-colors hover:bg-champagne-300"
                    >
                      My Dashboard
                    </Link>
                    <button
                      onClick={handleSignOut}
                      className="flex min-h-12 w-full items-center justify-center rounded-full border border-hairline px-6 text-[11px] font-medium uppercase tracking-wide2 text-ivory-100 transition-colors hover:border-champagne-400/70 hover:text-champagne-300"
                    >
                      Sign Out
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <Link
                      to="/packages"
                      onClick={() => setDrawerOpen(false)}
                      className="flex min-h-12 items-center justify-center rounded-full border border-champagne-300/40 bg-champagne-400 px-6 text-[11px] font-semibold uppercase tracking-wide2 text-ink transition-colors hover:bg-champagne-300"
                    >
                      Book a Session
                    </Link>
                    <Link
                      to="/signin"
                      onClick={() => setDrawerOpen(false)}
                      className="flex min-h-12 items-center justify-center rounded-full border border-hairline px-6 text-[11px] font-medium uppercase tracking-wide2 text-ivory-100 transition-colors hover:border-champagne-400/70 hover:text-champagne-300"
                    >
                      Sign In
                    </Link>
                  </div>
                )}
                <p className="mt-5 text-center text-[8px] font-medium uppercase tracking-wide4 text-champagne-300/70">
                  The Art of Being Seen
                </p>
              </motion.div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
