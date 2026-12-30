import { useRef, useState } from 'react';
import { Maximize2, Plus, Pencil, Trash2, Tags, UploadCloud, X } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { useCategories, useGallery, usePackages } from '@/lib/publicQueries';
import { API_BASE_URL, adminApiClient as apiClient, getAdminToken } from '@/lib/api';
import type { Category } from '@/lib/types';
import { TableSkeleton, EmptyState } from '@/components/ui/Feedback';
import { Button, Input } from '@/components/ui/Button';
import { Modal, ConfirmDialog } from '@/components/ui/Modal';
import { Lightbox, useImageViewer } from '@/components/Lightbox';

interface FormState {
  name: string;
  slug: string;
  description: string;
  cover_image_url: string;
  cover_image_public_id: string;
  sort_order: string;
}

const emptyForm: FormState = { name: '', slug: '', description: '', cover_image_url: '', cover_image_public_id: '', sort_order: '0' };

async function uploadCoverImage(file: File): Promise<{ url: string; public_id: string }> {
  const base = API_BASE_URL;
  const token = getAdminToken();
  const fd = new FormData();
  fd.append('image', file);
  fd.append('folder', 'categories');
  const res = await fetch(`${base}/admin/uploads/image`, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    body: fd,
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) throw new Error((data && (data.message || data.error)) || 'Image upload failed');
  return data as { url: string; public_id: string };
}

function CoverImageField({
  label,
  imageUrl,
  uploading,
  onSelect,
  onRemove,
}: {
  label: string;
  imageUrl: string;
  uploading: boolean;
  onSelect: (file: File) => void;
  onRemove: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const { viewerProps, openViewer } = useImageViewer();
  return (
    <div>
      <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.14em] text-espresso">{label}</label>
      {imageUrl ? (
        <div className="relative overflow-hidden rounded-xl border border-line bg-cream">
          <button
            type="button"
            onClick={() => openViewer([{ id: 'category-cover', image_url: imageUrl, title: label || 'Category cover' }], 0)}
            className="block h-44 w-full cursor-zoom-in focus-visible:outline focus-visible:outline-2 focus-visible:outline-terracotta"
            aria-label={`View ${label} full size`}
          >
            <img src={imageUrl} alt="Category cover" className="h-full w-full object-cover" />
          </button>
          <div className="absolute right-2 top-2 z-10 flex gap-2">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="rounded-full bg-white/95 px-3 py-1.5 text-xs font-medium text-espresso shadow-sm hover:bg-white"
              disabled={uploading}
            >
              {uploading ? 'Uploading...' : 'Replace'}
            </button>
            <button
              type="button"
              onClick={onRemove}
              className="rounded-full bg-white/95 p-1.5 text-espresso shadow-sm hover:bg-white hover:text-error"
              aria-label="Remove cover image"
              disabled={uploading}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <span className="pointer-events-none absolute bottom-2 left-2 z-10 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-espresso shadow-sm">
            View full size
          </span>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="flex w-full flex-col items-center justify-center rounded-xl border-2 border-dashed border-blush-300 bg-blush-100/60 px-4 py-8 text-center transition-colors hover:border-terracotta hover:bg-terracotta-50 disabled:opacity-60"
        >
          <UploadCloud className="h-6 w-6 text-terracotta" />
          <span className="mt-2 text-sm font-medium text-espresso">{uploading ? 'Uploading image...' : 'Click to upload cover image'}</span>
          <span className="mt-1 text-xs text-muted">JPG, PNG or WebP, up to 10MB</span>
        </button>
      )}
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (file) onSelect(file);
        }}
      />
      <Lightbox {...viewerProps} />
    </div>
  );
}

