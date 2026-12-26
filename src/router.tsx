import {
  createRouter,
  createRoute,
  createRootRoute,
} from '@tanstack/react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { RequireAuth, RequireAdminAuth } from '@/components/layout/RequireAuth';
import { PageTransition } from '@/components/PageTransition';

import { HomePage } from '@/pages/HomePage';
import { ExplorePage } from '@/pages/ExplorePage';
import { GalleryPage } from '@/pages/GalleryPage';
import { PackagesPage } from '@/pages/PackagesPage';
import { PackageDetailPage } from '@/pages/PackageDetailPage';
import { SpecialRequestPage } from '@/pages/SpecialRequestPage';
import { MySpecialRequestsPage } from '@/pages/dashboard/MySpecialRequestsPage';
import { AboutPage } from '@/pages/AboutPage';
import { ContactPage } from '@/pages/ContactPage';
import { FaqPage } from '@/pages/FaqPage';
import { PoliciesPage } from '@/pages/PoliciesPage';
import { SignInPage } from '@/pages/auth/SignInPage';
import { SignUpPage } from '@/pages/auth/SignUpPage';
import { ForgotPasswordPage } from '@/pages/auth/ForgotPasswordPage';
import { ResetPasswordPage } from '@/pages/auth/ResetPasswordPage';
import { BookingPage } from '@/pages/booking/BookingPage';
import { DashboardHome } from '@/pages/dashboard/DashboardHome';
import { BookingsPage } from '@/pages/dashboard/BookingsPage';
import { PaymentsPage } from '@/pages/dashboard/PaymentsPage';
import { ReceiptsPage } from '@/pages/dashboard/ReceiptsPage';
import { FavouritesPage } from '@/pages/dashboard/FavouritesPage';
import { NotificationsPage } from '@/pages/dashboard/NotificationsPage';
import { ReviewsPage } from '@/pages/dashboard/ReviewsPage';
import { ProfilePage } from '@/pages/dashboard/ProfilePage';
import { SecurityPage } from '@/pages/dashboard/SecurityPage';
import { DashboardGalleryPage } from '@/pages/dashboard/GalleryPage';
import { DashboardServicesPage } from '@/pages/dashboard/ServicesPage';
import { AdminOverviewPage } from '@/pages/admin/AdminOverviewPage';
import { AdminBookingsPage } from '@/pages/admin/AdminBookingsPage';
import { AdminCustomersPage } from '@/pages/admin/AdminCustomersPage';
import { AdminGalleryPage } from '@/pages/admin/AdminGalleryPage';
import { AdminPackagesPage } from '@/pages/admin/AdminPackagesPage';
import { AdminPaymentsPage } from '@/pages/admin/AdminPaymentsPage';
import { AdminReviewsPage } from '@/pages/admin/AdminReviewsPage';
import { AdminAnalyticsPage } from '@/pages/admin/AdminAnalyticsPage';
import { AdminNotificationsPage } from '@/pages/admin/AdminNotificationsPage';
import { AdminSettingsPage } from '@/pages/admin/AdminSettingsPage';
import { AdminSpecialRequestsPage } from '@/pages/admin/AdminSpecialRequestsPage';
import { AdminSignInPage } from '@/pages/admin/auth/AdminSignInPage';
import { AdminSignUpPage } from '@/pages/admin/auth/AdminSignUpPage';
import { NotFoundPage } from '@/pages/NotFoundPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 60_000, retry: 1, refetchOnWindowFocus: false },
  },
});

const rootRoute = createRootRoute({
  component: PageTransition,
  notFoundComponent: NotFoundPage,
});

const publicRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: 'public',
  component: PublicLayout,
});

const homeRoute = createRoute({ getParentRoute: () => publicRoute, path: '/', component: HomePage });
const exploreRoute = createRoute({ getParentRoute: () => publicRoute, path: '/explore', component: ExplorePage });
const galleryRoute = createRoute({ getParentRoute: () => publicRoute, path: '/gallery', component: GalleryPage });
const packagesRoute = createRoute({ getParentRoute: () => publicRoute, path: '/packages', component: PackagesPage });
const packageDetailRoute = createRoute({
  getParentRoute: () => publicRoute,
  path: '/packages/$slug',
  component: PackageDetailPage,
});
const specialRequestRoute = createRoute({ getParentRoute: () => dashboardRoute, path: '/special-request', component: SpecialRequestPage });
const mySpecialRequestsRoute = createRoute({ getParentRoute: () => dashboardRoute, path: '/special-requests', component: MySpecialRequestsPage });
const aboutRoute = createRoute({ getParentRoute: () => publicRoute, path: '/about', component: AboutPage });
const contactRoute = createRoute({ getParentRoute: () => publicRoute, path: '/contact', component: ContactPage });
const faqRoute = createRoute({ getParentRoute: () => publicRoute, path: '/faq', component: FaqPage });
const policiesRoute = createRoute({ getParentRoute: () => publicRoute, path: '/policies', component: PoliciesPage });

