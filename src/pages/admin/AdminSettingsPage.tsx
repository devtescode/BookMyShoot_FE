import { useState, useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Save, ShieldCheck, CreditCard, Bell } from 'lucide-react';
import { useBusinessSettings } from '@/lib/publicQueries';
import { adminApiClient as apiClient } from '@/lib/api';
import { Input, Textarea, Button } from '@/components/ui/Button';

interface SettingsForm {
  business_name: string;
  business_email: string;
  contact_phone: string;
  business_location: string;
  instagram_url: string;
  facebook_url: string;
  twitter_url: string;
  booking_policy: string;
  cancellation_policy: string;
  email_notifications: boolean;
  sms_notifications: boolean;
}

export function AdminSettingsPage() {
  const { data: settings, isLoading } = useBusinessSettings();
  const queryClient = useQueryClient();

  const [form, setForm] = useState<SettingsForm | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (settings && !form) {
      setForm({
        business_name: settings.business_name,
        business_email: settings.business_email,
        contact_phone: settings.contact_phone,
        business_location: settings.business_location,
        instagram_url: settings.instagram_url ?? '',
        facebook_url: settings.facebook_url ?? '',
        twitter_url: settings.twitter_url ?? '',
        booking_policy: settings.booking_policy ?? '',
        cancellation_policy: settings.cancellation_policy ?? '',
        email_notifications: true,
        sms_notifications: false,
      });
    }
  }, [settings, form]);

  const set = (key: keyof SettingsForm) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const value = e.target.type === 'checkbox' ? (e.target as HTMLInputElement).checked : e.target.value;
    setForm((f) => (f ? { ...f, [key]: value } : f));
    setSaved(false);
  };

  const save = async () => {
    if (!form) return;
    setSaving(true);
    setError('');
    try {
      await apiClient.patch('/admin/settings', {
        business_name: form.business_name.trim(),
        business_email: form.business_email.trim(),
        contact_phone: form.contact_phone.trim(),
        business_location: form.business_location.trim(),
        instagram_url: form.instagram_url.trim() || null,
        facebook_url: form.facebook_url.trim() || null,
        twitter_url: form.twitter_url.trim() || null,
        booking_policy: form.booking_policy.trim() || null,
        cancellation_policy: form.cancellation_policy.trim() || null,
        email_notifications: form.email_notifications,
        sms_notifications: form.sms_notifications,
      });
      setSaved(true);
      queryClient.invalidateQueries({ queryKey: ['business-settings'] });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the settings. Try again.');
    } finally {
      setSaving(false);
    }
  };

  if (isLoading || !form) {
    return (
      <div className="mx-auto max-w-3xl">
        <div className="h-96 animate-pulse rounded-2xl bg-ivory-300/70" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-3xl font-semibold text-charcoal">Settings</h1>
        <p className="mt-1 text-sm text-muted">Business configuration used across the public site.</p>
      </div>

      <section className="space-y-5 rounded-2xl border border-line bg-white p-8 shadow-card">
        <h2 className="font-display text-lg font-semibold text-charcoal">Business details</h2>
        <div className="grid gap-5 sm:grid-cols-2">
          <Input label="Business name" value={form.business_name} onChange={set('business_name')} />
          <Input label="Business email" type="email" value={form.business_email} onChange={set('business_email')} />
          <Input label="Contact phone" value={form.contact_phone} onChange={set('contact_phone')} />
          <Input label="Location" value={form.business_location} onChange={set('business_location')} />
        </div>
      </section>

      <section className="space-y-5 rounded-2xl border border-line bg-white p-8 shadow-card">
        <h2 className="font-display text-lg font-semibold text-charcoal">Social media</h2>
        <Input label="Instagram URL" value={form.instagram_url} onChange={set('instagram_url')} placeholder="https://instagram.com/…" />
        <Input label="Facebook URL" value={form.facebook_url} onChange={set('facebook_url')} placeholder="https://facebook.com/…" />
        <Input label="X (Twitter) URL" value={form.twitter_url} onChange={set('twitter_url')} placeholder="https://x.com/…" />
      </section>

      <section className="space-y-5 rounded-2xl border border-line bg-white p-8 shadow-card">
        <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-charcoal">
          <Bell className="h-5 w-5 text-champagne-600" /> Notification preferences
        </h2>
        <label className="flex items-center gap-3 text-sm text-charcoal-700">
          <input type="checkbox" checked={form.email_notifications} onChange={set('email_notifications')} className="h-4 w-4 rounded border-line accent-champagne-500" />
          Email notifications for bookings and payments
        </label>
        <label className="flex items-center gap-3 text-sm text-charcoal-700">
          <input type="checkbox" checked={form.sms_notifications} onChange={set('sms_notifications')} className="h-4 w-4 rounded border-line accent-champagne-500" />
          SMS reminders for upcoming shoots
        </label>
      </section>

      <section className="space-y-5 rounded-2xl border border-line bg-white p-8 shadow-card">
        <h2 className="font-display text-lg font-semibold text-charcoal">Policies</h2>
        <Textarea label="Booking policy" rows={3} value={form.booking_policy} onChange={set('booking_policy')} />
        <Textarea label="Cancellation policy" rows={3} value={form.cancellation_policy} onChange={set('cancellation_policy')} />
        <p className="text-xs text-muted">These texts are shown on the FAQ and Policies pages.</p>
      </section>

      <section className="rounded-2xl border border-line bg-white p-8 shadow-card">
        <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-charcoal">
          <CreditCard className="h-5 w-5 text-champagne-600" /> Payments
        </h2>
        <div className="mt-4 flex items-center justify-between rounded-xl bg-ivory-200/60 p-4">
          <div>
            <p className="text-sm font-medium text-charcoal">Stripe payment processing</p>
            <p className="text-xs text-muted">
              Secrets live only in server-side environment variables — never in this app's code.
            </p>
          </div>
          <span className="rounded-full border border-success/20 bg-success-light px-3 py-1 text-xs font-medium text-success-dark">
            Configured
          </span>
        </div>
      </section>

      <section className="rounded-2xl border border-line bg-white p-8 shadow-card">
        <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-charcoal">
          <ShieldCheck className="h-5 w-5 text-champagne-600" /> Admin security
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Admin rights are enforced by a server-side role flag on your account — customers can
          never see or reach these pages, and the flag cannot be changed from the app.
        </p>
      </section>

      {error && <p className="rounded-xl bg-error-light px-4 py-3 text-sm text-error-dark">{error}</p>}
      {saved && <p className="rounded-xl bg-success-light px-4 py-3 text-sm text-success-dark">Settings saved.</p>}

      <div className="sticky bottom-6 flex justify-end">
        <Button onClick={save} loading={saving} size="lg">
          <Save className="h-4 w-4" /> Save settings
        </Button>
      </div>
    </div>
  );
}
