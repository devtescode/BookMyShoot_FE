import { useState } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { motion } from 'framer-motion';
import { signUp } from '@/lib/authService';
import { useAuthStore } from '@/stores/authStore';
import { AuthVisual, PasswordInput, PasswordStrength } from './SignInPage';
import { Input, Button } from '@/components/ui/Button';

interface FormState {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
  confirm: string;
  terms: boolean;
}

export function SignUpPage() {
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);
  const [form, setForm] = useState<FormState>({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    password: '',
    confirm: '',
    terms: false,
  });
  const [errors, setErrors] = useState<Partial<FormState>>({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);

  const set =
    (key: keyof FormState) =>
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
      setForm((f) => ({ ...f, [key]: value }));
      setErrors((errs) => ({ ...errs, [key]: undefined }));
    };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: Partial<FormState> = {};
    if (!form.firstName.trim()) next.firstName = 'First name is required';
    if (!form.lastName.trim()) next.lastName = 'Last name is required';
    if (!/^\S+@\S+\.\S+$/.test(form.email)) next.email = 'Enter a valid email';
    if (!/^(\+44\s?7\d{3}\s?\d{3}\s?\d{3}|07\d{3}\s?\d{3}\s?\d{3})$/.test(form.phone.replace(/\s/g, '')))
      next.phone = 'Enter a valid UK mobile number';
    if (form.password.length < 8) next.password = 'At least 8 characters';
    if (form.confirm !== form.password) next.confirm = 'Passwords do not match';
    if (!form.terms) next.terms = true as never;
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setLoading(true);
    setServerError('');
    try {
      const { profile, token } = await signUp({
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
      });
      setAuth(profile, token);
      navigate({ to: '/dashboard' });
    } catch (err) {
      setServerError(
        err instanceof Error ? err.message : 'Could not create your account. Try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <AuthVisual
        title="Create your account."
        subtitle="One account for bookings, galleries, receipts and reminders."
      />
      <div className="flex items-center justify-center px-6 py-12 sm:px-12">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="w-full max-w-md"
        >
          <Link to="/" className="mb-10 inline-flex items-center gap-2.5 lg:hidden">
            <span className="font-display text-lg font-semibold text-charcoal">BookMyShoot</span>
          </Link>
          <h1 className="font-display text-3xl font-semibold text-charcoal">Create your account</h1>
          <p className="mt-2 text-sm text-muted">Takes less than a minute.</p>
          <form onSubmit={submit} className="mt-8 space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <Input label="First name" value={form.firstName} onChange={set('firstName')} error={errors.firstName} placeholder="Jane" />
              <Input label="Last name" value={form.lastName} onChange={set('lastName')} error={errors.lastName} placeholder="Smith" />
            </div>
            <Input label="Email address" type="email" value={form.email} onChange={set('email')} error={errors.email} placeholder="you@example.com" />
            <Input label="UK phone number" type="tel" value={form.phone} onChange={set('phone')} error={errors.phone} placeholder="07123 456 789" />
            <div>
              <PasswordInput label="Password" value={form.password} onChange={set('password')} error={errors.password} placeholder="Create a password" />
              <PasswordStrength password={form.password} />
            </div>
            <PasswordInput label="Confirm password" value={form.confirm} onChange={set('confirm')} error={errors.confirm} placeholder="Repeat your password" />
            <label className="flex items-start gap-3 text-sm text-charcoal-700">
              <input
                type="checkbox"
                checked={form.terms}
                onChange={set('terms')}
                className="mt-0.5 h-4 w-4 rounded border-line accent-champagne-500"
              />
              <span>
                I agree to the{' '}
                <Link to="/policies" className="font-medium text-champagne-700 hover:underline">
                  terms and privacy policy
                </Link>
              </span>
            </label>
            {errors.terms && <p className="text-xs text-error">Please accept the terms to continue</p>}
            {serverError && <p className="rounded-xl bg-error-light px-4 py-3 text-sm text-error-dark">{serverError}</p>}
            <Button type="submit" size="lg" loading={loading} className="w-full">
              Create account
            </Button>
          </form>
          <p className="mt-8 text-center text-sm text-muted">
            Already have an account?{' '}
            <Link to="/signin" className="font-medium text-champagne-700 hover:underline">
              Sign in
            </Link>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
