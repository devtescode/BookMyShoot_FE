
import { useState } from 'react';
import {
  Plus,
  Pencil,
  Star,
  Trash2,
  UploadCloud,
  X,
  Camera,
  Eye,
  EyeOff,
  Sparkles,
  Clock,
  Images,
  PoundSterling,
  Maximize2,
  ChevronDown,
  SlidersHorizontal,
} from 'lucide-react';
import { Lightbox, useImageViewer } from '@/components/Lightbox';
import { useQueryClient } from '@tanstack/react-query';
import { usePackages } from '@/lib/publicQueries';
import { API_BASE_URL, adminApiClient as apiClient, getAdminToken } from '@/lib/api';
import { formatPrice, formatDuration } from '@/lib/format';
import type { Package } from '@/lib/types';
import { TableSkeleton, EmptyState } from '@/components/ui/Feedback';
import { Button, Input, Textarea, Select } from '@/components/ui/Button';
import { Modal, ConfirmDialog } from '@/components/ui/Modal';

const SHOOT_TYPES = [
  'Portrait session',
  'Couple / engagement',
  'Family',
  'Birthday / celebration',
  'Maternity',
  'Brand / content',
  'Event coverage',
  'Wedding',
  'Newborn',
  'Corporate headshots',
  'Product / commercial',
  'Other (custom)',
];

type PackageStatusFilter = 'all' | 'available' | 'hidden' | 'featured';

interface FormState {
  shoot_type: string;
  custom_shoot_type: string;
  description: string;
  price_pounds: string;
  duration_minutes: string;
  num_edited_photos: string;
  inclusions: string;
  cover_image_url: string;
  cover_image_public_id: string;
  featured: boolean;
  available: boolean;
}

const emptyForm: FormState = {
  shoot_type: '',
  custom_shoot_type: '',
  description: '',
  price_pounds: '',
  duration_minutes: '60',
  num_edited_photos: '20',
  inclusions: '',
  cover_image_url: '',
  cover_image_public_id: '',
  featured: false,
  available: true,
};

function toFormState(p: Package): FormState {
  const known = SHOOT_TYPES.includes(p.name);

  return {
    shoot_type: known ? p.name : 'Other (custom)',
    custom_shoot_type: known ? '' : p.name,
    description: p.description,
    price_pounds: String(p.price_pence / 100),
    duration_minutes: String(p.duration_minutes),
    num_edited_photos: String(p.num_edited_photos),
    inclusions: p.inclusions.join('\n'),
    cover_image_url: p.cover_image_url ?? '',
    cover_image_public_id: p.cover_image_public_id ?? '',
    featured: p.featured,
    available: p.available,
  };
}

function resolveShootType(f: FormState) {
  return f.shoot_type === 'Other (custom)'
    ? f.custom_shoot_type.trim()
    : f.shoot_type;
}

interface PackageFormFieldsProps {
  f: FormState;
  set: (patch: Partial<FormState>) => void;
  uploadingCover: boolean;
  uploadCover: (
    file: File,
    onDone: (url: string, publicId: string) => void
  ) => void;
}

