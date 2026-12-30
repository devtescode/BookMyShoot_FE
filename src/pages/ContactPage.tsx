import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Mail, Phone, MapPin, Instagram, Facebook, Twitter, CheckCircle2, Send, ArrowUpRight } from 'lucide-react';
import { useBusinessSettings } from '@/lib/publicQueries';
import { Input, Textarea, Button } from '@/components/ui/Button';

interface FormState {
  name: string;
  email: string;
  subject: string;
  message: string;
}

const emptyForm: FormState = { name: '', email: '', subject: '', message: '' };

const contactImage =
  'https://images.pexels.com/photos/3379943/pexels-photo-3379943.jpeg?auto=compress&cs=tinysrgb&h=1200&w=900';

export function ContactPage() {
  const reduce = useReducedMotion();
  const { data: settings } = useBusinessSettings();
  const [form, setForm] = useState<FormState>(emptyForm);
  const [errors, setErrors] = useState<Partial<FormState>>({});
  const [sent, setSent] = useState(false);

  const set =
    (key: keyof FormState) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setForm((f) => ({ ...f, [key]: e.target.value }));
      setErrors((errs) => ({ ...errs, [key]: undefined }));
    };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const next: Partial<FormState> = {};
    if (!form.name.trim()) next.name = 'Please tell us your name';
    if (!form.email.trim() || !/^\S+@\S+\.\S+$/.test(form.email)) next.email = 'Enter a valid email';
    if (!form.subject.trim()) next.subject = 'Add a subject';
    if (!form.message.trim()) next.message = 'Write a short message';
    setErrors(next);
    if (Object.keys(next).length === 0) setSent(true);
  };

  const details = [
    { icon: Mail, label: 'Email', value: settings?.business_email ?? 'hello@bookmyshoot.co.uk' },
    { icon: Phone, label: 'Phone', value: settings?.contact_phone ?? '+44 161 000 0000' },
    { icon: MapPin, label: 'Studio', value: settings?.business_location ?? 'Manchester, United Kingdom' },
  ];

  const reveal = (delay = 0, y = 24) => ({
    initial: reduce ? { opacity: 1 } : { opacity: 0, y },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.8, delay, ease: [0.22, 1, 0.36, 1] as const },
  });

  const fieldClass = 'bg-white text-espresso focus:!border-terracotta focus:!ring-terracotta/20';

  return (
    <div className="overflow-x-hidden bg-cream text-espresso">
      {/* Hero */}
      <section className="relative isolate overflow-hidden bg-espresso">
        <div className="absolute inset-0">
          <img
            src={contactImage}
            alt="Atmospheric photography studio setting"
            className="h-full w-full object-cover object-center opacity-45"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-espresso via-espresso/80 to-espresso/40" />
          <div className="absolute inset-0 bg-gradient-to-t from-espresso/70 via-transparent to-espresso/30" />
        </div>
        <div className="film-grain pointer-events-none absolute inset-0" />

        <div className="container-app relative z-10 pb-16 pt-36 sm:pb-20 sm:pt-44">
          <div className="max-w-3xl">
            <motion.p {...reveal(0, 16)} className="eyebrow">
              Contact
            </motion.p>
            <motion.h1
              {...reveal(0.08, 28)}
              className="mt-6 font-display text-[clamp(3rem,7.5vw,6.5rem)] font-light leading-[0.9] tracking-[-0.03em] text-ivory"
            >
              Let&apos;s start
              <span className="block italic text-honey-300">the conversation.</span>
            </motion.h1>
            <motion.p
              {...reveal(0.18, 20)}
              className="mt-8 max-w-xl text-base leading-relaxed text-cream/85 sm:text-lg"
            >
              Questions about a package, a date, or something custom? Messages are answered
              personally — usually within one working day.
            </motion.p>
          </div>
        </div>
      </section>

      {/* Split editorial layout */}
      <section className="bg-cream py-16 sm:py-24">
        <div className="container-app">
          <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left: atmospheric photo + details */}
            <motion.div
              initial={reduce ? { opacity: 1 } : { opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.1 }}
              transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-5 lg:pr-12 xl:pr-16"
            >
              <div className="relative overflow-hidden rounded-2xl bg-espresso shadow-card">
                <img
                  src={contactImage}
                  alt="A calm, atmospheric studio moment"
                  className="aspect-[4/5] w-full object-cover transition-transform duration-700 ease-out hover:scale-[1.02]"
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-espresso/80 via-espresso/15 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-6 sm:p-8">
                  <p className="font-sans text-xs uppercase tracking-wide4 text-honey-300">The studio</p>
                  <p className="mt-3 max-w-xs font-display text-2xl font-light leading-snug text-cream sm:text-3xl">
                    Every story deserves
                    <span className="italic"> to be seen.</span>
                  </p>
                </div>
              </div>

              <div className="mt-10 border-t border-line">
                {details.map((d) => (
                  <div
                    key={d.label}
                    className="grid grid-cols-[auto_1fr] items-start gap-x-5 gap-y-1 border-b border-line py-6"
                  >
                    <span className="mt-0.5 flex h-10 w-10 items-center justify-center rounded-full border border-blush-300 bg-blush-100 text-terracotta">
                      <d.icon className="h-4 w-4" strokeWidth={1.5} />
                    </span>
                    <div className="min-w-0">
                      <p className="font-sans text-xs uppercase tracking-wide4 text-muted">{d.label}</p>
                      <p className="mt-2 text-[15px] leading-relaxed text-espresso break-words">{d.value}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-8 flex flex-wrap items-end justify-between gap-6">
                <div>
                  <p className="font-sans text-xs uppercase tracking-wide4 text-muted">Follow along</p>
                  <div className="mt-4 flex gap-3">
                    {settings?.instagram_url && (
                      <a
                        href={settings.instagram_url}
                        target="_blank"
                        rel="noreferrer"
                        aria-label="Instagram"
                        className="group flex h-11 w-11 items-center justify-center rounded-full border border-line bg-white text-espresso transition-all duration-300 hover:border-terracotta hover:bg-blush-100 hover:text-terracotta"
                      >
                        <Instagram className="h-4 w-4" strokeWidth={1.5} />
                      </a>
                    )}
                    {settings?.facebook_url && (
                      <a
                        href={settings.facebook_url}
                        target="_blank"
                        rel="noreferrer"
                        aria-label="Facebook"
                        className="group flex h-11 w-11 items-center justify-center rounded-full border border-line bg-white text-espresso transition-all duration-300 hover:border-terracotta hover:bg-blush-100 hover:text-terracotta"
                      >
                        <Facebook className="h-4 w-4" strokeWidth={1.5} />
                      </a>
                    )}
                    {settings?.twitter_url && (
                      <a
                        href={settings.twitter_url}
                        target="_blank"
                        rel="noreferrer"
                        aria-label="X"
                        className="group flex h-11 w-11 items-center justify-center rounded-full border border-line bg-white text-espresso transition-all duration-300 hover:border-terracotta hover:bg-blush-100 hover:text-terracotta"
                      >
                        <Twitter className="h-4 w-4" strokeWidth={1.5} />
                      </a>
                    )}
                  </div>
                </div>
                <p className="max-w-[14rem] text-xs leading-relaxed text-muted">
                  Personal replies, thoughtfully handled.
                  <span className="block text-terracotta">Within one working day.</span>
                </p>
              </div>
            </motion.div>

            {/* Right: form */}
            <motion.div
              initial={reduce ? { opacity: 1 } : { opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.1 }}
              transition={{ duration: 0.8, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-7"
            >
              {sent ? (
                <div className="flex min-h-[28rem] flex-col items-start justify-center rounded-3xl border border-line bg-white px-8 py-14 shadow-card sm:px-12">
                  <span className="flex h-14 w-14 items-center justify-center rounded-full border border-blush-300 bg-blush text-terracotta">
                    <CheckCircle2 className="h-6 w-6" strokeWidth={1.5} />
                  </span>
                  <p className="mt-8 font-sans text-xs uppercase tracking-wide4 text-terracotta">Message received</p>
                  <h2 className="mt-4 font-display text-4xl font-light leading-tight text-espresso sm:text-5xl">
                    Thank you, {form.name.split(' ')[0]}.
                  </h2>
                  <p className="mt-5 max-w-md text-[15px] leading-[1.85] text-muted">
                    Your message has been received and you&apos;ll hear back within one working day.
                  </p>
                  <div className="mt-10 h-px w-16 bg-terracotta/60" aria-hidden="true" />
                  <button
                    onClick={() => {
                      setForm(emptyForm);
                      setSent(false);
                    }}
                    className="mt-8 inline-flex items-center gap-2 font-sans text-xs uppercase tracking-wide3 text-espresso transition-colors duration-300 hover:text-terracotta"
                  >
                    Send another message
                    <ArrowUpRight className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <div className="rounded-3xl border border-line bg-white px-6 py-10 shadow-card sm:px-10 sm:py-12 lg:px-12">
                  <div className="max-w-2xl">
                    <p className="font-sans text-xs uppercase tracking-wide4 text-terracotta">Send a message</p>
                    <h2 className="mt-4 font-display text-3xl font-light leading-tight text-espresso sm:text-4xl">
                      Tell me about your
                      <span className="italic text-terracotta"> occasion.</span>
                    </h2>
                    <p className="mt-4 max-w-lg text-sm leading-relaxed text-muted">
                      Share a few details and I&apos;ll come back to you personally with availability and next steps.
                    </p>
                  </div>

                  <form onSubmit={submit} className="mt-10 space-y-8">
                    <div className="grid gap-8 sm:grid-cols-2">
                      <div>
                        <label htmlFor="contact-name" className="mb-2 block font-sans text-xs uppercase tracking-wide4 text-espresso">
                          Your name
                        </label>
                        <Input
                          id="contact-name"
                          name="name"
                          value={form.name}
                          onChange={set('name')}
                          error={errors.name}
                          placeholder="Jane Smith"
                          autoComplete="name"
                          className={fieldClass}
                          containerClassName="!space-y-0"
                        />
                      </div>
                      <div>
                        <label htmlFor="contact-email" className="mb-2 block font-sans text-xs uppercase tracking-wide4 text-espresso">
                          Email address
                        </label>
                        <Input
                          id="contact-email"
                          name="email"
                          type="email"
                          value={form.email}
                          onChange={set('email')}
                          error={errors.email}
                          placeholder="jane@example.com"
                          autoComplete="email"
                          className={fieldClass}
                          containerClassName="!space-y-0"
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="contact-subject" className="mb-2 block font-sans text-xs uppercase tracking-wide4 text-espresso">
                        Subject
                      </label>
                      <Input
                        id="contact-subject"
                        name="subject"
                        value={form.subject}
                        onChange={set('subject')}
                        error={errors.subject}
                        placeholder="Wedding enquiry for June..."
                        className={fieldClass}
                        containerClassName="!space-y-0"
                      />
                    </div>

                    <div>
                      <label htmlFor="contact-message" className="mb-2 block font-sans text-xs uppercase tracking-wide4 text-espresso">
                        Message
                      </label>
                      <Textarea
                        id="contact-message"
                        name="message"
                        rows={6}
                        value={form.message}
                        onChange={set('message')}
                        error={errors.message}
                        placeholder="Tell me about your occasion, preferred dates and any questions..."
                        className={`${fieldClass} !min-h-[160px] resize-y`}
                        containerClassName="!space-y-0"
                      />
                    </div>

                    <div className="flex flex-col gap-5 border-t border-line pt-8 sm:flex-row sm:items-center sm:justify-between">
                      <p className="max-w-xs text-xs leading-relaxed text-muted">
                        By sending, you agree to be contacted back about your enquiry. No mailing lists, no noise.
                      </p>
                      <Button type="submit" size="lg" className="sm:min-w-[180px]">
                        <Send className="h-4 w-4" />
                        Send message
                      </Button>
                    </div>
                  </form>
                </div>
              )}
            </motion.div>
          </div>
        </div>
      </section>
    </div>
  );
}
