import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, Outlet, useNavigate, useRouterState } from '@tanstack/react-router';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  LayoutDashboard,
  CalendarDays,
  CreditCard,
  Receipt,
  Heart,
  Bell,
  Star,
  UserRound,
  ShieldCheck,
  LogOut,
  Menu,
  X,
  ChevronDown,
  Camera,
  Images,
  BookCopy,
  CalendarHeartIcon,
} from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';
import { signOut } from '@/lib/authService';
import { useCustomerNotifications, useCustomerMessageUnreadSummary } from '@/lib/dashboardQueries';
import { useCustomerRealtime } from '@/lib/realtime';
import { Lightbox, useImageViewer } from '@/components/Lightbox';

const navItems = [
  { label: 'Overview', to: '/dashboard', icon: LayoutDashboard, exact: true },
  { label: 'Book a Session', to: '/dashboard/services', icon: BookCopy },
  { label: 'My Bookings', to: '/dashboard/bookings', icon: CalendarDays },
  { label: 'My Special Requests', to: '/dashboard/special-requests', icon: CalendarHeartIcon },
  { label: 'Gallery', to: '/dashboard/gallery', icon: Images },
  { label: 'Payments', to: '/dashboard/payments', icon: CreditCard },
  { label: 'Receipts', to: '/dashboard/receipts', icon: Receipt },
  { label: 'Favourites', to: '/dashboard/favourites', icon: Heart },
  { label: 'Notifications', to: '/dashboard/notifications', icon: Bell },
  { label: 'Reviews', to: '/dashboard/reviews', icon: Star },
  { label: 'Profile', to: '/dashboard/profile', icon: UserRound },
  { label: 'Security', to: '/dashboard/security', icon: ShieldCheck },
] as const;

const pageMeta: Record<string, { title: string; description: string }> = {
  '/dashboard': {
    title: 'Overview',
    description: 'A calm snapshot of your bookings, payments, and upcoming shoots.',
  },
  '/dashboard/bookings': {
    title: 'My Bookings',
    description: 'Track upcoming sessions and revisit your past photoshoots.',
  },
  '/dashboard/payments': {
    title: 'Payments',
    description: 'Review payment history and outstanding balances with confidence.',
  },
  '/dashboard/receipts': {
    title: 'Receipts',
    description: 'Access your booking receipts whenever you need them.',
  },
  '/dashboard/favourites': {
    title: 'Favourites',
    description: 'Keep the packages you love close at hand.',
  },
  '/dashboard/notifications': {
    title: 'Notifications',
    description: 'Studio updates, confirmations, and reminders in one place.',
  },
  '/dashboard/reviews': {
    title: 'Reviews',
    description: 'Share your experience and revisit your feedback.',
  },
  '/dashboard/profile': {
    title: 'Profile',
    description: 'Manage the personal details used for your bookings and receipts.',
  },
  '/dashboard/security': {
    title: 'Security',
    description: 'Keep your account safe with up-to-date sign-in details.',
  },
  '/dashboard/gallery': {
    title: 'Gallery',
    description: 'View photos added by the studio and browse past work.',
  },
  '/dashboard/services': {
    title: 'Book a Session',
    description: 'Explore packages and pricing, then book the session that fits you.',
  },
  '/dashboard/special-request': {
    title: 'Special Shoot Request',
    description: 'Share your custom shoot idea and get a personalised quote from the studio.',
  },
};

function getInitials(firstName?: string, lastName?: string) {
  const initials = `${firstName?.trim()?.[0] ?? ''}${lastName?.trim()?.[0] ?? ''}`.toUpperCase();
  return initials || null;
}

