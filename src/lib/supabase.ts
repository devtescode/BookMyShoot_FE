// Supabase has been removed. The app now uses a Node/MongoDB backend via src/lib/api.ts.
// This file is kept only to avoid import-time crashes if any file still references it.
// TODO: migrate any remaining usages to apiClient from '@/lib/api'.
export const supabase = null as never;