export function AdminCategoriesPage() {
  const { data: categories, isLoading } = useCategories();
  const { data: gallery } = useGallery();
  const { data: packages } = usePackages();
  const queryClient = useQueryClient();
  const { viewerProps, openViewer } = useImageViewer();

  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [editTarget, setEditTarget] = useState<Category | null>(null);
  const [editForm, setEditForm] = useState<FormState>(emptyForm);
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [error, setError] = useState('');

  const coverImages = (categories ?? [])
    .filter((cat) => cat.cover_image_url)
    .map((cat) => ({
      id: String(cat.id),
      image_url: cat.cover_image_url!,
      title: cat.name,
      caption: cat.description || undefined,
    }));

  const slugify = (v: string) => v.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  const handleCreateCoverSelect = async (file: File) => {
    setError('');
    setUploadingCover(true);
    try {
      const uploaded = await uploadCoverImage(file);
      setForm((f) => ({ ...f, cover_image_url: uploaded.url, cover_image_public_id: uploaded.public_id }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploadingCover(false);
    }
  };

  const handleEditCoverSelect = async (file: File) => {
    setError('');
    setUploadingCover(true);
    try {
      const uploaded = await uploadCoverImage(file);
      setEditForm((f) => ({ ...f, cover_image_url: uploaded.url, cover_image_public_id: uploaded.public_id }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploadingCover(false);
    }
  };

  const createCategory = async () => {
    if (!form.name.trim()) {
      setError('Name is required');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await apiClient.post('/admin/categories', {
        name: form.name.trim(),
        slug: form.slug || slugify(form.name),
        description: form.description.trim() || null,
        cover_image_url: form.cover_image_url.trim() || null,
        cover_image_public_id: form.cover_image_public_id.trim() || null,
        sort_order: Number(form.sort_order) || 0,
      });
      setCreating(false);
      setForm(emptyForm);
      queryClient.invalidateQueries({ queryKey: ['categories'] });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create the category — the name may already exist.');
    } finally {
      setSaving(false);
    }
  };

  const saveEdit = async () => {
    if (!editTarget) return;
    setSaving(true);
    setError('');
    try {
      await apiClient.patch(`/admin/categories/${editTarget.id}`, {
        name: editForm.name.trim(),
        description: editForm.description.trim() || null,
        cover_image_url: editForm.cover_image_url.trim() || null,
        cover_image_public_id: editForm.cover_image_public_id.trim() || null,
        sort_order: Number(editForm.sort_order) || 0,
      });
      setEditTarget(null);
      queryClient.invalidateQueries({ queryKey: ['categories'] });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the category.');
    } finally {
      setSaving(false);
    }
  };

  const deleteCategory = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await apiClient.del(`/admin/categories/${deleteTarget.id}`);
      setDeleteTarget(null);
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      queryClient.invalidateQueries({ queryKey: ['gallery'] });
      queryClient.invalidateQueries({ queryKey: ['packages'] });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-espresso">Categories</h1>
          <p className="mt-1 text-sm text-muted">Only these categories appear on the public site.</p>
        </div>
        <Button onClick={() => { setError(''); setCreating(true); }}>
          <Plus className="h-4 w-4" /> New category
        </Button>
      </div>

      {isLoading ? (
        <TableSkeleton rows={4} />
      ) : (categories ?? []).length === 0 ? (
        <EmptyState icon={<Tags className="h-6 w-6" />} title="No categories" description="Create the first photography category." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(categories ?? []).map((c) => {
            const imgCount = (gallery ?? []).filter((g) => g.category_id === c.id).length;
            const pkgCount = (packages ?? []).filter((p) => p.category_id === c.id).length;
            const coverIndex = coverImages.findIndex((img) => img.id === String(c.id));
            return (
              <div key={c.id} className="overflow-hidden rounded-2xl border border-line bg-white shadow-card">
                {c.cover_image_url && (
                  <button
                    type="button"
                    onClick={() => openViewer(coverImages, Math.max(0, coverIndex))}
                    aria-label={`View ${c.name} cover image`}
                    className="group relative block aspect-[3/2] w-full cursor-zoom-in overflow-hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-terracotta"
                  >
                    <img src={c.cover_image_url} alt="" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                    <span className="pointer-events-none absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-xs font-semibold text-espresso shadow-card">
                      <Maximize2 className="h-3.5 w-3.5 text-terracotta" /> View photo
                    </span>
                  </button>
                )}
                <div className="p-5">
                  <h3 className="font-display text-lg font-semibold text-espresso">{c.name}</h3>
                  {c.description && <p className="mt-1 text-xs text-muted">{c.description}</p>}
                  <p className="mt-2 text-xs text-muted">{imgCount} images · {pkgCount} packages</p>
                  <div className="mt-4 flex gap-2 border-t border-line pt-3">
                    <button
                      onClick={() => {
                        setError('');
                        setEditTarget(c);
                        setEditForm({
                          name: c.name,
                          slug: c.slug,
                          description: c.description ?? '',
                          cover_image_url: c.cover_image_url ?? '',
                          cover_image_public_id: (c as any).cover_image_public_id ?? '',
                          sort_order: String(c.sort_order),
                        });
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-terracotta hover:bg-terracotta-50 hover:text-terracotta-600"
                    >
                      <Pencil className="h-3.5 w-3.5" /> Edit
                    </button>
                    <button
                      onClick={() => { setError(''); setDeleteTarget(c); }}
                      className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-error hover:bg-error-light"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Delete
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal open={creating} onClose={() => { if (!uploadingCover && !saving) { setCreating(false); setError(''); } }} title="New category">
        <div className="space-y-5">
          <Input label="Name" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="e.g. Newborn" />
          <Input label="Slug (optional)" value={form.slug} onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))} placeholder="auto-generated from name" />
          <Input label="Short description" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} placeholder="Shown on category cards" />
          <CoverImageField
            label="Cover image"
            imageUrl={form.cover_image_url}
            uploading={uploadingCover}
            onSelect={handleCreateCoverSelect}
            onRemove={() => setForm((f) => ({ ...f, cover_image_url: '', cover_image_public_id: '' }))}
          />
          <Input label="Sort order" type="number" value={form.sort_order} onChange={(e) => setForm((f) => ({ ...f, sort_order: e.target.value }))} />
          {error && <p className="rounded-xl bg-error-light px-4 py-3 text-sm text-error-dark">{error}</p>}
          <Button onClick={createCategory} loading={saving} disabled={uploadingCover} className="w-full">Create category</Button>
        </div>
      </Modal>

      <Modal open={Boolean(editTarget)} onClose={() => { if (!uploadingCover && !saving) { setEditTarget(null); setError(''); } }} title={`Edit ${editTarget?.name ?? 'category'}`}>
        <div className="space-y-5">
          <Input label="Name" value={editForm.name} onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))} />
          <Input label="Short description" value={editForm.description} onChange={(e) => setEditForm((f) => ({ ...f, description: e.target.value }))} />
          <CoverImageField
            label="Cover image"
            imageUrl={editForm.cover_image_url}
            uploading={uploadingCover}
            onSelect={handleEditCoverSelect}
            onRemove={() => setEditForm((f) => ({ ...f, cover_image_url: '', cover_image_public_id: '' }))}
          />
          <Input label="Sort order" type="number" value={editForm.sort_order} onChange={(e) => setEditForm((f) => ({ ...f, sort_order: e.target.value }))} />
          {error && <p className="rounded-xl bg-error-light px-4 py-3 text-sm text-error-dark">{error}</p>}
          <Button onClick={saveEdit} loading={saving} disabled={uploadingCover} className="w-full">Save changes</Button>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={deleteCategory}
        title="Delete category?"
        message={`"${deleteTarget?.name}" will be removed. Images and packages in this category become uncategorised but are not deleted.`}
        confirmLabel="Delete"
        destructive
        loading={saving}
      />
      <Lightbox {...viewerProps} />
    </div>
  );
}
