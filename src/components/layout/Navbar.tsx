import { useEffect, useRef, useState } from 'react';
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

  const handleSignOut = async () => {
    await signOut();
    setCustomer(null);
    setMenuOpen(false);
    setDrawerOpen(false);
    navigate({ to: '/' });
  };

  const initials = customer
    ? `${customer.first_name[0] ?? ''}${customer.last_name[0] ?? ''}`.toUpperCase()
    : '';

  // Header colours depend on whether the page has scrolled.
  const ring = scrolled
    ? 'focus-visible:outline-2 focus-visible:outline-terracotta'
    : 'focus-visible:outline-2 focus-visible:outline-honey-300';
  const accent = scrolled ? 'text-terracotta' : 'text-honey-300';

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-40 transition-all duration-500 ${
          scrolled ? 'border-b border-line bg-cream/95 shadow-card backdrop-blur-xl' : 'border-b border-transparent bg-transparent'
        }`}
      >
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 bg-gradient-to-b from-espresso/80 via-espresso/25 to-transparent transition-opacity duration-500 ${scrolled ? 'opacity-0' : 'opacity-100'}`}
        />
        <div className={`container-app relative z-10 flex items-center justify-between gap-3 transition-[padding] duration-500 ${scrolled ? 'py-3' : 'py-4 sm:py-5'}`}>
          <Link to="/" className={`group flex min-h-11 shrink-0 items-center gap-3 ${ring}`} aria-label="BookMyShoot — The Art of Being Seen">
            <span className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-colors duration-500 ${scrolled ? 'border-terracotta/40' : 'border-honey-300/60'}`}>
              <Aperture className={`h-[18px] w-[18px] transition-transform duration-700 group-hover:rotate-45 ${accent}`} strokeWidth={1.25} />
            </span>
            <span className="flex min-w-0 flex-col leading-none">
              <span className={`font-display text-[22px] font-medium tracking-editorial transition-colors duration-500 sm:text-2xl ${scrolled ? 'text-espresso' : 'text-cream'}`}>
                BookMyShoot
              </span>
              <span className={`mt-1.5 hidden text-[8px] font-medium uppercase tracking-wide4 md:block ${scrolled ? 'text-terracotta' : 'text-honey-200'}`}>
                The Art of Being Seen
              </span>
            </span>
          </Link>

          <nav aria-label="Primary" className="hidden items-center gap-5 lg:flex xl:gap-9">
            {navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className={`group relative flex min-h-11 items-center text-xs font-medium uppercase tracking-wide3 transition-colors duration-300 ${ring} ${scrolled ? 'text-espresso/85 hover:text-terracotta' : 'text-cream/85 hover:text-honey-300'}`}
                activeProps={{ className: scrolled ? '!text-terracotta' : '!text-honey-300' }}
              >
                {link.label}
                <span className="pointer-events-none absolute inset-x-0 bottom-2 h-px origin-left scale-x-0 bg-terracotta transition-transform duration-500 group-hover:scale-x-100 group-data-[status=active]:scale-x-100" />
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
                  className={`flex min-h-11 items-center gap-2.5 text-xs font-medium transition-colors ${ring} ${scrolled ? 'text-espresso hover:text-terracotta' : 'text-cream/90 hover:text-honey-300'}`}
                >
                  <span className={`flex h-9 w-9 items-center justify-center rounded-full border text-xs font-semibold tracking-wide2 ${scrolled ? 'border-terracotta/30 bg-blush text-terracotta' : 'border-honey-300/50 bg-white/10 text-honey-300'}`}>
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
                        transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
                        className="absolute right-0 z-20 mt-3 w-56 overflow-hidden rounded-xl border border-line bg-white shadow-card"
                      >
                        <Link to="/dashboard" onClick={() => setMenuOpen(false)} className="flex min-h-11 items-center gap-3 px-5 py-3.5 text-xs uppercase tracking-wide2 text-espresso hover:bg-blush-100 hover:text-terracotta">
                          <LayoutDashboard className="h-4 w-4 text-terracotta" /> Dashboard
                        </Link>
                        <button onClick={handleSignOut} className="flex min-h-11 w-full items-center gap-3 border-t border-line px-5 py-3.5 text-left text-xs uppercase tracking-wide2 text-espresso hover:bg-blush-100 hover:text-terracotta">
                          <LogOut className="h-4 w-4 text-terracotta" /> Sign out
                        </button>
                      </motion.div>
                    </>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <Link to="/signin" className={`flex min-h-10 items-center border px-4 text-xs font-medium uppercase tracking-wide2 transition-colors xl:px-5 ${ring} ${scrolled ? 'border-line bg-white text-espresso hover:text-terracotta' : 'border-white/40 text-white hover:text-honey-300'}`}>
                Sign In
              </Link>
            )}
            <Link to="/packages" className="flex min-h-10 items-center bg-terracotta px-5 text-xs font-semibold uppercase tracking-wide2 text-white hover:bg-terracotta-600 xl:px-6">
              Book a Shoot
            </Link>
          </div>

          <button
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition-colors lg:hidden ${ring} ${scrolled ? 'border-line bg-white text-espresso' : 'border-white/25 text-white'}`}
            onClick={() => setDrawerOpen(true)}
            aria-label="Open menu"
            aria-expanded={drawerOpen}
          >
            <Menu className="h-5 w-5" strokeWidth={1.5} />
          </button>
        </div>
      </header>

      <MobileDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        signedIn={Boolean(customer)}
        onSignOut={handleSignOut}
      />
    </>
  );
}

