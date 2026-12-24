import { useMemo, useState } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  Calendar,
  Camera,
  CheckCircle2,
  ChevronDown,
  Clock,
  ImagePlus,
  MapPin,
  Send,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';
import { api } from '@/lib/api';
import { Button, ButtonLink, Input, Textarea } from '@/components/ui/Button';
import { Notice } from '@/components/ui/Feedback';

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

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

/** Uppercase editorial form label — hairline forms, warm ivory surface. */
const labelClass = 'mb-2.5 block text-[10px] font-semibold uppercase tracking-[0.2em] text-charcoal-700';
const inputClass =
  'min-h-11 w-full rounded-[2px] border border-line bg-ivory-50 px-4 py-3 text-sm text-charcoal placeholder:text-muted/60 transition-[border-color,background-color,box-shadow] duration-200 focus:border-champagne-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-champagne-400/25';

function SectionIndex({ index }: { index: string }) {
  return (
    <span className="w-6 shrink-0 pt-0.5 text-[10px] font-semibold tracking-[0.2em] text-champagne-600" aria-hidden="true">
      {index}
    </span>
  );
}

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
      <motion.div initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE }} className="mx-auto w-full max-w-3xl overflow-x-hidden">
        <div className="overflow-hidden rounded-[28px] border border-line bg-white shadow-card">
          <div className="film-grain relative overflow-hidden bg-charcoal-950 px-6 py-12 text-center text-ivory-100 sm:px-10 sm:py-16">
            <div className="pointer-events-none absolute inset-0" aria-hidden="true">
              <div className="absolute left-1/2 top-0 h-56 w-56 -translate-x-1/2 rounded-full bg-champagne-400/15 blur-3xl" />
            </div>
            <span className="relative mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-champagne-400 text-ink ring-8 ring-champagne-400/15">
              <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
            </span>
            <p className="relative mt-6 text-[10px] font-semibold uppercase tracking-[0.32em] text-champagne-400">Request received</p>
            <h1 className="relative mx-auto mt-4 max-w-xl font-display text-3xl font-light leading-tight tracking-editorial text-ivory-50 sm:text-4xl">
              Your custom shoot request <span className="font-light italic text-champagne-300">is in</span>.
            </h1>
            <p className="relative mx-auto mt-4 max-w-xl text-sm leading-7 text-ivory-300/85">
              The studio will review your details and reference image, then reply with a custom price. You’ll see the quote and message in your dashboard.
            </p>
          </div>
          <div className="flex flex-col items-center justify-center gap-3 px-6 py-7 sm:flex-row">
            <ButtonLink to="/dashboard/special-requests">View my requests</ButtonLink>
            <ButtonLink to="/dashboard/services" variant="secondary">Back to services</ButtonLink>
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: EASE }}
      className="mx-auto w-full max-w-7xl space-y-6 overflow-x-hidden"
    >
      {/* Cinematic dark intro */}
      <motion.section
        initial={reduce ? false : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: EASE }}
        className="film-grain relative overflow-hidden rounded-[30px] bg-charcoal-950 text-ivory-100 shadow-luxury"
      >
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <div className="absolute -left-24 -top-24 h-80 w-80 rounded-full bg-champagne-400/12 blur-3xl" />
          <div className="absolute right-0 top-0 h-full w-1/2 bg-[radial-gradient(circle_at_top_right,rgba(200,169,106,0.18),transparent_58%)]" />
        </div>

        <div className="relative grid gap-10 px-6 py-9 sm:px-10 sm:py-12 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end lg:gap-14 lg:py-16">
          <div className="min-w-0">
            <Link
              to="/dashboard/services"
              className="inline-flex items-center gap-2 text-xs text-stone transition-colors hover:text-ivory-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-champagne-400"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Back to services
            </Link>
            <span className="mt-6 inline-flex items-center gap-2 border border-champagne-400/40 px-4 py-2 text-[10px] font-medium uppercase tracking-[0.32em] text-champagne-400">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> Custom shoot request
            </span>
            <h1 className="display-lg mt-6 max-w-3xl text-balance text-ivory-50">
              Request a <span className="font-light italic text-champagne-300">special shoot</span>.
            </h1>
            <p className="mt-5 max-w-2xl text-sm leading-7 text-ivory-300/85 sm:text-[15px]">
              Have a specific idea? Share your vision and a reference image. We’ll review it and send you a personalised price.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-px bg-hairline lg:min-w-[300px]">
            <div className="bg-charcoal-950/80 px-5 py-5 backdrop-blur-sm">
              <ShieldCheck className="h-4 w-4 text-champagne-400" aria-hidden="true" />
              <p className="mt-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-ivory-100/50">Review</p>
              <p className="mt-1.5 font-display text-lg font-light leading-snug text-ivory-50">Reviewed by admin</p>
            </div>
            <div className="bg-charcoal-950/80 px-5 py-5 backdrop-blur-sm">
              <Send className="h-4 w-4 text-champagne-400" aria-hidden="true" />
              <p className="mt-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-ivory-100/50">Reply</p>
              <p className="mt-1.5 font-display text-lg font-light leading-snug text-ivory-50">Quote in your dashboard</p>
            </div>
          </div>
        </div>
      </motion.section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        {/* Warm ivory editorial form */}
        <form onSubmit={handleSubmit} className="overflow-hidden rounded-[28px] border border-line bg-ivory shadow-card">
          <div className="border-b border-line px-6 py-7 sm:px-9 sm:py-9">
            <p className="eyebrow-dark">The brief</p>
            <h2 className="mt-3 font-display text-3xl font-light leading-none tracking-editorial text-charcoal sm:text-4xl">
              Your shoot <span className="font-light italic text-champagne-600">details</span>
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-6 text-muted">The more detail you share, the better the quote.</p>
          </div>

          <div className="px-6 py-8 sm:px-9 sm:py-10">
            {error && (
              <div className="mb-8">
                <Notice tone="error" title="We couldn’t send your request" message={error} />
              </div>
            )}

            {/* 01 — Shoot type */}
            <div className="flex gap-3 sm:gap-5">
              <SectionIndex index="01" />
              <div className="min-w-0 flex-1 space-y-5">
                <div>
                  <label htmlFor="shoot-type" className={labelClass}>Shoot type <span className="text-error">*</span></label>
                  <div className="relative">
                    <select
                      id="shoot-type"
                      value={shootType}
                      onChange={(e) => setShootType(e.target.value)}
                      className={`${inputClass} appearance-none pr-11`}
                    >
                      <option value="">Select a shoot type...</option>
                      {shootTypes.map((t) => <option key={t} value={t}>{t}</option>)}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-champagne-600" aria-hidden="true" />
                  </div>
                </div>

                {shootType === 'Other (describe below)' && (
                  <div>
                    <label htmlFor="custom-type" className={labelClass}>Custom shoot type <span className="text-error">*</span></label>
                    <Input id="custom-type" value={customType} onChange={(e) => setCustomType(e.target.value)} placeholder="e.g. Product launch, proposal, styled shoot" />
                  </div>
                )}
              </div>
            </div>

            <div className="my-8 h-px bg-line" aria-hidden="true" />

            {/* 02 — When & where */}
            <div className="flex gap-3 sm:gap-5">
              <SectionIndex index="02" />
              <div className="min-w-0 flex-1">
                <p className={labelClass}>When &amp; where</p>
                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="preferred-date" className="mb-2.5 block text-[10px] font-semibold uppercase tracking-[0.2em] text-charcoal-700">
                      Preferred date <span className="font-normal normal-case tracking-normal text-muted">(optional)</span>
                    </label>
                    <div className="relative">
                      <Calendar className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
                      <Input id="preferred-date" type="date" value={preferredDate} onChange={(e) => setPreferredDate(e.target.value)} className="pl-11" />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="preferred-time" className="mb-2.5 block text-[10px] font-semibold uppercase tracking-[0.2em] text-charcoal-700">
                      Preferred time <span className="font-normal normal-case tracking-normal text-muted">(optional)</span>
                    </label>
                    <div className="relative">
                      <Clock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
                      <Input id="preferred-time" type="time" value={preferredTime} onChange={(e) => setPreferredTime(e.target.value)} className="pl-11" />
                    </div>
                  </div>

                  <div className="sm:col-span-2">
                    <label htmlFor="location" className="mb-2.5 block text-[10px] font-semibold uppercase tracking-[0.2em] text-charcoal-700">
                      Location <span className="font-normal normal-case tracking-normal text-muted">(optional)</span>
                    </label>
                    <div className="relative">
                      <MapPin className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
                      <Input id="location" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Studio, your home, outdoor location..." className="pl-11" />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="my-8 h-px bg-line" aria-hidden="true" />

            {/* 03 — The vision */}
            <div className="flex gap-3 sm:gap-5">
              <SectionIndex index="03" />
              <div className="min-w-0 flex-1">
                <label htmlFor="description" className={labelClass}>Describe your shoot <span className="text-error">*</span></label>
                <Textarea
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={5}
                  placeholder="Tell us the vibe, number of people, outfit/style ideas, any must-have shots, and anything else we should know..."
                />
                <p className="mt-2 text-xs text-muted">Minimum 10 characters.</p>
              </div>
            </div>

            <div className="my-8 h-px bg-line" aria-hidden="true" />

            {/* 04 — Budget */}
            <div className="flex gap-3 sm:gap-5">
              <SectionIndex index="04" />
              <div className="min-w-0 flex-1">
                <label htmlFor="budget-note" className={labelClass}>
                  Budget / notes <span className="font-normal normal-case tracking-normal text-muted">(optional)</span>
                </label>
                <Input id="budget-note" value={budgetNote} onChange={(e) => setBudgetNote(e.target.value)} placeholder="e.g. Around £200, flexible" />
              </div>
            </div>

            <div className="my-8 h-px bg-line" aria-hidden="true" />

            {/* 05 — Reference image */}
            <div className="flex gap-3 sm:gap-5">
              <SectionIndex index="05" />
              <div className="min-w-0 flex-1">
                <p className={labelClass}>Reference image <span className="font-normal normal-case tracking-normal text-muted">(optional)</span></p>
                <p className="mb-4 text-sm leading-6 text-muted">Upload a sample photo or mood reference to help us understand your vision.</p>
                <div className="grid gap-5 sm:grid-cols-[210px_minmax(0,1fr)]">
                  <label className="group relative flex aspect-[4/5] cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border border-dashed border-champagne-300 bg-ivory-50 text-center transition-all hover:border-champagne-400 focus-within:ring-2 focus-within:ring-champagne-400/40">
                    {preview ? (
                      <>
                        <img src={preview} alt="Reference preview" className="h-full w-full object-cover" />
                        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-charcoal-950/70 to-transparent p-3">
                          <p className="text-[11px] font-medium text-white">Click to change</p>
                        </div>
                      </>
                    ) : (
                      <div className="px-4">
                        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-white text-champagne-700 shadow-sm ring-1 ring-champagne-200">
                          <ImagePlus className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <p className="mt-3 text-sm font-medium text-charcoal">Upload reference</p>
                        <p className="mt-1 text-xs text-muted">PNG / JPG, up to 10MB</p>
                      </div>
                    )}
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => onPickImage(e.target.files?.[0] ?? null)} />
                  </label>

                  <div className="flex flex-col justify-center gap-4 rounded-2xl border border-line bg-white/70 p-5">
                    <div className="flex items-start gap-3">
                      <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-ivory-50 text-champagne-700 ring-1 ring-line">
                        <Camera className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-charcoal">Why add a reference?</p>
                        <p className="mt-1.5 text-sm leading-6 text-muted">It helps the studio understand your style, lighting, and mood so the quoted price is accurate.</p>
                      </div>
                    </div>
                    {imageFile && (
                      <div className="flex items-center justify-between gap-3 rounded-xl border border-line bg-ivory-50 px-4 py-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-charcoal">{imageFile.name}</p>
                          <p className="text-xs text-muted">{(imageFile.size / 1024 / 1024).toFixed(2)} MB</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onPickImage(null)}
                          className="min-h-10 shrink-0 text-xs font-medium text-error transition-colors hover:text-error-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-error"
                        >
                          Remove
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-3 border-t border-line bg-ivory-50/60 px-6 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-9">
            <p className="text-xs text-muted">Sending as <span className="font-medium text-charcoal-700">{customer?.first_name} {customer?.last_name}</span></p>
            <Button type="submit" disabled={!canSubmit} className="sm:min-w-[200px]">
              <Send className="h-4 w-4" aria-hidden="true" /> {submitting ? 'Sending request...' : 'Send request'}
            </Button>
          </div>
        </form>

        <aside className="space-y-5">
          <div className="rounded-[24px] border border-line bg-white p-6 shadow-card">
            <p className="eyebrow-dark">How it works</p>
            <ol className="mt-5 space-y-5">
              {[
                ['Share your idea', 'Tell us the shoot type, details, and upload a reference image.'],
                ['Admin reviews & quotes', 'The studio reviews your request and sends a custom price.'],
                ['Confirm the plan', 'You’ll see the quote and reply in your dashboard.'],
              ].map(([title, text], i) => (
                <li key={title} className="flex gap-4">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-champagne-300/70 bg-champagne-50 font-display text-sm text-champagne-700">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-charcoal">{title}</p>
                    <p className="mt-1 text-sm leading-6 text-muted">{text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div className="rounded-[24px] border border-champagne-200/70 bg-gradient-to-br from-champagne-50/70 to-white p-6">
            <p className="font-display text-xl font-light tracking-editorial text-charcoal">Prefer a fixed package?</p>
            <p className="mt-2 text-sm leading-6 text-muted">Standard packages have instant pricing and booking.</p>
            <ButtonLink to="/dashboard/services" variant="secondary" size="sm" className="mt-5">Browse services</ButtonLink>
          </div>
        </aside>
      </div>
    </motion.div>
  );
}
