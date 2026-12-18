import { useEffect, useMemo, useState } from 'react';
import { useBlocker } from '@tanstack/react-router';
import { useQueryClient } from '@tanstack/react-query';
import { motion, useReducedMotion } from 'framer-motion';
import {
  Calendar,
  Check,
  Mail,
  Phone,
  RotateCcw,
  Shield,
  UserRound,
} from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';
import { updateProfile } from '@/lib/authService';
import { Input, Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/Modal';
import { Alert, ProfilePageSkeleton } from '@/components/ui/Feedback';
import type { Customer } from '@/lib/types';

type FormValues = {
  firstName: string;
  lastName: string;
  phone: string;
  avatarUrl: string;
};

type FormErrors = Partial<Record<keyof FormValues, string>>;

function normalize(values: FormValues): FormValues {
  return {
    firstName: values.firstName.trim(),
    lastName: values.lastName.trim(),
    phone: values.phone.trim(),
    avatarUrl: values.avatarUrl.trim(),
  };
}

function fromCustomer(customer: Customer | null): FormValues {
  return {
    firstName: customer?.first_name ?? '',
    lastName: customer?.last_name ?? '',
    phone: customer?.phone ?? '',
    avatarUrl: customer?.avatar_url ?? '',
  };
}

function isValidHttpsUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'https:';
  } catch {
    return false;
  }
}

