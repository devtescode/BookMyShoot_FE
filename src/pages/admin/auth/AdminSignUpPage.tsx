import { useEffect, useState } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { motion } from 'framer-motion';
import { Shield, Lock } from 'lucide-react';
import { Input, Button } from '@/components/ui/Button';
import { adminSignUp, getAdminSetupStatus } from '@/lib/adminAuthService';
import { useAdminAuthStore } from '@/stores/adminAuthStore';
import { AuthVisual, PasswordInput, PasswordStrength } from '@/pages/auth/SignInPage';

export function AdminSignUpPage() {
  const navigate = useNavigate();
  const setAuth = useAdminAuthStore((s) => s.setAuth);
  const [checking, setChecking] = useState(true);
  const [registrationOpen, setRegistrationOpen] = useState<boolean>(true);
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirm: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const status = await getAdminSetupStatus();
      if (mounted) {
        setRegistrationOpen(status.registrationOpen);
        setChecking(false);
      }
    })();
    return () => { mounted = false; };
  }, []);

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!form.firstName.trim()) return setError('First name is required.');
    if (!form.lastName.trim()) return setError('Last name is required.');
    if (!/^\S+@\S+\.\S+$/.test(form.email)) return setError('Enter a valid email address.');
    if (form.password.length < 8) return setError('Password must be at least 8 characters.');
    if (form.password !== form.confirm) return setError('Passwords do not match.');

    setLoading(true);
    try {
      const { admin, token } = await adminSignUp({
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim(),
        password: form.password,
      });
      setAuth(admin, token);
      navigate({ to: '/admin/dashboard' });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not create admin account.';
      setError(msg);
      if (/already exists|admin exists|not allowed|registration.*closed|only one/i.test(msg)) {
        setRegistrationOpen(false);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <AuthVisual
        title="Set up the studio admin."
        subtitle="Create the single administrator account for managing BookMyShoot."
      />
      <div className="flex items-center justify-center px-6 py-12 sm:px-12">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }} className="w-full max-w-md">
          <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-champagne-200 bg-champagne-50 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-champagne-700">
            <Shield className="h-3.5 w-3.5" />
            Admin Setup
          </div>
          <h1 className="font-display text-3xl font-semibold text-charcoal">Admin registration</h1>
          <p className="mt-2 text-sm text-muted">Only one admin account can be registered for this studio.</p>

          {checking ? (
            <div className="mt-10 rounded-2xl border border-line bg-white p-6 text-sm text-muted">Checking admin setup...</div>
          ) : !registrationOpen ? (
            <div className="mt-8 rounded-2xl border border-line bg-white p-6 shadow-card">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-ivory-100 text-charcoal-700">
                  <Lock className="h-5 w-5" />
                </span>
                <div>
                  <p className="font-medium text-charcoal">Admin registration is closed</p>
                  <p className="mt-1 text-sm leading-relaxed text-muted">
                    An admin account already exists. Only one admin can register. Please sign in with the existing admin account.
                  </p>
                </div>
              </div>
              <Link to="/admin/signin" className="mt-5 inline-flex min-h-11 items-center justify-center rounded-full bg-charcoal px-6 py-3 text-sm font-medium uppercase tracking-wide2 text-ivory-100 transition-colors hover:bg-charcoal-800">
                Go to admin sign in
              </Link>
            </div>
          ) : (
            <form onSubmit={submit} className="mt-8 space-y-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <Input label="First name" value={form.firstName} onChange={set('firstName')} placeholder="Admin first name" />
                <Input label="Last name" value={form.lastName} onChange={set('lastName')} placeholder="Admin last name" />
              </div>
              <Input label="Admin email" type="email" value={form.email} onChange={set('email')} placeholder="admin@bookmyshoot.com" autoComplete="email" />
              <div>
                <PasswordInput label="Password" value={form.password} onChange={set('password')} placeholder="Create a strong password" />
                <PasswordStrength password={form.password} />
              </div>
              <PasswordInput label="Confirm password" value={form.confirm} onChange={set('confirm')} placeholder="Repeat password" />
              {error && <p className="rounded-xl border border-error/20 bg-error-light px-4 py-3 text-sm text-error-dark" role="alert">{error}</p>}
              <Button type="submit" loading={loading} className="w-full">Create admin account</Button>
              <p className="text-center text-xs text-muted">This will be the only admin account for BookMyShoot.</p>
            </form>
          )}

          <p className="mt-6 text-center text-sm text-muted">
            Already have an admin account?{' '}
            <Link to="/admin/signin" className="font-medium text-champagne-700 hover:underline">Admin sign in</Link>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
