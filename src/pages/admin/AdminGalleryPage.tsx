import { useState } from 'react';
import { Check, Images, Pencil, Search, Star, Trash2, UploadCloud, X } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { useGallery } from '@/lib/publicQueries';
import { API_BASE_URL, adminApiClient as apiClient, getAdminToken } from '@/lib/api';
import { formatDateTime } from '@/lib/format';
import type { GalleryImage } from '@/lib/types';
import { TableSkeleton, EmptyState } from '@/components/ui/Feedback';
import { Button, Textarea } from '@/components/ui/Button';
import { Modal, ConfirmDialog } from '@/components/ui/Modal';
import { Lightbox, useImageViewer } from '@/components/Lightbox';

interface Pending { file: File; url: string; title: string }

const PAGE_SIZE = 8;
const focusRing = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-terracotta';
const round = `flex h-10 w-10 items-center justify-center rounded-full bg-white text-charcoal shadow-card ${focusRing}`;
const messageOf = (err: unknown, fallback: string) => (err instanceof Error ? err.message : fallback);

export function AdminGalleryPage() {
  const { data: images, isLoading } = useGallery();
  const queryClient = useQueryClient();
  const { viewerProps, openViewer } = useImageViewer();
  const [queue, setQueue] = useState<Pending[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [view, setView] = useState<'all' | 'featured' | 'other'>('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string[]>([]);
  const [editing, setEditing] = useState<GalleryImage | null>(null);
  const [title, setTitle] = useState('');
  const [deleteIds, setDeleteIds] = useState<string[]>([]);

  const all = [...(images ?? [])].sort((a, b) => b.created_at.localeCompare(a.created_at));
  const q = search.trim().toLowerCase();
  const filtered = all.filter(
    (img) =>
      (view === 'all' || (view === 'featured' ? img.featured : !img.featured)) &&
      (!q || (img.title ?? '').toLowerCase().includes(q)),
  );
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const visible = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const allSelected = visible.length > 0 && visible.every((img) => selected.includes(img.id));

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['gallery'] });
  const show = (next: typeof view) => {
    setView(next);
    setPage(1);
    setSelected([]);
  };

  // New photos start with an empty title box.
  const addFiles = (files: FileList | null) => {
    const picked = Array.from(files ?? []);
    const good = picked.filter((f) => f.type.startsWith('image/') && f.size <= 10 * 1024 * 1024);
    setError(good.length < picked.length ? `${picked.length - good.length} file(s) skipped: images up to 10MB only.` : '');
    setQueue((qList) => [...qList, ...good.map((file) => ({ file, url: URL.createObjectURL(file), title: '' }))]);
  };
  const patchQueue = (url: string, changes: Partial<Pending>) => setQueue((qList) => qList.map((x) => (x.url === url ? { ...x, ...changes } : x)));
  const dropFromQueue = (url: string) => {
    URL.revokeObjectURL(url);
    setQueue((qList) => qList.filter((x) => x.url !== url));
  };

  // Each finished file leaves the queue, so retrying never uploads it twice.
  const upload = async () => {
    setBusy(true);
    setError('');
    try {
      const token = getAdminToken();
      for (const item of queue) {
        const fd = new FormData();
        // A generic name is sent in place of the original file name.
        fd.append('image', item.file, `photo.${item.file.type.split('/')[1]?.split('+')[0] || 'jpg'}`);
        fd.append('title', item.title.trim());
        const res = await fetch(`${API_BASE_URL}/admin/gallery/upload`, {
          method: 'POST',
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
          body: fd,
        });
        if (!res.ok) {
          const data = await res.json().catch(() => null);
          throw new Error(data?.message || 'Could not upload a photo. Please try again.');
        }
        dropFromQueue(item.url);
      }
      setPage(1);
    } catch (err) {
      setError(messageOf(err, 'Upload failed. Try again.'));
    } finally {
      refresh();
      setBusy(false);
    }
  };

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    setError('');
    try {
      await action();
      setEditing(null);
      setSelected([]);
    } catch (err) {
      setError(messageOf(err, 'That change did not save. Please try again.'));
    } finally {
      setDeleteIds([]);
      await refresh();
      setBusy(false);
    }
  };
  const patch = (id: string, changes: object) => apiClient.patch(`/admin/gallery/${id}`, changes);

  const openEdit = (img: GalleryImage) => {
    setError('');
    setTitle(img.title ?? '');
    setEditing(img);
  };

  const tabs = [
    ['all', 'All photos', all.length],
    ['featured', 'Featured', all.filter((i) => i.featured).length],
    ['other', 'Other photos', all.filter((i) => !i.featured).length],
  ] as const;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5">
      <header
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => { e.preventDefault(); setDragOver(false); addFiles(e.dataTransfer.files); }}
        className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl p-5 text-cream transition-colors ${dragOver ? 'bg-terracotta' : 'bg-espresso'}`}
      >
        <div>
          <h1 className="text-xl font-semibold">Gallery</h1>
          <p className="text-sm text-cream/80">{dragOver ? 'Drop to add your photos' : 'Add photos with a title, or drag them onto this bar.'}</p>
        </div>
        <label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-full bg-cream px-5 text-sm font-semibold text-espresso focus-within:outline focus-within:outline-2 focus-within:outline-terracotta">
          <UploadCloud className="h-4 w-4" aria-hidden="true" /> Add photos
          <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }} />
        </label>
      </header>

      {error && !editing && <p role="alert" className="rounded-xl bg-error-light p-3 text-sm text-error-dark">{error}</p>}

      {queue.length > 0 && (
        <section aria-label="Ready to upload" className="space-y-4 rounded-2xl bg-white p-5 shadow-card">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-charcoal">{queue.length} {queue.length === 1 ? 'photo' : 'photos'} ready to upload</h2>
              <p className="text-xs text-muted">Give each photo a title before uploading.</p>
            </div>
            <div className="flex items-center gap-2">
              <Button size="sm" variant="ghost" disabled={busy} onClick={() => queue.forEach((item) => dropFromQueue(item.url))}>Clear all</Button>
              <Button onClick={upload} loading={busy}>Upload {queue.length} {queue.length === 1 ? 'photo' : 'photos'}</Button>
            </div>
          </div>
          <ul className="grid gap-4 md:grid-cols-2">
            {queue.map((item, index) => (
              <li key={item.url} className="flex gap-3 rounded-2xl border border-line bg-ivory-50 p-4">
                <img src={item.url} alt="" className="h-28 w-24 shrink-0 rounded-xl object-cover" />
                <div className="min-w-0 flex-1">
                  <Textarea
                    label="Title"
                    rows={3}
                    value={item.title}
                    onChange={(e) => patchQueue(item.url, { title: e.target.value })}
                    placeholder="Enter a title for this photo"
                    className="resize-y leading-relaxed"
                  />
                </div>
                <button type="button" disabled={busy} onClick={() => dropFromQueue(item.url)} aria-label={`Remove photo ${index + 1}`} className={`${round} !h-9 !w-9 shrink-0 border border-line`}>
                  <X className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {tabs.map(([key, label, count]) => (
            <button
              key={key}
              type="button"
              aria-pressed={view === key}
              onClick={() => show(key)}
              className={`min-h-11 rounded-full px-4 text-sm font-medium transition-colors ${focusRing} ${view === key ? 'bg-espresso text-cream' : 'border border-line bg-white text-charcoal hover:border-champagne-400'}`}
            >
              {label} <span className="ml-1 opacity-70">{count}</span>
            </button>
          ))}
        </div>
        <label className="relative block w-full lg:w-72">
          <span className="sr-only">Search gallery by title</span>
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); setSelected([]); }}
            placeholder="Search by title"
            className={`min-h-11 w-full rounded-full border border-line bg-white pl-11 pr-4 text-sm text-charcoal ${focusRing}`}
          />
        </label>
      </div>

      {selected.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-blush p-3">
          <p className="mr-auto self-center text-sm font-semibold text-espresso">{selected.length} selected</p>
          <Button size="sm" loading={busy} onClick={() => run(() => Promise.all(selected.map((id) => patch(id, { featured: true }))))}>Feature</Button>
          <Button size="sm" variant="secondary" disabled={busy} onClick={() => run(() => Promise.all(selected.map((id) => patch(id, { featured: false }))))}>Unfeature</Button>
          <Button size="sm" variant="danger" disabled={busy} onClick={() => setDeleteIds(selected)}>Delete</Button>
          <Button size="sm" variant="ghost" disabled={busy} onClick={() => setSelected([])}>Clear</Button>
        </div>
      )}

      {isLoading ? (
        <TableSkeleton rows={4} />
      ) : visible.length === 0 ? (
        <EmptyState
          icon={<Images className="h-6 w-6" />}
          title={all.length ? 'No photos match' : 'No photos yet'}
          description={all.length ? 'Try a different title search or filter.' : 'Add your first photos with the button above.'}
        />
      ) : (
        <>
          <button type="button" className="min-h-11 text-sm font-semibold text-terracotta underline" onClick={() => setSelected(allSelected ? [] : visible.map((i) => i.id))}>
            {allSelected ? 'Clear selection' : 'Select all on this page'}
          </button>
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {visible.map((img) => {
              const picked = selected.includes(img.id);
              const name = img.title || 'Untitled photo';
              return (
                <li key={img.id} className={`flex min-w-0 flex-col rounded-2xl bg-white p-3 shadow-card ${picked ? 'ring-2 ring-terracotta' : ''}`}>
                  <div className="relative aspect-square overflow-hidden rounded-xl bg-ivory-200">
                    <button type="button" onClick={() => openViewer(visible.map((i) => ({ id: i.id, image_url: i.image_url, title: i.title })), visible.indexOf(img))} aria-label={`View ${name}`} className={`h-full w-full ${focusRing}`}>
                      <img src={img.image_url} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 hover:scale-105" />
                    </button>
                    <button type="button" role="checkbox" aria-checked={picked} aria-label={`Select ${name}`} onClick={() => setSelected((s) => (picked ? s.filter((id) => id !== img.id) : [...s, img.id]))} className={`absolute left-2 top-2 ${round} ${picked ? '!bg-terracotta !text-white' : ''}`}>
                      <Check className={`h-4 w-4 ${picked ? '' : 'opacity-25'}`} />
                    </button>
                    <button type="button" disabled={busy} aria-pressed={img.featured} aria-label={`Feature ${name}`} title="Feature" onClick={() => run(() => patch(img.id, { featured: !img.featured }))} className={`absolute right-2 top-2 ${round}`}>
                      <Star className={`h-4 w-4 ${img.featured ? 'fill-terracotta text-terracotta' : ''}`} />
                    </button>
                  </div>
                  <p className="mt-3 line-clamp-3 whitespace-pre-line break-words px-1 text-sm font-semibold leading-snug text-charcoal">{name}</p>
                  <p className="mt-1 truncate px-1 text-xs text-muted">{formatDateTime(img.created_at)}</p>
                  <div className="mt-auto flex items-center justify-between pt-3">
                    <Button size="sm" variant="ghost" onClick={() => openEdit(img)}><Pencil className="h-4 w-4" /> Edit title</Button>
                    <button type="button" onClick={() => setDeleteIds([img.id])} aria-label={`Delete ${name}`} className={`${round} !h-9 !w-9 border border-line`}><Trash2 className="h-4 w-4 text-error" /></button>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}

      {pages > 1 && (
        <nav aria-label="Gallery pages" className="flex items-center justify-between gap-3">
          <Button size="sm" variant="secondary" disabled={current === 1} onClick={() => { setPage(current - 1); setSelected([]); }}>Previous</Button>
          <p className="text-sm text-muted">Page {current} of {pages}</p>
          <Button size="sm" variant="secondary" disabled={current === pages} onClick={() => { setPage(current + 1); setSelected([]); }}>Next</Button>
        </nav>
      )}

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title="Edit photo title">
        {editing && (
          <div className="space-y-4">
            <img src={editing.image_url} alt="" className="h-44 w-full rounded-xl bg-ivory-100 object-contain" />
            <Textarea
              label="Title"
              rows={4}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter photo title"
              className="resize-y text-base leading-relaxed"
            />
            {error && <p role="alert" className="rounded-xl bg-error-light p-3 text-sm text-error-dark">{error}</p>}
            <Button className="w-full" loading={busy} onClick={() => run(() => patch(editing.id, { title }))}>
              Save changes
            </Button>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={deleteIds.length > 0}
        onClose={() => setDeleteIds([])}
        onConfirm={() => run(() => Promise.all(deleteIds.map((id) => apiClient.del(`/admin/gallery/${id}`))))}
        title={deleteIds.length === 1 ? 'Delete this photo?' : `Delete ${deleteIds.length} photos?`}
        message="This removes it from the gallery and cannot be undone."
        confirmLabel="Delete"
        destructive
        loading={busy}
      />

      <Lightbox {...viewerProps} />
    </div>
  );
}