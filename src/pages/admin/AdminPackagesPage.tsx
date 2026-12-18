import { useState } from 'react';
import { Plus, Pencil, Archive, Star, Trash2, UploadCloud, X } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { usePackages, useCategories } from '@/lib/publicQueries';
import { adminApiClient as apiClient, getAdminToken } from '@/lib/api';
import { formatPrice, formatDuration } from '@/lib/format';
import type { Package } from '@/lib/types';
import { TableSkeleton, EmptyState } from '@/components/ui/Feedback';
import { Button, Input, Textarea, Select } from '@/components/ui/Button';
import { Modal, ConfirmDialog } from '@/components/ui/Modal';

interface FormState {
  name: string;
  tagline: string;
  description: string;
  price_pounds: string;
  duration_minutes: string;
  num_edited_photos: string;
  inclusions: string;
  cover_image_url: string;
  cover_image_public_id: string;
  category_id: string;
  featured: boolean;
  available: boolean;
}

const emptyForm: FormState = { name: '', tagline: '', description: '', price_pounds: '', duration_minutes: '60', num_edited_photos: '20', inclusions: '', cover_image_url: '', cover_image_public_id: '', category_id: '', featured: false, available: true };

function toFormState(p: Package): FormState {
  return { name: p.name, tagline: p.tagline ?? '', description: p.description, price_pounds: String(p.price_pence / 100), duration_minutes: String(p.duration_minutes), num_edited_photos: String(p.num_edited_photos), inclusions: p.inclusions.join('\n'), cover_image_url: p.cover_image_url ?? '', cover_image_public_id: p.cover_image_public_id ?? '', category_id: p.category_id ?? '', featured: p.featured, available: p.available };
}

