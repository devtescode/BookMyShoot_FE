import { useMemo, useState } from 'react';
import { UploadCloud, Trash2, Star, X, Images, Maximize2 } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { useGallery } from '@/lib/publicQueries';
import { API_BASE_URL, adminApiClient as apiClient, getAdminToken } from '@/lib/api';
import { formatDateTime } from '@/lib/format';
import type { GalleryImage } from '@/lib/types';
import { TableSkeleton, EmptyState } from '@/components/ui/Feedback';
import { Button, Input } from '@/components/ui/Button';
import { Modal, ConfirmDialog } from '@/components/ui/Modal';
import { Lightbox, useImageViewer } from '@/components/Lightbox';

interface PendingImage {
  file: File;
  previewUrl: string;
  title: string;
  caption: string;
  categoryLabel: string;
  progress: number;
}

export function AdminGalleryPage() {
  const { data: images, isLoading } = useGallery();
  const queryClient = useQueryClient();
  const [pending, setPending] = useState<PendingImage[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [detail, setDetail] = useState<GalleryImage | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editCaption, setEditCaption] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<GalleryImage | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const { viewerProps, openViewer } = useImageViewer();

  const counts = useMemo(() => images?.length ?? 0, [images]);
  const portfolioViewerImages = (images ?? [])
    .filter((img) => Boolean(img.image_url))
    .map((img) => ({ id: img.id, image_url: img.image_url, title: img.title, caption: img.category_label || img.categories?.name || undefined }));

  const addFiles = (files: FileList | null) => {
    if (!files) return;
    const next: PendingImage[] = [];
    for (const file of Array.from(files)) {
      if (!file.type.startsWith('image/')) continue;
      if (file.size > 10 * 1024 * 1024) continue;
      next.push({ file, previewUrl: URL.createObjectURL(file), title: file.name.replace(/\.[^.]+$/, ''), caption: '', categoryLabel: '', progress: 0 });
    }
    setPending((p) => [...p, ...next]);
  };

  const uploadAll = async () => {
    if (pending.length === 0) return;
    setUploading(true); setUploadError('');
    try {
      const base = API_BASE_URL;
      const token = getAdminToken();
      for (const item of pending) {
        const fd = new FormData();
        fd.append('image', item.file);
        fd.append('title', item.title);
        fd.append('caption', item.caption || '');
        fd.append('category_label', item.categoryLabel.trim());
        const res = await fetch(`${base}/admin/gallery/upload`, {
          method: 'POST',
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
          body: fd,
        });
        if (!res.ok) {
          const text = await res.text();
          let msg = 'Upload failed';
          try { msg = JSON.parse(text).message || msg; } catch { /* ignore parse error */ }
          throw new Error(msg);
        }
        setPending((p) => p.map((x) => (x.file === item.file ? { ...x, progress: 100 } : x)));
      }
      setPending([]);
      queryClient.invalidateQueries({ queryKey: ['gallery'] });
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Upload failed. Try again.');
    } finally {
      setUploading(false);
    }
  };

  const saveDetail = async () => {
    if (!detail) return;
    await apiClient.patch(`/admin/gallery/${detail.id}`, { title: editTitle, caption: editCaption || null, category_label: editCategory.trim() || null });
    setDetail(null);
    queryClient.invalidateQueries({ queryKey: ['gallery'] });
  };

  const toggleFeatured = async (img: GalleryImage) => { await apiClient.patch(`/admin/gallery/${img.id}`, { featured: !img.featured }); queryClient.invalidateQueries({ queryKey: ['gallery'] }); };

  const deleteImage = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiClient.del(`/admin/gallery/${deleteTarget.id}`);
      setDeleteTarget(null); setDetail(null);
      queryClient.invalidateQueries({ queryKey: ['gallery'] });
    } finally { setDeleting(false); }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-terracotta">Portfolio</p>
        <h1 className="mt-2 font-display text-3xl font-semibold text-charcoal">Gallery</h1>
        <p className="mt-1 text-sm text-muted">{counts} photos in your portfolio. Upload work and tag each image with a category (e.g. Wedding, Newborn, Portrait).</p>
      </div>

      <section className="rounded-2xl border border-line bg-white p-6 shadow-card">
        <div onDragOver={(e) => { e.preventDefault(); setDragOver(true); }} onDragLeave={() => setDragOver(false)} onDrop={(e) => { e.preventDefault(); setDragOver(false); addFiles(e.dataTransfer.files); }} className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-12 text-center transition-colors ${dragOver ? 'border-champagne-400 bg-champagne-50' : 'border-line bg-cream'}`}>
          <UploadCloud className="h-10 w-10 text-terracotta" />
          <p className="mt-4 font-medium text-charcoal">Drag & drop portfolio photos here</p>
          <p className="mt-1 text-xs text-muted">JPG, PNG or WebP up to 10MB each</p>
          <label className="mt-5 cursor-pointer rounded-full bg-terracotta px-6 py-3 text-sm font-medium uppercase tracking-wide2 text-white transition-colors hover:bg-terracotta-600">Choose files<input type="file" accept="image/*" multiple className="hidden" onChange={(e) => addFiles(e.target.files)} /></label>
        </div>
        {uploadError && <p className="mt-4 rounded-xl bg-error-light px-4 py-3 text-sm text-error-dark">{uploadError}</p>}
        {pending.length > 0 && (
          <div className="mt-6 space-y-4">
            {pending.map((item, idx) => (
              <div key={idx} className="flex flex-wrap items-center gap-4 rounded-2xl border border-line p-4">
                <button
                  type="button"
                  onClick={() => {
                    const queue = pending.filter((p) => Boolean(p.previewUrl));
                    openViewer(
                      queue.map((p) => ({ id: p.previewUrl, image_url: p.previewUrl, title: p.title || p.file.name, caption: p.caption || undefined })),
                      queue.findIndex((p) => p.previewUrl === item.previewUrl),
                    );
                  }}
                  aria-label={`View ${item.title || item.file.name} full size`}
                  className="h-16 w-16 shrink-0 cursor-zoom-in overflow-hidden rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-terracotta"
                >
                  <img src={item.previewUrl} alt="" className="h-16 w-16 object-cover" />
                </button>
                <div className="grid min-w-0 flex-1 gap-3 sm:grid-cols-3">
                  <Input label="Title" value={item.title} onChange={(e) => setPending((p) => p.map((x, i) => (i === idx ? { ...x, title: e.target.value } : x)))} />
                  <Input label="Category" value={item.categoryLabel} onChange={(e) => setPending((p) => p.map((x, i) => (i === idx ? { ...x, categoryLabel: e.target.value } : x)))} placeholder="e.g. Wedding, Newborn" />
                  <Input label="Caption (optional)" value={item.caption} onChange={(e) => setPending((p) => p.map((x, i) => (i === idx ? { ...x, caption: e.target.value } : x)))} />
                </div>
                <button onClick={() => setPending((p) => p.filter((_, i) => i !== idx))} className="rounded-full p-2 text-muted hover:bg-ivory-200 hover:text-error" aria-label="Remove from upload queue"><X className="h-4 w-4" /></button>
                {item.progress > 0 && <div className="h-1.5 w-full overflow-hidden rounded-full bg-ivory-200"><div className="h-full bg-success" style={{ width: `${item.progress}%` }} /></div>}
              </div>
            ))}
            <Button onClick={uploadAll} loading={uploading}><UploadCloud className="h-4 w-4" /> Upload {pending.length} image{pending.length === 1 ? '' : 's'}</Button>
          </div>
        )}
      </section>

      {isLoading ? <TableSkeleton rows={4} /> : (images ?? []).length === 0 ? <EmptyState icon={<Images className="h-6 w-6" />} title="No portfolio images yet" description="Upload your first photographs above to build your portfolio." /> : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {(images ?? []).map((img) => (
            <div key={img.id} className="group overflow-hidden rounded-2xl border border-line bg-white shadow-card">
              <div className="relative aspect-square overflow-hidden bg-ivory-200">
                <button
                  type="button"
                  onClick={() => openViewer(portfolioViewerImages, portfolioViewerImages.findIndex((x) => x.id === img.id))}
                  aria-label={`View ${img.title} full size`}
                  className="block h-full w-full cursor-zoom-in focus-visible:outline focus-visible:outline-2 focus-visible:outline-terracotta"
                >
                  <img src={img.image_url} alt={img.title} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
                  <span className="pointer-events-none absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-[11px] font-semibold text-espresso shadow-card"><Images className="h-3.5 w-3.5 text-terracotta" />View photo</span>
                </button>
                {img.featured && <span className="pointer-events-none absolute left-3 top-3 z-10 rounded-full bg-terracotta p-1.5 text-white shadow-card"><Star className="h-3.5 w-3.5 fill-white" /></span>}
              </div>
              <div className="p-4">
                <p className="truncate text-sm font-medium text-charcoal">{img.title}</p>
                <p className="text-xs text-muted">{img.category_label || img.categories?.name || 'Uncategorised'} · {formatDateTime(img.created_at)}</p>
                <div className="mt-3 flex gap-1">
                  <button onClick={() => { setDetail(img); setEditTitle(img.title); setEditCaption(img.caption ?? ''); setEditCategory(img.category_label ?? img.categories?.name ?? ''); }} className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-charcoal hover:bg-ivory-200">Edit</button>
                  <button onClick={() => toggleFeatured(img)} className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-charcoal hover:bg-ivory-200">{img.featured ? 'Unfeature' : 'Feature'}</button>
                  <button onClick={() => setDeleteTarget(img)} className="ml-auto rounded-lg p-1.5 text-muted hover:bg-error-light hover:text-error" aria-label="Delete image"><Trash2 className="h-4 w-4" /></button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={Boolean(detail)} onClose={() => setDetail(null)} title="Edit image">
        {detail && (
          <div className="space-y-5">
            <button
              type="button"
              onClick={() => openViewer([{ id: detail.id, image_url: detail.image_url, title: detail.title, caption: 'Click X or press Esc to return to editing' }], 0)}
              aria-label={`View ${detail.title} full size`}
              className="group relative block w-full cursor-zoom-in overflow-hidden rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-terracotta"
            >
              <img src={detail.image_url} alt="" className="max-h-64 w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]" />
              <span className="pointer-events-none absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-[11px] font-semibold text-espresso shadow-card"><Maximize2 className="h-3.5 w-3.5 text-terracotta" />View full size</span>
            </button>
            <Input label="Title" value={editTitle} onChange={(e) => setEditTitle(e.target.value)} />
            <Input label="Category" value={editCategory} onChange={(e) => setEditCategory(e.target.value)} placeholder="e.g. Wedding, Newborn" />
            <Input label="Caption" value={editCaption} onChange={(e) => setEditCaption(e.target.value)} />
            <Button onClick={saveDetail} className="w-full">Save changes</Button>
          </div>
        )}
      </Modal>

      <ConfirmDialog open={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)} onConfirm={deleteImage} title="Delete this image?" message={`"${deleteTarget?.title}" will be removed from the gallery. This cannot be undone.`} confirmLabel="Delete image" destructive loading={deleting} />

      <Lightbox {...viewerProps} />
    </div>
  );
}
