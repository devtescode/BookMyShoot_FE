import { useState } from 'react';
import { motion } from 'framer-motion';
import { Mail, Phone, MapPin, Instagram, Facebook, Twitter, CheckCircle2, Send } from 'lucide-react';
import { useBusinessSettings } from '@/lib/publicQueries';
import { Input, Textarea, Button } from '@/components/ui/Button';
import { PageHero } from '@/components/layout/PageHero';

interface FormState {
  name: string;
  email: string;
  subject: string;
  message: string;
}

const emptyForm: FormState = { name: '', email: '', subject: '', message: '' };

export function ContactPage() {
  const { data: settings } = useBusinessSettings();
  const [form, setForm] = useState<FormState>(emptyForm);
  const [errors, setErrors] = useState<Partial<FormState>>({});
  const [sent, setSent] = useState(false);

  const set = (key: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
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

  return (
    <div>
      <PageHero
        eyebrow="Contact"
        title="Say hello"
        description="Questions about a package, a date, or something custom? Messages are answered personally — usually within one working day."
      />

      <section className="py-16">
        <div className="container-app grid gap-12 lg:grid-cols-5">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="space-y-5 lg:col-span-2"
          >
            {details.map((d) => (
              <div key={d.label} className="flex items-start gap-4 rounded-2xl border border-line bg-white p-6 shadow-card">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-champagne-100 text-champagne-600">
                  <d.icon className="h-5 w-5" />
                </span>
                <div>
                  <p className="eyebrow">{d.label}</p>
                  <p className="mt-1 text-sm font-medium text-charcoal">{d.value}</p>
                </div>
              </div>
            ))}
            <div className="rounded-2xl border border-line bg-white p-6 shadow-card">
              <p className="eyebrow mb-4">Follow along</p>
              <div className="flex gap-3">
                {settings?.instagram_url && (
                  <a href={settings.instagram_url} target="_blank" rel="noreferrer" aria-label="Instagram"
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-line text-charcoal-700 transition-colors hover:border-champagne-400 hover:text-champagne-600">
                    <Instagram className="h-4 w-4" />
                  </a>
                )}
                {settings?.facebook_url && (
                  <a href={settings.facebook_url} target="_blank" rel="noreferrer" aria-label="Facebook"
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-line text-charcoal-700 transition-colors hover:border-champagne-400 hover:text-champagne-600">
                    <Facebook className="h-4 w-4" />
                  </a>
                )}
                {settings?.twitter_url && (
                  <a href={settings.twitter_url} target="_blank" rel="noreferrer" aria-label="X"
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-line text-charcoal-700 transition-colors hover:border-champagne-400 hover:text-champagne-600">
                    <Twitter className="h-4 w-4" />
                  </a>
                )}
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="lg:col-span-3"
          >
            {sent ? (
              <div className="flex h-full flex-col items-center justify-center rounded-2xl border border-line bg-white p-12 text-center shadow-card">
                <span className="flex h-14 w-14 items-center justify-center rounded-full bg-success-light text-success">
                  <CheckCircle2 className="h-7 w-7" />
                </span>
                <h2 className="mt-5 font-display text-2xl font-semibold text-charcoal">Message sent</h2>
                <p className="mt-2 max-w-sm text-sm text-muted">
                  Thank you, {form.name.split(' ')[0]}. Your message has been received and you'll
                  hear back within one working day.
                </p>
                <button
                  onClick={() => { setForm(emptyForm); setSent(false); }}
                  className="mt-6 rounded-full border border-line px-6 py-3 text-sm font-medium text-charcoal transition-colors hover:border-champagne-400"
                >
                  Send another message
                </button>
              </div>
            ) : (
              <form onSubmit={submit} className="space-y-5 rounded-2xl border border-line bg-white p-8 shadow-card">
                <div className="grid gap-5 sm:grid-cols-2">
                  <Input label="Your name" value={form.name} onChange={set('name')} error={errors.name} placeholder="Jane Smith" />
                  <Input label="Email address" type="email" value={form.email} onChange={set('email')} error={errors.email} placeholder="jane@example.com" />
                </div>
                <Input label="Subject" value={form.subject} onChange={set('subject')} error={errors.subject} placeholder="Wedding enquiry for June…" />
                <Textarea label="Message" rows={6} value={form.message} onChange={set('message')} error={errors.message} placeholder="Tell me about your occasion, preferred dates and any questions…" />
                <Button type="submit" size="lg">
                  <Send className="h-4 w-4" /> Send message
                </Button>
              </form>
            )}
          </motion.div>
        </div>
      </section>
    </div>
  );
}
