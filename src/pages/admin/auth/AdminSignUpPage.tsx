import { useEffect, useState } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { motion, useReducedMotion } from 'framer-motion';
import { Camera, Lock, Loader2, Shield } from 'lucide-react';
import { Input, Button } from '@/components/ui/Button';
import { adminSignUp, getAdminSetupStatus } from '@/lib/adminAuthService';
import { useAdminAuthStore } from '@/stores/adminAuthStore';
import { PasswordInput, PasswordStrength } from '@/pages/auth/SignInPage';
import { AdminAuthPanel } from './AdminSignInPage';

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
  const reduceMotion = useReducedMotion();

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
    <div className="grid min-h-screen overflow-x-hidden bg-cream text-espresso lg:grid-cols-2">
      <AdminAuthPanel
        title="Set up the studio admin."
        subtitle="Create the single administrator account for managing BookMyShoot."
      />
      <div className="flex min-w-0 items-center justify-center border-line bg-white px-6 py-12 sm:px-10 lg:border-l lg:px-14">
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-[420px]"
        >
          <Link to="/" className="mb-9 inline-flex items-center gap-2.5 lg:hidden">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-espresso text-honey-300">
              <Camera className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-espresso">BookMyShoot</p>
              <p className="truncate text-xs font-medium uppercase tracking-[0.18em] text-muted">
                Admin Console
              </p>
            </div>
          </Link>

          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-terracotta">
            <Shield className="h-3.5 w-3.5" aria-hidden="true" />
            Admin setup
          </p>
          <h1 className="mt-3 text-2xl font-semibold tracking-tight text-espresso">
            Admin registration
          </h1>
          <p className="mt-1.5 text-[13px] text-muted">
            Only one admin account can be registered for this studio.
          </p>

          {checking ? (
            <div
              className="mt-7 rounded-lg border border-line bg-white px-5 py-4 text-[13px] text-muted"
              role="status"
            >
              <span className="inline-flex items-center gap-2.5">
                <Loader2 className="h-4 w-4 animate-spin text-terracotta" aria-hidden="true" />
                Checking admin setup...
              </span>
            </div>
          ) : !registrationOpen ? (
            <div className="mt-7 rounded-lg border border-line bg-white p-6 shadow-card">
              <div className="flex items-start gap-3">
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blush-100 text-espresso"
                  aria-hidden="true"
                >
                  <Lock className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-espresso">
                    Admin registration is closed
                  </p>
                  <p className="mt-1 text-[13px] leading-relaxed text-muted">
                    An admin account already exists. Only one admin can register. Please sign in
                    with the existing admin account.
                  </p>
                </div>
              </div>
              <Link
                to="/admin/signin"
                className="mt-5 inline-flex min-h-11 w-full items-center justify-center rounded-full bg-terracotta px-6 text-xs font-medium uppercase tracking-[0.16em] text-white transition-colors duration-300 hover:bg-terracotta-600 sm:w-auto"
              >
                Go to admin sign in
              </Link>
            </div>
          ) : (
            <form onSubmit={submit} className="mt-7 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="First name"
                  value={form.firstName}
                  onChange={set('firstName')}
                  placeholder="Admin first name"
                  autoComplete="given-name"
                />
                <Input
                  label="Last name"
                  value={form.lastName}
                  onChange={set('lastName')}
                  placeholder="Admin last name"
                  autoComplete="family-name"
                />
              </div>
              <Input
                label="Admin email"
                type="email"
                value={form.email}
                onChange={set('email')}
                placeholder="admin@bookmyshoot.com"
                autoComplete="email"
              />
              <div>
                <PasswordInput
                  label="Password"
                  value={form.password}
                  onChange={set('password')}
                  placeholder="Create a strong password"
                />
                <PasswordStrength password={form.password} />
              </div>
              <PasswordInput
                label="Confirm password"
                value={form.confirm}
                onChange={set('confirm')}
                placeholder="Repeat password"
              />
              {error && (
                <p
                  role="alert"
                  className="rounded-lg border border-error/20 bg-error-light px-4 py-3 text-[13px] text-error-dark"
                >
                  {error}
                </p>
              )}
              <Button type="submit" loading={loading} className="w-full">
                Create admin account
              </Button>
              <p className="text-center text-xs text-muted">
                This will be the only admin account for BookMyShoot.
              </p>
            </form>
          )}

          <div className="mt-6 border-t border-line pt-5 text-center text-[13px] text-muted">
            Already have an admin account?{' '}
            <Link to="/admin/signin" className="font-medium text-terracotta transition-colors hover:text-terracotta-600 hover:underline">
              Admin sign in
            </Link>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
