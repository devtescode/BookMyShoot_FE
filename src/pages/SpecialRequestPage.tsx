import { useMemo, useState } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { motion, useReducedMotion } from 'framer-motion';
import { Camera, CheckCircle2, ImagePlus, MapPin, Calendar, Clock, Star, Send, ArrowLeft, ShieldCheck } from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';
import { api } from '@/lib/api';
import { Button, ButtonLink, Input, Textarea } from '@/components/ui/Button';
import { Notice } from '@/components/ui/Feedback';

const shootTypes = [
  'Portrait session',
  'Couple / engagement',
  'Family',
  'Birthday / celebration',
  'Maternity',
  'Brand / content',
  'Event coverage',
  'Other (describe below)',
];

export function SpecialRequestPage() {
  const customer = useAuthStore((s) => s.customer);
  const navigate = useNavigate();
  const reduce = useReducedMotion();

  const [shootType, setShootType] = useState('');
  const [customType, setCustomType] = useState('');
  const [preferredDate, setPreferredDate] = useState('');
  const [preferredTime, setPreferredTime] = useState('');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [budgetNote, setBudgetNote] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const finalShootType = shootType === 'Other (describe below)' ? customType.trim() : shootType;
  const canSubmit = useMemo(() => Boolean(finalShootType && description.trim().length >= 10 && !submitting), [finalShootType, description, submitting]);

  const onPickImage = (file: File | null) => {
    setImageFile(file);
    if (preview) URL.revokeObjectURL(preview);
    setPreview(file ? URL.createObjectURL(file) : null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!customer) { navigate({ to: '/signin' }); return; }
    if (!finalShootType) { setError('Please choose or enter a shoot type.'); return; }
    if (description.trim().length < 10) { setError('Please add a bit more detail so we can quote accurately.'); return; }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('shoot_type', finalShootType);
      fd.append('preferred_date', preferredDate);
      fd.append('preferred_time', preferredTime);
      fd.append('location', location);
      fd.append('description', description.trim());
      fd.append('budget_note', budgetNote.trim());
      if (imageFile) fd.append('image', imageFile);
      await api('/special-requests', { method: 'POST', body: fd });
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send your request. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <motion.div initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mx-auto max-w-3xl">
        <div className="overflow-hidden rounded-[28px] border border-line bg-white shadow-card">
          <div className="bg-gradient-to-br from-champagne-50 via-white to-ivory-50 px-6 py-10 text-center sm:px-10 sm:py-14">
            <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-success-light text-success ring-8 ring-white">
              <CheckCircle2 className="h-8 w-8" />
            </span>
            <p className="mt-6 text-[11px] font-semibold uppercase tracking-[0.24em] text-champagne-700">Request received</p>
            <h1 className="mt-3 font-display text-3xl font-semibold text-charcoal sm:text-4xl">Your custom shoot request is in.</h1>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-muted">
              The studio will review your details and reference image, then reply with a custom price. You’ll see the quote and message in your dashboard.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <ButtonLink to="/dashboard/special-requests">View my requests</ButtonLink>
              <ButtonLink to="/dashboard/services" variant="secondary">Back to services</ButtonLink>
            </div>
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Link to="/dashboard/services" className="inline-flex items-center gap-2 text-sm text-muted transition-colors hover:text-charcoal">
            <ArrowLeft className="h-4 w-4" /> Back to services
          </Link>
          <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.24em] text-champagne-700">Custom shoot request</p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-charcoal sm:text-4xl">Request a special shoot.</h1>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-muted">
            Have a specific idea? Share your vision and a reference image. We’ll review it and send you a personalised price.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 self-start rounded-full border border-line bg-white px-4 py-2 text-xs text-muted shadow-sm">
          <ShieldCheck className="h-4 w-4 text-champagne-600" />
          Reviewed by admin
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <form onSubmit={handleSubmit} className="overflow-hidden rounded-[28px] border border-line bg-white shadow-card">
          <div className="border-b border-line bg-ivory-50/60 px-6 py-5 sm:px-8">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-charcoal text-champagne-300">
                <Star className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-display text-xl font-semibold text-charcoal">Your shoot details</h2>
                <p className="text-sm text-muted">The more detail you share, the better the quote.</p>
              </div>
            </div>
          </div>

          <div className="space-y-6 px-6 py-6 sm:px-8 sm:py-8">
            {error && <Notice tone="error" title="We couldn’t send your request" message={error} />}

            <div className="grid gap-5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="shoot-type" className="block text-sm font-medium text-charcoal">Shoot type <span className="text-error">*</span></label>
                <select
                  id="shoot-type"
                  value={shootType}
                  onChange={(e) => setShootType(e.target.value)}
                  className="mt-2 min-h-12 w-full rounded-xl border border-line bg-white px-4 py-3 text-sm text-charcoal focus:border-champagne-400 focus:outline-none focus:ring-2 focus:ring-champagne-200"
                >
                  <option value="">Select a shoot type...</option>
                  {shootTypes.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>

              {shootType === 'Other (describe below)' && (
                <div className="sm:col-span-2">
                  <label htmlFor="custom-type" className="block text-sm font-medium text-charcoal">Custom shoot type <span className="text-error">*</span></label>
                  <Input id="custom-type" value={customType} onChange={(e) => setCustomType(e.target.value)} placeholder="e.g. Product launch, proposal, styled shoot" className="mt-2" />
                </div>
              )}

              <div>
                <label htmlFor="preferred-date" className="block text-sm font-medium text-charcoal">Preferred date <span className="font-normal text-muted">(optional)</span></label>
                <div className="relative mt-2">
                  <Calendar className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                  <Input label="" id="preferred-date" type="date" value={preferredDate} onChange={(e) => setPreferredDate(e.target.value)} className="pl-11" />
                </div>
              </div>

              <div>
                <label htmlFor="preferred-time" className="block text-sm font-medium text-charcoal">Preferred time <span className="font-normal text-muted">(optional)</span></label>
                <div className="relative mt-2">
                  <Clock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                  <Input label="" id="preferred-time" type="time" value={preferredTime} onChange={(e) => setPreferredTime(e.target.value)} className="pl-11" />
                </div>
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="location" className="block text-sm font-medium text-charcoal">Location <span className="font-normal text-muted">(optional)</span></label>
                <div className="relative mt-2">
                  <MapPin className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                  <Input label="" id="location" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Studio, your home, outdoor location..." className="pl-11" />
                </div>
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="description" className="block text-sm font-medium text-charcoal">Describe your shoot <span className="text-error">*</span></label>
                <Textarea
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={5}
                  className="mt-2"
                  placeholder="Tell us the vibe, number of people, outfit/style ideas, any must-have shots, and anything else we should know..."
                />
                <p className="mt-2 text-xs text-muted">Minimum 10 characters.</p>
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="budget-note" className="block text-sm font-medium text-charcoal">Budget / notes <span className="font-normal text-muted">(optional)</span></label>
                <Input label="" id="budget-note" value={budgetNote} onChange={(e) => setBudgetNote(e.target.value)} placeholder="e.g. Around £200, flexible" className="mt-2" />
              </div>
            </div>

            <div className="border-t border-line pt-6">
              <label className="block text-sm font-medium text-charcoal">Reference image <span className="font-normal text-muted">(optional)</span></label>
              <p className="mt-1 text-sm text-muted">Upload a sample photo or mood reference to help us understand your vision.</p>
              <div className="mt-4 grid gap-4 sm:grid-cols-[200px_minmax(0,1fr)]">
                <label className="group relative flex aspect-[4/5] cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border border-dashed border-champagne-300 bg-gradient-to-b from-champagne-50/70 to-ivory-50 text-center transition-all hover:border-champagne-400 hover:shadow-sm">
                  {preview ? (
                    <>
                      <img src={preview} alt="Reference preview" className="h-full w-full object-cover" />
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-charcoal-950/60 to-transparent p-3">
                        <p className="text-[11px] font-medium text-white">Click to change</p>
                      </div>
                    </>
                  ) : (
                    <div className="px-4">
                      <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-white text-champagne-700 shadow-sm ring-1 ring-champagne-200">
                        <ImagePlus className="h-5 w-5" />
                      </span>
                      <p className="mt-3 text-sm font-medium text-charcoal">Upload reference</p>
                      <p className="mt-1 text-xs text-muted">PNG / JPG, up to 10MB</p>
                    </div>
                  )}
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => onPickImage(e.target.files?.[0] ?? null)} />
                </label>

                <div className="flex flex-col justify-center rounded-2xl border border-line bg-ivory-50/50 p-5">
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-champagne-700 ring-1 ring-line">
                      <Camera className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-sm font-medium text-charcoal">Why add a reference?</p>
                      <p className="mt-1.5 text-sm leading-6 text-muted">It helps the studio understand your style, lighting, and mood so the quoted price is accurate.</p>
                    </div>
                  </div>
                  {imageFile && (
                    <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-line bg-white px-4 py-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-charcoal">{imageFile.name}</p>
                        <p className="text-xs text-muted">{(imageFile.size / 1024 / 1024).toFixed(2)} MB</p>
                      </div>
                      <button type="button" onClick={() => onPickImage(null)} className="shrink-0 text-xs font-medium text-error hover:underline">Remove</button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-3 border-t border-line bg-ivory-50/40 px-6 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-8">
            <p className="text-xs text-muted">Sending as <span className="font-medium text-charcoal-700">{customer?.first_name} {customer?.last_name}</span></p>
            <Button type="submit" disabled={!canSubmit} className="sm:min-w-[190px]">
              <Send className="h-4 w-4" /> {submitting ? 'Sending request...' : 'Send request'}
            </Button>
          </div>
        </form>

        <aside className="space-y-5">
          <div className="rounded-[24px] border border-line bg-white p-6 shadow-card">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-champagne-700">How it works</p>
            <ol className="mt-5 space-y-5">
              {[
                ['Share your idea', 'Tell us the shoot type, details, and upload a reference image.'],
                ['Admin reviews & quotes', 'The studio reviews your request and sends a custom price.'],
                ['Confirm the plan', 'You’ll see the quote and reply in your dashboard.'],
              ].map(([title, text], i) => (
                <li key={title} className="flex gap-4">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-champagne-50 text-xs font-semibold text-champagne-700 ring-1 ring-champagne-200">{i + 1}</span>
                  <div>
                    <p className="text-sm font-medium text-charcoal">{title}</p>
                    <p className="mt-1 text-sm leading-6 text-muted">{text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div className="rounded-[24px] border border-champagne-200/70 bg-gradient-to-br from-champagne-50/70 to-white p-6">
            <p className="font-display text-xl font-semibold text-charcoal">Prefer a fixed package?</p>
            <p className="mt-2 text-sm leading-6 text-muted">Standard packages have instant pricing and booking.</p>
            <ButtonLink to="/dashboard/services" variant="secondary" size="sm" className="mt-5">Browse services</ButtonLink>
          </div>
        </aside>
      </div>
    </motion.div>
  );
}