const signInRoute = createRoute({ getParentRoute: () => rootRoute, path: '/signin', component: SignInPage });
const signUpRoute = createRoute({ getParentRoute: () => rootRoute, path: '/signup', component: SignUpPage });
const forgotPasswordRoute = createRoute({ getParentRoute: () => rootRoute, path: '/forgot-password', component: ForgotPasswordPage });
const resetPasswordRoute = createRoute({ getParentRoute: () => rootRoute, path: '/reset-password', component: ResetPasswordPage });

const adminSignInRoute = createRoute({ getParentRoute: () => rootRoute, path: '/admin/signin', component: AdminSignInPage });
const adminRegisterRoute = createRoute({ getParentRoute: () => rootRoute, path: '/admin/register', component: AdminSignUpPage });

const bookingRoute = createRoute({ getParentRoute: () => rootRoute, path: '/book/$slug', component: BookingPage });

const dashboardRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/dashboard',
  component: () => (
    <RequireAuth>
      <DashboardLayout />
    </RequireAuth>
  ),
});
const dashboardIndex = createRoute({ getParentRoute: () => dashboardRoute, path: '/', component: DashboardHome });
const dashboardBookings = createRoute({ getParentRoute: () => dashboardRoute, path: '/bookings', component: BookingsPage });
const dashboardPayments = createRoute({ getParentRoute: () => dashboardRoute, path: '/payments', component: PaymentsPage });
const dashboardReceipts = createRoute({ getParentRoute: () => dashboardRoute, path: '/receipts', component: ReceiptsPage });
const dashboardFavourites = createRoute({ getParentRoute: () => dashboardRoute, path: '/favourites', component: FavouritesPage });
const dashboardNotifications = createRoute({ getParentRoute: () => dashboardRoute, path: '/notifications', component: NotificationsPage });
const dashboardReviews = createRoute({ getParentRoute: () => dashboardRoute, path: '/reviews', component: ReviewsPage });
const dashboardProfile = createRoute({ getParentRoute: () => dashboardRoute, path: '/profile', component: ProfilePage });
const dashboardSecurity = createRoute({ getParentRoute: () => dashboardRoute, path: '/security', component: SecurityPage });
const dashboardGallery = createRoute({ getParentRoute: () => dashboardRoute, path: '/gallery', component: DashboardGalleryPage });
const dashboardServices = createRoute({ getParentRoute: () => dashboardRoute, path: '/services', component: DashboardServicesPage });
const dashboardServiceDetail = createRoute({ getParentRoute: () => dashboardRoute, path: '/services/$slug', component: PackageDetailPage });

const adminRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/admin/dashboard',
  component: () => (
    <RequireAdminAuth>
      <AdminLayout />
    </RequireAdminAuth>
  ),
});
const adminIndex = createRoute({ getParentRoute: () => adminRoute, path: '/', component: AdminOverviewPage });
const adminBookings = createRoute({ getParentRoute: () => adminRoute, path: '/bookings', component: AdminBookingsPage });
const adminSpecialRequests = createRoute({ getParentRoute: () => adminRoute, path: 'special-requests', component: AdminSpecialRequestsPage });
const adminCustomers = createRoute({ getParentRoute: () => adminRoute, path: '/customers', component: AdminCustomersPage });
const adminGallery = createRoute({ getParentRoute: () => adminRoute, path: '/gallery', component: AdminGalleryPage });
const adminPackages = createRoute({ getParentRoute: () => adminRoute, path: '/packages', component: AdminPackagesPage });
const adminPayments = createRoute({ getParentRoute: () => adminRoute, path: '/payments', component: AdminPaymentsPage });
const adminReviews = createRoute({ getParentRoute: () => adminRoute, path: '/reviews', component: AdminReviewsPage });
const adminAnalytics = createRoute({ getParentRoute: () => adminRoute, path: '/analytics', component: AdminAnalyticsPage });
const adminNotifications = createRoute({ getParentRoute: () => adminRoute, path: '/notifications', component: AdminNotificationsPage });
const adminSettings = createRoute({ getParentRoute: () => adminRoute, path: '/settings', component: AdminSettingsPage });

const routeTree = rootRoute.addChildren([
  publicRoute.addChildren([
    homeRoute,
    exploreRoute,
    galleryRoute,
    packagesRoute,
    packageDetailRoute,
    aboutRoute,
    contactRoute,
    faqRoute,
    policiesRoute,
  ]),
  signInRoute,
  signUpRoute,
  forgotPasswordRoute,
  resetPasswordRoute,
  adminSignInRoute,
  adminRegisterRoute,
  bookingRoute,
  dashboardRoute.addChildren([
    dashboardIndex,
    dashboardBookings,
    dashboardPayments,
    dashboardReceipts,
    dashboardFavourites,
    dashboardNotifications,
    dashboardReviews,
    dashboardProfile,
    dashboardSecurity,
    dashboardGallery,
    dashboardServices,
    dashboardServiceDetail,
    specialRequestRoute,
    mySpecialRequestsRoute,
  ]),
  adminRoute.addChildren([
    adminIndex,
    adminBookings,
    adminSpecialRequests,
    adminCustomers,
    adminGallery,
    adminPackages,
    adminPayments,
    adminReviews,
    adminAnalytics,
    adminNotifications,
    adminSettings,
  ]),
]);

export const router = createRouter({ routeTree, defaultPreload: 'intent' });

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}

export function AppProviders({ children }: { children: React.ReactNode }) {
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}

