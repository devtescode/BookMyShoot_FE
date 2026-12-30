import { useState } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { motion, useReducedMotion } from 'framer-motion';
import { Camera, ShieldCheck } from 'lucide-react';
import { updatePassword } from '@/lib/authService';
import { AuthVisual, PasswordInput, PasswordStrength } from './SignInPage';
import { Button } from '@/components/ui/Button';

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const reduceMotion = useReducedMotion();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await updatePassword(password);
      navigate({ to: '/dashboard' });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'This reset link may have expired. Request a new one from the forgot password page.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen overflow-x-hidden bg-cream text-espresso lg:grid-cols-2">
      <AuthVisual
        title="Secure your account."
        subtitle="A strong, unique password keeps your bookings and galleries private."
      />
      <div className="flex min-w-0 items-center justify-center bg-white px-6 py-12 sm:px-12 lg:px-14">
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-md"
        >
          <Link to="/" className="mb-9 inline-flex items-center gap-2.5 lg:hidden">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-espresso text-honey-300">
              <Camera className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="font-display text-lg font-semibold text-espresso">BookMyShoot</span>
          </Link>

          <p className="eyebrow-dark">New credentials</p>
          <h1 className="mt-4 font-display text-4xl font-light leading-[1.04] tracking-editorial text-espresso sm:text-5xl">
            Choose a new <span className="italic text-terracotta">password</span>.
          </h1>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted">
            Open the reset link from your email first — it signs you in securely so you can set a
            new password here.
          </p>

          <form onSubmit={submit} className="mt-8 space-y-5">
            <div>
              <PasswordInput
                label="New password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="New password"
              />
              <PasswordStrength password={password} />
            </div>
            <PasswordInput
              label="Confirm new password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="Repeat new password"
            />
            {error && (
              <p
                role="alert"
                className="rounded-xl border border-error/20 bg-error-light px-4 py-3 text-sm text-error-dark"
              >
                {error}
              </p>
            )}
            <Button type="submit" size="lg" loading={loading} className="w-full">
              Update password
            </Button>
          </form>

          <div className="mt-8 border-t border-line pt-6">
            <p className="flex items-center justify-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-muted">
              <ShieldCheck className="h-3.5 w-3.5 text-terracotta" aria-hidden="true" />
              Secure account recovery
            </p>
            <div className="mt-4 space-y-2.5 text-center text-sm text-muted">
              <p>
                Need a fresh link?{' '}
                <Link to="/forgot-password" className="font-medium text-terracotta transition-colors hover:text-terracotta-600 hover:underline">
                  Forgot password
                </Link>
              </p>
              <p className="text-xs">
                Remembered it instead?{' '}
                <Link to="/signin" className="font-medium text-terracotta transition-colors hover:text-terracotta-600 hover:underline">
                  Back to sign in
                </Link>
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
