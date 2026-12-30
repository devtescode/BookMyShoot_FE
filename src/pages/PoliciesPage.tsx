import { motion, useReducedMotion } from 'framer-motion';
import { useBusinessSettings } from '@/lib/publicQueries';
import { PageHero } from '@/components/layout/PageHero';
import { ButtonLink } from '@/components/ui/Button';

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
  const prefersReducedMotion = useReducedMotion();

  return (
    <div className="overflow-x-hidden bg-cream text-espresso">
      <PageHero
        eyebrow="Policies"
        title={
          <>
            Clear terms, <span className="italic font-light text-honey-300">no surprises.</span>
          </>
        }
        description="The practical details behind every booking — written plainly, so you can feel at ease. Last updated December 2026."
      />

      <section className="bg-cream py-20 sm:py-24 lg:py-28">
        <div className="container-app">
          <div className="mx-auto max-w-6xl">
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.7, ease: [0.22, 1, 0.36, 1] }}
              className="mb-14 flex flex-col gap-6 border-b border-line pb-10 sm:mb-16 sm:flex-row sm:items-end sm:justify-between"
            >
              <div className="min-w-0">
                <p className="eyebrow-dark">The fine print, made human</p>
                <h2 className="display-md mt-5 max-w-2xl text-espresso">
                  A considered approach <span className="italic font-light">to every detail.</span>
                </h2>
              </div>
              <p className="max-w-sm text-sm leading-relaxed text-muted sm:text-right">
                Questions about any of these terms? The studio is happy to clarify.
              </p>
            </motion.div>

            <div className="space-y-0">
              {sections.map((s, index) => {
                const number = String(index + 1).padStart(2, '0');
                return (
                  <motion.article
                    key={s.title}
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.15 }}
                    transition={{ duration: prefersReducedMotion ? 0 : 0.7, ease: [0.22, 1, 0.36, 1] }}
                    className="grid gap-6 border-b border-line py-10 sm:py-12 lg:grid-cols-[minmax(0,220px)_minmax(0,1fr)] lg:gap-16 lg:py-14"
                  >
                    <div className="min-w-0">
                      <div className="flex items-start gap-4 lg:block">
                        <span className="mt-1 block font-sans text-xs font-medium tracking-[0.2em] text-terracotta">
                          {number}
                        </span>
                        <h2 className="font-display text-3xl font-light leading-tight tracking-tight text-espresso sm:text-[2rem] lg:mt-5">
                          {s.title}
                        </h2>
                      </div>
                    </div>

                    <div className="min-w-0 max-w-2xl">
                      <div className="space-y-5 text-[15px] leading-relaxed text-charcoal-700">
                        {s.title === 'Cancellation & Refunds' && settings?.cancellation_policy && (
                          <p className="rounded-r-2xl border-l-2 border-terracotta bg-blush-100 px-5 py-4 text-[15px] italic leading-relaxed text-espresso">
                            <span className="mr-2 font-sans text-xs font-medium uppercase tracking-[0.18em] not-italic text-terracotta">
                              Studio policy
                            </span>
                            {settings.cancellation_policy}
                          </p>
                        )}
                        {s.body.map((p, i) => (
                          <p key={i}>{p}</p>
                        ))}
                      </div>
                    </div>
                  </motion.article>
                );
              })}
            </div>

            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.7, ease: [0.22, 1, 0.36, 1] }}
              className="mt-14 flex flex-col items-start justify-between gap-6 rounded-3xl border border-line bg-white px-6 py-8 shadow-card sm:mt-16 sm:flex-row sm:items-center sm:px-10 sm:py-9"
            >
              <div>
                <p className="eyebrow-dark">Need clarity?</p>
                <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted sm:text-[15px]">
                  If you have a question about a booking, payment, or how your photographs are handled, we’ll give you a straight answer.
                </p>
              </div>
              <ButtonLink to="/contact" variant="secondary" className="shrink-0">
                Contact the studio
              </ButtonLink>
            </motion.div>
          </div>
        </div>
      </section>
    </div>
  );
}
