import { useState } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { motion, useReducedMotion } from 'framer-motion';
import { Aperture, Lock, Shield } from 'lucide-react';
import { Input, Button } from '@/components/ui/Button';
import { adminSignIn } from '@/lib/adminAuthService';
import { useAdminAuthStore } from '@/stores/adminAuthStore';
import { PasswordInput } from '@/pages/auth/SignInPage';

const CONSOLE_CAPABILITIES = [
  'Bookings and schedule',
  'Clients and galleries',
  'Payments and studio settings',
];

export function AdminAuthPanel({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="film-grain relative hidden overflow-hidden bg-ink text-ivory-100 lg:flex lg:flex-col">
      <div
        className="pointer-events-none absolute -left-28 -top-36 h-[440px] w-[440px] rounded-full bg-[radial-gradient(circle,rgba(199,167,122,0.18),transparent_65%)] blur-2xl"
        aria-hidden="true"
      />
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="absolute inset-y-0 left-20 w-px bg-hairline" />
        <div className="absolute inset-y-0 right-20 w-px bg-hairline" />
        <div className="absolute inset-x-0 top-28 h-px bg-hairline" />
        <div className="absolute inset-x-0 bottom-28 h-px bg-hairline" />
      </div>

      <div className="relative flex h-full flex-col justify-between p-10 xl:p-12">
        <Link to="/" className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-champagne-400/15 text-champagne-300 ring-1 ring-champagne-400/25">
            <Aperture className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold tracking-[0.01em] text-ivory-100">
              BookMyShoot
            </p>
            <p className="truncate text-[10px] font-medium uppercase tracking-[0.22em] text-ivory-200/45">
              Admin Console
            </p>
          </div>
        </Link>

        <div className="max-w-sm">
          <span className="inline-flex items-center gap-2 rounded-full border border-champagne-400/30 bg-champagne-400/10 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-champagne-300">
            <Shield className="h-3.5 w-3.5" aria-hidden="true" />
            Restricted access
          </span>
          <h2 className="mt-6 text-2xl font-semibold leading-snug tracking-tight text-ivory-100 xl:text-[28px]">
            {title}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-ivory-200/60">{subtitle}</p>
          <ul className="mt-8 border-y border-hairline">
            {CONSOLE_CAPABILITIES.map((item, i) => (
              <li
                key={item}
                className="flex items-baseline gap-4 border-b border-hairline py-3 last:border-b-0"
              >
                <span className="text-[10px] font-semibold tracking-[0.18em] text-champagne-400">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <span className="text-[13px] text-ivory-200/75">{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex items-center gap-2.5 text-[11px] text-ivory-200/40">
          <Lock className="h-3.5 w-3.5 shrink-0 text-champagne-400/70" aria-hidden="true" />
          <span>Secure access — restricted to studio administrators</span>
        </div>
      </div>
    </div>
  );
}

export function AdminSignInPage() {
  const navigate = useNavigate();
  const setAuth = useAdminAuthStore((s) => s.setAuth);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const reduceMotion = useReducedMotion();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setError('Enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Enter your password.');
      return;
    }
    setLoading(true);
    try {
      const { admin, token } = await adminSignIn(email.trim(), password);
      setAuth(admin, token);
      navigate({ to: '/admin/dashboard' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not sign you in. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen overflow-x-hidden lg:grid-cols-2">
      <AdminAuthPanel
        title="Studio admin access."
        subtitle="Manage bookings, clients, gallery, and studio settings from one secure dashboard."
      />
      <div className="flex min-w-0 items-center justify-center border-line bg-ivory-50 px-6 py-12 sm:px-10 lg:border-l lg:px-14">
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-[420px]"
        >
          <Link to="/" className="mb-9 inline-flex items-center gap-2.5 lg:hidden">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-charcoal text-champagne-400">
              <Aperture className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-charcoal">BookMyShoot</p>
              <p className="truncate text-[10px] font-medium uppercase tracking-[0.18em] text-muted">
                Admin Console
              </p>
            </div>
          </Link>

          <p className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-champagne-600">
            <Shield className="h-3.5 w-3.5" aria-hidden="true" />
            Admin portal
          </p>
          <h1 className="mt-3 text-2xl font-semibold tracking-tight text-charcoal">Admin sign in</h1>
          <p className="mt-1.5 text-[13px] text-muted">Sign in to manage BookMyShoot.</p>

          <form onSubmit={submit} className="mt-7 space-y-4">
            <Input
              label="Admin email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@bookmyshoot.com"
              autoComplete="email"
            />
            <PasswordInput
              label="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Your password"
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
              Sign in to admin
            </Button>
          </form>

          <div className="mt-6 space-y-2.5 border-t border-line pt-5 text-center text-[13px] text-muted">
            <p>
              Need to set up the admin account?{' '}
              <Link to="/admin/register" className="font-medium text-champagne-700 hover:underline">
                Admin registration
              </Link>
            </p>
            <p className="text-xs">
              Customer account?{' '}
              <Link to="/signin" className="font-medium text-champagne-700 hover:underline">
                Sign in here
              </Link>
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
