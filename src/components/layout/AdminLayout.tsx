import { useState } from 'react';
import { Link, Outlet, useNavigate, useMatchRoute } from '@tanstack/react-router';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Aperture,
  LayoutDashboard,
  CalendarDays,
  Users,
  Images,
  Package as PackageIcon,
  CreditCard,
  BarChart3,
  Bell,
  Settings,
  LogOut,
  Star,
  Menu,
  X,
  Search,
  ChevronRight,
  BookDown,
} from 'lucide-react';
import { useAdminAuthStore } from '@/stores/adminAuthStore';
import { adminSignOut } from '@/lib/adminAuthService';
import { useAdminMessageUnreadSummary, useAdminInboxUnreadCount } from '@/lib/dashboardQueries';
import { useAdminRealtime } from '@/lib/realtime';

const navGroups = [
  {
    label: 'Workspace',
    items: [
      { label: 'Overview', to: '/admin/dashboard', icon: LayoutDashboard },
      { label: 'Analytics', to: '/admin/dashboard/analytics', icon: BarChart3 },
    ],
  },
  {
    label: 'Operations',
    items: [
      { label: 'Bookings', to: '/admin/dashboard/bookings', icon: CalendarDays },
      { label: 'Special Requests', to: '/admin/dashboard/special-requests', icon: BookDown },
      { label: 'Customers', to: '/admin/dashboard/customers', icon: Users },
      { label: 'Payments', to: '/admin/dashboard/payments', icon: CreditCard },
    ],
  },
  {
    label: 'Content',
    items: [
      { label: 'Gallery', to: '/admin/dashboard/gallery', icon: Images },
      { label: 'Packages', to: '/admin/dashboard/packages', icon: PackageIcon },
      { label: 'Reviews', to: '/admin/dashboard/reviews', icon: Star },
    ],
  },
  {
    label: 'System',
    items: [
      { label: 'Notifications', to: '/admin/dashboard/notifications', icon: Bell },
      { label: 'Settings', to: '/admin/dashboard/settings', icon: Settings },
    ],
  },
] as const;

type NavItem = (typeof navGroups)[number]['items'][number];

