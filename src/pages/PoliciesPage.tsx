import { useBusinessSettings } from '@/lib/publicQueries';
import { PageHero } from '@/components/layout/PageHero';

const sections = [
  {
    title: 'Booking Policy',
    body: [
      'All bookings are made through this website and confirmed only after full payment is received. During checkout, your chosen time slot is held temporarily to prevent double booking; if payment is not completed, the slot is released automatically.',
      'You will receive a booking reference by email immediately after payment. Please keep it — it identifies your booking in all correspondence.',
      'Working hours are 9:00 to 19:00, seven days a week, unless otherwise agreed in writing. Last-minute bookings are welcome where genuine availability exists.',
    ],
  },
  {
    title: 'Cancellation & Refunds',
    body: [
      'Free cancellation with a full refund is available up to 14 days before your scheduled shoot.',
      'Cancellations made 7 to 13 days before the shoot receive a 50% refund of the package price.',
      'Cancellations within 7 days of the shoot are non-refundable, as the date has been reserved exclusively for you and declined to other clients.',
      'Where the studio must cancel (illness or emergency), you will receive a full refund or, if you prefer, a free reschedule with priority on the next available date.',
    ],
  },
  {
    title: 'Payment Terms',
    body: [
      'All prices are quoted in GBP and include VAT where applicable. Payments are processed securely by Stripe; card details are never seen or stored by BookMyShoot.',
      'Visa and Mastercard are accepted, alongside Apple Pay and Google Pay where supported by your device.',
      'Official receipts are available to download at any time from your customer dashboard.',
    ],
  },
  {
    title: 'Privacy & Data',
    body: [
      'BookMyShoot stores only the information needed to run your booking: your name, contact details, booking history and payment records. Data is stored securely and never sold or shared with third parties for marketing.',
      'You may request a copy of your data or its deletion at any time by emailing the studio, in line with UK GDPR. Financial records may be retained where legally required.',
    ],
  },
  {
    title: 'Image Usage & Copyright',
    body: [
      'You receive full personal usage rights to your delivered photographs: printing, sharing and gifting are all welcome.',
      'The studio retains copyright and may feature selected work in its portfolio, website and social media. If you would prefer your photographs remain private, simply say so — privacy requests are always honoured at no charge.',
    ],
  },
];

export function PoliciesPage() {
  const { data: settings } = useBusinessSettings();
  return (
    <div>
      <PageHero
        eyebrow="Policies"
        title="Booking & privacy policies"
        description="Clear terms, no surprises. Last updated December 2026."
      />

      <section className="py-16">
        <div className="container-app max-w-3xl space-y-6">
          {sections.map((s) => (
            <div key={s.title} className="rounded-2xl border border-line bg-white p-8 shadow-card">
              <h2 className="font-display text-2xl font-semibold text-charcoal">{s.title}</h2>
              <div className="mt-4 space-y-4 text-sm leading-relaxed text-charcoal-700">
                {s.title === 'Cancellation & Refunds' && settings?.cancellation_policy && (
                  <p className="rounded-xl bg-ivory-200/70 p-4 italic text-charcoal-800">
                    Studio policy: {settings.cancellation_policy}
                  </p>
                )}
                {s.body.map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
