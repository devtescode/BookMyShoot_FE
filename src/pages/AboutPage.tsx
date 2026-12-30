import { motion, useReducedMotion } from 'framer-motion';
import { ArrowDown } from 'lucide-react';
import { ButtonLink } from '@/components/ui/Button';
import { useGallery } from '@/lib/publicQueries';

const values = [
  {
    index: '01',
    title: 'Unhurried craft',
    text: 'Every booking gets the time it deserves. No back-to-back shoots, no rushing your moment. The pace is deliberate so the work can be honest.',
  },
  {
    index: '02',
    title: 'Natural direction',
    text: 'You will be guided through every pose and expression — naturally, so the camera disappears and what remains is unmistakably you.',
  },
  {
    index: '03',
    title: 'Gallery-first delivery',
    text: 'Your photographs arrive in a private online gallery: considered, hand-edited, and ready to download, share and print with one click.',
  },
];

const stats = [
  { value: '12+', label: 'Years shooting' },
  { value: '500+', label: 'Shoots delivered' },
  { value: '5.0', label: 'Average rating' },
];

export function AboutPage() {
  const reduce = useReducedMotion();
  const { data: gallery } = useGallery();
  const galleryImages = gallery ?? [];

  const heroImage =
    galleryImages[0]?.image_url ??
    'https://images.pexels.com/photos/17465436/pexels-photo-17465436.jpeg?auto=compress&cs=tinysrgb&h=1400&w=1800';
  const portraitImage =
    galleryImages[1]?.image_url ??
    'https://images.pexels.com/photos/17465436/pexels-photo-17465436.jpeg?auto=compress&cs=tinysrgb&h=900&w=700';
  const detailImage =
    galleryImages[2]?.image_url ??
    galleryImages[3]?.image_url ??
    'https://images.pexels.com/photos/3014856/pexels-photo-3014856.jpeg?auto=compress&cs=tinysrgb&h=1200&w=900';

  const reveal = (delay = 0, y = 24) => ({
    initial: reduce ? { opacity: 1 } : { opacity: 0, y },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, amount: 0.15 },
    transition: { duration: 0.8, delay, ease: [0.22, 1, 0.36, 1] as const },
  });

  return (
    <div className="overflow-x-hidden bg-cream text-espresso">
      {/* Hero */}
      <section className="relative isolate flex min-h-[88svh] items-end overflow-hidden bg-espresso">
        <div className="absolute inset-0">
          <motion.img
            initial={reduce ? undefined : { scale: 1.04 }}
            animate={reduce ? undefined : { scale: 1 }}
            transition={{ duration: 1.8, ease: [0.22, 1, 0.36, 1] }}
            src={heroImage}
            alt="Cinematic studio photography by BookMyShoot"
            className="h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-espresso/85 via-espresso/55 to-espresso/20" />
          <div className="absolute inset-0 bg-gradient-to-t from-espresso via-espresso/30 to-transparent" />
        </div>
        <div className="film-grain pointer-events-none absolute inset-0" />

        <div className="container-app relative z-10 pb-14 pt-36 sm:pb-20 sm:pt-44">
          <div className="max-w-4xl">
            <motion.p
              initial={reduce ? { opacity: 1 } : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              className="eyebrow"
            >
              About the studio
            </motion.p>
            <motion.h1
              initial={reduce ? { opacity: 1 } : { opacity: 0, y: 28 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
              className="mt-6 font-display text-[clamp(3rem,8vw,7rem)] font-light leading-[0.9] tracking-[-0.03em] text-ivory"
            >
              The art of
              <span className="block italic text-honey-300">being seen.</span>
            </motion.h1>
            <motion.p
              initial={reduce ? { opacity: 1 } : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
              className="mt-8 max-w-xl text-base leading-relaxed text-cream/85 sm:text-lg"
            >
              One photographer, one standard — a personal approach to every booking, from the
              first message to the final frame.
            </motion.p>
          </div>

          <motion.div
            initial={reduce ? { opacity: 1 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.4 }}
            className="mt-14 flex items-center gap-4 border-t border-hairline pt-6"
          >
            <span className="font-sans text-xs uppercase tracking-wide4 text-cream/75">Manchester, UK</span>
            <span className="h-px w-10 bg-honey-300/70" aria-hidden="true" />
            <span className="font-sans text-xs uppercase tracking-wide4 text-cream/75">Est. 2012</span>
            <span className="ml-auto hidden items-center gap-2 font-sans text-xs uppercase tracking-wide4 text-cream/75 sm:flex">
              Scroll
              <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </motion.div>
        </div>
      </section>

      {/* Story / editorial composition */}
      <section className="bg-cream py-20 sm:py-28">
        <div className="container-app">
          <div className="grid gap-12 lg:grid-cols-12 lg:gap-10">
            <motion.div {...reveal(0)} className="lg:col-span-5">
              <p className="eyebrow-dark">The story</p>
              <h2 className="mt-5 font-display text-4xl font-light leading-[0.95] tracking-[-0.02em] text-espresso sm:text-5xl lg:text-6xl">
                One photographer.
                <span className="block italic text-terracotta">Every frame, considered.</span>
              </h2>
              <div className="mt-8 space-y-5 text-[15px] leading-[1.85] text-espresso/80">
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
                  Quarter, the approach never changes: arrive early, stay calm, and photograph the
                  moments you didn&apos;t know were happening.
                </p>
              </div>

              <div className="mt-10 grid grid-cols-3 gap-6 border-t border-line pt-8">
                {stats.map((stat) => (
                  <div key={stat.label} className="min-w-0">
                    <p className="font-display text-3xl font-light text-terracotta sm:text-4xl">{stat.value}</p>
                    <p className="mt-2 text-xs uppercase tracking-wide3 text-muted">{stat.label}</p>
                  </div>
                ))}
              </div>
            </motion.div>

            <div className="lg:col-span-7">
              <div className="grid grid-cols-12 gap-4 sm:gap-5">
                <motion.figure {...reveal(0.1)} className="col-span-7 sm:col-span-7">
                  <div className="overflow-hidden rounded-2xl bg-blush-100 shadow-card">
                    <img
                      src={portraitImage}
                      alt="Portrait photography with natural direction"
                      className="aspect-[4/5] w-full object-cover transition-transform duration-700 ease-out hover:scale-[1.03]"
                      loading="lazy"
                    />
                  </div>
                  <figcaption className="mt-3 flex items-center gap-3 text-xs uppercase tracking-wide3 text-muted">
                    <span className="h-px w-6 bg-terracotta" aria-hidden="true" />
                    Portrait / Manchester
                  </figcaption>
                </motion.figure>

                <motion.figure {...reveal(0.2)} className="col-span-5 sm:col-span-5 sm:mt-16">
                  <div className="overflow-hidden rounded-2xl bg-blush-100 shadow-card">
                    <img
                      src={detailImage}
                      alt="Editorial detail from a BookMyShoot session"
                      className="aspect-[3/4] w-full object-cover transition-transform duration-700 ease-out hover:scale-[1.03]"
                      loading="lazy"
                    />
                  </div>
                  <figcaption className="mt-3 flex items-center gap-3 text-xs uppercase tracking-wide3 text-muted">
                    <span className="h-px w-6 bg-terracotta" aria-hidden="true" />
                    The detail
                  </figcaption>
                </motion.figure>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Manifesto / values */}
      <section className="bg-white py-20 sm:py-28">
        <div className="container-app">
          <div className="grid gap-14 lg:grid-cols-12 lg:gap-10">
            <motion.div {...reveal(0)} className="lg:col-span-4">
              <p className="eyebrow-dark">The manifesto</p>
              <h2 className="mt-5 font-display text-4xl font-light leading-[1] tracking-[-0.02em] text-espresso sm:text-5xl">
                How every shoot
                <span className="block italic text-terracotta">is approached.</span>
              </h2>
              <p className="mt-6 max-w-sm text-[15px] leading-[1.85] text-muted">
                Beautiful photographs are not an accident. They are the result of trust, patience,
                and a standard that never bends for convenience.
              </p>
              <div className="mt-10 hidden lg:block">
                <div className="relative overflow-hidden rounded-2xl bg-espresso shadow-card">
                  <img
                    src={heroImage}
                    alt="A quiet moment captured by BookMyShoot"
                    className="aspect-[4/5] w-full object-cover opacity-90 transition-transform duration-700 ease-out hover:scale-[1.03]"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-espresso/60 to-transparent" />
                  <p className="absolute bottom-5 left-5 font-display text-xl italic text-cream">
                    &ldquo;Calm behind the lens.&rdquo;
                  </p>
                </div>
              </div>
            </motion.div>

            <div className="lg:col-span-8 lg:pt-6">
              <div className="divide-y divide-line border-y border-line">
                {values.map((v, i) => (
                  <motion.article
                    key={v.title}
                    initial={reduce ? { opacity: 1 } : { opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.7, delay: i * 0.08, ease: [0.22, 1, 0.36, 1] }}
                    className="grid gap-4 py-8 sm:grid-cols-12 sm:gap-6 sm:py-10"
                  >
                    <div className="sm:col-span-2">
                      <span className="font-display text-2xl font-light text-terracotta">{v.index}</span>
                    </div>
                    <div className="sm:col-span-4">
                      <h3 className="font-display text-2xl font-medium leading-tight text-espresso sm:text-[1.75rem]">
                        {v.title}
                      </h3>
                    </div>
                    <div className="sm:col-span-6">
                      <p className="max-w-md text-[15px] leading-[1.85] text-muted">{v.text}</p>
                    </div>
                  </motion.article>
                ))}
              </div>

              <motion.div
                {...reveal(0.15)}
                className="mt-10 flex items-start gap-5 border-l-2 border-terracotta/50 pl-6"
              >
                <p className="max-w-xl font-display text-2xl font-light leading-snug text-espresso sm:text-3xl">
                  The person who answers your message is the person holding the camera
                  <span className="italic text-terracotta"> — and the one who edits every frame.</span>
                </p>
              </motion.div>
            </div>
          </div>
        </div>
      </section>

      {/* Closing CTA */}
      <section className="relative overflow-hidden bg-espresso py-24 sm:py-32">
        <div className="absolute inset-0">
          <img
            src={detailImage}
            alt=""
            aria-hidden="true"
            className="h-full w-full object-cover opacity-20"
            loading="lazy"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-espresso via-espresso/85 to-espresso/75" />
        </div>
        <div className="film-grain pointer-events-none absolute inset-0" />
        <div className="container-app relative z-10">
          <motion.div
            initial={reduce ? { opacity: 1 } : { opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
            className="mx-auto max-w-3xl text-center"
          >
            <p className="eyebrow">Ready when you are</p>
            <h2 className="mt-6 font-display text-4xl font-light leading-[0.95] tracking-[-0.02em] text-cream sm:text-5xl lg:text-6xl">
              Let&apos;s make something
              <span className="block italic text-honey-300">beautiful.</span>
            </h2>
            <p className="mx-auto mt-6 max-w-lg text-base leading-relaxed text-cream/75">
              Thoughtful packages, a calm experience, and photographs you&apos;ll keep coming back to.
            </p>
            <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
              <ButtonLink to="/packages" variant="primary" size="lg">
                Browse Packages
              </ButtonLink>
              <ButtonLink to="/contact" variant="outline-light" size="lg">
                Get in touch
              </ButtonLink>
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  );
}
