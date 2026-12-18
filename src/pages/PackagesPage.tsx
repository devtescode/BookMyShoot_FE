import { motion, useReducedMotion } from 'framer-motion';
import { Camera, Star, ArrowRight, ImagePlus } from 'lucide-react';
import { usePackages } from '@/lib/publicQueries';
import { PackageCard } from '@/components/PackageCard';
import { PageHero } from '@/components/layout/PageHero';
import { EmptyState, PackageGridSkeleton } from '@/components/ui/Feedback';
import { ButtonLink } from '@/components/ui/Button';

export function PackagesPage() {
  const { data: packages, isLoading } = usePackages();
  const reduce = useReducedMotion();
  const items = (packages ?? []).filter((p) => p.available !== false);

  return (
    <main>
      <PageHero
        eyebrow="Services & Pricing"
        title={<>Beautiful sessions, <span className="italic text-champagne-300">thoughtfully priced</span>.</>}
        description="Choose a package that fits your moment. From intimate portraits to joyful celebrations, every session includes a calm experience and beautifully edited images."
      >
        <div className="mt-9 flex flex-wrap gap-3 text-[11px] uppercase tracking-wide2 text-ivory-200/75">
          <span className="inline-flex items-center gap-2 rounded-full border border-ivory-100/20 bg-ivory-100/5 px-4 py-2.5 backdrop-blur"><Star className="h-3.5 w-3.5 text-champagne-300" />Hand-edited photos</span>
          <span className="inline-flex items-center gap-2 rounded-full border border-ivory-100/20 bg-ivory-100/5 px-4 py-2.5 backdrop-blur"><Camera className="h-3.5 w-3.5 text-champagne-300" />Manchester studio & location</span>
        </div>
      </PageHero>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
        {isLoading ? (
          <PackageGridSkeleton count={6} />
        ) : items.length === 0 ? (
          <EmptyState icon={<Camera className="h-6 w-6" />} title="No packages available yet" description="New sessions and pricing will appear here soon." />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {items.map((pkg, index) => (
              <motion.div key={pkg.id} initial={reduce ? false : { opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-30px' }} transition={{ duration: 0.35, delay: Math.min(index * 0.04, 0.2) }}>
                <PackageCard pkg={pkg} />
              </motion.div>
            ))}
          </div>
        )}

        <div className="mt-12 overflow-hidden rounded-[28px] border border-champagne-200/70 bg-gradient-to-br from-champagne-50/70 via-white to-ivory-100 shadow-card">
          <div className="grid gap-6 p-6 sm:p-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
            <div className="flex items-start gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-charcoal text-champagne-300">
                <ImagePlus className="h-5 w-5" />
              </span>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-champagne-700">Special / custom shoot</p>
                <h2 className="mt-2 font-display text-2xl font-semibold text-charcoal sm:text-3xl">Need something different?</h2>
                <p className="mt-2 max-w-2xl text-sm leading-7 text-muted">
                  If you have a specific shoot idea, send us your details and a reference image. The studio will review it and reply with a custom price.
                </p>
              </div>
            </div>
            <div className="flex lg:justify-end">
              <ButtonLink to="/dashboard/special-request" className="w-full sm:w-auto">
                Request a custom shoot <ArrowRight className="h-4 w-4" />
              </ButtonLink>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
