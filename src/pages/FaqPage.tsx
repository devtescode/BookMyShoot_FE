import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { useBusinessSettings } from '@/lib/publicQueries';
import { ButtonLink } from '@/components/ui/Button';
import { PageHero } from '@/components/layout/PageHero';

const baseFaqs = [
  { q: 'How do I book a photoshoot?', a: 'Browse the packages, choose the one that fits, then pick an available date and time. Complete the short booking form and check out securely — your booking is confirmed the moment payment clears.' },
  { q: 'When do I pay, and is a deposit required?', a: 'Full payment is taken securely at the time of booking through Stripe. There are no separate deposits to chase — your slot is held while you check out and locked in once payment is received.' },
  { q: 'What happens after I book?', a: 'You will receive an instant confirmation with your booking reference, followed by a personal email to talk through locations, mood and any specific shots you want.' },
  { q: 'Can I reschedule my shoot?', a: 'Yes. Rescheduling is free up to 14 days before your session, subject to availability. Just get in touch and a new date will be arranged.' },
];

const deliveryFaqs = [
  { q: 'How are the photographs delivered?', a: 'Through a private online gallery, usually within two weeks of your shoot. Weddings may take up to four weeks given the volume of editing.' },
  { q: 'How many photographs will I receive?', a: 'Each package states the number of fully edited photographs included — from 20 for a portrait session to 400+ for full wedding coverage.' },
  { q: 'Do I receive the raw, unedited files?', a: 'Raw files are not included. Editing is an essential part of the craft, and every delivered image is fully finished.' },
  { q: 'Can I print the photographs?', a: 'Absolutely. You receive full personal print rights, and the gallery offers high-resolution downloads suitable for large prints.' },
];

export function FaqPage() {
  const { data: settings } = useBusinessSettings();
  const [open, setOpen] = useState<number | null>(0);

  const faqs = [
    ...baseFaqs,
    {
      q: 'What is the cancellation policy?',
      a:
        settings?.cancellation_policy ??
        'Free cancellation up to 14 days before your shoot. 50% refund within 7-13 days. Non-refundable within 7 days of the shoot.',
    },
    ...deliveryFaqs,
    { q: 'Do you travel outside Manchester?', a: 'Greater Manchester is included in every package. Further afield — including nationwide UK weddings — is happily quoted; just ask.' },
  ];

  return (
    <div>
      <PageHero
        eyebrow="FAQ"
        title="Questions, answered"
        description="Everything you need to know before booking your shoot."
        align="center"
      />

      <section className="py-16">
        <div className="container-app max-w-3xl">
          <div className="space-y-3">
            {faqs.map((f, i) => (
              <div key={i} className="overflow-hidden rounded-2xl border border-line bg-white shadow-card">
                <button
                  onClick={() => setOpen(open === i ? null : i)}
                  className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left"
                  aria-expanded={open === i}
                >
                  <span className="font-medium text-charcoal">{f.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-champagne-600 transition-transform duration-300 ${open === i ? 'rotate-180' : ''}`}
                  />
                </button>
                <AnimatePresence initial={false}>
                  {open === i && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.25, ease: 'easeOut' }}
                    >
                      <p className="px-6 pb-5 text-sm leading-relaxed text-muted">{f.a}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ))}
          </div>

          <div className="mt-12 rounded-2xl border border-line bg-white p-10 text-center shadow-card">
            <h2 className="font-display text-2xl font-semibold text-charcoal">Still have questions?</h2>
            <p className="mt-2 text-sm text-muted">Get a personal answer, usually within a day.</p>
            <div className="mt-6">
              <ButtonLink to="/contact">Contact the studio</ButtonLink>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
