import { motion } from 'framer-motion';
import { Award, HeartHandshake, GalleryHorizontalEnd } from 'lucide-react';
import { ButtonLink } from '@/components/ui/Button';
import { PageHero } from '@/components/layout/PageHero';

const values = [
  {
    icon: HeartHandshake,
    title: 'Unhurried craft',
    text: 'Every booking gets the time it deserves. No back-to-back shoots, no rushing your moment.',
  },
  {
    icon: Award,
    title: 'Natural direction',
    text: 'You will be guided through every pose and expression — naturally, so the camera disappears.',
  },
  {
    icon: GalleryHorizontalEnd,
    title: 'Gallery-first delivery',
    text: 'Your photographs arrive in a private online gallery: download, share and print with one click.',
  },
];

export function AboutPage() {
  return (
    <div>
      <PageHero
        eyebrow="About"
        title="The eye behind BookMyShoot"
        description="One photographer, one standard — a personal approach to every booking."
      />

      <section className="py-20">
        <div className="container-app grid items-center gap-14 lg:grid-cols-2">
          <motion.div
            initial={{ opacity: 0, x: -24 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <img
              src="https://images.pexels.com/photos/17465436/pexels-photo-17465436.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
              alt="The photographer behind BookMyShoot"
              className="aspect-[4/5] w-full rounded-3xl object-cover shadow-luxury"
            />
          </motion.div>
          <motion.div
            initial={{ opacity: 0, x: 24 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <p className="eyebrow">The Story</p>
            <h2 className="mt-4 font-display text-3xl font-semibold text-charcoal sm:text-4xl">
              One photographer. Every frame, considered.
            </h2>
            <div className="mt-6 space-y-4 text-sm leading-relaxed text-charcoal-700">
              <p>
                BookMyShoot is a one-owner photography studio based in Manchester. There is no
                marketplace here, no roster of strangers — every booking is taken, shot and
                edited by the same pair of eyes that curated this gallery.
              </p>
              <p>
                That single point of contact is deliberate. It means the person who answers your
                first message is the person holding the camera on the day, and the person
                hand-editing every frame afterwards.
              </p>
              <p>
                From weddings at Manchester Town Hall to portrait sessions in the Northern
                Quarter, the approach never changes: arrive early, stay calm, and photograph
                the moments you didn't know were happening.
              </p>
            </div>
            <div className="mt-8 grid grid-cols-3 gap-6 border-t border-line pt-8 text-center sm:text-left">
              {[
                ['12+', 'Years shooting'],
                ['500+', 'Shoots delivered'],
                ['5.0', 'Average rating'],
              ].map(([value, label]) => (
                <div key={label}>
                  <p className="font-display text-3xl font-semibold text-champagne-600">{value}</p>
                  <p className="mt-1 text-xs uppercase tracking-wide2 text-muted">{label}</p>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      <section className="bg-white py-20">
        <div className="container-app">
          <div className="mb-12 text-center">
            <p className="eyebrow">Values</p>
            <h2 className="mt-3 font-display text-3xl font-semibold text-charcoal sm:text-4xl">
              How every shoot is approached
            </h2>
            <div className="section-line mt-6" />
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {values.map((v, i) => (
              <motion.div
                key={v.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08, duration: 0.4 }}
                className="rounded-2xl border border-line bg-ivory-100 p-8 text-center shadow-card"
              >
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-champagne-100 text-champagne-600">
                  <v.icon className="h-5 w-5" />
                </span>
                <h3 className="mt-5 font-display text-lg font-semibold text-charcoal">{v.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{v.text}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-charcoal py-20">
        <div className="container-app text-center">
          <p className="eyebrow !text-champagne-300">Ready when you are</p>
          <h2 className="mt-4 font-display text-3xl font-semibold text-ivory-100 sm:text-4xl">
            Let's make something beautiful
          </h2>
          <div className="mt-8">
            <ButtonLink to="/packages" variant="secondary" size="lg">
              Browse Packages
            </ButtonLink>
          </div>
        </div>
      </section>
    </div>
  );
}
