import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ShieldCheck, KeyRound, History, Check } from 'lucide-react';
import { updatePassword } from '@/lib/authService';
import { PasswordInput, PasswordStrength } from '@/pages/auth/SignInPage';
import { Button } from '@/components/ui/Button';
import { Notice } from '@/components/ui/Feedback';

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function SecurityPage() {
  const [newPassword, setNewPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const reduceMotion = useReducedMotion();

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage('');
    setError('');
    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    setSaving(true);
    try {
      await updatePassword(newPassword);
      setMessage('Your password has been updated.');
      setNewPassword('');
      setConfirm('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update your password.');
    } finally {
      setSaving(false);
    }
  };

  const requirements = [
    { ok: newPassword.length >= 8, label: 'At least 8 characters', tag: 'Required' },
    { ok: confirm.length > 0 && newPassword === confirm, label: 'Both entries match', tag: 'Required' },
    { ok: /[A-Z]/.test(newPassword), label: 'An uppercase letter', tag: 'Strength' },
    { ok: /[0-9]/.test(newPassword), label: 'A number', tag: 'Strength' },
  ] as const;

  const reveal = (delay = 0) => ({
    initial: reduceMotion ? false : { opacity: 0, y: 18 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.6, delay: reduceMotion ? 0 : delay, ease: EASE },
  });

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, ease: EASE }}
      className="mx-auto max-w-3xl space-y-8 overflow-x-hidden"
    >
      {/* Editorial page header */}
      <header className="border-b border-line pb-8">
        <p className="eyebrow-dark">Account security</p>
        <h1 className="mt-4 font-display text-[2.5rem] font-light leading-[0.95] tracking-editorial text-charcoal sm:text-6xl">
          Security
        </h1>
        <p className="mt-4 max-w-xl text-sm leading-7 text-muted">
          Keep your sign-in details current. Choose a strong password, check it against the requirements below, and
          update it whenever you suspect unusual activity.
        </p>
      </header>

      {/* Calm reassurance strip */}
      <motion.section
        {...reveal(0.06)}
        className="flex items-start gap-4 border border-line bg-white px-6 py-5 shadow-card sm:px-7 sm:py-6"
        aria-labelledby="protection-heading"
      >
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-success-light text-success ring-1 ring-success/25">
          <ShieldCheck className="h-5 w-5" aria-hidden="true" strokeWidth={1.6} />
        </span>
        <div className="min-w-0">
          <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-success-dark">Protected</p>
          <h2 id="protection-heading" className="mt-1.5 text-sm font-medium text-charcoal">
            Your account is protected
          </h2>
          <p className="mt-1 text-[13px] leading-relaxed text-muted">
            Your session is authenticated securely. For your safety, avoid sharing your password and sign out on shared devices.
          </p>
        </div>
      </motion.section>

      {/* 01 — Change password */}
      <motion.form
        {...reveal(0.12)}
        onSubmit={changePassword}
        className="border border-line bg-white shadow-card"
        aria-labelledby="change-password-heading"
      >
        <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-5 sm:px-8 sm:py-6">
          <div className="flex min-w-0 items-start gap-4">
            <span className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ivory-50 text-champagne-600 ring-1 ring-line sm:flex">
              <KeyRound className="h-5 w-5" aria-hidden="true" strokeWidth={1.6} />
            </span>
            <div className="min-w-0">
              <p className="eyebrow-dark">Password</p>
              <h2 id="change-password-heading" className="mt-2 font-display text-2xl font-light leading-tight tracking-editorial text-charcoal sm:text-[1.75rem]">
                Change password
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">Choose a strong password you don’t use elsewhere.</p>
            </div>
          </div>
          <span className="hidden shrink-0 font-display text-sm italic text-champagne-600 sm:block" aria-hidden="true">
            01
          </span>
        </div>

        <div className="px-6 py-6 sm:px-8 sm:py-7">
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="min-w-0">
              <PasswordInput label="New password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="Enter a new password" />
              <PasswordStrength password={newPassword} />
            </div>
            <div className="min-w-0">
              <PasswordInput label="Confirm new password" value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="Repeat your new password" />
            </div>
          </div>

          {/* Clear, live password requirements */}
          <div className="mt-6 border border-line bg-ivory-50 px-5 py-4 sm:px-6 sm:py-5">
            <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-muted">Password requirements</p>
            <ul className="mt-3.5 grid gap-2.5 sm:grid-cols-2">
              {requirements.map((r) => (
                <li key={r.label} className="flex items-center gap-2.5 text-[13px]">
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                      r.ok ? 'bg-success/15 text-success' : 'border border-line bg-white text-transparent'
                    }`}
                    aria-hidden="true"
                  >
                    <Check className="h-3 w-3" strokeWidth={2.5} />
                  </span>
                  <span className={`min-w-0 ${r.ok ? 'text-charcoal' : 'text-muted'}`}>{r.label}</span>
                  <span
                    className={`ml-auto shrink-0 text-[9px] font-semibold uppercase tracking-[0.16em] ${
                      r.tag === 'Required' ? 'text-champagne-700' : 'text-muted/70'
                    }`}
                  >
                    {r.tag}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-5 space-y-3">
            {message && <Notice tone="success" message={message} />}
            {error && <Notice tone="error" message={error} />}
          </div>

          <div className="mt-6 flex flex-col-reverse gap-3 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-end">
            <Button type="submit" loading={saving} className="w-full sm:w-auto sm:min-w-[200px]">
              Update password
            </Button>
          </div>
        </div>
      </motion.form>

      {/* 02 — Active session */}
      <motion.section
        {...reveal(0.18)}
        className="flex items-start gap-4 border border-line bg-white px-6 py-5 shadow-card sm:px-7 sm:py-6"
        aria-labelledby="session-heading"
      >
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ivory-50 text-champagne-600 ring-1 ring-line">
          <History className="h-5 w-5" aria-hidden="true" strokeWidth={1.6} />
        </span>
        <div className="min-w-0">
          <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-muted">Session</p>
          <h2 id="session-heading" className="mt-1.5 text-sm font-medium text-charcoal">
            Active session
          </h2>
          <p className="mt-1 text-[13px] leading-relaxed text-muted">
            You’re currently signed in on this device. If you suspect unusual activity, update your password and sign in again.
          </p>
        </div>
      </motion.section>
    </motion.div>
  );
}
