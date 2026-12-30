import type { ReactNode } from 'react';
import { Link } from '@tanstack/react-router';
import { Camera, ImagePlus, Images, CalendarDays } from 'lucide-react';
import { useCustomerBookings, useCustomerPayments } from '@/lib/dashboardQueries';
import { useAuthStore } from '@/stores/authStore';
import { formatPrice, formatDate, formatTime } from '@/lib/format';
import { BookingStatusBadge, TransactionStatusBadge } from '@/components/ui/StatusBadge';
import { DashboardStatsSkeleton } from '@/components/ui/Feedback';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Lightbox, useImageViewer } from '@/components/Lightbox';

const ACTIVE = ['confirmed', 'pending', 'awaiting_payment'];
const card = 'rounded-xl border border-line bg-white shadow-card';
const focusRing =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta';

const shortcuts = [
  { label: 'My bookings', to: '/dashboard/bookings', icon: CalendarDays },
  { label: 'Custom request', to: '/dashboard/special-request', icon: ImagePlus },
  { label: 'Gallery', to: '/dashboard/gallery', icon: Images },
] as const;

// Local calendar date (toISOString() is UTC and can be a day off).
function localToday() {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function List({ title, to, empty, children }: {
  title: string;
  to: '/dashboard/bookings' | '/dashboard/payments';
  empty: string;
  children: ReactNode[];
}) {
  return (
    <section className={`${card} min-w-0 px-4 py-3`}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold text-charcoal">{title}</h2>
        <Link to={to} aria-label={`View all ${title.toLowerCase()}`} className={`text-sm text-terracotta hover:underline ${focusRing}`}>
          View all
        </Link>
      </div>
      {children.length ? <ul className="mt-2 divide-y divide-line">{children}</ul> : <p className="py-4 text-sm text-muted">{empty}</p>}
    </section>
  );
}

export function DashboardHome() {
  const customer = useAuthStore((s) => s.customer);
  const { data: bookings, isLoading, isError, refetch } = useCustomerBookings(customer?.id);
  const { data: payments } = useCustomerPayments(customer?.id);
  const { viewerProps, openViewer } = useImageViewer();

  const today = localToday();
  const all = bookings ?? [];
  const upcoming = all
    .filter((b) => ACTIVE.includes(b.booking_status) && b.booking_date >= today)
    .sort((a, b) => a.booking_date.localeCompare(b.booking_date));
  const next = upcoming[0];
  const unpaid = upcoming.filter((b) => b.booking_status === 'awaiting_payment').length;
  const totalPaid = (payments ?? [])
    .filter((p) => p.payment_status === 'successful')
    .reduce((sum, p) => sum + p.amount_pence, 0);
  const newest = <T extends { created_at: string }>(items: T[]) =>
    [...items].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 4);

  const stats = [
    ['Upcoming', upcoming.length],
    ['Completed', all.filter((b) => b.booking_status === 'completed').length],
    ['All bookings', all.length],
    ['Total paid', payments ? formatPrice(totalPaid) : '…'],
  ];

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-charcoal">Hello, {customer?.first_name?.trim() || 'there'}</h1>
          <p className="text-sm text-muted">Here’s what’s happening with your shoots.</p>
        </div>
        <ButtonLink to="/packages" size="sm">
          <Camera className="h-4 w-4" aria-hidden="true" /> Book a shoot
        </ButtonLink>
      </header>

      {isError ? (
        <div role="alert" className={`${card} flex flex-wrap items-center justify-between gap-3 p-4`}>
          <p className="text-sm text-charcoal">We couldn’t load your bookings.</p>
          <Button size="sm" onClick={() => refetch()}>Try again</Button>
        </div>
      ) : isLoading ? (
        <DashboardStatsSkeleton />
      ) : (
        <>
          {unpaid > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blush-300 bg-blush px-4 py-3">
              <p className="text-sm font-medium text-espresso">
                {unpaid} {unpaid === 1 ? 'booking is' : 'bookings are'} waiting for payment.
              </p>
              <ButtonLink to="/dashboard/bookings" size="sm">Pay now</ButtonLink>
            </div>
          )}

          <section aria-labelledby="next-heading" className={`${card} p-4`}>
            <h2 id="next-heading" className="mb-3 text-sm font-semibold text-charcoal">Your next shoot</h2>
            {next ? (
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-ivory-200">
                  {next.packages?.cover_image_url ? (
                    <button
                      type="button"
                      onClick={() =>
                        openViewer(
                          [
                            {
                              id: next.id,
                              image_url: next.packages!.cover_image_url!,
                              title: next.packages?.name ?? 'Your next shoot',
                              caption: `${formatDate(next.booking_date)} at ${formatTime(next.start_time)}`,
                            },
                          ],
                          0,
                        )
                      }
                      className="block h-full w-full cursor-zoom-in focus-visible:outline focus-visible:outline-2 focus-visible:outline-terracotta"
                      aria-label="View next shoot photo full size"
                    >
                      <img src={next.packages.cover_image_url} alt="" className="h-full w-full object-cover" />
                    </button>
                  ) : (
                    <Camera className="h-6 w-6 text-terracotta" aria-hidden="true" />
                  )}
                </div>
                <div className="min-w-0 flex-1 basis-48">
                  <p className="flex flex-wrap items-center gap-2 text-base font-semibold text-charcoal">
                    {next.packages?.name ?? 'Photoshoot'}
                    <BookingStatusBadge status={next.booking_status} />
                  </p>
                  <p className="mt-1 text-sm text-charcoal">{formatDate(next.booking_date)} at {formatTime(next.start_time)}</p>
                  <p className="break-words text-sm text-muted">{next.location}</p>
                </div>
                <ButtonLink to="/dashboard/bookings" size="sm" variant="secondary">View booking</ButtonLink>
              </div>
            ) : (
              <p className="text-sm text-muted">You have no upcoming shoot. Use “Book a shoot” to pick a date.</p>
            )}
          </section>

          <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {stats.map(([label, value]) => (
              <div key={label} className={`${card} px-4 py-3`}>
                <dt className="text-xs text-muted">{label}</dt>
                <dd className="mt-0.5 text-lg font-semibold tabular-nums text-charcoal">{value}</dd>
              </div>
            ))}
          </dl>

          <div className="grid gap-4 lg:grid-cols-2">
            <List title="Recent bookings" to="/dashboard/bookings" empty="No bookings yet.">
              {newest(all).map((b) => (
                <li key={b.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-charcoal">{b.packages?.name ?? 'Photoshoot'}</p>
                    <p className="text-xs text-muted">{formatDate(b.booking_date)}</p>
                  </div>
                  <BookingStatusBadge status={b.booking_status} />
                </li>
              ))}
            </List>
            <List title="Recent payments" to="/dashboard/payments" empty="No payments yet.">
              {newest(payments ?? []).map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-charcoal">{formatPrice(p.amount_pence, p.currency)}</p>
                    <p className="text-xs text-muted">{formatDate(p.created_at.slice(0, 10))}</p>
                  </div>
                  <TransactionStatusBadge status={p.payment_status} />
                </li>
              ))}
            </List>
          </div>
        </>
      )}
      <Lightbox {...viewerProps} />
    </div>
  );
}