export function AdminPackagesPage() {
  const { data: packages, isLoading } = usePackages();
  const { data: categories } = useCategories();
  const queryClient = useQueryClient();
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [editTarget, setEditTarget] = useState<Package | null>(null);
  const [editForm, setEditForm] = useState<FormState>(emptyForm);
  const [deleteTarget, setDeleteTarget] = useState<Package | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const slugify = (v: string) => v.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const [uploadingCover, setUploadingCover] = useState(false);

  const uploadCover = async (file: File, onDone: (url: string, publicId: string) => void) => {
    setError('');
    setUploadingCover(true);
    try {
      const base = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') || 'http://localhost:5000/api';
      const token = getAdminToken();
      const fd = new FormData();
      fd.append('image', file);
      fd.append('folder', 'packages');
      const res = await fetch(`${base}/admin/uploads/image`, { method: 'POST', headers: token ? { Authorization: `Bearer ${token}` } : undefined, body: fd });
      const text = await res.text();
      const data = text ? JSON.parse(text) : null;
      if (!res.ok) throw new Error((data && (data.message || data.error)) || 'Image upload failed');
      onDone(data.url, data.public_id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploadingCover(false);
    }
  };

  const buildPayload = (f: FormState) => ({
    name: f.name.trim(), tagline: f.tagline.trim() || null, description: f.description.trim(),
    price_pence: Math.round(Number(f.price_pounds) * 100), duration_minutes: Number(f.duration_minutes),
    num_edited_photos: Number(f.num_edited_photos), inclusions: f.inclusions.split('\n').map((s) => s.trim()).filter(Boolean),
    cover_image_url: f.cover_image_url.trim() || null, cover_image_public_id: f.cover_image_public_id.trim() || null, category_id: f.category_id || null, featured: f.featured, available: f.available,
  });

  const createPackage = async () => {
    if (!form.name.trim() || !form.description.trim() || !form.price_pounds) { setError('Name, description and price are required'); return; }
    setSaving(true); setError('');
    try {
      await apiClient.post('/admin/packages', { ...buildPayload(form), slug: `${slugify(form.name)}-${Date.now().toString(36)}` });
      setCreating(false); setForm(emptyForm); queryClient.invalidateQueries({ queryKey: ['packages'] });
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not create the package.'); }
    finally { setSaving(false); }
  };

  const saveEdit = async () => {
    if (!editTarget) return;
    setSaving(true); setError('');
    try {
      await apiClient.patch(`/admin/packages/${editTarget.id}`, buildPayload(editForm));
      setEditTarget(null); queryClient.invalidateQueries({ queryKey: ['packages'] });
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not save the package.'); }
    finally { setSaving(false); }
  };

  const toggleArchive = async (p: Package) => { await apiClient.patch(`/admin/packages/${p.id}`, { available: !p.available }); queryClient.invalidateQueries({ queryKey: ['packages'] }); };
  const toggleFeatured = async (p: Package) => { await apiClient.patch(`/admin/packages/${p.id}`, { featured: !p.featured }); queryClient.invalidateQueries({ queryKey: ['packages'] }); };
  const deletePackage = async () => { if (!deleteTarget) return; setSaving(true); try { await apiClient.del(`/admin/packages/${deleteTarget.id}`); setDeleteTarget(null); queryClient.invalidateQueries({ queryKey: ['packages'] }); } finally { setSaving(false); } };

  const formFields = (f: FormState, set: (patch: Partial<FormState>) => void) => (
    <div className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <Input label="Package name" value={f.name} onChange={(e) => set({ name: e.target.value })} placeholder="e.g. Golden Hour Session" />
        <Input label="Tagline" value={f.tagline} onChange={(e) => set({ tagline: e.target.value })} placeholder="One memorable line" />
      </div>
      <Textarea label="Description" rows={3} value={f.description} onChange={(e) => set({ description: e.target.value })} />
      <div className="grid gap-5 sm:grid-cols-3">
        <Input label="Price (GBP)" type="number" min={0} step="0.01" value={f.price_pounds} onChange={(e) => set({ price_pounds: e.target.value })} />
        <Input label="Duration (minutes)" type="number" min={15} value={f.duration_minutes} onChange={(e) => set({ duration_minutes: e.target.value })} />
        <Input label="Edited photos" type="number" min={1} value={f.num_edited_photos} onChange={(e) => set({ num_edited_photos: e.target.value })} />
      </div>
      <Textarea label="Inclusions (one per line)" rows={4} value={f.inclusions} onChange={(e) => set({ inclusions: e.target.value })} placeholder={'2 hour session\n30 edited photos\nOnline gallery'} />
      <div>
        <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.14em] text-charcoal/70">Cover image</label>
        {f.cover_image_url ? (
          <div className="relative overflow-hidden rounded-xl border border-line bg-ivory-100">
            <img src={f.cover_image_url} alt="Package cover" className="h-44 w-full object-cover" />
            <div className="absolute right-2 top-2 flex gap-2">
              <label className="cursor-pointer rounded-full bg-white/95 px-3 py-1.5 text-xs font-medium text-charcoal shadow-sm hover:bg-white">
                {uploadingCover ? 'Uploading...' : 'Replace'}
                <input type="file" accept="image/*" className="hidden" disabled={uploadingCover} onChange={(e) => { const file = e.target.files?.[0]; e.target.value=''; if (file) uploadCover(file, (url, publicId) => set({ cover_image_url: url, cover_image_public_id: publicId })); }} />
              </label>
              <button type="button" onClick={() => set({ cover_image_url: '', cover_image_public_id: '' })} className="rounded-full bg-white/95 p-1.5 text-charcoal shadow-sm hover:bg-white hover:text-error" aria-label="Remove cover image" disabled={uploadingCover}><X className="h-4 w-4" /></button>
            </div>
          </div>
        ) : (
          <label className={`flex w-full cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-ivory-300 bg-ivory-100/60 px-4 py-8 text-center transition-colors hover:border-champagne-400 hover:bg-champagne-50 ${uploadingCover ? 'opacity-60' : ''}`}>
            <UploadCloud className="h-6 w-6 text-champagne-600" />
            <span className="mt-2 text-sm font-medium text-charcoal">{uploadingCover ? 'Uploading image...' : 'Click to upload cover image'}</span>
            <span className="mt-1 text-xs text-muted">JPG, PNG or WebP, up to 10MB</span>
            <input type="file" accept="image/*" className="hidden" disabled={uploadingCover} onChange={(e) => { const file = e.target.files?.[0]; e.target.value=''; if (file) uploadCover(file, (url, publicId) => set({ cover_image_url: url, cover_image_public_id: publicId })); }} />
          </label>
        )}
      </div>
      <Select label="Category" value={f.category_id} onChange={(e) => set({ category_id: e.target.value })}>
        <option value="">No category</option>
        {categories?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
      </Select>
      <div className="flex gap-6">
        <label className="flex items-center gap-2 text-sm text-charcoal-700"><input type="checkbox" checked={f.featured} onChange={(e) => set({ featured: e.target.checked })} className="h-4 w-4 rounded border-line accent-champagne-500" />Featured on homepage</label>
        <label className="flex items-center gap-2 text-sm text-charcoal-700"><input type="checkbox" checked={f.available} onChange={(e) => set({ available: e.target.checked })} className="h-4 w-4 rounded border-line accent-champagne-500" />Available for booking</label>
      </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-charcoal">Packages & Pricing</h1>
          <p className="mt-1 text-sm text-muted">Create, price and schedule every bookable package.</p>
        </div>
        <Button onClick={() => setCreating(true)}><Plus className="h-4 w-4" /> New package</Button>
      </div>
      {isLoading ? <TableSkeleton rows={4} /> : (packages ?? []).length === 0 ? <EmptyState title="No packages yet" description="Create your first bookable package." /> : (
        <div className="overflow-x-auto rounded-2xl border border-line bg-white shadow-card">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead><tr className="border-b border-line text-xs uppercase tracking-wide2 text-muted"><th className="px-6 py-4 font-medium">Package</th><th className="px-6 py-4 font-medium">Price</th><th className="px-6 py-4 font-medium">Duration</th><th className="px-6 py-4 font-medium">Photos</th><th className="px-6 py-4 font-medium">Flags</th><th className="px-6 py-4 font-medium text-right">Manage</th></tr></thead>
            <tbody className="divide-y divide-line">
              {(packages ?? []).map((p) => (
                <tr key={p.id} className="hover:bg-ivory-100/60">
                  <td className="px-6 py-4"><p className="font-medium text-charcoal">{p.name}</p><p className="text-xs text-muted">{p.categories?.name ?? 'Uncategorised'}</p></td>
                  <td className="px-6 py-4 font-semibold text-charcoal">{formatPrice(p.price_pence)}</td>
                  <td className="px-6 py-4 text-charcoal-700">{formatDuration(p.duration_minutes)}</td>
                  <td className="px-6 py-4 text-charcoal-700">{p.num_edited_photos}</td>
                  <td className="px-6 py-4"><div className="flex gap-1.5">{p.featured && <span className="inline-flex items-center gap-1 rounded-full bg-champagne-100 px-2.5 py-1 text-xs text-champagne-700"><Star className="h-3 w-3" /> Featured</span>}<span className={`rounded-full px-2.5 py-1 text-xs ${p.available ? 'bg-success-light text-success-dark' : 'bg-error-light text-error-dark'}`}>{p.available ? 'Live' : 'Archived'}</span></div></td>
                  <td className="px-6 py-4 text-right"><div className="inline-flex gap-1">
                    <button onClick={() => { setEditTarget(p); setEditForm(toFormState(p)); }} className="rounded-lg p-2 text-charcoal hover:bg-ivory-200" aria-label="Edit package"><Pencil className="h-4 w-4" /></button>
                    <button onClick={() => toggleFeatured(p)} className="rounded-lg p-2 text-champagne-600 hover:bg-champagne-50" aria-label="Toggle featured"><Star className="h-4 w-4" /></button>
                    <button onClick={() => toggleArchive(p)} className="rounded-lg p-2 text-charcoal hover:bg-ivory-200" aria-label="Toggle availability"><Archive className="h-4 w-4" /></button>
                    <button onClick={() => setDeleteTarget(p)} className="rounded-lg p-2 text-muted hover:bg-error-light hover:text-error" aria-label="Delete package"><Trash2 className="h-4 w-4" /></button>
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Modal open={creating} onClose={() => setCreating(false)} title="New package" maxWidth="max-w-2xl">
        {formFields(form, (patch) => setForm((f) => ({ ...f, ...patch })))}
        {error && <p className="mt-4 rounded-xl bg-error-light px-4 py-3 text-sm text-error-dark">{error}</p>}
        <Button onClick={createPackage} loading={saving} disabled={uploadingCover} className="mt-6 w-full">Create package</Button>
      </Modal>
      <Modal open={Boolean(editTarget)} onClose={() => setEditTarget(null)} title={`Edit ${editTarget?.name}`} maxWidth="max-w-2xl">
        {formFields(editForm, (patch) => setEditForm((f) => ({ ...f, ...patch })))}
        {error && <p className="mt-4 rounded-xl bg-error-light px-4 py-3 text-sm text-error-dark">{error}</p>}
        <Button onClick={saveEdit} loading={saving} disabled={uploadingCover} className="mt-6 w-full">Save changes</Button>
      </Modal>
      <ConfirmDialog open={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)} onConfirm={deletePackage} title="Delete package?" message={`"${deleteTarget?.name}" will be permanently removed. Consider archiving it instead to keep past bookings intact.`} confirmLabel="Delete" destructive loading={saving} />
    </div>
  );
}