function Avatar({
  src,
  alt,
  initials,
  size = 'md',
  className = '',
  onView,
}: {
  src?: string | null;
  alt: string;
  initials: string | null;
  size?: 'sm' | 'md';
  className?: string;
  onView?: () => void;
}) {
  const [broken, setBroken] = useState(false);
  const showImage = Boolean(src) && !broken;
  const sizeClass = size === 'sm' ? 'h-9 w-9 text-xs' : 'h-11 w-11 text-sm';
  useEffect(() => {
    setBroken(false);
  }, [src]);

  if (showImage) {
    const img = (
      <img
        src={src ?? undefined}
        alt={alt}
        onError={() => setBroken(true)}
        className={`${sizeClass} rounded-full object-cover ring-1 ring-white/20 ${className}`}
      />
    );
    if (onView) {
      return (
        <button
          type="button"
          onClick={onView}
          aria-label={`View ${alt} full size`}
          title="View photo"
          className="inline-flex shrink-0 cursor-zoom-in rounded-full transition-shadow hover:ring-2 hover:ring-honey-300/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-honey-300"
        >
          {img}
        </button>
      );
    }
    return img;
  }
  return (
    <span
      aria-label={alt}
      className={`${sizeClass} inline-flex shrink-0 items-center justify-center rounded-full bg-honey-300/15 font-medium tracking-wide text-honey-200 ring-1 ring-honey-300/25 ${className}`}
    >
      {initials ?? <UserRound className="h-4 w-4" aria-hidden="true" />}
    </span>
  );
}