export function AdminLayout() {
  const admin = useAdminAuthStore((s) => s.admin);
  const logout = useAdminAuthStore((s) => s.logout);
  const navigate = useNavigate();
  const matchRoute = useMatchRoute();
  const reduceMotion = useReducedMotion();
  const [mobileOpen, setMobileOpen] = useState(false);
  useAdminRealtime();
  const { data: unreadMessages } = useAdminMessageUnreadSummary();
  const { data: inboxUnreadCount } = useAdminInboxUnreadCount();
  const unreadInbox = inboxUnreadCount ?? 0;
  const unreadSpecialRequests = unreadMessages?.total ?? 0;

  const handleSignOut = async () => {
    await adminSignOut();
    logout();
    navigate({ to: '/admin/signin' });
  };

  const initials = admin
    ? `${admin.first_name[0] ?? ''}${admin.last_name[0] ?? ''}`.toUpperCase()
    : 'A';

  const adminName = admin ? `${admin.first_name} ${admin.last_name}`.trim() : 'Administrator';
  const allItems = [
    ...navGroups[0].items,
    ...navGroups[1].items,
    ...navGroups[2].items,
    ...navGroups[3].items,
  ];
  const current = allItems.find((i) => matchRoute({ to: i.to }));

  const badgeFor = (item: NavItem): number => {
    if (item.to === '/admin/dashboard/notifications') return unreadInbox;
    if (item.to === '/admin/dashboard/special-requests') return unreadSpecialRequests;
    return 0;
  };

  const sidebar = (
    <div className="flex h-full flex-col border-r border-white/[0.06] bg-[#141414] text-ivory-200">
      <div className="flex h-[68px] items-center border-b border-white/[0.07] px-5">
        <Link to="/" className="flex min-w-0 items-center gap-3" aria-label="BookMyShoot home">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-champagne-400/15 text-champagne-300 ring-1 ring-champagne-400/25">
            <Aperture className="h-[18px] w-[18px]" />
          </span>
          <div className="min-w-0">
            <p className="truncate font-sans text-[13px] font-semibold tracking-[0.01em] text-ivory-100">
              BookMyShoot
            </p>
            <p className="text-xs font-medium uppercase tracking-[0.22em] text-ivory-200/45">
              Admin Console
            </p>
          </div>
        </Link>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 scrollbar-thin" aria-label="Admin navigation">
        <div className="space-y-5">
          {navGroups.map((group) => (
            <div key={group.label}>
              <p className="px-3 pb-2 text-xs font-semibold uppercase tracking-[0.18em] text-ivory-200/35">
                {group.label}
              </p>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const active = Boolean(matchRoute({ to: item.to }));
                  const badge = badgeFor(item);
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={() => setMobileOpen(false)}
                      className={`group relative flex items-center gap-3 rounded-lg px-3 py-2 text-[13px] font-medium transition-colors duration-150 ${
                        active
                          ? 'bg-white/[0.07] text-ivory-100'
                          : 'text-ivory-200/62 hover:bg-white/[0.04] hover:text-ivory-100'
                      }`}
                    >
                      <span
                        className={`absolute left-0 top-1/2 h-4 w-[2px] -translate-y-1/2 rounded-full transition-opacity ${
                          active ? 'bg-champagne-400 opacity-100' : 'bg-champagne-400 opacity-0'
                        }`}
                        aria-hidden="true"
                      />
                      <item.icon
                        className={`h-4 w-4 shrink-0 transition-colors ${
                          active ? 'text-champagne-300' : 'text-ivory-200/45 group-hover:text-ivory-200/75'
                        }`}
                      />
                      <span className="min-w-0 flex-1 truncate">{item.label}</span>
                      {badge > 0 && (
                        <span
                          className={`ml-auto inline-flex min-w-[18px] items-center justify-center rounded-full px-1.5 py-0.5 text-xs font-semibold leading-none ${
                            active
                              ? 'bg-champagne-400/20 text-champagne-300'
                              : 'bg-white/[0.08] text-ivory-200/75'
                          }`}
                        >
                          {badge > 99 ? '99+' : badge}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </nav>

      <div className="border-t border-white/[0.07] p-3">
        <div className="mb-2 flex items-center gap-3 rounded-lg px-3 py-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-champagne-400/15 text-xs font-semibold text-champagne-300 ring-1 ring-champagne-400/20">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-medium text-ivory-100">{adminName}</p>
            <p className="truncate text-xs text-ivory-200/45">{admin?.email ?? 'Signed in'}</p>
          </div>
        </div>
        <button
          onClick={handleSignOut}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-[13px] font-medium text-ivory-200/62 transition-colors hover:bg-white/[0.04] hover:text-ivory-100"
        >
          <LogOut className="h-4 w-4 text-ivory-200/45" />
          Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-ivory-50 font-sans text-charcoal">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[260px] lg:block">{sidebar}</aside>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            className="fixed inset-0 z-50 lg:hidden"
            initial={reduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reduceMotion ? { opacity: 1 } : { opacity: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.2 }}
          >
            <button
              type="button"
              className="absolute inset-0 bg-charcoal-950/55"
              onClick={() => setMobileOpen(false)}
              aria-label="Close menu overlay"
            />
            <motion.aside
              className="absolute left-0 top-0 h-full w-[292px] max-w-[calc(100vw-24px)] shadow-2xl"
              initial={reduceMotion ? false : { x: '-100%' }}
              animate={{ x: 0 }}
              exit={reduceMotion ? { x: 0 } : { x: '-100%' }}
              transition={reduceMotion ? { duration: 0 } : { type: 'tween', duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            >
              <button
                onClick={() => setMobileOpen(false)}
                className="absolute right-3 top-4 z-10 inline-flex h-9 w-9 items-center justify-center rounded-md text-ivory-200/70 transition-colors hover:bg-white/[0.06] hover:text-ivory-100"
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </button>
              {sidebar}
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex min-w-0 flex-1 flex-col lg:pl-[260px]">
        <header className="sticky top-0 z-20 border-b border-[#E6E0D6] bg-ivory-50/95 backdrop-blur supports-[backdrop-filter]:bg-ivory-50/90">
          <div className="flex h-[68px] items-center gap-3 px-4 sm:px-6 lg:px-8">
            <button
              onClick={() => setMobileOpen(true)}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-line bg-white text-charcoal transition-colors hover:bg-ivory-100 lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="min-w-0 flex-1">
              <div className="hidden items-center gap-2 text-[13px] text-muted sm:flex">
                <span className="text-muted/80">Admin</span>
                {current && (
                  <>
                    <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted/60" />
                    <span className="truncate font-medium text-charcoal">{current.label}</span>
                  </>
                )}
              </div>
              <div className="flex items-center gap-2 sm:hidden">
                <span className="truncate text-sm font-semibold text-charcoal">
                  {current?.label ?? 'Admin'}
                </span>
              </div>
            </div>

            <div className="relative hidden w-full max-w-[320px] md:block">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted/70" />
              <input
                type="search"
                placeholder="Search bookings, customers..."
                aria-label="Search bookings and customers"
                className="h-10 w-full rounded-lg border border-line bg-white py-2 pl-10 pr-3 text-[13px] text-charcoal placeholder:text-muted/60 transition-colors focus:border-champagne-500/50 focus:outline-none focus:ring-2 focus:ring-champagne-400/15"
              />
            </div>

            <Link
              to="/admin/dashboard/notifications"
              className="relative inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-line bg-white text-muted transition-colors hover:bg-ivory-100 hover:text-charcoal"
              aria-label={unreadInbox > 0 ? `Notifications, ${unreadInbox} unread` : 'Notifications'}
            >
              <Bell className="h-[18px] w-[18px]" />
              {unreadInbox > 0 && (
                <span className="absolute right-2 top-2 flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full rounded-full bg-champagne-400 opacity-70" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-champagne-500" />
                </span>
              )}
            </Link>

            <div className="hidden h-8 w-px bg-line sm:block" aria-hidden="true" />

            <div className="flex min-w-0 items-center gap-3">
              <div className="hidden min-w-0 text-right md:block">
                <p className="truncate text-[13px] font-medium leading-tight text-charcoal">{adminName}</p>
                <p className="text-xs leading-tight text-muted">Administrator</p>
              </div>
              <div
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-charcoal text-xs font-semibold tracking-wide text-champagne-200 ring-1 ring-charcoal/10"
                aria-label={`Signed in as ${adminName}`}
                title={adminName}
              >
                {initials}
              </div>
            </div>
          </div>
        </header>

        <main className="min-w-0 flex-1 overflow-x-hidden">
          <div className="mx-auto w-full max-w-[1680px] px-4 py-6 sm:px-6 sm:py-7 lg:px-8">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
