import { api, apiClient, setToken } from '@/lib/api';
import type { Customer } from '@/lib/types';

type AuthResponse = {
  token: string;
  user: Customer;
};

export async function fetchCurrentUser(): Promise<Customer | null> {
  try {
    return await apiClient.get<Customer>('/auth/me');
  } catch {
    return null;
  }
}

export async function signIn(email: string, password: string) {
  const data = await apiClient.post<AuthResponse>('/auth/login', { email, password });
  if (data.token) setToken(data.token);
  return { token: data.token, profile: data.user };
}

export async function signUp(input: {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
}) {
  const data = await apiClient.post<AuthResponse>('/auth/register', {
    first_name: input.firstName,
    last_name: input.lastName,
    email: input.email,
    phone: input.phone,
    password: input.password,
  });
  if (data.token) setToken(data.token);
  return { token: data.token, profile: data.user };
}

export async function signOut() {
  try {
    await apiClient.post('/auth/logout');
  } catch {
    // ignore network/logout endpoint errors; clear local auth anyway
  } finally {
    setToken(null);
  }
}

export async function sendPasswordReset(email: string) {
  await apiClient.post('/auth/forgot-password', { email });
}

export async function updatePassword(newPassword: string) {
  await apiClient.post('/auth/reset-password', { password: newPassword });
}

export async function updateProfile(
  _userId: string,
  patch: Partial<Pick<Customer, 'first_name' | 'last_name' | 'phone' | 'avatar_url' | 'billing_country'>>
) {
  const data = await apiClient.patch<Customer>('/auth/profile', patch);
  return data;
}

export async function updateProfileMultipart(formData: FormData) {
  return api<Customer>('/auth/profile', { method: 'PATCH', body: formData });
}

export async function uploadProfileAvatar(file: File) {
  const formData = new FormData();
  formData.append('image', file);
  return api<Customer>('/auth/profile/avatar', { method: 'POST', body: formData });
}

export async function removeProfileAvatar() {
  return api<Customer>('/auth/profile/avatar', { method: 'DELETE' });
}
