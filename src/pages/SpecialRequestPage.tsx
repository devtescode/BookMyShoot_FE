import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { useQueryClient } from '@tanstack/react-query';
import { Baby, Briefcase, Cake, Check, CheckCircle2, Circle, Heart, ImagePlus, PartyPopper, Image, User, Users, Maximize2 } from 'lucide-react';
import { Lightbox, useImageViewer } from '@/components/Lightbox';
import { useAuthStore } from '@/stores/authStore';
import { api } from '@/lib/api';
import { formatDate } from '@/lib/format';
import { Button, ButtonLink, Input, Textarea } from '@/components/ui/Button';
import { Notice } from '@/components/ui/Feedback';

const OTHER = 'Other (describe below)';
const SHOOT_TYPES = ['Portrait session', 'Couple / engagement', 'Family', 'Birthday / celebration', 'Maternity', 'Brand / content', 'Event coverage', OTHER];
const ICONS = [User, Heart, Users, Cake, Baby, Briefcase, PartyPopper, Image ];
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const card = 'rounded-2xl border border-line bg-white p-5 shadow-card sm:p-6';
const focusRing = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta';

function localToday() {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

const empty = { type: '', custom: '', date: '', time: '', location: '', description: '', budget: '' };

export function SpecialRequestPage() {
  const customer = useAuthStore((s) => s.customer);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [form, setForm] = useState(empty);
  const [image, setImage] = useState<File | null>(null);
  const [preview, setPreview] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const { viewerProps, openViewer } = useImageViewer();

  const openPreviewViewer = () => {
    if (!preview) return;
    openViewer(
      [{ id: 'reference-preview', image_url: preview, title: form.type || form.custom || 'Reference picture', caption: 'Your reference photo' }],
      0
    );
  };

  useEffect(() => {
    if (!image) return setPreview('');
    const url = URL.createObjectURL(image);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [image]);

  const set = (key: keyof typeof empty, value: string) => {
    setForm((f) => ({ ...f, [key]: value }));
    setError('');
  };

  const pick = (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) return setError('Please choose an image file.');
    if (file.size > MAX_IMAGE_BYTES) return setError('Please choose an image under 10MB.');
    setError('');
    setImage(file);
  };

  const shootType = form.type === OTHER ? form.custom.trim() : form.type;
  const missing = !shootType
    ? 'Choose a shoot type to continue.'
    : form.description.trim().length < 10
      ? 'Describe your shoot in at least 10 characters.'
      : '';

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!customer) return void navigate({ to: '/signin' });
    if (missing || sending) return setError(missing);
    setSending(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('shoot_type', shootType);
      fd.append('preferred_date', form.date);
      fd.append('preferred_time', form.time);
      fd.append('location', form.location.trim());
      fd.append('description', form.description.trim());
      fd.append('budget_note', form.budget.trim());
      if (image) fd.append('image', image);
      await api('/special-requests', { method: 'POST', body: fd });
      queryClient.invalidateQueries({ queryKey: ['my-special-requests', customer.id] });
      setSent(true);
    } catch (err) {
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
        <p className="text-sm text-muted">The studio will review it and reply with a price in your dashboard.</p>
        <div className="flex flex-wrap justify-center gap-2">
          <ButtonLink to="/dashboard/special-requests" size="sm">View my requests</ButtonLink>
          <Button size="sm" variant="secondary" onClick={() => { setForm(empty); setImage(null); setSent(false); }}>Send another</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-3">
      <header>
        <h1 className="text-xl font-semibold text-charcoal">Request a custom shoot</h1>
        <p className="text-sm text-muted">
          Tell us your idea and the studio will send you a price. Or{' '}
          <Link to="/dashboard/services" className={`text-terracotta underline ${focusRing}`}>book a ready-made package</Link>.
        </p>
      </header>

      <form onSubmit={submit} noValidate className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="min-w-0 space-y-6">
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
                  aria-pressed={active}
                  onClick={() => set('type', t)}
                  className={`flex min-h-20 flex-col items-center justify-center gap-1.5 rounded-xl border p-2 text-center text-sm transition-colors ${focusRing} ${active ? 'border-terracotta/40 bg-blush font-medium text-espresso shadow-sm' : 'border-line bg-white text-espresso hover:border-terracotta/40 hover:bg-blush-100'}`}
                >
                  <Icon className={`h-5 w-5 'text-terracotta'`} aria-hidden="true" />
                  {t === OTHER ? 'Something else' : t}
                </button>
              );
            })}
          </div>
          {form.type === OTHER && <Input label="Type of shoot" value={form.custom} onChange={(e) => set('custom', e.target.value)} placeholder="e.g. Surprise proposal" />}
          <Textarea label="Describe your idea" rows={4} value={form.description} onChange={(e) => set('description', e.target.value)} placeholder="Mood, number of people, outfits, must-have shots" />
        </section>

        <section aria-labelledby="when" className={`${card} space-y-3`}>
          <h2 id="when" className="text-sm font-semibold text-charcoal">When and where? <span className="font-normal text-muted">(optional)</span></h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <Input label="Date" type="date" min={localToday()} value={form.date} onChange={(e) => set('date', e.target.value)} />
            <Input label="Time" type="time" value={form.time} onChange={(e) => set('time', e.target.value)} />
            <Input label="Location" value={form.location} onChange={(e) => set('location', e.target.value)} placeholder="Studio, home or outdoors" />
            <Input label="Budget" value={form.budget} onChange={(e) => set('budget', e.target.value)} placeholder="e.g. Around £200" />
          </div>
        </section>

        <section aria-labelledby="picture" className={`${card} flex flex-wrap items-center gap-4`}>
          <label className="relative flex h-24 w-24 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-dashed border-terracotta/50 bg-blush-100 focus-within:outline focus-within:outline-2 focus-within:outline-terracotta">
            <input type="file" accept="image/*" className="sr-only" aria-label="Add a reference picture" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ''; }} />
            {preview ? <img src={preview} alt="Your reference" className="h-full w-full object-cover" /> : <ImagePlus className="h-6 w-6 text-terracotta" aria-hidden="true" />}
          </label>
          <div className="min-w-0 flex-1 basis-40">
            <h2 id="picture" className="text-sm font-semibold text-charcoal">Reference picture <span className="font-normal text-muted">(optional)</span></h2>
            <p className="break-all text-sm text-muted">{image ? image.name : 'Tap the box to add an example of the look you want. Up to 10MB.'}</p>
            {image && <button type="button" onClick={() => setImage(null)} className={`min-h-11 text-sm text-error underline ${focusRing}`}>Remove picture</button>}
          </div>
        </section>

        </div>

        <aside aria-label="Your request" className={`${card} space-y-3 lg:sticky lg:top-4`}>
          <h2 className="text-sm font-semibold text-charcoal">Your request</h2>
          {preview && (
            <button
              type="button"
              onClick={openPreviewViewer}
              aria-label="View reference photo full size"
              className={`group relative block w-full cursor-zoom-in overflow-hidden rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-terracotta ${focusRing}`}
            >
              <img src={preview} alt="Reference preview" className="h-32 w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]" />
              <span className="pointer-events-none absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-espresso shadow-sm">
                <Maximize2 className="h-3 w-3 text-terracotta" aria-hidden="true" />
                View
              </span>
            </button>
          )}
          <dl className="space-y-2 text-sm">
            {[
              ['Shoot', shootType || 'Not chosen yet'],
              ['Date', [form.date && formatDate(form.date), form.time].filter(Boolean).join(', ') || 'Flexible'],
              ['Location', form.location.trim() || 'To be arranged'],
              ['Budget', form.budget.trim() || 'Not given'],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between gap-3">
                <dt className="text-muted">{label}</dt>
                <dd className="min-w-0 break-words text-right font-medium text-charcoal">{value}</dd>
              </div>
            ))}
          </dl>

          <ul className="space-y-1 border-t border-line pt-3 text-sm">
            {[
              [Boolean(shootType), 'Shoot type chosen'],
              [form.description.trim().length >= 10, 'Idea described (10+ characters)'],
            ].map(([ok, label]) => (
              <li key={String(label)} className={`flex items-center gap-2 ${ok ? 'text-success-dark' : 'text-muted'}`}>
                {ok ? <Check className="h-4 w-4" aria-hidden="true" /> : <Circle className="h-4 w-4" aria-hidden="true" />}
                {label}
                <span className="sr-only">{ok ? ', done' : ', still needed'}</span>
              </li>
            ))}
          </ul>

          {error && <Notice tone="error" message={error} />}
          <Button type="submit" size="sm" loading={sending} disabled={Boolean(missing) || sending} className="w-full">
            Send request
          </Button>
          <p className="text-xs text-muted">Next, the studio reviews it and sends a price to your dashboard.</p>
        </aside>
      </form>
      <Lightbox {...viewerProps} />
    </div>
  );
}