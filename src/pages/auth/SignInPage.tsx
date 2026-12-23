import { useState } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { motion, useReducedMotion } from 'framer-motion';
import { Aperture, Eye, EyeOff } from 'lucide-react';
import { Input, Button } from '@/components/ui/Button';
import { signIn } from '@/lib/authService';
import { useAuthStore } from '@/stores/authStore';
import { useGallery, usePackages } from '@/lib/publicQueries';

const PERKS = [
  'Book and manage your photoshoots',
  'Private gallery & instant receipts',
  'Saved favourites and reminders',
];

/* Always-available atmospheric plate so the panel never looks broken. */
const FALLBACK_IMAGE =
  'https://images.pexels.com/photos/33868458/pexels-photo-33868458.jpeg?auto=compress&cs=tinysrgb&w=1600';

export function AuthVisual({ title, subtitle }: { title: string; subtitle: string }) {
  const reduceMotion = useReducedMotion();
  const { data: gallery } = useGallery();
  const { data: packages } = usePackages();
  const [fallbackUsed, setFallbackUsed] = useState(false);

  const liveImage =
    gallery?.find((g) => g.featured)?.image_url ||
    gallery?.find((g) => Boolean(g.image_url))?.image_url ||
    packages?.find((p) => p.cover_image_url)?.cover_image_url ||
    null;

  const imageSrc = !liveImage || fallbackUsed ? FALLBACK_IMAGE : liveImage;
  const handleImageError = () => setFallbackUsed(true);

  const overlays = (
    <>
      <div className="absolute inset-0 bg-gradient-to-t from-charcoal-950 via-charcoal-950/45 to-charcoal-950/70" />
      <div className="absolute inset-0 bg-gradient-to-r from-charcoal-950/75 via-transparent to-charcoal-950/35" />
    </>
  );

  return (
    <>
      {/* Mobile: compact cinematic header band */}
      <div className="relative h-40 shrink-0 overflow-hidden bg-charcoal-950 film-grain sm:h-44 lg:hidden">
        <img
          src={imageSrc}
          alt=""
          aria-hidden="true"
          onError={handleImageError}
          className="absolute inset-0 h-full w-full object-cover object-[50%_35%]"
        />
        {overlays}
        <div className="relative z-10 flex h-full flex-col justify-center px-6">
          <motion.p
            initial={reduceMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
            className="font-display text-[clamp(1.6rem,7vw,2.4rem)] font-light leading-none text-ivory-100"
          >
            The Art of <span className="italic text-champagne-300">Being Seen</span>
          </motion.p>
          <p className="mt-3 text-[10px] font-medium uppercase tracking-wide4 text-ivory-200/60">
            {title}
          </p>
        </div>
      </div>

      {/* Desktop: full-bleed editorial photography panel */}
      <div className="relative hidden overflow-hidden bg-charcoal-950 film-grain lg:block">
        <img
          src={imageSrc}
          alt="Atmospheric photography studio session"
          onError={handleImageError}
          className="absolute inset-0 h-full w-full object-cover object-[50%_35%]"
        />
        {overlays}
        <div className="relative z-10 flex h-full flex-col justify-between gap-12 p-12 xl:p-16">
          <Link to="/" className="group flex w-fit items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full border border-hairline bg-ivory-100/5 text-champagne-300 transition-colors duration-300 group-hover:border-champagne-400/70">
              <Aperture className="h-5 w-5" />
            </span>
            <span className="font-display text-lg font-medium tracking-wide2 text-ivory-100">
              BookMyShoot
            </span>
          </Link>

          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-xl"
          >
            <span className="eyebrow">Manchester — Editorial Studio</span>
            <h2 className="display-xl mt-6 text-ivory-100">
              The Art of <span className="italic font-light text-champagne-300">Being Seen</span>
            </h2>
            <div className="mt-8 max-w-md border-t border-hairline pt-6">
              <p className="font-display text-2xl font-light leading-snug text-ivory-100">{title}</p>
              <p className="mt-2 text-sm leading-relaxed text-stone">{subtitle}</p>
            </div>
          </motion.div>

          <div className="flex flex-col gap-7">
            <ul className="flex flex-col gap-3 border-t border-hairline pt-6">
              {PERKS.map((p, i) => (
                <li key={p} className="flex items-baseline gap-4 text-[13px] text-ivory-200/85">
                  <span className="text-[10px] font-medium tracking-wide4 text-champagne-400">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  {p}
                </li>
              ))}
            </ul>
            <p className="text-[10px] font-medium uppercase tracking-wide4 text-ivory-200/45">
              Manchester, United Kingdom — Discover. Capture. Book.
            </p>
          </div>
        </div>
      </div>
    </>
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
          className="!pr-12"
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          className="absolute right-1 top-[26px] flex h-10 w-10 items-center justify-center rounded-full text-muted transition-colors duration-200 hover:bg-ivory-200/70 hover:text-charcoal focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-champagne-400"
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
  const reduceMotion = useReducedMotion();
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
    <div className="grid min-h-screen overflow-x-hidden bg-ivory-50 lg:grid-cols-2">
      <AuthVisual
        title="Welcome back."
        subtitle="Sign in to manage bookings, galleries and receipts."
      />
      <div className="flex min-w-0 items-center justify-center bg-white px-6 py-12 sm:px-12 lg:px-14 xl:px-20">
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-md"
        >
          <Link to="/" className="mb-9 inline-flex items-center gap-2.5 lg:hidden">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-charcoal text-champagne-400">
              <Aperture className="h-5 w-5" />
            </span>
            <span className="font-display text-lg font-medium text-charcoal">BookMyShoot</span>
          </Link>
          <span className="eyebrow-dark">Member Access</span>
          <h1 className="mt-4 font-display text-4xl font-light leading-[1.05] text-charcoal sm:text-[2.75rem]">
            Sign in
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted">Good to see you again.</p>
          <div className="mt-7 border-t border-line pt-7">
            <form onSubmit={submit} className="space-y-6">
              <Input
                label="Email address"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
              />
              <PasswordInput label="Password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Your password" />
              <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
                <label className="flex min-h-10 items-center gap-2.5 text-charcoal-700">
                  <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="h-4 w-4 rounded border-line accent-champagne-500" />
                  Remember me
                </label>
                <Link
                  to="/forgot-password"
                  className="min-h-10 inline-flex items-center font-medium text-champagne-700 transition-colors hover:text-champagne-600 hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              {error && (
                <p className="rounded-xl bg-error-light px-4 py-3 text-sm text-error-dark" role="alert">
                  {error}
                </p>
              )}
              <Button type="submit" size="lg" loading={loading} className="w-full">
                Sign in
              </Button>
            </form>
          </div>
          <p className="mt-8 border-t border-line pt-7 text-center text-sm text-muted">
            New to BookMyShoot?{' '}
            <Link to="/signup" className="font-medium text-champagne-700 transition-colors hover:text-champagne-600 hover:underline">
              Create an account
            </Link>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