type Props = {
  open: boolean;
  onClose: () => void;
  signedIn: boolean;
  onSignOut: () => void;
};

const focusRing = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta';
const primary = `flex min-h-11 flex-1 items-center justify-center rounded-full bg-terracotta px-4 text-sm font-semibold text-white ${focusRing}`;
const secondary = `flex min-h-11 flex-1 items-center justify-center rounded-full bg-blush px-4 text-sm font-medium text-espresso ${focusRing}`;
// Viewfinder corners, shown around the current page.
const corner = 'absolute h-3 w-3 border-terracotta opacity-0 transition-opacity group-data-[status=active]:opacity-100';

function MobileDrawer({ open, onClose, signedIn, onSignOut }: Props) {
  const reduce = useReducedMotion();
  const closeRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // Lock the page, close on Escape and move focus into the menu.
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onCloseRef.current();
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-50 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduce ? 0 : 0.2 }}>
          <div className="absolute inset-0 bg-espresso/50 backdrop-blur-[2px]" onClick={onClose} aria-hidden="true" />

          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            className="absolute right-3 top-3 flex max-h-[calc(100dvh-1.5rem)] w-[min(20rem,calc(100vw-4rem))] origin-top-right flex-col overflow-hidden rounded-3xl bg-cream text-espresso shadow-card"
            initial={reduce ? false : { opacity: 0, scale: 0.9, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.9, y: -8 }}
            transition={{ duration: reduce ? 0 : 0.25, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="flex items-center justify-between gap-3 bg-espresso py-3 pl-5 pr-3 text-cream">
              <div>
                <p className="font-display text-lg leading-tight">BookMyShoot</p>
                <p className="text-xs opacity-75">The art of being seen</p>
              </div>
              <button ref={closeRef} type="button" onClick={onClose} aria-label="Close menu" className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/10 ${focusRing}`}>
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <nav aria-label="Mobile" className="min-h-0 overflow-y-auto overscroll-contain p-3">
              <ul className="grid grid-cols-2 gap-2">
                {navLinks.map((link, i) => (
                  <motion.li
                    key={link.label}
                    className="last:odd:col-span-2"
                    initial={reduce ? false : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: reduce ? 0 : 0.05 + i * 0.03 }}
                  >
                    <Link
                      to={link.to}
                      onClick={onClose}
                      className={`group relative flex min-h-16 h-full items-center justify-center rounded-2xl bg-white px-2 text-center text-sm font-medium data-[status=active]:bg-blush data-[status=active]:font-semibold ${focusRing}`}
                    >
                      <span aria-hidden="true" className={`${corner} left-2 top-2 border-l-2 border-t-2`} />
                      <span aria-hidden="true" className={`${corner} right-2 top-2 border-r-2 border-t-2`} />
                      <span aria-hidden="true" className={`${corner} bottom-2 left-2 border-b-2 border-l-2`} />
                      <span aria-hidden="true" className={`${corner} bottom-2 right-2 border-b-2 border-r-2`} />
                      {link.label}
                    </Link>
                  </motion.li>
                ))}
              </ul>
            </nav>

            <div className="flex gap-2 border-t border-line p-3">
              {signedIn ? (
                <>
                  <Link to="/dashboard" onClick={onClose} className={primary}>Dashboard</Link>
                  <button type="button" onClick={onSignOut} className={secondary}>Sign out</button>
                </>
              ) : (
                <>
                  <Link to="/packages" onClick={onClose} className={primary}>Book a shoot</Link>
                  <Link to="/signin" onClick={onClose} className={secondary}>Sign in</Link>
                </>
              )}
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}