function PackageFormFields({
  f,
  set,
  uploadingCover,
  uploadCover,
}: PackageFormFieldsProps) {
  const { viewerProps, openViewer } = useImageViewer();

  return (
    <>
      <div className="space-y-6">
        {/* Shoot details */}
        <div className="rounded-2xl border border-line bg-white p-4 sm:p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-terracotta">
            Shoot details
          </p>

          <div className="mt-4 grid gap-5 sm:grid-cols-2">
            <div>
              <Select
                label="Shoot type"
                value={f.shoot_type}
                onChange={(e) => set({ shoot_type: e.target.value })}
              >
                <option value="">Select a shoot type...</option>
                {SHOOT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </Select>

              {f.shoot_type === 'Other (custom)' && (
                <div className="mt-3">
                  <Input
                    label="Custom shoot type"
                    value={f.custom_shoot_type}
                    onChange={(e) =>
                      set({ custom_shoot_type: e.target.value })
                    }
                    placeholder="e.g. Proposal shoot"
                  />
                </div>
              )}
            </div>

            <div className="rounded-xl border border-champagne-100 bg-white px-4 py-3">
              <p className="text-xs font-medium text-charcoal">
                What customers will see
              </p>
              <p className="mt-1 text-sm text-muted">
                This shoot type appears as the package name on the website and
                booking pages.
              </p>
              <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-champagne-50 px-3 py-1.5 text-xs font-semibold text-champagne-800">
                <Camera className="h-3.5 w-3.5" />
                {resolveShootType(f) || 'Choose a shoot type'}
              </p>
            </div>
          </div>

          <div className="mt-5">
            <Textarea
              label="Description"
              rows={3}
              value={f.description}
              onChange={(e) => set({ description: e.target.value })}
              placeholder="Describe what this shoot includes and the experience..."
            />
          </div>
        </div>

        {/* Pricing and session */}
        <div className="rounded-2xl border border-line bg-white p-4 sm:p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-terracotta">
            Pricing & session
          </p>

          <div className="mt-4 grid gap-5 sm:grid-cols-3">
            <div>
              <Input
                label="Price (GBP)"
                type="number"
                min={0}
                step="0.01"
                value={f.price_pounds}
                onChange={(e) => set({ price_pounds: e.target.value })}
                placeholder="0.00"
              />
              <p className="mt-1.5 text-xs text-muted">
                Amount customers pay for this shoot.
              </p>
            </div>

            <Input
              label="Duration (minutes)"
              type="number"
              min={15}
              value={f.duration_minutes}
              onChange={(e) => set({ duration_minutes: e.target.value })}
            />

            <Input
              label="Edited photos"
              type="number"
              min={1}
              value={f.num_edited_photos}
              onChange={(e) => set({ num_edited_photos: e.target.value })}
            />
          </div>

          <div className="mt-5">
            <Textarea
              label="What's included (one per line)"
              rows={4}
              value={f.inclusions}
              onChange={(e) => set({ inclusions: e.target.value })}
              placeholder={'Pre-shoot consultation\n1 hour session\n20 edited photos\nPrivate online gallery'}
            />
          </div>
        </div>

        {/* Cover image */}
        <div className="rounded-2xl border border-line bg-white p-4 sm:p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-terracotta">
            Cover image
          </p>
          <p className="mt-1 text-xs text-muted">
            This photo is shown on the packages/services cards.
          </p>

          <div className="mt-4">
            {f.cover_image_url ? (
              <div className="relative overflow-hidden rounded-xl border border-line bg-ivory-100">
                <button
                  type="button"
                  onClick={() =>
                    openViewer(
                      [
                        {
                          id: 'cover-preview',
                          image_url: f.cover_image_url!,
                          title: resolveShootType(f) || 'Package cover',
                          caption: 'Cover image preview',
                        },
                      ],
                      0
                    )
                  }
                  className="block h-52 w-full cursor-zoom-in focus-visible:outline focus-visible:outline-2 focus-visible:outline-terracotta"
                  aria-label="View cover image full size"
                >
                  <img
                    src={f.cover_image_url}
                    alt="Shoot cover"
                    className="h-52 w-full object-cover"
                  />
                </button>

                <span className="pointer-events-none absolute left-3 top-3 z-10 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-xs font-semibold text-espresso shadow-card">
                  <Maximize2 className="h-3.5 w-3.5 text-terracotta" />
                  View full size
                </span>

                <div className="absolute inset-x-0 bottom-0 z-10 flex items-end justify-between gap-3 bg-gradient-to-t from-black/55 to-transparent p-3">
                  <span className="text-xs font-medium text-white/90">
                    Cover image uploaded
                  </span>

                  <div className="flex gap-2">
                    <label className="cursor-pointer rounded-full bg-white/95 px-3 py-1.5 text-xs font-medium text-charcoal shadow-sm hover:bg-white">
                      {uploadingCover ? 'Uploading...' : 'Replace'}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        disabled={uploadingCover}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          e.target.value = '';
                          if (file) {
                            uploadCover(file, (url, publicId) =>
                              set({
                                cover_image_url: url,
                                cover_image_public_id: publicId,
                              })
                            );
                          }
                        }}
                      />
                    </label>

                    <button
                      type="button"
                      onClick={() =>
                        set({
                          cover_image_url: '',
                          cover_image_public_id: '',
                        })
                      }
                      className="rounded-full bg-white/95 p-1.5 text-charcoal shadow-sm hover:bg-white hover:text-error"
                      aria-label="Remove cover image"
                      disabled={uploadingCover}
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <label
                className={`flex w-full cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-ivory-300 bg-ivory-100/60 px-4 py-10 text-center transition-colors hover:border-champagne-400 hover:bg-champagne-50 ${uploadingCover ? 'opacity-60' : ''
                  }`}
              >
                <UploadCloud className="h-7 w-7 text-terracotta" />
                <span className="mt-2 text-sm font-medium text-charcoal">
                  {uploadingCover
                    ? 'Uploading image...'
                    : 'Click to upload cover image'}
                </span>
                <span className="mt-1 text-xs text-muted">
                  JPG, PNG or WebP, up to 10MB
                </span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  disabled={uploadingCover}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (file) {
                      uploadCover(file, (url, publicId) =>
                        set({
                          cover_image_url: url,
                          cover_image_public_id: publicId,
                        })
                      );
                    }
                  }}
                />
              </label>
            )}
          </div>
        </div>

        {/* Display settings */}
        <div className="rounded-2xl border border-line bg-white p-4 sm:p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-terracotta">
            Display settings
          </p>
          <p className="mt-1 text-xs text-muted">
            Control where this shoot package appears on the website.
          </p>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label
              className={`flex cursor-pointer items-start gap-3 rounded-xl border px-4 py-4 transition-colors ${f.available
                  ? 'border-terracotta/50 bg-blush-100'
                  : 'border-line bg-white hover:bg-ivory-50'
                }`}
            >
              <input
                type="checkbox"
                checked={f.available}
                onChange={(e) => set({ available: e.target.checked })}
                className="mt-0.5 h-4 w-4 rounded border-line accent-terracotta"
              />
              <div>
                <span className="flex items-center gap-2 text-sm font-medium text-charcoal">
                  {f.available ? (
                    <Eye className="h-4 w-4 text-terracotta" />
                  ) : (
                    <EyeOff className="h-4 w-4 text-muted" />
                  )}
                  Available for booking
                </span>
                <span className="mt-1 block text-xs leading-relaxed text-muted">
                  Show this package on the website and let customers book it.
                </span>
              </div>
            </label>

            <label
              className={`flex cursor-pointer items-start gap-3 rounded-xl border px-4 py-4 transition-colors ${f.featured
                  ? 'border-terracotta/50 bg-blush-100'
                  : 'border-line bg-white hover:bg-ivory-50'
                }`}
            >
              <input
                type="checkbox"
                checked={f.featured}
                onChange={(e) => set({ featured: e.target.checked })}
                className="mt-0.5 h-4 w-4 rounded border-line accent-terracotta"
              />
              <div>
                <span className="flex items-center gap-2 text-sm font-medium text-charcoal">
                  <Sparkles className="h-4 w-4 text-terracotta" />
                  Feature on homepage
                </span>
                <span className="mt-1 block text-xs leading-relaxed text-muted">
                  Highlight this shoot in the homepage featured packages
                  section.
                </span>
              </div>
            </label>
          </div>
        </div>
      </div>

      <Lightbox {...viewerProps} />
    </>
  );
}

