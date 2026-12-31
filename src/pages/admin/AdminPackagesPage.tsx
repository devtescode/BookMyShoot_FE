import { useState } from 'react';
import { Camera, Pencil, Plus, Star, Trash2, UploadCloud } from 'lucide-react';
import { Lightbox, useImageViewer } from '@/components/Lightbox';
import { useQueryClient } from '@tanstack/react-query';
import { usePackages } from '@/lib/publicQueries';
import { API_BASE_URL, adminApiClient as apiClient, getAdminToken } from '@/lib/api';
import { formatPrice, formatDuration } from '@/lib/format';
import type { Package } from '@/lib/types';
import { TableSkeleton, EmptyState } from '@/components/ui/Feedback';
import { Button, Input, Textarea, Select } from '@/components/ui/Button';
import { Modal, ConfirmDialog } from '@/components/ui/Modal';

const PAGE_SIZE = 8;
const OTHER = 'Other (custom)';
const SHOOT_TYPES = ['Portrait session', 'Couple / engagement', 'Family', 'Birthday / celebration', 'Maternity', 'Brand / content', 'Event coverage', 'Wedding', 'Newborn', 'Corporate headshots', 'Product / commercial', OTHER];
const focusRing = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-terracotta';
const iconButton = `flex h-10 w-10 items-center justify-center rounded-full bg-ivory-100 text-charcoal hover:bg-blush disabled:opacity-50 ${focusRing}`;

const emptyForm = {
  shoot_type: '', custom: '', description: '', price: '', duration: '60', photos: '20',
  inclusions: '', cover_url: '', cover_id: '', featured: false, available: true,
};
type Form = typeof emptyForm;

const toForm = (p: Package): Form => {
  const known = SHOOT_TYPES.includes(p.name);
  return {
    shoot_type: known ? p.name : OTHER,
    custom: known ? '' : p.name,
    description: p.description ?? '',
    price: String(p.price_pence / 100),
    duration: String(p.duration_minutes),
    photos: String(p.num_edited_photos),
    inclusions: p.inclusions.join('\n'),
    cover_url: p.cover_image_url ?? '',
    cover_id: p.cover_image_public_id ?? '',
    featured: p.featured,
    available: p.available,
  };
};
const nameOf = (f: Form) => (f.shoot_type === OTHER ? f.custom.trim() : f.shoot_type);
const message = (err: unknown, fallback: string) => (err instanceof Error ? err.message : fallback);

// What would stop a package from selling well.
const problems = (p: Package) => [
  !p.cover_image_url && 'Add a cover photo',
  p.inclusions.length === 0 && 'List what’s included',
  !p.description?.trim() && 'Add a description',
].filter(Boolean) as string[];

