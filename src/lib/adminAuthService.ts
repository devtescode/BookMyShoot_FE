import { adminApiClient, setAdminToken } from '@/lib/api';
import type { AdminUser } from '@/lib/types';

type AdminAuthResponse = {
  token: string;
  user?: AdminUser;
  admin?: AdminUser;
};

function pickAdmin(data: AdminAuthResponse): AdminUser {
  const admin = data.admin ?? data.user;
  if (!admin) throw new Error('Admin account details were not returned by the server.');
  return admin;
}

export async function fetchCurrentAdmin(): Promise<AdminUser | null> {
  try {
    return await adminApiClient.get<AdminUser>('/admin/auth/me');
  } catch {
    return null;
  }
}

export async function getAdminSetupStatus(): Promise<{ registrationOpen: boolean }> {
  try {
    // Expected backend response: { registrationOpen: boolean } or { adminExists: boolean }
    const data = await adminApiClient.get<{ registrationOpen?: boolean; adminExists?: boolean }>('/admin/auth/setup-status');
    if (typeof data.registrationOpen === 'boolean') return { registrationOpen: data.registrationOpen };
    if (typeof data.adminExists === 'boolean') return { registrationOpen: !data.adminExists };
    return { registrationOpen: false };
  } catch {
    // If status endpoint is unavailable, allow the page to render and let backend enforce the single-admin rule.
    return { registrationOpen: true };
  }
}

export async function adminSignIn(email: string, password: string) {
  const data = await adminApiClient.post<AdminAuthResponse>('/admin/auth/login', { email, password });
  if (data.token) setAdminToken(data.token);
  return { token: data.token, admin: pickAdmin(data) };
}

export async function adminSignUp(input: {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  password: string;
}) {
  const data = await adminApiClient.post<AdminAuthResponse>('/admin/auth/register', {
    first_name: input.firstName,
    last_name: input.lastName,
    email: input.email,
    phone: input.phone,
    password: input.password,
  });
  if (data.token) setAdminToken(data.token);
  return { token: data.token, admin: pickAdmin(data) };
}

export async function adminSignOut() {
  try {
    await adminApiClient.post('/admin/auth/logout');
  } catch {
    // ignore network/logout endpoint errors; clear local auth anyway
  } finally {
    setAdminToken(null);
  }
}