function validate(values: FormValues): FormErrors {
  const errors: FormErrors = {};
  const firstName = values.firstName.trim();
  const lastName = values.lastName.trim();
  const phone = values.phone.trim();
  const avatarUrl = values.avatarUrl.trim();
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
  if (avatarUrl && !isValidHttpsUrl(avatarUrl)) {
    errors.avatarUrl = 'Please use a secure image link starting with https://';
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
  if (lower.includes('avatar') || lower.includes('image url') || lower.includes('avatar_url')) fieldErrors.avatarUrl = msg;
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
  const showImage = Boolean(safeSrc) && isValidHttpsUrl(safeSrc) && !broken;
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

  const initialValues = useMemo(() => fromCustomer(customer), [customer]);
  const [form, setForm] = useState<FormValues>(initialValues);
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
  }, [initialValues]);

  const normalized = useMemo(() => normalize(form), [form]);
  const normalizedInitial = useMemo(() => normalize(initialValues), [initialValues]);
  const isDirty = useMemo(() => JSON.stringify(normalized) !== JSON.stringify(normalizedInitial), [normalized, normalizedInitial]);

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

  const handleReset = () => {
    setForm(initialValues);
    setFieldErrors({});
    setError('');
    setSaved(false);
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
      const updated = await updateProfile(customer.id, {
        first_name: normalized.firstName,
        last_name: normalized.lastName,
        phone: normalized.phone || null,
        avatar_url: normalized.avatarUrl || null,
      });
      setCustomer(updated);
      queryClient.invalidateQueries({ queryKey: ['admin-customers'] });
      setSaved(true);
      setFieldErrors({});
    } catch (err) {
      const message = err instanceof Error ? err.message : 'We could not save your profile. Please try again.';
      const mapped = mapServerError(message);
      setFieldErrors(mapped.fieldErrors);
      setError(mapped.general ?? 'We could not save your profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  if (!customer) return <ProfilePageSkeleton />;

  const fullName = [form.firstName.trim() || customer.first_name, form.lastName.trim() || customer.last_name].filter(Boolean).join(' ');
  const initials = getInitials(form.firstName || customer.first_name, form.lastName || customer.last_name);
  const memberSince = formatMemberSince(customer.created_at);
  const isActive = customer.account_status === 'active';

  return (
    <div className="mx-auto max-w-6xl">
      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        className="mb-8 border-b border-line pb-7"
      >
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-champagne-700">My Account</p>
            <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight text-charcoal sm:text-[2.75rem]">
              Profile
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-7 text-muted">
              Manage your personal details. We use this information to personalise your experience and keep your bookings seamless.
            </p>
          </div>
          <div className="flex items-center gap-3">
            {isDirty && (
              <span className="inline-flex items-center rounded-full border border-champagne-200 bg-white px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-champagne-700">
                Unsaved
              </span>
            )}
            <Button onClick={save} loading={saving} disabled={!isDirty || saving} className="sm:min-w-[160px]">
              {!saving && <Check className="h-4 w-4" aria-hidden="true" />}
              Save changes
            </Button>
          </div>
        </div>
      </motion.div>

      <div className="grid gap-6 xl:grid-cols-[340px_minmax(0,1fr)] xl:gap-8">
        <motion.aside
          initial={reduceMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.03, ease: [0.22, 1, 0.36, 1] }}
          className="space-y-6"
        >
          <div className="rounded-2xl border border-line bg-white p-6 shadow-card sm:p-7">
            <div className="flex flex-col items-center text-center">
              <div className="relative">
                <ProfileAvatar src={form.avatarUrl} name={fullName} initials={initials} className="h-28 w-28 sm:h-32 sm:w-32" />
                <span className={`absolute bottom-1 right-1 h-4 w-4 rounded-full border-2 border-white ${isActive ? 'bg-success' : 'bg-error'}`} aria-hidden="true" />
              </div>
              <p className="mt-5 font-display text-2xl font-semibold text-charcoal">{fullName || 'Your name'}</p>
              <p className="mt-1 text-sm text-muted">{customer.email}</p>
              <div className="mt-4">
                <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] ${
                  isActive ? 'bg-success-light text-success-dark' : 'bg-error-light text-error-dark'
                }`}>
                  <span className={`h-1.5 w-1.5 rounded-full ${isActive ? 'bg-success' : 'bg-error'}`} aria-hidden="true" />
                  {isActive ? 'Active account' : 'Suspended'}
                </span>
              </div>
            </div>

            <div className="mt-7 space-y-4 border-t border-line pt-6">
              <div className="flex items-center gap-3 text-sm">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-ivory-100 text-champagne-700">
                  <Mail className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs text-muted">Email address</p>
                  <p className="truncate font-medium text-charcoal">{customer.email}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-ivory-100 text-champagne-700">
                  <Phone className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs text-muted">Phone number</p>
                  <p className="truncate font-medium text-charcoal">{normalized.phone || 'Not added yet'}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-ivory-100 text-champagne-700">
                  <Calendar className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs text-muted">Member since</p>
                  <p className="truncate font-medium text-charcoal">{memberSince ?? '—'}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-ivory-100 text-champagne-700">
                  <Shield className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs text-muted">Account status</p>
                  <p className="truncate font-medium text-charcoal">{isActive ? 'Active & in good standing' : 'Suspended'}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-line bg-ivory-50 p-6">
            <p className="font-display text-lg font-semibold text-charcoal">A personal touch</p>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Your profile helps the BookMyShoot studio tailor every session, from booking confirmations to your final gallery delivery.
            </p>
          </div>
        </motion.aside>

        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.32, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
          className="space-y-6"
        >
          <section className="rounded-2xl border border-line bg-white p-6 shadow-card sm:p-8" aria-labelledby="personal-details-heading">
            <div className="border-b border-line pb-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-champagne-700">Personal details</p>
              <h2 id="personal-details-heading" className="mt-2 font-display text-2xl font-semibold text-charcoal">Basic information</h2>
              <p className="mt-1 text-sm text-muted">Update your name and contact details as you'd like them to appear on bookings.</p>
            </div>

            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <Input id="profile-first-name" name="first_name" label="First name" value={form.firstName} onChange={(e) => setField('firstName', e.target.value)} placeholder="Your first name" autoComplete="given-name" maxLength={50} error={fieldErrors.firstName} required />
              <Input id="profile-last-name" name="last_name" label="Last name" value={form.lastName} onChange={(e) => setField('lastName', e.target.value)} placeholder="Your last name" autoComplete="family-name" maxLength={50} error={fieldErrors.lastName} required />
            </div>
            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <Input id="profile-phone" name="phone" label="Phone number" type="tel" value={form.phone} onChange={(e) => setField('phone', e.target.value)} placeholder="+44 7123 456 789" autoComplete="tel" inputMode="tel" error={fieldErrors.phone} hint="Optional. For booking reminders and studio updates." />
              <Input id="profile-email" name="email" label="Email address" type="email" value={customer.email} disabled readOnly hint="To change your email, please contact the studio for verification." />
            </div>
          </section>

          <section className="rounded-2xl border border-line bg-white p-6 shadow-card sm:p-8" aria-labelledby="photo-heading">
            <div className="border-b border-line pb-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-champagne-700">Profile photo</p>
              <h2 id="photo-heading" className="mt-2 font-display text-2xl font-semibold text-charcoal">Your photo</h2>
              <p className="mt-1 text-sm text-muted">Add a photo so your account feels personal. Use a secure HTTPS image link.</p>
            </div>

            <div className="mt-6 flex flex-col gap-6 sm:flex-row sm:items-start">
              <div className="shrink-0">
                <ProfileAvatar src={form.avatarUrl} name={fullName} initials={initials} className="h-20 w-20 sm:h-24 sm:w-24" />
              </div>
              <div className="min-w-0 flex-1">
                <Input id="profile-avatar-url" name="avatar_url" label="Profile image URL" type="url" value={form.avatarUrl} onChange={(e) => setField('avatarUrl', e.target.value)} placeholder="https://example.com/your-photo.jpg" autoComplete="url" inputMode="url" error={fieldErrors.avatarUrl} hint="Paste an HTTPS image URL. Leave blank to show your initials." />
              </div>
            </div>
          </section>

          <div className="space-y-3">
            {error && <Alert tone="error" message={error} />}
            {saved && !error && <Alert tone="success" message="Your profile has been saved successfully." />}
          </div>

          <div className="flex flex-col-reverse items-stretch gap-3 rounded-2xl border border-line bg-white px-6 py-4 shadow-card sm:flex-row sm:items-center sm:justify-between sm:px-8">
            <p className="text-sm text-muted">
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
