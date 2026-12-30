import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { motion, useReducedMotion } from 'framer-motion';
import { Camera, ArrowLeft, MailCheck } from 'lucide-react';
import { sendPasswordReset } from '@/lib/authService';
import { AuthVisual } from './SignInPage';
import { Input, Button } from '@/components/ui/Button';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const reduceMotion = useReducedMotion();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await sendPasswordReset(email.trim());
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send the reset email.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen overflow-x-hidden bg-cream text-espresso lg:grid-cols-2">
      <AuthVisual title="Reset your password." subtitle="We'll email you a secure reset link." />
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

          <p className="eyebrow-dark">Account recovery</p>
          <h1 className="mt-4 font-display text-4xl font-light leading-[1.04] tracking-editorial text-espresso sm:text-5xl">
            Forgot your <span className="italic text-terracotta">password</span>?
          </h1>

          {sent ? (
            <motion.div
              key="sent"
              initial={reduceMotion ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.55, ease: [0.22, 1, 0.36, 1] }}
              className="mt-8 rounded-2xl border border-line bg-white p-7 text-center shadow-card sm:p-8"
            >
              <span
                className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-terracotta-50 text-terracotta ring-1 ring-terracotta-200"
                aria-hidden="true"
              >
                <MailCheck className="h-6 w-6" />
              </span>
              <p className="eyebrow-dark mt-6">Reset link sent</p>
              <h2 className="mt-3 font-display text-3xl font-light leading-tight text-espresso">
                Check your inbox.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-muted">
                If an account exists for{' '}
                <span className="break-all font-medium text-espresso">{email}</span>, a password
                reset link is on its way.
              </p>
              <Link
                to="/signin"
                className="mt-7 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-terracotta px-8 text-xs font-medium uppercase tracking-[0.16em] text-white transition-colors duration-300 hover:bg-terracotta-600"
              >
                Back to sign in
              </Link>
              <button
                type="button"
                onClick={() => setSent(false)}
                className="mt-3 inline-flex min-h-11 items-center gap-1.5 px-3 text-xs font-medium text-muted transition-colors duration-200 hover:text-espresso"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Use a different email address
              </button>
            </motion.div>
          ) : (
            <>
              <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted">
                Enter the email linked to your account and we'll send a secure reset link.
              </p>
              <form onSubmit={submit} className="mt-8 space-y-5">
                <Input
                  label="Email address"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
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
                  Send reset link
                </Button>
              </form>
              <div className="mt-8 border-t border-line pt-6 text-center text-sm text-muted">
                Remembered it?{' '}
                <Link to="/signin" className="font-medium text-terracotta transition-colors hover:text-terracotta-600 hover:underline">
                  Sign in
                </Link>
              </div>
            </>
          )}
        </motion.div>
      </div>
    </div>
  );
}
