import { useState } from 'react';
import { Link, Outlet, useNavigate, useMatchRoute } from '@tanstack/react-router';
import { AnimatePresence, motion } from 'framer-motion';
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
import { useAdminMessageUnreadSummary, useAdminNotifications } from '@/lib/dashboardQueries';

const navItems = [
  { label: 'Overview', to: '/admin/dashboard', icon: LayoutDashboard },
  { label: 'Bookings', to: '/admin/dashboard/bookings', icon: CalendarDays },
  { label: 'Special Requests', to: '/admin/dashboard/special-requests', icon: BookDown },
  { label: 'Customers', to: '/admin/dashboard/customers', icon: Users },
  { label: 'Gallery', to: '/admin/dashboard/gallery', icon: Images },
  { label: 'Packages', to: '/admin/dashboard/packages', icon: PackageIcon },
  { label: 'Payments', to: '/admin/dashboard/payments', icon: CreditCard },
  { label: 'Reviews', to: '/admin/dashboard/reviews', icon: Star },
  { label: 'Analytics', to: '/admin/dashboard/analytics', icon: BarChart3 },
  { label: 'Notifications', to: '/admin/dashboard/notifications', icon: Bell },
  { label: 'Settings', to: '/admin/dashboard/settings', icon: Settings },
] as const;

export function AdminLayout() {
  const admin = useAdminAuthStore((s) => s.admin);
  const logout = useAdminAuthStore((s) => s.logout);
  const navigate = useNavigate();
  const matchRoute = useMatchRoute();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { data: unreadMessages } = useAdminMessageUnreadSummary();
  const { data: adminInbox } = useAdminNotifications();
  const unreadInbox = (adminInbox ?? []).filter((n) => !n.is_read).length;

  const handleSignOut = async () => {
    await adminSignOut();
    logout();
    navigate({ to: '/admin/signin' });
  };

  const initials = admin
    ? `${admin.first_name[0] ?? ''}${admin.last_name[0] ?? ''}`.toUpperCase()
    : 'A';

  const current = navItems.find((i) => matchRoute({ to: i.to }));

  const sidebar = (
    <div className="flex h-full flex-col bg-charcoal text-ivory-200">
      <div className="border-b border-ivory-100/10 px-6 py-5">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-champagne-400 text-charcoal">
            <Aperture className="h-5 w-5" />
          </span>
          <span className="font-display text-lg font-semibold text-ivory-100">BookMyShoot</span>
        </Link>
        <p className="mt-2 pl-11 text-xs uppercase tracking-wide3 text-champagne-300">Admin</p>
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-5 scrollbar-thin">
        {navItems.map((item) => {
          const active = matchRoute({ to: item.to });
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors ${
                active
                  ? 'bg-ivory-100/10 text-champagne-300'
                  : 'text-ivory-200/70 hover:bg-ivory-100/5 hover:text-ivory-100'
              }`}
            >
              <item.icon className={`h-4 w-4 ${active ? 'text-champagne-400' : 'text-ivory-200/50'}`} />
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-ivory-100/10 p-4">
        <button
          onClick={handleSignOut}
          className="flex w-full items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium text-ivory-200/70 transition-colors hover:bg-ivory-100/5 hover:text-ivory-100"
        >
          <LogOut className="h-4 w-4" />
          Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-ivory-100">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 lg:block">{sidebar}</aside>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            className="fixed inset-0 z-50 lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div className="absolute inset-0 bg-charcoal-950/60" onClick={() => setMobileOpen(false)} />
            <motion.aside
              className="absolute left-0 top-0 h-full w-80 max-w-[85vw]"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'tween', duration: 0.25, ease: 'easeOut' }}
            >
              <button
                onClick={() => setMobileOpen(false)}
                className="absolute right-4 top-4 z-10 rounded-full p-2 text-ivory-100 hover:bg-ivory-100/10"
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </button>
              {sidebar}
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex min-w-0 flex-1 flex-col lg:pl-72">
        <header className="sticky top-0 z-20 border-b border-line bg-ivory-100/90 backdrop-blur">
          <div className="flex items-center gap-4 px-5 py-4 lg:px-10">
            <button
              onClick={() => setMobileOpen(true)}
              className="rounded-full p-2 text-charcoal hover:bg-ivory-200 lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden items-center gap-2 text-sm text-muted md:flex">
              <span>Admin</span>
              {current && (
                <>
                  <ChevronRight className="h-3.5 w-3.5" />
                  <span className="font-medium text-charcoal">{current.label}</span>
                </>
              )}
            </div>
            <div className="relative ml-auto hidden w-72 sm:block">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                placeholder="Search bookings, customersâ€¦"
                className="w-full rounded-full border border-line bg-white py-2.5 pl-11 pr-4 text-sm placeholder:text-muted/60 focus:border-champagne-400 focus:outline-none"
              />
            </div>
            <div className="relative flex h-9 w-9 items-center justify-center rounded-full bg-charcoal text-xs font-semibold text-champagne-300">
              {initials}
            </div>
          </div>
        </header>
        <main className="flex-1 px-5 py-8 lg:px-10">
          <Outlet />
        </main>
      </div>
    </div>
  );
}