export function DashboardLayout() {
  const customer = useAuthStore((s) => s.customer);
  const logout = useAuthStore((s) => s.logout);
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const { data: notifications } = useCustomerNotifications(customer?.id);
  const unread = notifications?.filter((n) => !(n.read ?? n.is_read)).length ?? 0;
  const { data: messageUnread } = useCustomerMessageUnreadSummary(customer?.id);
  useCustomerRealtime(customer?.id);
  const { viewerProps, openViewer } = useImageViewer();

  const meta = useMemo(() => {
    const exact = pageMeta[pathname];
    if (exact) return exact;
    const match = Object.entries(pageMeta)
      .filter(([key]) => key !== '/dashboard' && pathname.startsWith(key))
      .sort((a, b) => b[0].length - a[0].length)[0];
    return match?.[1] ?? { title: 'Dashboard', description: 'Manage your BookMyShoot experience.' };
  }, [pathname]);

  useEffect(() => {
    setMobileOpen(false);
    setUserMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [mobileOpen]);

  useEffect(() => {
    if (!userMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (!userMenuRef.current?.contains(e.target as Node)) setUserMenuOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setUserMenuOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [userMenuOpen]);

  const handleSignOut = async () => {
    await signOut();
    logout();
    navigate({ to: '/signin' });
  };

  const initials = getInitials(customer?.first_name, customer?.last_name);
  const fullName = [customer?.first_name, customer?.last_name].filter(Boolean).join(' ') || 'Your account';
  const avatarAlt = fullName === 'Your account' ? 'Customer avatar' : `${fullName} profile photo`;
  const firstName = customer?.first_name?.trim() || 'there';

  const isActive = (to: string, exact?: boolean) => {
    if (exact) return pathname === to;
    return pathname === to || pathname.startsWith(`${to}/`);
  };

  const sidebar = (
    <div className="relative flex h-full flex-col overflow-hidden bg-espresso text-white">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(224,169,109,0.10),transparent_55%),linear-gradient(180deg,rgba(255,255,255,0.02),transparent_30%)]" aria-hidden="true" />
      <div className="relative border-b border-white/[0.08] px-6 pb-6 pt-7">
        <Link to="/" className="group inline-flex items-center gap-3" aria-label="BookMyShoot home">
          <span className="flex h-10 w-10 items-center justify-center rounded-full border border-honey-300/30 bg-honey-300/10 text-honey-300 transition-all duration-300 group-hover:border-honey-300/50 group-hover:bg-honey-300/[0.15]">
            <Camera className="h-[18px] w-[18px]" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="font-display text-[1.35rem] font-semibold leading-none tracking-tight text-white">BookMyShoot</p>
            <p className="mt-1.5 text-xs uppercase tracking-[0.28em] text-cream/60">Your private studio</p>
          </div>
        </Link>
      </div>

      <nav className="relative flex-1 overflow-y-auto px-4 py-6 scrollbar-thin" aria-label="Dashboard navigation">
        <p className="px-3 pb-3 text-xs font-medium uppercase tracking-[0.24em] text-cream/50">Your space</p>
        <ul className="space-y-0.5">
          {navItems.map((item) => {
            const active = isActive(item.to, 'exact' in item ? item.exact : false);
            const Icon = item.icon;
            return (
              <li key={item.to}>
                <Link
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={`group relative flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium tracking-[0.01em] transition-all duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-honey-300 ${
                    active
                      ? 'bg-white/10 text-white shadow-sm'
                      : 'text-white/85 hover:bg-white/[0.06] hover:text-white'
                  }`}
                  aria-current={active ? 'page' : undefined}
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <span
                      className={`absolute left-0 top-1/2 h-6 w-0.5 -translate-y-1/2 rounded-full bg-honey-300 transition-all duration-300 ${
                        active ? 'opacity-100' : 'opacity-0'
                      }`}
                      aria-hidden="true"
                    />
                    <Icon
                      className={`h-[18px] w-[18px] shrink-0 transition-colors duration-200 ${
                        active ? 'text-honey-300' : 'text-white/70 group-hover:text-honey-300'
                      }`}
                      aria-hidden="true"
                      strokeWidth={1.6}
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.label === 'Notifications' && unread > 0 && (
                    <span
                      className="inline-flex min-w-5 items-center justify-center rounded-full bg-honey-300 px-1.5 py-0.5 text-xs font-semibold leading-none text-espresso"
                      aria-label={`${unread} unread notification${unread === 1 ? '' : 's'}`}
                    >
                      {unread > 99 ? '99+' : unread}
                    </span>
                  )}
                  {item.to === '/dashboard/special-requests' && (messageUnread?.total ?? 0) > 0 && (
                    <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-honey-300 px-1.5 py-0.5 text-xs font-semibold leading-none text-espresso">
                      {(messageUnread?.total ?? 0) > 99 ? '99+' : (messageUnread?.total ?? 0)}
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>

        <div className="mt-8 border-t border-white/[0.08] pt-5">
          <p className="px-3 pb-3 text-xs font-medium uppercase tracking-[0.24em] text-cream/50">Session</p>
          <button
            onClick={handleSignOut}
            className="group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium text-white/80 transition-all duration-200 hover:bg-white/[0.06] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-honey-300"
          >
            <LogOut className="h-[18px] w-[18px] text-white/60 transition-colors group-hover:text-honey-300" aria-hidden="true" strokeWidth={1.6} />
            Sign out
          </button>
        </div>
      </nav>

      <div className="relative border-t border-white/[0.08] p-4">
        <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.05] px-3 py-3">
          <Avatar
            src={customer?.avatar_url}
            alt={avatarAlt}
            initials={initials}
            onView={customer?.avatar_url ? () => openViewer([{ id: customer?.id ?? 'profile-avatar', image_url: customer.avatar_url!, title: fullName, caption: customer?.email ?? undefined }], 0) : undefined}
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-white">{fullName}</p>
            <p className="truncate text-xs tracking-wide text-cream/60">{customer?.email ?? 'Signed in'}</p>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-cream text-espresso">
      <a
        href="#dashboard-main"
        className="sr-only z-[100] rounded-md bg-white px-4 py-2 text-espresso focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:outline focus:outline-2 focus:outline-terracotta"
      >
        Skip to content
      </a>

      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[18.5rem] border-r border-white/[0.06] lg:block">
        {sidebar}
      </aside>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            className="fixed inset-0 z-50 lg:hidden"
            initial={reduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reduceMotion ? { opacity: 1 } : { opacity: 0 }}
            aria-hidden={!mobileOpen}
          >
            <button
              type="button"
              className="absolute inset-0 bg-espresso-950/50 backdrop-blur-xl"
              aria-label="Close navigation menu"
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              className="absolute left-0 top-0 h-full w-[min(20rem,86vw)] border-r border-white/[0.08] shadow-[0_24px_80px_rgba(0,0,0,0.35)]"
              initial={reduceMotion ? false : { x: '-100%' }}
              animate={{ x: 0 }}
              exit={reduceMotion ? { x: '-100%' } : { x: '-100%' }}
              transition={{ type: 'tween', duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              id="mobile-dashboard-nav"
              aria-label="Mobile dashboard navigation"
            >
              <button
                onClick={() => setMobileOpen(false)}
                className="absolute right-3 top-5 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full text-white/80 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-honey-300"
                aria-label="Close menu"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
              {sidebar}
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex min-h-screen min-w-0 flex-col lg:pl-[18.5rem]">
        <header className="sticky top-0 z-30 border-b border-line/80 bg-cream/95 backdrop-blur-md">
          <div className="mx-auto flex min-h-[4.75rem] w-full max-w-[96rem] items-center gap-4 px-4 py-3 sm:px-6 lg:px-10">
            <button
              onClick={() => setMobileOpen(true)}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line bg-white text-espresso transition-colors hover:border-terracotta/40 hover:bg-blush-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta lg:hidden"
              aria-label="Open navigation menu"
              aria-expanded={mobileOpen}
              aria-controls="mobile-dashboard-nav"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>

            <div className="min-w-0 flex-1">
              <div className="flex min-w-0 items-center gap-3">
                {/* <span className="hidden h-px w-6 bg-champagne-400/70 sm:block" aria-hidden="true" /> */}
                <div className="min-w-0">
                  <p className="hidden text-xs font-medium uppercase tracking-[0.26em] text-muted sm:block">
                    Welcome back, {firstName}
                  </p>
                  {/* <div className="flex min-w-0 items-baseline gap-3">
                    <h1 className="truncate font-display text-[1.75rem] font-semibold leading-none tracking-tight text-charcoal sm:text-[2rem]">
                      {meta.title}
                    </h1>
                    <p className="hidden truncate text-sm text-muted lg:block">{meta.description}</p>
                  </div> */}
                </div>
              </div>
            </div>

            <div className="ml-auto flex items-center gap-2 sm:gap-3">
              <Link
                to="/dashboard/notifications"
                className="relative inline-flex h-11 w-11 items-center justify-center rounded-full border border-line bg-white text-espresso transition-all duration-200 hover:border-terracotta/40 hover:bg-blush-100 hover:text-terracotta focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta"
                aria-label={unread > 0 ? `Notifications, ${unread} unread` : 'Notifications'}
              >
                <Bell className="h-[18px] w-[18px]" aria-hidden="true" strokeWidth={1.6} />
                {unread > 0 && (
                  <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-terracotta px-1 text-[10px] font-bold leading-none text-white ring-2 ring-cream">
                    {unread > 9 ? '9+' : unread}
                  </span>
                )}
              </Link>

              <Link
                to="/dashboard/services"
                className="group inline-flex h-11 items-center gap-2.5 rounded-full bg-terracotta px-4 text-xs font-semibold uppercase tracking-[0.16em] text-white transition-all duration-200 hover:bg-terracotta-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta sm:px-5"
                aria-label="Book a photoshoot"
              >
                <Camera className="h-4 w-4 shrink-0 text-white transition-transform duration-200 group-hover:scale-105" aria-hidden="true" strokeWidth={1.6} />
                <span className="hidden sm:inline">Book a shoot</span>
                <span className="sm:hidden">Book</span>
              </Link>

              <div className="relative" ref={userMenuRef}>
                <button
                  type="button"
                  onClick={() => setUserMenuOpen((v) => !v)}
                  className="inline-flex h-11 items-center gap-2 rounded-full border border-line bg-white px-1.5 pr-2.5 text-sm text-espresso transition-all duration-200 hover:border-terracotta/40 hover:bg-blush-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta sm:px-2 sm:pr-3"
                  aria-haspopup="menu"
                  aria-expanded={userMenuOpen}
                  aria-label="Open account menu"
                >
                  <Avatar src={customer?.avatar_url} alt={avatarAlt} initials={initials} size="sm" className="ring-espresso/10" />
                  <span className="hidden max-w-[8rem] truncate text-sm font-medium text-charcoal-800 md:block">
                    {customer?.first_name ?? 'Account'}
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 text-muted transition-transform duration-200 ${userMenuOpen ? 'rotate-180' : ''}`}
                    aria-hidden="true"
                  />
                </button>

                <AnimatePresence>
                  {userMenuOpen && (
                    <motion.div
                      initial={reduceMotion ? false : { opacity: 0, y: 8, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 6, scale: 0.98 }}
                      transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                      className="absolute right-0 top-[calc(100%+0.75rem)] w-72 rounded-2xl border border-line bg-white p-2 shadow-[0_18px_50px_rgba(43,29,22,0.12)] backdrop-blur-sm"
                      role="menu"
                      aria-label="Account menu"
                    >
                      <div className="border-b border-line/80 px-3 py-3.5">
                        <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted">Signed in</p>
                        <p className="mt-1.5 truncate text-sm font-semibold text-espresso">{fullName}</p>
                        <p className="truncate text-xs text-muted">{customer?.email}</p>
                      </div>
                      <div className="py-1.5">
                        <Link
                          to="/dashboard/profile"
                          role="menuitem"
                          onClick={() => setUserMenuOpen(false)}
                          className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-espresso transition-colors hover:bg-blush-100 hover:text-terracotta focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta"
                        >
                          <UserRound className="h-4 w-4 text-muted" aria-hidden="true" />
                          Profile
                        </Link>
                        {customer?.avatar_url && (
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setUserMenuOpen(false);
                              openViewer([{ id: customer?.id ?? 'profile-avatar', image_url: customer.avatar_url!, title: fullName, caption: customer?.email ?? undefined }], 0);
                            }}
                            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-espresso transition-colors hover:bg-blush-100 hover:text-terracotta focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta"
                          >
                            <Images className="h-4 w-4 text-muted" aria-hidden="true" />
                            View profile photo
                          </button>
                        )}
                        <Link
                          to="/dashboard/notifications"
                          role="menuitem"
                          onClick={() => setUserMenuOpen(false)}
                          className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-espresso transition-colors hover:bg-blush-100 hover:text-terracotta focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta"
                        >
                          <Bell className="h-4 w-4 text-muted" aria-hidden="true" />
                          Notifications
                          {unread > 0 && (
                            <span className="ml-auto rounded-full bg-blush px-2 py-0.5 text-xs font-semibold tracking-wide text-terracotta-700">
                              {unread} new
                            </span>
                          )}
                        </Link>
                      </div>
                      <div className="border-t border-line/80 pt-1.5">
                        <button
                          type="button"
                          role="menuitem"
                          onClick={handleSignOut}
                          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-espresso transition-colors hover:bg-blush-100 hover:text-terracotta focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta"
                        >
                          <LogOut className="h-4 w-4 text-muted" aria-hidden="true" />
                          Sign out
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </header>

        <main id="dashboard-main" className="flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-10 lg:py-10">
          <div className="mx-auto w-full max-w-[96rem]">
            <motion.div
              key={pathname}
              initial={reduceMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            >
              <Outlet />
            </motion.div>
          </div>
        </main>
      </div>
      <Lightbox {...viewerProps} />
    </div>
  );
}










