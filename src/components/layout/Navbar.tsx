import { useEffect, useState } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { AnimatePresence, motion } from 'framer-motion';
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
            ? 'border-b border-line/60 bg-ivory-100/85 py-0 shadow-card backdrop-blur-xl'
            : 'bg-transparent'
        }`}
      >
        <div className="container-app flex items-center justify-between py-5">
          <Link to="/" className="flex items-center gap-3" onClick={() => setDrawerOpen(false)}>
            <Aperture
              className={`h-6 w-6 transition-colors duration-500 ${scrolled ? 'text-champagne-600' : 'text-champagne-300'}`}
            />
            <span
              className={`font-display text-xl font-semibold tracking-tight transition-colors duration-500 ${
                scrolled ? 'text-charcoal' : 'text-ivory-100'
              }`}
            >
              BookMyShoot
            </span>
          </Link>

          <nav className="hidden items-center gap-9 lg:flex">
            {navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className={`relative text-[12px] font-medium uppercase tracking-wide3 transition-colors duration-500 hover:text-champagne-600 ${
                  scrolled ? 'text-charcoal-700' : 'text-ivory-100/90'
                }`}
                activeProps={{ className: '!text-champagne-600' }}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="hidden items-center gap-6 lg:flex">
            {customer ? (
              <div className="relative">
                <button
                  onClick={() => setMenuOpen((o) => !o)}
                  className={`flex items-center gap-2.5 text-sm font-medium transition-colors duration-500 ${
                    scrolled ? 'text-charcoal' : 'text-ivory-100'
                  }`}
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-champagne-400 text-xs font-semibold text-charcoal">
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
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 8 }}
                        transition={{ duration: 0.18 }}
                        className="absolute right-0 z-20 mt-3 w-56 overflow-hidden rounded-2xl border border-line bg-white shadow-card-hover"
                      >
                        <Link
                          to="/dashboard"
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-3 px-5 py-3.5 text-sm text-charcoal transition-colors hover:bg-ivory-200"
                        >
                          <LayoutDashboard className="h-4 w-4 text-champagne-600" />
                          Dashboard
                        </Link>
                        <button
                          onClick={handleSignOut}
                          className="flex w-full items-center gap-3 border-t border-line px-5 py-3.5 text-sm text-charcoal transition-colors hover:bg-ivory-200"
                        >
                          <LogOut className="h-4 w-4 text-champagne-600" />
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
                className={`rounded-full px-5 py-2.5 text-[13px] font-medium uppercase tracking-wide2 transition-colors ${
                  scrolled
                    ? 'border border-line text-charcoal-700 hover:border-champagne-300 hover:text-charcoal'
                    : 'border border-ivory-100/25 text-ivory-100/90 hover:bg-ivory-100/10 hover:text-ivory-100'
                }`}
              >
                Sign In
              </Link>
            )}
            <Link
              to="/packages"
              className={`rounded-full px-6 py-3 text-[12px] font-semibold uppercase tracking-wide2 transition-all duration-300 ${
                scrolled
                  ? 'bg-charcoal text-ivory-100 hover:bg-charcoal-800'
                  : 'bg-champagne-400 text-charcoal hover:bg-champagne-300'
              }`}
            >
              Book a Session
            </Link>
          </div>

          <button
            className={`rounded-full p-2 transition-colors duration-500 lg:hidden ${
              scrolled ? 'text-charcoal' : 'text-ivory-100'
            }`}
            onClick={() => setDrawerOpen(true)}
            aria-label="Open menu"
          >
            <Menu className="h-6 w-6" />
          </button>
        </div>
      </header>

      <AnimatePresence>
        {drawerOpen && (
          <motion.div
            className="fixed inset-0 z-50 lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div className="absolute inset-0 bg-charcoal-950/70 backdrop-blur-sm" onClick={() => setDrawerOpen(false)} />
            <motion.aside
              className="absolute right-0 top-0 flex h-full w-80 max-w-[85vw] flex-col bg-charcoal"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'tween', duration: 0.35, ease: [0.32, 0.72, 0, 1] }}
            >
              <div className="flex items-center justify-between px-7 py-6">
                <span className="font-display text-lg font-semibold text-ivory-100">Menu</span>
                <button
                  onClick={() => setDrawerOpen(false)}
                  className="rounded-full p-2 text-ivory-100 transition-colors hover:bg-ivory-100/10"
                  aria-label="Close menu"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="flex-1 overflow-y-auto px-6 py-6 scrollbar-thin">
                {navLinks.map((link, i) => (
                  <motion.div
                    key={link.to}
                    initial={{ opacity: 0, x: 32 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.06 * i, duration: 0.35, ease: 'easeOut' }}
                  >
                    <Link
                      to={link.to}
                      onClick={() => setDrawerOpen(false)}
                      className="block border-b border-ivory-100/10 py-4 font-display text-2xl text-ivory-100 transition-colors hover:text-champagne-300"
                      activeProps={{ className: 'text-champagne-300' }}
                    >
                      {link.label}
                    </Link>
                  </motion.div>
                ))}
              </nav>
              <div className="space-y-3 p-7">
                {customer ? (
                  <>
                    <Link
                      to="/dashboard"
                      onClick={() => setDrawerOpen(false)}
                      className="block rounded-full bg-champagne-400 px-6 py-4 text-center text-[12px] font-semibold uppercase tracking-wide2 text-charcoal"
                    >
                      My Dashboard
                    </Link>
                    <button
                      onClick={handleSignOut}
                      className="block w-full rounded-full border border-ivory-100/25 px-6 py-4 text-center text-[12px] font-semibold uppercase tracking-wide2 text-ivory-100"
                    >
                      Sign Out
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      to="/packages"
                      onClick={() => setDrawerOpen(false)}
                      className="block rounded-full bg-champagne-400 px-6 py-4 text-center text-[12px] font-semibold uppercase tracking-wide2 text-charcoal"
                    >
                      Book a Session
                    </Link>
                    <Link
                      to="/signin"
                      onClick={() => setDrawerOpen(false)}
                      className="block rounded-full border border-ivory-100/25 px-6 py-4 text-center text-[12px] font-semibold uppercase tracking-wide2 text-ivory-100"
                    >
                      Sign In
                    </Link>
                  </>
                )}
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
