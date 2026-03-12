import type { JwtPayload } from './types';

export function setCookie(name: string, value: string, days = 7) {
  const expires = new Date(Date.now() + days * 864e5).toUTCString();
  document.cookie = `${name}=${encodeURIComponent(value)}; expires=${expires}; path=/; SameSite=Lax`;
}

export function deleteCookie(name: string) {
  document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
}

export function decodeJwt(token: string): JwtPayload | null {
  try {
    const payload = token.split('.')[1];
    return JSON.parse(atob(payload)) as JwtPayload;
  } catch {
    return null;
  }
}

export function setUserAuth(token: string) {
  localStorage.setItem('accessToken', token);
  localStorage.setItem('role', 'user');
  setCookie('accessToken', token);
  setCookie('role', 'user');
}

export function setAdminAuth(token: string, adminKey: string) {
  localStorage.setItem('accessToken', token);
  localStorage.setItem('adminKey', adminKey);
  localStorage.setItem('role', 'admin');
  setCookie('accessToken', token);
  setCookie('adminKey', adminKey);
  setCookie('role', 'admin');
}

export function clearAuth() {
  localStorage.removeItem('accessToken');
  localStorage.removeItem('adminKey');
  localStorage.removeItem('role');
  deleteCookie('accessToken');
  deleteCookie('adminKey');
  deleteCookie('role');
}

export function getRole(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('role');
}

export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('accessToken');
}

export function getAdminKey(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('adminKey');
}
