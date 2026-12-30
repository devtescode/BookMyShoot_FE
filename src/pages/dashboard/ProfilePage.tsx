import { useEffect, useState } from 'react';
import { useBlocker } from '@tanstack/react-router';
import { useQueryClient } from '@tanstack/react-query';
import { Camera, Check, Maximize2, Plus, UserRound } from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';
import { updateProfileMultipart } from '@/lib/authService';
import { BILLING_COUNTRIES } from '@/lib/countries';
import { Input, Select, Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/Modal';
import { Notice, ProfilePageSkeleton } from '@/components/ui/Feedback';
import { Lightbox, useImageViewer } from '@/components/Lightbox';

type Values = { firstName: string; lastName: string; phone: string; billingCountry: string };
type Errors = Partial<Record<keyof Values | 'avatar', string>>;

const MAX_AVATAR_BYTES = 5 * 1024 * 1024;

function validate(v: Values): Errors {
  const errors: Errors = {};
  for (const [key, label] of [['firstName', 'First name'], ['lastName', 'Last name']] as const) {
    const value = v[key].trim();
    if (!value) errors[key] = `${label} is required.`;
    else if (value.length < 2) errors[key] = `${label} needs at least 2 characters.`;
    else if (value.length > 50) errors[key] = `${label} is too long.`;
  }
  const phone = v.phone.trim();
  const digits = phone.replace(/\D/g, '');
  if (phone && (!/^[+\d\s().-]+$/.test(phone) || digits.length < 7 || digits.length > 15)) {
    errors.phone = 'Enter a valid phone number, including country code if needed.';
  }
  const country = v.billingCountry.trim().toUpperCase();
  if (country && !BILLING_COUNTRIES.some((c) => c.code === country)) {
    errors.billingCountry = 'Choose a valid billing country from the list.';
  }
  return errors;
}

function serverFieldErrors(message: string): Errors {
  const lower = message.toLowerCase();
  const errors: Errors = {};
  if (/first[ _]name/.test(lower)) errors.firstName = message;
  if (/last[ _]name/.test(lower)) errors.lastName = message;
  if (lower.includes('phone')) errors.phone = message;
  if (/billing[ _]country/.test(lower)) errors.billingCountry = message;
  if (/avatar|image/.test(lower)) errors.avatar = message;
  return errors;
}

export function ProfilePage() {
  const customer = useAuthStore((s) => s.customer);
  const setCustomer = useAuthStore((s) => s.setCustomer);
  const queryClient = useQueryClient();
  const { viewerProps, openViewer } = useImageViewer();

  const first = customer?.first_name ?? '';
  const last = customer?.last_name ?? '';
  const phone = customer?.phone ?? '';
  const billingCountry = customer?.billing_country ?? '';

  const [form, setForm] = useState<Values>({ firstName: first, lastName: last, phone, billingCountry });
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState('');
  const [removePhoto, setRemovePhoto] = useState(false);
  const [brokenSrc, setBrokenSrc] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [confirmReset, setConfirmReset] = useState(false);

  const reset = () => {
    setForm({ firstName: first, lastName: last, phone, billingCountry });
    setFile(null);
    setRemovePhoto(false);
    setErrors({});
    setError('');
    setConfirmReset(false);
  };

  // Resync only when stored values change. This leaves the success message alone.
  useEffect(() => {
    setForm({ firstName: first, lastName: last, phone, billingCountry });
  }, [customer?.id, first, last, phone, billingCountry]);

  useEffect(() => {
    if (!file) return setPreview('');
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const dirty =
    form.firstName.trim() !== first.trim() ||
    form.lastName.trim() !== last.trim() ||
    form.phone.trim() !== phone.trim() ||
    form.billingCountry.trim() !== billingCountry.trim() ||
    Boolean(file) ||
    removePhoto;

  const blocker = useBlocker({
    shouldBlockFn: () => dirty && !saving,
    enableBeforeUnload: dirty && !saving,
    withResolver: true,
  });

  const setField = (key: keyof Values, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
    setSaved(false);
    setError('');
  };

  const pickPhoto = (picked?: File) => {
    if (!picked) return;
    const problem = !picked.type.startsWith('image/')
      ? 'Please choose a JPG, PNG or WEBP image.'
      : picked.size > MAX_AVATAR_BYTES
        ? 'Please choose an image under 5MB.'
        : undefined;
    setErrors((prev) => ({ ...prev, avatar: problem }));
    if (problem) return;
    setFile(picked);
    setRemovePhoto(false);
    setSaved(false);
  };

  const save = async () => {
    if (!customer) return;
    const found = validate(form);
    setErrors(found);
    setSaved(false);
    setError('');
    if (Object.keys(found).length) return setError('Please correct the highlighted fields.');

    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('first_name', form.firstName.trim());
      fd.append('last_name', form.lastName.trim());
      fd.append('phone', form.phone.trim());
      fd.append('billing_country', form.billingCountry.trim());
      if (file) fd.append('avatar', file);
      else if (removePhoto) fd.append('remove_avatar', 'true');

      setCustomer(await updateProfileMultipart(fd));
      queryClient.invalidateQueries({ queryKey: ['admin-customers'] });
      setFile(null);
      setRemovePhoto(false);
      setSaved(true);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'We could not save your profile. Please try again.';
      setErrors(serverFieldErrors(message));
      setError(message);
    } finally {
      setSaving(false);
    }
  };

  if (!customer) return <ProfilePageSkeleton />;

  const src = preview || (removePhoto ? '' : customer.avatar_url ?? '');
  const showPhoto = Boolean(src) && src !== brokenSrc;
  const initials = `${form.firstName.trim()[0] ?? ''}${form.lastName.trim()[0] ?? ''}`.toUpperCase();
  const fullName = `${form.firstName} ${form.lastName}`.trim();
  const created = customer.created_at ? new Date(customer.created_at) : null;
  const since = created && !Number.isNaN(created.getTime())
    ? created.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
    : '';
  const active = customer.account_status === 'active';

  const checks = [
    ['Name', Boolean(first && last)],
    ['Phone number', Boolean(phone)],
    ['Profile photo', Boolean(customer.avatar_url)],
  ] as const;
  const done = checks.filter(([, ok]) => ok).length;

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6">
      <header className="overflow-hidden rounded-3xl border border-line bg-white shadow-card">
        <div className="relative h-36 overflow-hidden bg-espresso sm:h-48">
          {showPhoto && <img src={src} alt="" className="h-full w-full scale-125 object-cover opacity-40 blur-xl" />}
          <h1 className="absolute left-6 top-6 font-display text-3xl font-light text-ivory-50 sm:left-8">Profile</h1>
        </div>

        <div className="flex flex-col items-center gap-4 px-6 pb-6 text-center sm:flex-row sm:items-end sm:gap-6 sm:px-8 sm:text-left">
          <div className="relative -mt-16 h-32 w-32 shrink-0 sm:h-40 sm:w-40">
            <label
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => { e.preventDefault(); pickPhoto(e.dataTransfer.files[0]); }}
              className="relative flex h-full w-full cursor-pointer rounded-full bg-ivory-200 ring-4 ring-white focus-within:outline focus-within:outline-2 focus-within:outline-terracotta"
            >
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                aria-label="Change profile photo"
                onChange={(e) => { pickPhoto(e.target.files?.[0]); e.target.value = ''; }}
              />
              {showPhoto ? (
                <img src={src} alt="Your profile photo" onError={() => setBrokenSrc(src)} className="h-full w-full rounded-full object-cover" />
              ) : (
                <span className="flex h-full w-full items-center justify-center font-display text-4xl text-charcoal">
                  {initials || <UserRound className="h-12 w-12" aria-hidden="true" />}
                </span>
              )}
              <span className="absolute bottom-1 left-1 flex h-10 w-10 items-center justify-center rounded-full bg-white text-charcoal shadow-card">
                <Camera className="h-4 w-4" aria-hidden="true" />
              </span>
            </label>
            {showPhoto && (
              <button
                type="button"
                onClick={() => {
                  if (src) openViewer([{ id: 'profile-photo', image_url: src, title: fullName || customer.email || 'My profile photo', caption: 'Profile photo' }], 0);
                }}
                aria-label="View profile photo full size"
                title="View full size"
                className="absolute bottom-2 right-2 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-line bg-white text-terracotta shadow-card transition-colors hover:bg-blush-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-terracotta"
              >
                <Maximize2 className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <h2 className="break-words font-display text-3xl font-light text-charcoal">{fullName || 'Your name'}</h2>
            <p className="break-all text-sm text-muted">{customer.email}</p>
            <p className="mt-2 flex flex-wrap items-center justify-center gap-3 text-sm text-muted sm:justify-start">
              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${active ? 'bg-success-light text-success-dark' : 'bg-error-light text-error-dark'}`}>
                {active ? 'Active account' : 'Suspended'}
              </span>
              {since && <span>Member since {since}</span>}
            </p>
          </div>

          {(file || removePhoto || customer.avatar_url) && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                if (file || removePhoto) {
                  setFile(null);
                  setRemovePhoto(false);
                } else {
                  setRemovePhoto(true);
                  setSaved(false);
                }
              }}
            >
              {file || removePhoto ? 'Undo photo change' : 'Remove photo'}
            </Button>
          )}
        </div>
        {errors.avatar && <p role="alert" className="mx-6 mb-6 rounded-xl bg-error-light p-3 text-sm text-error-dark">{errors.avatar}</p>}
      </header>

      {done < checks.length && (
        <section aria-label="Profile completion" className="rounded-3xl border border-blush-300 bg-blush p-5 sm:p-6">
          <p className="font-display text-xl text-charcoal">{done} of {checks.length} profile details saved</p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {checks.map(([label, ok]) => (
              <li key={label} className="flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm text-charcoal">
                {ok ? <Check className="h-4 w-4 text-success-dark" aria-hidden="true" /> : <Plus className="h-4 w-4 text-terracotta" aria-hidden="true" />}
                {label}<span className="sr-only">{ok ? ', added' : ', missing'}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="details-heading" className="rounded-3xl border border-line bg-white p-5 shadow-card sm:p-8">
        <div className="grid gap-6 md:grid-cols-[14rem_minmax(0,1fr)]">
          <div>
            <h2 id="details-heading" className="font-display text-2xl font-light text-charcoal">Your details</h2>
            <p className="mt-2 text-sm leading-6 text-muted">Used on your bookings and studio updates.</p>
          </div>
          <div className="space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <Input id="profile-first-name" label="First name" value={form.firstName} onChange={(e) => setField('firstName', e.target.value)} autoComplete="given-name" maxLength={50} error={errors.firstName} required />
              <Input id="profile-last-name" label="Last name" value={form.lastName} onChange={(e) => setField('lastName', e.target.value)} autoComplete="family-name" maxLength={50} error={errors.lastName} required />
            </div>
            <Input id="profile-phone" label="Phone number (optional)" type="tel" value={form.phone} onChange={(e) => setField('phone', e.target.value)} placeholder="+44 7123 456 789" autoComplete="tel" error={errors.phone} />
            <Select
              id="profile-billing-country"
              label="Billing country (optional)"
              value={form.billingCountry}
              onChange={(e) => setField('billingCountry', e.target.value)}
              autoComplete="country"
              error={errors.billingCountry}
              hint="Prefills your billing country in Stripe Checkout (United Kingdom is the preferred option for UK customers). You can still choose any country during checkout."
            >
              <option value="">Choose at checkout</option>
              {BILLING_COUNTRIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name}{c.code === 'GB' ? ' (preferred)' : ''} ({c.code})
                </option>
              ))}
            </Select>
            <Input id="profile-email" label="Email address" type="email" value={customer.email} readOnly disabled hint="To change your email, contact the studio." />
          </div>
        </div>
      </section>

      {error && <Notice tone="error" message={error} />}
      {saved && !dirty && <Notice tone="success" message="Your profile has been saved." />}

      {dirty && (
        <div className="sticky bottom-4 z-10 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white p-4 text-espresso shadow-card-hover">
          <p role="status" className="text-sm">You have unsaved changes.</p>
          <div className="flex gap-3">
            <Button variant="secondary" size="sm" onClick={() => setConfirmReset(true)} disabled={saving}>Discard</Button>
            <Button size="sm" onClick={save} loading={saving} disabled={saving}>Save changes</Button>
          </div>
        </div>
      )}

      <ConfirmDialog open={confirmReset} onClose={() => setConfirmReset(false)} onConfirm={reset} title="Discard profile changes?" message="Your unsaved edits will be lost." confirmLabel="Discard changes" destructive />
      <ConfirmDialog open={blocker.status === 'blocked'} onClose={() => blocker.reset?.()} onConfirm={() => blocker.proceed?.()} title="Leave without saving?" message="Your unsaved profile changes will be lost." confirmLabel="Leave page" destructive />
      <Lightbox {...viewerProps} />
    </div>
  );
}