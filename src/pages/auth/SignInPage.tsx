import { useState } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { motion } from 'framer-motion';
import { Aperture, Eye, EyeOff, Check } from 'lucide-react';
import { Input, Button } from '@/components/ui/Button';
import { signIn } from '@/lib/authService';
import { useAuthStore } from '@/stores/authStore';

const PERKS = [
  'Book and manage your photoshoots',
  'Private gallery & instant receipts',
  'Saved favourites and reminders',
];

export function AuthVisual({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="relative hidden lg:block">
      <img
        src="https://images.pexels.com/photos/33868458/pexels-photo-33868458.jpeg?auto=compress&cs=tinysrgb&w=1200"
        alt="Photography studio session"
        className="absolute inset-0 h-full w-full object-cover"
      />
      <div className="absolute inset-0 bg-charcoal-950/60" />
      <div className="relative flex h-full flex-col justify-between p-12">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-ivory-100/10 text-champagne-300">
            <Aperture className="h-5 w-5" />
          </span>
          <span className="font-display text-lg font-semibold text-ivory-100">BookMyShoot</span>
        </Link>
        <div>
          <h2 className="max-w-md font-display text-4xl font-semibold leading-tight text-ivory-100">
            {title}
          </h2>
          <p className="mt-3 max-w-md text-sm text-ivory-200/75">{subtitle}</p>
          <ul className="mt-8 space-y-3">
            {PERKS.map((p) => (
              <li key={p} className="flex items-center gap-3 text-sm text-ivory-200/85">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-champagne-400/20">
                  <Check className="h-3 w-3 text-champagne-300" />
                </span>
                {p}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-ivory-200/50">Manchester, United Kingdom — Discover. Capture. Book.</p>
      </div>
    </div>
  );
}

export function PasswordStrength({ password }: { password: string }) {
  const checks = [
    { ok: password.length >= 8, label: '8+ characters' },
    { ok: /[A-Z]/.test(password), label: 'an uppercase letter' },
    { ok: /[0-9]/.test(password), label: 'a number' },
  ];
  const passed = checks.filter((c) => c.ok).length;
  if (!password) return null;
  const colour = passed <= 1 ? 'bg-error' : passed === 2 ? 'bg-amber-400' : 'bg-success';
  const label = passed <= 1 ? 'Weak' : passed === 2 ? 'Okay' : 'Strong';
  return (
    <div className="mt-2">
      <div className="flex gap-1.5">
        {[0, 1, 2].map((i) => (
          <span key={i} className={`h-1 flex-1 rounded-full ${i < passed ? colour : 'bg-ivory-300'}`} />
        ))}
      </div>
      <p className="mt-1.5 text-xs text-muted">
        {label} — needs {checks.filter((c) => !c.ok).map((c) => c.label).join(', ') || 'nothing more'}
      </p>
    </div>
  );
}

export function PasswordInput({
  label,
  value,
  onChange,
  error,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  error?: string;
  placeholder?: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <div>
      <div className="relative">
        <Input
          label={label}
          type={show ? 'text' : 'password'}
          value={value}
          onChange={onChange}
          error={error}
          placeholder={placeholder}
          className="!pr-11"
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          className="absolute right-3 top-[38px] text-muted hover:text-charcoal"
          aria-label={show ? 'Hide password' : 'Show password'}
        >
          {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
    </div>
  );
}

export function SignInPage() {
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { profile, token } = await signIn(email.trim(), password);
      setAuth(profile, token);
      navigate({ to: '/dashboard' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not sign in. Check your details.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <AuthVisual
        title="Welcome back."
        subtitle="Sign in to manage bookings, galleries and receipts."
      />
      <div className="flex items-center justify-center px-6 py-12 sm:px-12">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="w-full max-w-md"
        >
          <Link to="/" className="mb-10 inline-flex items-center gap-2.5 lg:hidden">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-charcoal text-champagne-400">
              <Aperture className="h-5 w-5" />
            </span>
            <span className="font-display text-lg font-semibold text-charcoal">BookMyShoot</span>
          </Link>
          <h1 className="font-display text-3xl font-semibold text-charcoal">Sign in</h1>
          <p className="mt-2 text-sm text-muted">Good to see you again.</p>
          <form onSubmit={submit} className="mt-8 space-y-5">
            <Input
              label="Email address"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
            <PasswordInput label="Password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Your password" />
            <div className="flex items-center justify-between text-sm">
              <label className="flex items-center gap-2 text-charcoal-700">
                <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="h-4 w-4 rounded border-line accent-champagne-500" />
                Remember me
              </label>
              <Link to="/forgot-password" className="font-medium text-champagne-700 hover:underline">
                Forgot password?
              </Link>
            </div>
            {error && <p className="rounded-xl bg-error-light px-4 py-3 text-sm text-error-dark">{error}</p>}
            <Button type="submit" size="lg" loading={loading} className="w-full">
              Sign in
            </Button>
          </form>
          <p className="mt-8 text-center text-sm text-muted">
            New to BookMyShoot?{' '}
            <Link to="/signup" className="font-medium text-champagne-700 hover:underline">
              Create an account
            </Link>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
