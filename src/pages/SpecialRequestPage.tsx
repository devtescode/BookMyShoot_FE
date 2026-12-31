import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { useQueryClient } from '@tanstack/react-query';
import { Baby, Briefcase, Cake, Check, CheckCircle2, Circle, Heart, ImagePlus, PartyPopper, Image, User, Users } from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';
import { api } from '@/lib/api';
import { formatDate } from '@/lib/format';
import { Button, ButtonLink, Input, Textarea } from '@/components/ui/Button';
import { Notice } from '@/components/ui/Feedback';

const OTHER = 'Other (describe below)';
const SHOOT_TYPES = ['Portrait session', 'Couple / engagement', 'Family', 'Birthday / celebration', 'Maternity', 'Brand / content', 'Event coverage', OTHER];
const ICONS = [User, Heart, Users, Cake, Baby, Briefcase, PartyPopper, Image];
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const card = 'rounded-xl border border-line bg-white p-4';
const focusRing = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-champagne-400';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[+]?[\d\s().-]{7,20}$/;

function localToday() {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function isPastDate(value: string) {
  return DATE_RE.test(value) && value < localToday();
}

type FormState = {
  full_name: string;
  email: string;
  phone: string;
  type: string;
  custom: string;
  date: string;
  time: string;
  location: string;
  description: string;
};

type FieldKey = keyof FormState | 'image' | 'type_group';
type FormErrors = Partial<Record<FieldKey, string>>;

const empty: FormState = {
  full_name: '',
  email: '',
  phone: '',
  type: '',
  custom: '',
  date: '',
  time: '',
  location: '',
  description: '',
};

export function SpecialRequestPage() {
  const customer = useAuthStore((s) => s.customer);
  const setCustomer = useAuthStore((s) => s.setCustomer);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [form, setForm] = useState<FormState>(empty);
  const [image, setImage] = useState<File | null>(null);
  const [preview, setPreview] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FormErrors>({});
  const fieldRefs = useRef<Partial<Record<FieldKey, HTMLElement | null>>>({});

  useEffect(() => {
    if (!customer) return;
    setForm((f) => ({
      ...f,
      full_name: f.full_name || `${customer.first_name} ${customer.last_name}`.trim(),
      email: f.email || customer.email || '',
      phone: f.phone || customer.phone || '',
    }));
  }, [customer]);

  useEffect(() => {
    if (!image) return setPreview('');
    const url = URL.createObjectURL(image);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [image]);

  const set = (key: keyof FormState, value: string) => {
    setForm((f) => ({ ...f, [key]: value }));
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
    setError('');
  };

  const pick = (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setFieldErrors((prev) => ({ ...prev, image: 'Please choose an image file.' }));
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setFieldErrors((prev) => ({ ...prev, image: 'Please choose an image under 10MB.' }));
      return;
    }
    setFieldErrors((prev) => { const next = { ...prev }; delete next.image; return next; });
    setError('');
    setImage(file);
  };

  const shootType = form.type === OTHER ? form.custom.trim() : form.type;

  const validate = (): FormErrors => {
    const errs: FormErrors = {};
    if (!form.full_name.trim()) errs.full_name = 'Full name is required.';
    if (!form.email.trim()) errs.email = 'Email address is required.';
    else if (!EMAIL_RE.test(form.email.trim())) errs.email = 'Enter a valid email address.';
    if (!form.phone.trim()) errs.phone = 'Phone number is required.';
    else if (!PHONE_RE.test(form.phone.trim())) errs.phone = 'Enter a valid phone number.';

    if (!form.type) errs.type_group = 'Choose a photoshoot type.';
    else if (form.type === OTHER && !form.custom.trim()) errs.custom = 'Describe the photoshoot type.';
    if (form.description.trim().length < 10) errs.description = 'Describe your shoot in at least 10 characters.';
    if (!form.location.trim()) errs.location = 'Preferred location is required.';
    if (!form.date) errs.date = 'Preferred date is required.';
    else if (!DATE_RE.test(form.date) || Number.isNaN(Date.parse(form.date))) errs.date = 'Enter a valid preferred date.';
    else if (isPastDate(form.date)) errs.date = 'Preferred date cannot be in the past.';
    if (!form.time) errs.time = 'Preferred time is required.';
    else if (!TIME_RE.test(form.time)) errs.time = 'Enter a valid preferred time (HH:MM).';
    if (image && !image.type.startsWith('image/')) errs.image = 'Please choose an image file.';
    if (image && image.size > MAX_IMAGE_BYTES) errs.image = 'Please choose an image under 10MB.';
    return errs;
  };

  const focusFirstError = (errs: FormErrors) => {
    const order: FieldKey[] = ['full_name', 'email', 'phone', 'type_group', 'custom', 'description', 'location', 'date', 'time', 'image'];
    for (const key of order) {
      if (!errs[key]) continue;
      const el = fieldRefs.current[key];
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        window.setTimeout(() => {
          if (typeof (el as HTMLInputElement).focus === 'function') (el as HTMLInputElement).focus();
        }, 150);
      }
      break;
    }
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!customer) return void navigate({ to: '/signin' });
    if (sending) return;
    const errs = validate();
    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) {
      setError('Please fix the highlighted fields before sending your request.');
      focusFirstError(errs);
      return;
    }

    setSending(true);
    setError('');
    try {
      // Keep account contact details in sync so the admin sees accurate info.
      const nextName = form.full_name.trim();
      const [firstName, ...rest] = nextName.split(/\s+/);
      const lastName = rest.join(' ');
      const patch: Record<string, string> = {};
      if (form.phone.trim() !== (customer.phone || '')) patch.phone = form.phone.trim();
      if (firstName !== customer.first_name) patch.first_name = firstName;
      if (lastName !== (customer.last_name || '')) patch.last_name = lastName;
      if (Object.keys(patch).length > 0) {
        await api('/auth/profile', { method: 'PATCH', json: patch });
        setCustomer({ ...customer, ...patch });
      }

      const fd = new FormData();
      fd.append('shoot_type', shootType);
      fd.append('preferred_date', form.date);
      fd.append('preferred_time', form.time);
      fd.append('location', form.location.trim());
      fd.append('description', form.description.trim());
      // Budget intentionally not collected or sent; admin sets the price.
      if (image) fd.append('image', image);
      await api('/special-requests', { method: 'POST', body: fd });
      queryClient.invalidateQueries({ queryKey: ['my-special-requests', customer.id] });
      setSent(true);
    } catch (err) {
      // Do not clear the form on failure.
      setError(err instanceof Error ? err.message : 'Could not send your request. Please try again.');
    } finally {
      setSending(false);
    }
  };

  if (sent) {
    return (
      <div role="status" className={`${card} mx-auto max-w-md space-y-3 text-center`}>
        <CheckCircle2 className="mx-auto h-8 w-8 text-success-dark" aria-hidden="true" />
        <h1 className="text-lg font-semibold text-charcoal">Request sent</h1>
        <p className="text-sm text-muted">The studio will review it and reply with a confirmed price in your dashboard.</p>
        <div className="flex flex-wrap justify-center gap-2">
          <ButtonLink to="/dashboard/special-requests" size="sm">View my requests</ButtonLink>
          <Button size="sm" variant="secondary" onClick={() => { setForm(empty); setImage(null); setFieldErrors({}); setSent(false); }}>Send another</Button>
        </div>
      </div>
    );
  }

  const summaryDate = [form.date && formatDate(form.date), form.time].filter(Boolean).join(', ') || 'Required';
  const checklist: [boolean, string][] = [
    [Boolean(form.full_name.trim() && form.email.trim() && form.phone.trim()), 'Contact details'],
    [Boolean(shootType), 'Shoot type chosen'],
    [form.description.trim().length >= 10, 'Idea described (10+ characters)'],
    [Boolean(form.location.trim()), 'Location'],
    [Boolean(form.date && !fieldErrors.date), 'Preferred date'],
    [Boolean(form.time && !fieldErrors.time), 'Preferred time'],
  ];

  if (!customer) {
    return (
      <div className={`${card} mx-auto max-w-md space-y-3 text-center`}>
        <h1 className="text-lg font-semibold text-charcoal">Sign in to request a custom shoot</h1>
        <p className="text-sm text-muted">We’ll attach your request to your account so you can track reviews and payments.</p>
        <ButtonLink to="/signin" size="sm">Sign in</ButtonLink>
        <p className="text-xs text-muted">Or <Link to="/signup" className={`text-champagne-700 underline ${focusRing}`}>create an account</Link>.</p>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-3">
      <header>
        <h1 className="text-xl font-semibold text-charcoal">Request a custom shoot</h1>
        <p className="text-sm text-muted">
          All fields are required except the reference picture. The admin will review your request and set a price — no budget needed. Or{' '}
          <Link to="/dashboard/services" className={`text-champagne-700 underline ${focusRing}`}>book a ready-made package</Link>.
        </p>
      </header>

      <form onSubmit={submit} noValidate className="grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_17rem]">
        <div className="min-w-0 space-y-3">
          <section aria-labelledby="contact" className={`${card} space-y-3`}>
            <h2 id="contact" className="text-sm font-semibold text-charcoal">Your contact details</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                ref={(el) => { fieldRefs.current.full_name = el; }}
                id="sr-full-name"
                name="full_name"
                label="Full name *"
                value={form.full_name}
                onChange={(e) => set('full_name', e.target.value)}
                error={fieldErrors.full_name}
                autoComplete="name"
              />
              <Input
                ref={(el) => { fieldRefs.current.email = el; }}
                id="sr-email"
                name="email"
                type="email"
                label="Email address *"
                value={form.email}
                onChange={(e) => set('email', e.target.value)}
                error={fieldErrors.email}
                autoComplete="email"
              />
            </div>
            <Input
              ref={(el) => { fieldRefs.current.phone = el; }}
              id="sr-phone"
              name="phone"
              type="tel"
              label="Phone number *"
              value={form.phone}
              onChange={(e) => set('phone', e.target.value)}
              error={fieldErrors.phone}
              placeholder="e.g. +44 7700 900000"
              autoComplete="tel"
            />
          </section>

          <section aria-labelledby="what" className={`${card} space-y-3`}>
            <h2 id="what" className="text-sm font-semibold text-charcoal">What would you like?</h2>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="group" aria-label="Shoot type">
              {SHOOT_TYPES.map((t, n) => {
                const Icon = ICONS[n];
                const active = form.type === t;
                return (
                  <button
                    key={t}
                    type="button"
                    ref={(el) => { if (n === 0) fieldRefs.current.type_group = el; }}
                    aria-pressed={active}
                    onClick={() => { set('type', t); setFieldErrors((prev) => { const next = { ...prev }; delete next.type_group; return next; }); }}
                    className={`flex min-h-20 flex-col items-center justify-center gap-1.5 rounded-xl border p-2 text-center text-sm transition-colors ${focusRing} ${active ? 'border-ink bg-ink text-ivory-100' : fieldErrors.type_group ? 'border-error bg-white text-charcoal' : 'border-line bg-white text-charcoal hover:border-champagne-400 hover:bg-ivory-50'}`}
                  >
                    <Icon className={`h-5 w-5 ${active ? 'text-champagne-300' : 'text-champagne-700'}`} aria-hidden="true" />
                    {t === OTHER ? 'Something else' : t}
                  </button>
                );
              })}
            </div>
            {fieldErrors.type_group && <p className="text-xs text-error" role="alert">{fieldErrors.type_group}</p>}
            {form.type === OTHER && (
              <Input
                ref={(el) => { fieldRefs.current.custom = el; }}
                id="sr-custom-type"
                name="custom"
                label="Type of shoot *"
                value={form.custom}
                onChange={(e) => set('custom', e.target.value)}
                error={fieldErrors.custom}
                placeholder="e.g. Surprise proposal"
              />
            )}
            <Textarea
              ref={(el) => { fieldRefs.current.description = el; }}
              id="sr-description"
              name="description"
              label="Describe your idea *"
              rows={4}
              value={form.description}
              onChange={(e) => set('description', e.target.value)}
              error={fieldErrors.description}
              placeholder="Mood, number of people, outfits, must-have shots"
            />
          </section>

          <section aria-labelledby="when" className={`${card} space-y-3`}>
            <h2 id="when" className="text-sm font-semibold text-charcoal">When and where? <span className="font-normal text-muted">(all required)</span></h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                ref={(el) => { fieldRefs.current.location = el; }}
                id="sr-location"
                name="location"
                label="Preferred location *"
                value={form.location}
                onChange={(e) => set('location', e.target.value)}
                error={fieldErrors.location}
                placeholder="Studio, home or outdoors"
              />
              <Input
                ref={(el) => { fieldRefs.current.date = el; }}
                id="sr-date"
                name="date"
                type="date"
                min={localToday()}
                label="Preferred date *"
                value={form.date}
                onChange={(e) => set('date', e.target.value)}
                error={fieldErrors.date}
              />
              <Input
                ref={(el) => { fieldRefs.current.time = el; }}
                id="sr-time"
                name="time"
                type="time"
                label="Preferred time *"
                value={form.time}
                onChange={(e) => set('time', e.target.value)}
                error={fieldErrors.time}
              />
            </div>
          </section>

          <section aria-labelledby="picture" className={`${card} flex flex-wrap items-center gap-4`}>
            <label className="relative flex h-24 w-24 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-dashed border-champagne-400 bg-ivory-100 focus-within:outline focus-within:outline-2 focus-within:outline-champagne-400">
              <input
                ref={(el) => { fieldRefs.current.image = el; }}
                type="file"
                accept="image/*"
                className="sr-only"
                aria-label="Add a reference picture"
                onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ''; }}
              />
              {preview ? <img src={preview} alt="Your reference" className="h-full w-full object-cover" /> : <ImagePlus className="h-6 w-6 text-champagne-700" aria-hidden="true" />}
            </label>
            <div className="min-w-0 flex-1 basis-40">
              <h2 id="picture" className="text-sm font-semibold text-charcoal">Reference picture <span className="font-normal text-muted">(optional)</span></h2>
              <p className="break-all text-sm text-muted">{image ? image.name : 'Tap the box to add an example of the look you want. Up to 10MB.'}</p>
              {fieldErrors.image && <p className="mt-1 text-xs text-error" role="alert">{fieldErrors.image}</p>}
              {image && <button type="button" onClick={() => setImage(null)} className={`min-h-11 text-sm text-error underline ${focusRing}`}>Remove picture</button>}
            </div>
          </section>
        </div>

        <aside aria-label="Your request" className={`${card} space-y-3 lg:sticky lg:top-4`}>
          <h2 className="text-sm font-semibold text-charcoal">Your request</h2>
          {preview && <img src={preview} alt="" className="h-32 w-full rounded-lg object-cover" />}
          <dl className="space-y-2 text-sm">
            {[
              ['Shoot', shootType || 'Not chosen yet'],
              ['Date', summaryDate],
              ['Location', form.location.trim() || 'Required'],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between gap-3">
                <dt className="text-muted">{label}</dt>
                <dd className="min-w-0 break-words text-right font-medium text-charcoal">{value}</dd>
              </div>
            ))}
          </dl>

          <ul className="space-y-1 border-t border-line pt-3 text-sm">
            {checklist.map(([ok, label]) => (
              <li key={label} className={`flex items-center gap-2 ${ok ? 'text-success-dark' : 'text-muted'}`}>
                {ok ? <Check className="h-4 w-4" aria-hidden="true" /> : <Circle className="h-4 w-4" aria-hidden="true" />}
                {label}
                <span className="sr-only">{ok ? ', done' : ', still needed'}</span>
              </li>
            ))}
          </ul>

          {error && <Notice tone="error" message={error} />}
          <Button type="submit" size="sm" loading={sending} disabled={sending} className="w-full">
            {sending ? 'Sending...' : 'Send request'}
          </Button>
          <p className="text-xs text-muted">Next, the admin reviews it and confirms a price to your dashboard.</p>
        </aside>
      </form>
    </div>
  );
}
