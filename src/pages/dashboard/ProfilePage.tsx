import { useEffect, useMemo, useRef, useState } from 'react';
import { useBlocker } from '@tanstack/react-router';
import { useQueryClient } from '@tanstack/react-query';
import { motion, useReducedMotion } from 'framer-motion';
import {
  Calendar,
  Camera,
  Check,
  Mail,
  Phone,
  RotateCcw,
  Shield,
  Trash2,
  Upload,
  UserRound,
} from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';
import { updateProfileMultipart } from '@/lib/authService';
import { Input, Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/Modal';
import { Notice, ProfilePageSkeleton } from '@/components/ui/Feedback';
import type { Customer } from '@/lib/types';

type FormValues = {
  firstName: string;
  lastName: string;
  phone: string;
};

type FormErrors = Partial<Record<keyof FormValues | 'avatar', string>>;

const MAX_AVATAR_BYTES = 5 * 1024 * 1024;

function normalize(values: FormValues): FormValues {
  return {
    firstName: values.firstName.trim(),
    lastName: values.lastName.trim(),
    phone: values.phone.trim(),
  };
}

function fromCustomer(customer: Customer | null): FormValues {
  return {
    firstName: customer?.first_name ?? '',
    lastName: customer?.last_name ?? '',
    phone: customer?.phone ?? '',
  };
}

function isDisplayableImageUrl(value: string): boolean {
  if (value.startsWith('blob:')) return true;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
}

function validate(values: FormValues): FormErrors {
  const errors: FormErrors = {};
  const firstName = values.firstName.trim();
  const lastName = values.lastName.trim();
  const phone = values.phone.trim();
  if (!firstName) errors.firstName = 'First name is required.';
  else if (firstName.length < 2) errors.firstName = 'Please enter your full first name.';
  else if (firstName.length > 50) errors.firstName = 'First name is too long.';
  if (!lastName) errors.lastName = 'Last name is required.';
  else if (lastName.length < 2) errors.lastName = 'Please enter your full last name.';
  else if (lastName.length > 50) errors.lastName = 'Last name is too long.';
  if (phone) {
    const digits = phone.replace(/\D/g, '');
    if (!/^[+\d\s().-]+$/.test(phone) || digits.length < 7 || digits.length > 15) {
      errors.phone = 'Enter a valid phone number, including country code if needed.';
    }
  }
  return errors;
}

function getInitials(firstName: string, lastName: string) {
  const initials = `${firstName.trim()[0] ?? ''}${lastName.trim()[0] ?? ''}`.toUpperCase();
  return initials || null;
}

function formatMemberSince(iso?: string) {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
}

function mapServerError(message: string): { fieldErrors: FormErrors; general?: string } {
  const msg = message || 'We could not save your profile. Please try again.';
  const lower = msg.toLowerCase();
  const fieldErrors: FormErrors = {};
  if (lower.includes('first name') || lower.includes('first_name')) fieldErrors.firstName = msg;
  if (lower.includes('last name') || lower.includes('last_name')) fieldErrors.lastName = msg;
  if (lower.includes('phone')) fieldErrors.phone = msg;
  if (lower.includes('avatar') || lower.includes('image')) fieldErrors.avatar = msg;
  const hasFieldError = Object.keys(fieldErrors).length > 0;
  return { fieldErrors, general: hasFieldError ? 'Please review the highlighted fields and try again.' : msg };
}

function ProfileAvatar({
  src,
  name,
  initials,
  className = 'h-24 w-24 sm:h-28 sm:w-28',
}: {
  src: string;
  name: string;
  initials: string | null;
  className?: string;
}) {
  const [broken, setBroken] = useState(false);
  const safeSrc = src.trim();
  const showImage = Boolean(safeSrc) && isDisplayableImageUrl(safeSrc) && !broken;
  useEffect(() => { setBroken(false); }, [safeSrc]);

  if (showImage) {
    return (
      <img
        src={safeSrc}
        alt={name ? `${name} profile photo` : 'Profile photo preview'}
        onError={() => setBroken(true)}
        className={`${className} rounded-full border border-line object-cover bg-ivory-100`}
      />
    );
  }
  return (
    <div
      className={`${className} flex items-center justify-center rounded-full border border-champagne-200 bg-ivory-100 font-display text-2xl font-semibold text-charcoal`}
      aria-label={name ? `${name} avatar placeholder` : 'Avatar placeholder'}
      role="img"
    >
      {initials ?? <UserRound className="h-8 w-8 text-champagne-700" aria-hidden="true" />}
    </div>
  );
}

export function ProfilePage() {
  const customer = useAuthStore((s) => s.customer);
  const setCustomer = useAuthStore((s) => s.setCustomer);
  const queryClient = useQueryClient();
  const reduceMotion = useReducedMotion();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const initialValues = useMemo(() => fromCustomer(customer), [customer]);
  const [form, setForm] = useState<FormValues>(initialValues);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [removeAvatar, setRemoveAvatar] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FormErrors>({});
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    setForm(initialValues);
    setFieldErrors({});
    setError('');
    setSaved(false);
    setAvatarFile(null);
    setRemoveAvatar(false);
    setAvatarPreview((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    if (fileInputRef.current) fileInputRef.current.value = '';
  }, [initialValues]);

  useEffect(() => {
    return () => {
      if (avatarPreview) URL.revokeObjectURL(avatarPreview);
    };
  }, [avatarPreview]);

  const normalized = useMemo(() => normalize(form), [form]);
  const normalizedInitial = useMemo(() => normalize(initialValues), [initialValues]);
  const textDirty = useMemo(() => JSON.stringify(normalized) !== JSON.stringify(normalizedInitial), [normalized, normalizedInitial]);
  const avatarDirty = Boolean(avatarFile) || removeAvatar;
  const isDirty = textDirty || avatarDirty;

  const blocker = useBlocker({
    shouldBlockFn: () => isDirty && !saving,
    enableBeforeUnload: isDirty && !saving,
    withResolver: true,
  });

  const setField = (key: keyof FormValues, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
    setSaved(false);
    setError('');
  };

  const pickAvatar = (file: File | null) => {
    setSaved(false);
    setError('');
    setFieldErrors((prev) => {
      if (!prev.avatar) return prev;
      const next = { ...prev };
      delete next.avatar;
      return next;
    });

    if (avatarPreview) {
      URL.revokeObjectURL(avatarPreview);
      setAvatarPreview(null);
    }

    if (!file) {
      setAvatarFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    if (!file.type.startsWith('image/')) {
      setAvatarFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setFieldErrors((prev) => ({ ...prev, avatar: 'Please choose an image file (JPG, PNG, or WEBP).' }));
      return;
    }

    if (file.size > MAX_AVATAR_BYTES) {
      setAvatarFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setFieldErrors((prev) => ({ ...prev, avatar: 'Image is too large. Please choose one under 5MB.' }));
      return;
    }

    setAvatarFile(file);
    setRemoveAvatar(false);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const handleRemoveAvatar = () => {
    pickAvatar(null);
    setRemoveAvatar(Boolean(customer?.avatar_url));
    setSaved(false);
    setError('');
  };

  const handleReset = () => {
    setForm(initialValues);
    setFieldErrors({});
    setError('');
    setSaved(false);
    setRemoveAvatar(false);
    setAvatarFile(null);
    if (avatarPreview) URL.revokeObjectURL(avatarPreview);
    setAvatarPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    setConfirmReset(false);
  };

  const save = async () => {
    if (!customer) return;
    const nextErrors = validate(form);
    setFieldErrors(nextErrors);
    setSaved(false);
    setError('');
    if (Object.keys(nextErrors).length > 0) {
      setError('Please correct the highlighted fields before saving.');
      return;
    }

    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('first_name', normalized.firstName);
      fd.append('last_name', normalized.lastName);
      fd.append('phone', normalized.phone);
      if (avatarFile) {
        fd.append('avatar', avatarFile);
      } else if (removeAvatar) {
        fd.append('remove_avatar', 'true');
      }

      const updated = await updateProfileMultipart(fd);
      setCustomer(updated);
      queryClient.invalidateQueries({ queryKey: ['admin-customers'] });

      // Clear local avatar selection after a successful save.
      setAvatarFile(null);
      setRemoveAvatar(false);
      if (avatarPreview) URL.revokeObjectURL(avatarPreview);
      setAvatarPreview(null);
      if (fileInputRef.current) fileInputRef.current.value = '';

      setSaved(true);
      setFieldErrors({});
    } catch (err) {
      const message = err instanceof Error ? err.message : 'We could not save your profile. Please try again.';
      const mapped = mapServerError(message);
      setFieldErrors((prev) => ({ ...prev, ...mapped.fieldErrors }));
      setError(mapped.general ?? mapped.fieldErrors.avatar ?? 'We could not save your profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  if (!customer) return <ProfilePageSkeleton />;

  const fullName = [form.firstName.trim() || customer.first_name, form.lastName.trim() || customer.last_name].filter(Boolean).join(' ');
  const initials = getInitials(form.firstName || customer.first_name, form.lastName || customer.last_name);
  const memberSince = formatMemberSince(customer.created_at);
  const isActive = customer.account_status === 'active';
  const currentAvatarUrl = avatarPreview ?? (removeAvatar ? '' : (customer.avatar_url ?? ''));
  const hasStoredAvatar = Boolean(customer.avatar_url) && !removeAvatar;
  const canRemoveAvatar = Boolean(avatarFile || customer.avatar_url);

  return (
    <div className="mx-auto max-w-6xl overflow-x-hidden">
      {/* Editorial page header */}
      <motion.header
        initial={reduceMotion ? false : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="flex flex-col gap-6 border-b border-line pb-8 sm:flex-row sm:items-end sm:justify-between"
      >
        <div className="min-w-0">
          <p className="eyebrow-dark">My account</p>
          <h1 className="mt-4 font-display text-[2.5rem] font-light leading-[0.95] tracking-editorial text-charcoal sm:text-6xl">
            Profile
          </h1>
          <p className="mt-4 max-w-xl text-sm leading-7 text-muted">
            Manage your personal details. We use this information to personalise your experience and keep your bookings seamless.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-3">
          {isDirty && (
            <span className="inline-flex items-center gap-2 rounded-full border border-champagne-300 bg-champagne-50 px-3.5 py-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-champagne-700">
              <span className="h-1.5 w-1.5 rounded-full bg-champagne-400" aria-hidden="true" />
              Unsaved
            </span>
          )}
          <Button onClick={save} loading={saving} disabled={!isDirty || saving} className="w-full sm:w-auto sm:min-w-[168px]">
            {!saving && <Check className="h-4 w-4" aria-hidden="true" />}
            Save changes
          </Button>
        </div>
      </motion.header>

      {/* Compact dark identity banner */}
      <motion.section
        initial={reduceMotion ? false : { opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.65, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
        className="film-grain relative mt-8 overflow-hidden rounded-[28px] bg-ink text-ivory-100"
        aria-label="Account identity"
      >
        <div className="absolute inset-0" aria-hidden="true">
          {isDisplayableImageUrl(currentAvatarUrl) ? (
            <>
              <img
                src={currentAvatarUrl}
                alt=""
                className="h-full w-full scale-110 object-cover object-top blur-[3px]"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/92 to-ink/55" />
              <div className="absolute inset-0 bg-ink/45" />
            </>
          ) : (
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(199,167,122,0.18),transparent_60%)]" />
          )}
        </div>

        <div className="relative flex flex-col gap-6 px-6 py-8 sm:flex-row sm:items-center sm:gap-8 sm:px-10 sm:py-9">
          <div className="relative shrink-0">
            <ProfileAvatar
              src={currentAvatarUrl}
              name={fullName}
              initials={initials}
              className="h-24 w-24 ring-2 ring-champagne-400/50 sm:h-28 sm:w-28"
            />
            <span
              className={`absolute bottom-1.5 right-1.5 h-4 w-4 rounded-full border-[3px] border-ink ${isActive ? 'bg-success' : 'bg-error'}`}
              aria-hidden="true"
            />
          </div>

          <div className="min-w-0 flex-1">
            <p className="eyebrow">Private studio account</p>
            <h2 className="mt-3 font-display text-3xl font-light leading-tight tracking-editorial text-ivory-50 sm:text-[2.5rem]">
              {fullName || 'Your name'}
            </h2>
            <p className="mt-2 truncate text-sm text-ivory-300/85">{customer.email}</p>
          </div>

          <div className="flex flex-wrap items-center gap-3 sm:flex-col sm:items-end sm:gap-3">
            <span
              className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] ring-1 ${
                isActive ? 'bg-success/15 text-success ring-success/40' : 'bg-error/15 text-error ring-error/40'
              }`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${isActive ? 'bg-success' : 'bg-error'}`} aria-hidden="true" />
              {isActive ? 'Active account' : 'Suspended'}
            </span>
            <p className="text-[10px] uppercase tracking-[0.2em] text-ivory-400/85">
              {memberSince ? `Member since ${memberSince}` : 'Private studio member'}
            </p>
          </div>
        </div>
      </motion.section>

      <div className="mt-8 grid gap-6 xl:grid-cols-[minmax(0,21rem)_minmax(0,1fr)] xl:gap-8">
        <motion.aside
          initial={reduceMotion ? false : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
          className="space-y-6"
        >
          <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-card">
            <div className="flex items-center justify-between border-b border-line px-6 py-4">
              <p className="eyebrow-dark">Account record</p>
              <span className="font-display text-sm italic text-champagne-600" aria-hidden="true">01</span>
            </div>
            <dl className="divide-y divide-line">
              {[
                { icon: Mail, label: 'Email address', value: customer.email },
                { icon: Phone, label: 'Phone number', value: normalized.phone || 'Not added yet' },
                { icon: Calendar, label: 'Member since', value: memberSince ?? '—' },
                { icon: Shield, label: 'Account status', value: isActive ? 'Active & in good standing' : 'Suspended' },
              ].map((record) => (
                <div key={record.label} className="flex items-start gap-3.5 px-6 py-4">
                  <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ivory-50 text-champagne-600 ring-1 ring-line">
                    <record.icon className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <dt className="text-[10px] font-medium uppercase tracking-[0.18em] text-muted">{record.label}</dt>
                    <dd className="mt-1 break-words text-sm font-medium leading-snug text-charcoal">{record.value}</dd>
                  </div>
                </div>
              ))}
            </dl>
          </div>

          <div className="rounded-2xl border border-line bg-ivory-50 p-6">
            <p className="eyebrow-dark">A personal touch</p>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              Your profile helps the BookMyShoot studio tailor every session, from booking confirmations to your final gallery delivery.
            </p>
          </div>
        </motion.aside>

        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
          className="min-w-0 space-y-6"
        >
          <section className="rounded-2xl border border-line bg-white shadow-card" aria-labelledby="personal-details-heading">
            <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-5 sm:px-8 sm:py-6">
              <div className="min-w-0">
                <p className="eyebrow-dark">Personal details</p>
                <h2 id="personal-details-heading" className="mt-2.5 font-display text-2xl font-light leading-tight tracking-editorial text-charcoal sm:text-[1.75rem]">
                  Basic information
                </h2>
                <p className="mt-1.5 max-w-lg text-sm leading-relaxed text-muted">
                  Update your name and contact details as you'd like them to appear on bookings.
                </p>
              </div>
              <span className="hidden shrink-0 font-display text-sm italic text-champagne-600 sm:block" aria-hidden="true">02</span>
            </div>

            <div className="px-6 py-6 sm:px-8 sm:py-7">
              <div className="grid gap-5 sm:grid-cols-2">
                <Input id="profile-first-name" name="first_name" label="First name" value={form.firstName} onChange={(e) => setField('firstName', e.target.value)} placeholder="Your first name" autoComplete="given-name" maxLength={50} error={fieldErrors.firstName} required />
                <Input id="profile-last-name" name="last_name" label="Last name" value={form.lastName} onChange={(e) => setField('lastName', e.target.value)} placeholder="Your last name" autoComplete="family-name" maxLength={50} error={fieldErrors.lastName} required />
              </div>
              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <Input id="profile-phone" name="phone" label="Phone number" type="tel" value={form.phone} onChange={(e) => setField('phone', e.target.value)} placeholder="+44 7123 456 789" autoComplete="tel" inputMode="tel" error={fieldErrors.phone} hint="Optional. For booking reminders and studio updates." />
                <Input id="profile-email" name="email" label="Email address" type="email" value={customer.email} disabled readOnly hint="To change your email, please contact the studio for verification." />
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-line bg-white shadow-card" aria-labelledby="photo-heading">
            <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-5 sm:px-8 sm:py-6">
              <div className="min-w-0">
                <p className="eyebrow-dark">Profile photo</p>
                <h2 id="photo-heading" className="mt-2.5 font-display text-2xl font-light leading-tight tracking-editorial text-charcoal sm:text-[1.75rem]">
                  Your photo
                </h2>
                <p className="mt-1.5 max-w-lg text-sm leading-relaxed text-muted">
                  Upload a clear photo so the studio can recognise your account. JPG, PNG or WEBP, up to 5MB.
                </p>
              </div>
              <span className="hidden shrink-0 font-display text-sm italic text-champagne-600 sm:block" aria-hidden="true">03</span>
            </div>

            <div className="px-6 py-6 sm:px-8 sm:py-7">
              <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
                <div className="relative shrink-0">
                  <ProfileAvatar src={currentAvatarUrl} name={fullName} initials={initials} className="h-24 w-24 sm:h-28 sm:w-28" />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="absolute -bottom-1 -right-1 inline-flex h-10 w-10 items-center justify-center rounded-full border-2 border-white bg-charcoal text-champagne-300 shadow-sm transition-colors hover:bg-charcoal-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-champagne-400"
                    aria-label="Choose profile photo"
                  >
                    <Camera className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="min-w-0 flex-1">
                  <input
                    ref={fileInputRef}
                    id="profile-avatar-file"
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/*"
                    className="sr-only"
                    onChange={(e) => pickAvatar(e.target.files?.[0] ?? null)}
                  />

                  <div className="flex flex-wrap items-center gap-3">
                    <Button variant="secondary" onClick={() => fileInputRef.current?.click()} ariaLabel="Upload a profile photo">
                      <Upload className="h-4 w-4" aria-hidden="true" />
                      {hasStoredAvatar || avatarFile ? 'Change photo' : 'Upload photo'}
                    </Button>

                    {canRemoveAvatar && (
                      <Button variant="ghost" onClick={handleRemoveAvatar} ariaLabel="Remove profile photo">
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                        Remove
                      </Button>
                    )}
                  </div>

                  <div className="mt-4 rounded-xl border border-line bg-ivory-50/60 px-4 py-3">
                    {avatarFile ? (
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-charcoal">{avatarFile.name}</p>
                          <p className="mt-0.5 text-xs text-muted">{(avatarFile.size / 1024 / 1024).toFixed(2)} MB · New photo will replace your current one when you save.</p>
                        </div>
                        <span className="shrink-0 rounded-full bg-champagne-50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-champagne-700">Ready to save</span>
                      </div>
                    ) : removeAvatar ? (
                      <p className="text-sm text-muted">Your current photo will be removed when you save changes.</p>
                    ) : customer.avatar_url ? (
                      <p className="text-sm text-muted">A profile photo is set. Upload a new one to replace it, or remove it.</p>
                    ) : (
                      <p className="text-sm text-muted">No photo yet. Your initials will be shown until you upload one.</p>
                    )}
                  </div>

                  {fieldErrors.avatar && (
                    <p className="mt-2 text-xs text-error" role="alert">{fieldErrors.avatar}</p>
                  )}

                  <p className="mt-3 text-xs leading-5 text-muted">
                    When you replace a photo, the previous uploaded photo is removed from storage after your profile saves successfully.
                  </p>
                </div>
              </div>
            </div>
          </section>

          <div className="space-y-3">
            {error && <Notice tone="error" message={error} />}
            {saved && !error && <Notice tone="success" message="Your profile has been saved successfully." />}
          </div>

          <div className="flex flex-col-reverse items-stretch gap-4 rounded-2xl border border-line bg-white px-6 py-5 shadow-card sm:flex-row sm:items-center sm:justify-between sm:px-8">
            <p className="flex items-center gap-2.5 text-sm text-muted">
              <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${isDirty ? 'bg-champagne-400' : 'bg-success'}`} aria-hidden="true" />
              {isDirty ? <span className="text-charcoal-700">You have unsaved changes.</span> : 'Your profile is up to date.'}
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button variant="ghost" onClick={() => setConfirmReset(true)} disabled={!isDirty || saving} className="w-full sm:w-auto">
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Reset
              </Button>
              <Button onClick={save} loading={saving} disabled={!isDirty || saving} className="w-full sm:w-auto">
                {!saving && <Check className="h-4 w-4" aria-hidden="true" />}
                Save changes
              </Button>
            </div>
          </div>
        </motion.div>
      </div>

      <ConfirmDialog open={confirmReset} onClose={() => setConfirmReset(false)} onConfirm={handleReset} title="Discard profile changes?" message="Any unsaved edits to your personal details will be lost. This action cannot be undone." confirmLabel="Discard changes" destructive />
      <ConfirmDialog open={blocker.status === 'blocked'} onClose={() => blocker.reset?.()} onConfirm={() => blocker.proceed?.()} title="Leave without saving?" message="You have unsaved profile changes. If you leave this page now, your edits will be lost." confirmLabel="Leave page" destructive />
    </div>
  );
}