export function AdminPackagesPage() {
  const { viewerProps, openViewer } = useImageViewer();
  const { data: packages, isLoading } = usePackages();
  const queryClient = useQueryClient();

  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [editTarget, setEditTarget] = useState<Package | null>(null);
  const [editForm, setEditForm] = useState<FormState>(emptyForm);
  const [deleteTarget, setDeleteTarget] = useState<Package | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [uploadingCover, setUploadingCover] = useState(false);

  // Keep status and shoot type filters independent so they can be combined.
  const [packageFilter, setPackageFilter] =
    useState<PackageStatusFilter>('all');
  const [shootTypeFilter, setShootTypeFilter] = useState('all');

  const slugify = (v: string) =>
    v
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

  const allPackages = packages ?? [];

  // Dynamic counts for the overview filters.
  const packageCounts = {
    all: allPackages.length,
    available: allPackages.filter((pkg) => pkg.available).length,
    hidden: allPackages.filter((pkg) => !pkg.available).length,
    featured: allPackages.filter((pkg) => pkg.featured).length,
  };

  // Match shoot types without being affected by letter casing or extra spaces.
  const normalizedShootTypes = SHOOT_TYPES
    .filter((type) => type !== 'Other (custom)')
    .map((type) => type.trim().toLowerCase());

  const getShootTypeCount = (shootType: string) => {
    if (shootType === 'Other (custom)') {
      return allPackages.filter(
        (pkg) => !normalizedShootTypes.includes(pkg.name.trim().toLowerCase())
      ).length;
    }

    const normalizedType = shootType.trim().toLowerCase();

    return allPackages.filter(
      (pkg) => pkg.name.trim().toLowerCase() === normalizedType
    ).length;
  };

  // Apply both filters together, allowing status and shoot type to be combined.
  const filteredPackages = allPackages.filter((pkg) => {
    const matchesStatus =
      packageFilter === 'all' ||
      (packageFilter === 'available' && pkg.available) ||
      (packageFilter === 'hidden' && !pkg.available) ||
      (packageFilter === 'featured' && pkg.featured);

    const normalizedName = pkg.name.trim().toLowerCase();
    const matchesShootType =
      shootTypeFilter === 'all' ||
      (shootTypeFilter === 'Other (custom)'
        ? !normalizedShootTypes.includes(normalizedName)
        : normalizedName === shootTypeFilter.trim().toLowerCase());

    return matchesStatus && matchesShootType;
  });

  const uploadCover = async (
    file: File,
    onDone: (url: string, publicId: string) => void
  ) => {
    setError('');
    setUploadingCover(true);

    try {
      const base = API_BASE_URL;
      const token = getAdminToken();
      const fd = new FormData();

      fd.append('image', file);
      fd.append('folder', 'packages');

      const res = await fetch(`${base}/admin/uploads/image`, {
        method: 'POST',
        headers: token
          ? { Authorization: `Bearer ${token}` }
          : undefined,
        body: fd,
      });

      const text = await res.text();
      const data = text ? JSON.parse(text) : null;

      if (!res.ok) {
        throw new Error(
          (data && (data.message || data.error)) ||
          'Image upload failed'
        );
      }

      onDone(data.url, data.public_id);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Image upload failed.'
      );
    } finally {
      setUploadingCover(false);
    }
  };

  const buildPayload = (f: FormState) => {
    const name = resolveShootType(f);

    return {
      name,
      tagline: null,
      description: f.description.trim(),
      price_pence: Math.round(Number(f.price_pounds) * 100),
      duration_minutes: Number(f.duration_minutes),
      num_edited_photos: Number(f.num_edited_photos),
      inclusions: f.inclusions
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      cover_image_url: f.cover_image_url.trim() || null,
      cover_image_public_id: f.cover_image_public_id.trim() || null,
      category_id: null,
      featured: f.featured,
      available: f.available,
    };
  };

  const createPackage = async () => {
    const name = resolveShootType(form);

    if (!name || !form.description.trim() || !form.price_pounds) {
      setError('Shoot type, description and price are required.');
      return;
    }

    setSaving(true);
    setError('');

    try {
      await apiClient.post('/admin/packages', {
        ...buildPayload(form),
        slug: `${slugify(name)}-${Date.now().toString(36)}`,
      });

      setCreating(false);
      setForm(emptyForm);
      queryClient.invalidateQueries({ queryKey: ['packages'] });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not create the package.'
      );
    } finally {
      setSaving(false);
    }
  };

  const saveEdit = async () => {
    if (!editTarget) return;

    const name = resolveShootType(editForm);

    if (!name || !editForm.description.trim() || !editForm.price_pounds) {
      setError('Shoot type, description and price are required.');
      return;
    }

    setSaving(true);
    setError('');

    try {
      await apiClient.patch(
        `/admin/packages/${editTarget.id}`,
        buildPayload(editForm)
      );

      setEditTarget(null);
      queryClient.invalidateQueries({ queryKey: ['packages'] });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not save the package.'
      );
    } finally {
      setSaving(false);
    }
  };

  const toggleArchive = async (p: Package) => {
    await apiClient.patch(`/admin/packages/${p.id}`, {
      available: !p.available,
    });
    queryClient.invalidateQueries({ queryKey: ['packages'] });
  };

  const toggleFeatured = async (p: Package) => {
    await apiClient.patch(`/admin/packages/${p.id}`, {
      featured: !p.featured,
    });
    queryClient.invalidateQueries({ queryKey: ['packages'] });
  };

  const deletePackage = async () => {
    if (!deleteTarget) return;

    setSaving(true);

    try {
      await apiClient.del(`/admin/packages/${deleteTarget.id}`);
      setDeleteTarget(null);
      queryClient.invalidateQueries({ queryKey: ['packages'] });
    } finally {
      setSaving(false);
    }
  };

  const activeCount = packageCounts.available;

  const coverImages = allPackages
    .filter((pkg) => Boolean(pkg.cover_image_url))
    .map((pkg) => ({
      id: pkg.id,
      image_url: pkg.cover_image_url!,
      title: pkg.name,
      caption:
        'tagline' in pkg && typeof pkg.tagline === 'string'
          ? pkg.tagline
          : undefined,
    }));

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <Lightbox {...viewerProps} />

      {/* Page heading */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-terracotta">
            Services
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-charcoal">
            Shoot Packages
          </h1>
          <p className="mt-1 text-sm text-muted">
            Add shoot types, set prices, upload cover photos, and control what
            customers can book.
          </p>
        </div>

        <Button
          onClick={() => {
            setError('');
            setForm(emptyForm);
            setCreating(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Add shoot package
        </Button>
      </div>

      {/* Statistics */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-line bg-white px-4 py-4 shadow-card">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted">
            Total packages
          </p>
          <p className="mt-2 font-display text-2xl font-semibold text-charcoal">
            {packageCounts.all}
          </p>
        </div>

        <div className="rounded-2xl border border-line bg-white px-4 py-4 shadow-card">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted">
            Live for booking
          </p>
          <p className="mt-2 font-display text-2xl font-semibold text-success-dark">
            {activeCount}
          </p>
        </div>

        <div className="rounded-2xl border border-line bg-white px-4 py-4 shadow-card">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted">
            Featured
          </p>
          <p className="mt-2 font-display text-2xl font-semibold text-terracotta">
            {packageCounts.featured}
          </p>
        </div>
      </div>

      {/* Packages table */}
      {isLoading ? (
        <TableSkeleton rows={4} />
      ) : allPackages.length === 0 ? (
        <EmptyState
          title="No shoot packages yet"
          description="Add your first shoot type with a price and cover image so customers can book it."
          action={
            <Button
              onClick={() => {
                setError('');
                setForm(emptyForm);
                setCreating(true);
              }}
            >
              <Plus className="h-4 w-4" />
              Add shoot package
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {/* Package filters */}
          <div className="rounded-2xl border border-line bg-white p-4 shadow-card sm:p-5">
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                {/* <div className="flex items-center gap-2">
                  <SlidersHorizontal className="h-4 w-4 text-terracotta" />
                  <h2 className="text-sm font-semibold text-charcoal">Filter packages</h2>
                </div>
                <p className="mt-1 text-xs text-muted">
                  Narrow results by package availability and shoot category.
                </p> */}
              </div>
              {(packageFilter !== 'all' || shootTypeFilter !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setPackageFilter('all');
                    setShootTypeFilter('all');
                  }}
                  className="inline-flex items-center gap-1.5 self-start rounded-lg px-3 py-2 text-xs font-semibold text-terracotta transition-colors hover:bg-blush-100 sm:self-auto"
                >
                  <X className="h-3.5 w-3.5" />
                  Clear filters
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 items-end gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_auto]">
              {/* Package status filter */}
              <div className="min-w-0">
                <label
                  htmlFor="package-filter"
                  className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5 text-terracotta" />
                  Package status
                </label>
                <div className="relative">
                  <select
                    id="package-filter"
                    value={packageFilter}
                    onChange={(e) =>
                      setPackageFilter(e.target.value as PackageStatusFilter)
                    }
                    className="h-14 w-full min-w-0 cursor-pointer appearance-none rounded-2xl border border-[#E8D8CC] bg-white pl-4 pr-12 text-base font-semibold text-[#2B1D16] shadow-sm outline-none transition-all hover:border-[#A8482C]/50 focus:border-[#A8482C] focus:ring-4 focus:ring-[#A8482C]/10 sm:text-sm"
                  >
                    <option value="all">All packages ({packageCounts.all})</option>
                    <option value="available">Available ({packageCounts.available})</option>
                    <option value="hidden">Hidden ({packageCounts.hidden})</option>
                    <option value="featured">Featured ({packageCounts.featured})</option>
                  </select>
                  <div className="pointer-events-none absolute inset-y-0 right-4 flex items-center">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F3DDD0] text-[#A8482C]">
                      <ChevronDown className="h-4 w-4" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Shoot type filter */}
              <div className="min-w-0">
                <label
                  htmlFor="shoot-type-filter"
                  className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted"
                >
                  <Camera className="h-3.5 w-3.5 text-terracotta" />
                  Shoot type
                </label>
                <div className="relative">
                  <select
                    id="shoot-type-filter"
                    value={shootTypeFilter}
                    onChange={(e) => setShootTypeFilter(e.target.value)}
                    className="h-14 w-full min-w-0 cursor-pointer appearance-none rounded-2xl border border-[#E8D8CC] bg-white pl-4 pr-12 text-base font-semibold text-[#2B1D16] shadow-sm outline-none transition-all hover:border-[#A8482C]/50 focus:border-[#A8482C] focus:ring-4 focus:ring-[#A8482C]/10 sm:text-sm"
                  >
                    <option value="all">All shoot types ({packageCounts.all})</option>
                    {SHOOT_TYPES.map((shootType) => (
                      <option key={shootType} value={shootType}>
                        {shootType} ({getShootTypeCount(shootType)})
                      </option>
                    ))}
                  </select>
                  <div className="pointer-events-none absolute inset-y-0 right-4 flex items-center">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F3DDD0] text-[#A8482C]">
                      <ChevronDown className="h-4 w-4" />
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex min-h-14 items-center justify-between gap-3 rounded-xl bg-ivory-50 px-4 py-3 lg:min-w-[190px]">
                <div>
                  <p className="text-xs text-muted">Currently displaying</p>
                  <p className="mt-0.5 text-sm font-semibold text-charcoal">
                    {filteredPackages.length} {filteredPackages.length === 1 ? 'package' : 'packages'}
                  </p>
                </div>
                <span className="flex h-9 min-w-9 items-center justify-center rounded-lg bg-blush-100 px-2 text-sm font-bold text-terracotta">
                  {filteredPackages.length}
                </span>
              </div>
            </div>
          </div>

          {/* No matching packages */}
          {filteredPackages.length === 0 ? (
            <EmptyState
              title="No packages in this category"
              description="There are currently no packages matching this filter. Choose another category to see more packages."
              action={
                <Button
                  variant="ghost"
                  onClick={() => {
                    setPackageFilter('all');
                    setShootTypeFilter('all');
                  }}
                >
                  View all packages
                </Button>
              }
            />
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-line bg-white shadow-card">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead>
                  <tr className="border-b border-line bg-cream/70 text-xs uppercase tracking-[0.14em] text-muted">
                    <th className="px-6 py-4 font-semibold">Shoot type</th>
                    <th className="px-6 py-4 font-semibold">Price</th>
                    <th className="px-6 py-4 font-semibold">Session</th>
                    <th className="px-6 py-4 font-semibold">Display</th>
                    <th className="px-6 py-4 text-right font-semibold">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-line">
                  {filteredPackages.map((p) => (
                    <tr key={p.id} className="hover:bg-ivory-100/60">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-line bg-ivory-100">
                            {p.cover_image_url ? (
                              <button
                                type="button"
                                onClick={() => {
                                  const index = coverImages.findIndex(
                                    (x) => x.id === p.id
                                  );
                                  if (index >= 0) {
                                    openViewer(coverImages, index);
                                  }
                                }}
                                className="block h-full w-full cursor-zoom-in focus-visible:outline focus-visible:outline-2 focus-visible:outline-terracotta"
                                aria-label={`View ${p.name} cover image`}
                              >
                                <img
                                  src={p.cover_image_url}
                                  alt={p.name}
                                  className="h-full w-full object-cover"
                                />
                              </button>
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-terracotta">
                                <Camera className="h-4 w-4" />
                              </div>
                            )}
                          </div>

                          <div className="min-w-0 flex-1">
                            <p className="break-words font-medium text-charcoal">
                              {p.name}
                            </p>
                            <p className="mt-0.5 line-clamp-2 break-words text-xs text-muted">
                              {p.description}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        <p className="inline-flex items-center gap-1.5 font-semibold text-charcoal">
                          {/* <PoundSterling className="h-3.5 w-3.5 text-terracotta" /> */}
                          {formatPrice(p.price_pence)}
                        </p>
                      </td>

                      <td className="px-6 py-4 text-charcoal-700">
                        <div className="space-y-1 text-xs">
                          <p className="inline-flex items-center gap-1.5">
                            <Clock className="h-3.5 w-3.5 text-muted" />
                            {formatDuration(p.duration_minutes)}
                          </p>
                          <p className="inline-flex items-center gap-1.5 text-muted">
                            <Images className="h-3.5 w-3.5" />
                            {p.num_edited_photos} edited photos
                          </p>
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        <div className="flex flex-wrap gap-1.5">
                          <span
                            className={`rounded-full px-2.5 py-1 text-xs font-medium ${p.available
                                ? 'bg-success-light text-success-dark'
                                : 'bg-ivory-200 text-charcoal-600'
                              }`}
                          >
                            {p.available ? 'Live on site' : 'Hidden'}
                          </span>

                          {p.featured && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-blush px-2.5 py-1 text-xs font-medium text-espresso">
                              <Star className="h-3 w-3" />
                              Homepage
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-6 py-4 text-right">
                        <div className="inline-flex gap-1">
                          <button
                            onClick={() => {
                              setError('');
                              setEditTarget(p);
                              setEditForm(toFormState(p));
                            }}
                            className="rounded-lg p-2 text-charcoal hover:bg-ivory-200"
                            aria-label="Edit shoot package"
                            title="Edit"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>

                          <button
                            onClick={() => toggleFeatured(p)}
                            className={`rounded-lg p-2 hover:bg-champagne-50 ${p.featured ? 'text-terracotta' : 'text-muted'
                              }`}
                            aria-label="Toggle homepage feature"
                            title={
                              p.featured
                                ? 'Remove from homepage'
                                : 'Feature on homepage'
                            }
                          >
                            <Star className="h-4 w-4" />
                          </button>

                          <button
                            onClick={() => toggleArchive(p)}
                            className="rounded-lg p-2 text-charcoal hover:bg-ivory-200"
                            aria-label={
                              p.available ? 'Hide package' : 'Show package'
                            }
                            title={
                              p.available ? 'Hide from site' : 'Show on site'
                            }
                          >
                            {p.available ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </button>

                          <button
                            onClick={() => setDeleteTarget(p)}
                            className="rounded-lg p-2 text-muted hover:bg-error-light hover:text-error"
                            aria-label="Delete shoot package"
                            title="Delete"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Create package modal */}
      <Modal
        open={creating}
        onClose={() => {
          setCreating(false);
          setError('');
        }}
        title="Add shoot package"
        maxWidth="max-w-3xl"
      >
        <p className="mb-5 text-sm text-muted">
          Create a bookable shoot type with pricing, cover image, and display
          settings.
        </p>

        <PackageFormFields
          f={form}
          set={(patch) => setForm((f) => ({ ...f, ...patch }))}
          uploadingCover={uploadingCover}
          uploadCover={uploadCover}
        />

        {error && (
          <p className="mt-4 rounded-xl bg-error-light px-4 py-3 text-sm text-error-dark">
            {error}
          </p>
        )}

        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button
            variant="ghost"
            onClick={() => {
              setCreating(false);
              setError('');
            }}
          >
            Cancel
          </Button>
          <Button
            onClick={createPackage}
            loading={saving}
            disabled={uploadingCover}
          >
            Create shoot package
          </Button>
        </div>
      </Modal>

      {/* Edit package modal */}
      <Modal
        open={Boolean(editTarget)}
        onClose={() => {
          setEditTarget(null);
          setError('');
        }}
        title={`Edit ${editTarget?.name ?? 'shoot package'}`}
        maxWidth="max-w-3xl"
      >
        <p className="mb-5 text-sm text-muted">
          Update pricing, details, cover image, and where this shoot appears.
        </p>

        <PackageFormFields
          f={editForm}
          set={(patch) => setEditForm((f) => ({ ...f, ...patch }))}
          uploadingCover={uploadingCover}
          uploadCover={uploadCover}
        />

        {error && (
          <p className="mt-4 rounded-xl bg-error-light px-4 py-3 text-sm text-error-dark">
            {error}
          </p>
        )}

        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button
            variant="ghost"
            onClick={() => {
              setEditTarget(null);
              setError('');
            }}
          >
            Cancel
          </Button>
          <Button
            onClick={saveEdit}
            loading={saving}
            disabled={uploadingCover}
          >
            Save changes
          </Button>
        </div>
      </Modal>

      {/* Delete confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={deletePackage}
        title="Delete this shoot package?"
        message={`"${deleteTarget?.name}" will be permanently removed. If it has bookings or you may need it later, hide it from the site instead.`}
        confirmLabel="Delete"
        destructive
        loading={saving}
      />
    </div>
  );
}