export function AdminPackagesPage() {
  const { viewerProps, openViewer } = useImageViewer();
  const { data: packages, isLoading } = usePackages();
  const queryClient = useQueryClient();

  // null = closed, 'new' = creating, a package = editing
  const [target, setTarget] = useState<Package | 'new' | null>(null);
  const [form, setForm] = useState<Form>(emptyForm);
  const [deleteTarget, setDeleteTarget] = useState<Package | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('all');
  const [type, setType] = useState('all');
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');

  const set = (patch: Partial<Form>) => setForm((f) => ({ ...f, ...patch }));
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['packages'] });
  const openForm = (next: Package | 'new') => {
    setError('');
    setForm(next === 'new' ? emptyForm : toForm(next));
    setTarget(next);
  };
  const closeForm = () => {
    setTarget(null);
    setError('');
  };

  const all = packages ?? [];
  const known = SHOOT_TYPES.filter((t) => t !== OTHER).map((t) => t.toLowerCase());
  const matchesType = (p: Package, t: string) =>
    t === OTHER ? !known.includes(p.name.trim().toLowerCase()) : p.name.trim().toLowerCase() === t.toLowerCase();
  const filtered = all
    .filter(
      (p) =>
        (status === 'all' || (status === 'available' && p.available) || (status === 'hidden' && !p.available) || (status === 'featured' && p.featured) || (status === 'attention' && problems(p).length > 0)) &&
        p.name.toLowerCase().includes(search.trim().toLowerCase()) &&
        (type === 'all' || matchesType(p, type)),
    )
    .sort((a, b) => (b.created_at ?? '').localeCompare(a.created_at ?? ''));
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const visible = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  const upload = async (file?: File) => {
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) return setError('Please choose an image under 10MB.');
    setError('');
    setUploading(true);
    try {
      const token = getAdminToken();
      const fd = new FormData();
      fd.append('image', file);
      fd.append('folder', 'packages');
      const res = await fetch(`${API_BASE_URL}/admin/uploads/image`, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        body: fd,
      });
      const text = await res.text();
      const data = text ? JSON.parse(text) : null;
      if (!res.ok) throw new Error(data?.message || data?.error || 'Image upload failed.');
      set({ cover_url: data.url, cover_id: data.public_id });
    } catch (err) {
      setError(message(err, 'Image upload failed.'));
    } finally {
      setUploading(false);
    }
  };

  const save = async () => {
    const name = nameOf(form);
    if (!name || !form.description.trim() || !form.price) return setError('Shoot type, description and price are required.');
    // category_id and tagline are only set on create, so editing keeps the stored ones.
    const payload = {
      name,
      description: form.description.trim(),
      price_pence: Math.round(Number(form.price) * 100),
      duration_minutes: Number(form.duration),
      num_edited_photos: Number(form.photos),
      inclusions: form.inclusions.split('\n').map((s) => s.trim()).filter(Boolean),
      cover_image_url: form.cover_url || null,
      cover_image_public_id: form.cover_id || null,
      featured: form.featured,
      available: form.available,
    };
    setSaving(true);
    setError('');
    try {
      if (target === 'new') {
        const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        await apiClient.post('/admin/packages', { ...payload, category_id: null, tagline: null, slug: `${slug}-${Date.now().toString(36)}` });
        setPage(1);
      } else if (target) {
        await apiClient.patch(`/admin/packages/${target.id}`, payload);
      }
      setTarget(null);
      refresh();
    } catch (err) {
      setError(message(err, 'Could not save the package.'));
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (p: Package, changes: { available?: boolean; featured?: boolean }) => {
    setBusyId(p.id);
    setError('');
    try {
      await apiClient.patch(`/admin/packages/${p.id}`, changes);
      await refresh();
    } catch (err) {
      setError(message(err, 'Could not update the package.'));
    } finally {
      setBusyId(null);
    }
  };

  const remove = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    setError('');
    try {
      await apiClient.del(`/admin/packages/${deleteTarget.id}`);
      refresh();
    } catch (err) {
      setError(message(err, 'Could not delete the package. Try hiding it instead.'));
    } finally {
      setSaving(false);
      setDeleteTarget(null);
    }
  };

  const tabs = [
    ['all', 'All', all.length],
    ['available', 'Live', all.filter((p) => p.available).length],
    ['hidden', 'Hidden', all.filter((p) => !p.available).length],
    ['featured', 'On homepage', all.filter((p) => p.featured).length],
    ['attention', 'Needs attention', all.filter((p) => problems(p).length > 0).length],
  ] as const;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-charcoal">Packages</h1>
          <p className="text-sm text-muted">Manage what customers can book.</p>
        </div>
        <Button size="sm" onClick={() => openForm('new')}><Plus className="h-4 w-4" /> Add package</Button>
      </header>

      {/* Overview cards double as filters */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        {tabs.map(([key, label, count]) => (
          <button key={key} type="button" aria-pressed={status === key} onClick={() => { setStatus(key); setPage(1); }} className={`rounded-xl border-b-4 bg-white p-3 text-left shadow-card ${focusRing} ${status === key ? 'border-terracotta' : 'border-transparent'}`}>
            <span className={`block text-2xl font-semibold tabular-nums ${key === 'attention' && count > 0 ? 'text-terracotta' : 'text-charcoal'}`}>{count}</span>
            <span className="text-xs text-muted">{label}</span>
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <input type="search" aria-label="Search packages" placeholder="Search by name" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} className={`min-h-11 flex-1 rounded-lg border border-line bg-white px-3 text-base sm:text-sm ${focusRing}`} />
        <select aria-label="Filter by shoot type" value={type} onChange={(e) => { setType(e.target.value); setPage(1); }} className={`min-h-11 rounded-lg border border-line bg-white px-3 text-base sm:w-64 sm:text-sm ${focusRing}`}>
          <option value="all">All shoot types</option>
          {SHOOT_TYPES.map((t) => <option key={t} value={t}>{t} ({all.filter((p) => matchesType(p, t)).length})</option>)}
        </select>
      </div>

      {error && !target && <p role="alert" className="rounded-xl bg-error-light p-3 text-sm text-error-dark">{error}</p>}

      {isLoading ? (
        <TableSkeleton rows={4} />
      ) : visible.length === 0 ? (
        <EmptyState
          title={all.length ? 'No packages match' : 'No packages yet'}
          description={all.length ? 'Try another filter.' : 'Add your first package so customers can book it.'}
          action={<Button size="sm" onClick={() => (all.length ? (setStatus('all'), setType('all'), setSearch('')) : openForm('new'))}>{all.length ? 'Clear filters' : 'Add package'}</Button>}
        />
      ) : (
        <ul className="space-y-2">
          {visible.map((p) => (
            <li key={p.id} className={`flex flex-wrap items-center gap-3 rounded-xl border-l-4 bg-white p-3 shadow-card ${p.available ? 'border-success' : 'border-ivory-300'}`}>
              <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-blush">
                {p.cover_image_url ? (
                  <button type="button" onClick={() => openViewer([{ id: p.id, image_url: p.cover_image_url!, title: p.name }], 0)} aria-label={`View ${p.name} cover`} className={`h-full w-full ${focusRing}`}>
                    <img src={p.cover_image_url} alt="" loading="lazy" className="h-full w-full object-cover" />
                  </button>
                ) : (
                  <Camera className="absolute inset-0 m-auto h-5 w-5 text-terracotta" aria-hidden="true" />
                )}
              </div>

              <div className="min-w-0 flex-1 basis-40">
                <h2 className="break-words text-sm font-semibold text-charcoal">{p.name}</h2>
                <p className="text-xs text-muted">{formatDuration(p.duration_minutes)}, {p.num_edited_photos} edited photos</p>
                <div className="mt-1 flex flex-wrap gap-1">
                  {problems(p).map((issue) => (
                    <button key={issue} type="button" onClick={() => openForm(p)} className={`rounded-full bg-amber-50 px-2 py-0.5 text-xs text-amber-700 underline ${focusRing}`}>
                      {issue}
                    </button>
                  ))}
                </div>
              </div>

              <p className="w-24 text-right text-base font-semibold tabular-nums text-charcoal">{formatPrice(p.price_pence)}</p>

              <div className="flex w-full items-center justify-between gap-2 md:w-auto">
                <button type="button" role="switch" aria-checked={p.available} aria-label={`${p.name} live on site`} disabled={busyId === p.id} onClick={() => toggle(p, { available: !p.available })} className={`flex min-h-10 w-24 items-center gap-2 text-xs font-semibold disabled:opacity-50 ${focusRing}`}>
                  <span className={`flex h-6 w-11 rounded-full p-0.5 ${p.available ? 'justify-end bg-success' : 'justify-start bg-ivory-300'}`}>
                    <span className="h-5 w-5 rounded-full bg-white shadow" />
                  </span>
                  {p.available ? 'Live' : 'Hidden'}
                </button>
                <div className="flex gap-1">
                  <button type="button" className={iconButton} disabled={busyId === p.id} aria-pressed={p.featured} onClick={() => toggle(p, { featured: !p.featured })} aria-label={`Feature ${p.name} on homepage`} title="Feature on homepage">
                    <Star className={`h-4 w-4 ${p.featured ? 'fill-terracotta text-terracotta' : ''}`} />
                  </button>
                  <button type="button" className={iconButton} onClick={() => openForm(p)} aria-label={`Edit ${p.name}`} title="Edit"><Pencil className="h-4 w-4" /></button>
                  <button type="button" className={iconButton} onClick={() => setDeleteTarget(p)} aria-label={`Delete ${p.name}`} title="Delete"><Trash2 className="h-4 w-4 text-error" /></button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {pages > 1 && (
        <nav aria-label="Package pages" className="flex items-center justify-between gap-3">
          <Button size="sm" variant="secondary" disabled={current === 1} onClick={() => setPage(current - 1)}>Previous</Button>
          <p className="text-sm text-muted">Page {current} of {pages}</p>
          <Button size="sm" variant="secondary" disabled={current === pages} onClick={() => setPage(current + 1)}>Next</Button>
        </nav>
      )}

      <Modal open={Boolean(target)} onClose={closeForm} title={target === 'new' ? 'Add package' : 'Edit package'} maxWidth="max-w-3xl">
        <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-[14rem_minmax(0,1fr)]">
            <div>
              <label className="relative flex aspect-[4/3] cursor-pointer items-center justify-center overflow-hidden rounded-2xl bg-ivory-200 focus-within:outline focus-within:outline-2 focus-within:outline-terracotta md:aspect-[4/5]">
                <input type="file" accept="image/*" className="sr-only" disabled={uploading} aria-label="Upload cover image" onChange={(e) => { upload(e.target.files?.[0]); e.target.value = ''; }} />
                {form.cover_url ? <img src={form.cover_url} alt="Cover" className="absolute inset-0 h-full w-full object-cover" /> : <UploadCloud className="h-8 w-8 text-terracotta" />}
                <span className="absolute bottom-2 left-2 rounded-full bg-white px-3 py-1.5 text-xs font-semibold shadow-card">
                  {uploading ? 'Uploading…' : form.cover_url ? 'Replace cover' : 'Add cover'}
                </span>
              </label>
              {form.cover_url && <button type="button" className="min-h-11 text-sm text-error underline" onClick={() => set({ cover_url: '', cover_id: '' })}>Remove cover</button>}
            </div>
            <div className="min-w-0 space-y-3">
              <Select label="Shoot type" value={form.shoot_type} onChange={(e) => set({ shoot_type: e.target.value })}>
                <option value="">Select a shoot type</option>
                {SHOOT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </Select>
              {form.shoot_type === OTHER && <Input label="Custom shoot type" value={form.custom} onChange={(e) => set({ custom: e.target.value })} />}
              <Textarea label="Description" rows={3} value={form.description} onChange={(e) => set({ description: e.target.value })} />
              <div className="grid gap-3 sm:grid-cols-3">
                <Input label="Price (GBP)" type="number" min={0} step="0.01" value={form.price} onChange={(e) => set({ price: e.target.value })} />
                <Input label="Minutes" type="number" min={15} value={form.duration} onChange={(e) => set({ duration: e.target.value })} />
                <Input label="Edited photos" type="number" min={1} value={form.photos} onChange={(e) => set({ photos: e.target.value })} />
              </div>
              <Textarea label="What’s included (one per line)" rows={3} value={form.inclusions} onChange={(e) => set({ inclusions: e.target.value })} />
              {([['available', 'Available for booking'], ['featured', 'Feature on homepage']] as const).map(([key, label]) => (
                <label key={key} className="flex min-h-11 items-center gap-3 rounded-xl bg-ivory-100 px-3 text-sm">
                  <input type="checkbox" className="h-4 w-4 accent-terracotta" checked={form[key]} onChange={(e) => set({ [key]: e.target.checked })} />
                  {label}
                </label>
              ))}
            </div>
          </div>
          {error && <p role="alert" className="rounded-xl bg-error-light p-3 text-sm text-error-dark">{error}</p>}
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2 pb-2 sm:flex sm:justify-end">
          <Button variant="ghost" onClick={closeForm}>Cancel</Button>
          <Button onClick={save} loading={saving} disabled={uploading}>{target === 'new' ? 'Create package' : 'Save changes'}</Button>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={remove}
        title="Delete this package?"
        message={`“${deleteTarget?.name}” will be permanently removed. If it has bookings, hide it instead.`}
        confirmLabel="Delete"
        destructive
        loading={saving}
      />

      <Lightbox {...viewerProps} />
    </div>
  );
}