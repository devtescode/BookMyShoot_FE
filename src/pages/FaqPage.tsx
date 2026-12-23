import { useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Plus } from 'lucide-react';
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
  const prefersReducedMotion = useReducedMotion();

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
    <div className="overflow-x-hidden bg-ivory">
      <PageHero
        eyebrow="FAQ"
        title={
          <>
            Questions, <span className="italic font-light text-champagne-300">answered</span>
          </>
        }
        description="Everything you need to know before booking your shoot — the practicalities, handled with care."
        align="center"
      />

      <section className="bg-ivory py-20 sm:py-24 lg:py-28">
        <div className="container-app">
          <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-[minmax(0,0.34fr)_minmax(0,0.66fr)] lg:gap-16 xl:gap-24">
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.7, ease: [0.22, 1, 0.36, 1] }}
              className="min-w-0"
            >
              <p className="eyebrow eyebrow-dark">The essentials</p>
              <h2 className="display-md mt-5 text-charcoal">
                Clarity, before <span className="italic font-light">the moment.</span>
              </h2>
              <p className="mt-6 max-w-sm text-sm leading-relaxed text-muted sm:text-[15px]">
                A few thoughtful answers to the questions we hear most often. If something is on your mind, the studio is always happy to help.
              </p>
              <div className="mt-10 hidden h-px w-16 bg-champagne-400/70 lg:block" aria-hidden="true" />
            </motion.div>

            <div className="min-w-0 border-t border-line">
              {faqs.map((f, i) => {
                const isOpen = open === i;
                const number = String(i + 1).padStart(2, '0');
                return (
                  <motion.div
                    key={i}
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.1 }}
                    transition={{ duration: prefersReducedMotion ? 0 : 0.6, delay: prefersReducedMotion ? 0 : i * 0.03, ease: [0.22, 1, 0.36, 1] }}
                    className="border-b border-line"
                  >
                    <button
                      onClick={() => setOpen(isOpen ? null : i)}
                      className="group flex w-full items-start gap-4 py-6 text-left sm:gap-6 sm:py-7"
                      aria-expanded={isOpen}
                      aria-controls={`faq-panel-${i}`}
                      id={`faq-trigger-${i}`}
                    >
                      <span className="mt-1 w-7 shrink-0 font-sans text-[11px] font-medium tracking-[0.18em] text-champagne-600">
                        {number}
                      </span>
                      <span className="min-w-0 flex-1 font-display text-[1.35rem] leading-snug text-charcoal transition-colors duration-300 group-hover:text-charcoal-700 sm:text-2xl">
                        {f.q}
                      </span>
                      <span
                        aria-hidden="true"
                        className={`mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-all duration-300 ${
                          isOpen
                            ? 'border-champagne-400/60 bg-champagne-400/10 text-champagne-600'
                            : 'border-line bg-transparent text-muted group-hover:border-champagne-400/40 group-hover:text-champagne-600'
                        }`}
                      >
                        <Plus
                          className={`h-4 w-4 transition-transform duration-300 ${isOpen ? 'rotate-45' : 'rotate-0'}`}
                        />
                      </span>
                    </button>
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          id={`faq-panel-${i}`}
                          role="region"
                          aria-labelledby={`faq-trigger-${i}`}
                          initial={prefersReducedMotion ? { opacity: 1 } : { height: 0, opacity: 0 }}
                          animate={prefersReducedMotion ? { opacity: 1 } : { height: 'auto', opacity: 1 }}
                          exit={prefersReducedMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
                          transition={{ duration: prefersReducedMotion ? 0 : 0.32, ease: [0.22, 1, 0.36, 1] }}
                          className="overflow-hidden"
                        >
                          <div className="pb-7 pl-11 pr-4 sm:pl-[3.25rem] sm:pr-16">
                            <p className="max-w-2xl text-sm leading-relaxed text-muted sm:text-[15px] sm:leading-relaxed">
                              {f.a}
                            </p>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-line bg-ivory-50 py-20 sm:py-24">
        <div className="container-app">
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="mx-auto flex max-w-4xl flex-col items-center gap-8 border border-line bg-white/70 px-8 py-12 text-center shadow-[0_18px_50px_rgba(16,16,16,0.04)] sm:px-12 sm:py-14"
          >
            <span aria-hidden="true" className="h-px w-10 bg-champagne-400/70" />
            <p className="eyebrow eyebrow-dark">A personal answer</p>
            <h2 className="display-md max-w-2xl text-charcoal">
              Still have <span className="italic font-light">a question?</span>
            </h2>
            <p className="max-w-md text-sm leading-relaxed text-muted sm:text-[15px]">
              Every enquiry is read personally. Expect a thoughtful reply, usually within a day.
            </p>
            <div className="pt-2">
              <ButtonLink to="/contact" size="lg">Contact the studio</ButtonLink>
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  );
}
