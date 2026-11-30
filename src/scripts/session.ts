/**
 * Client-side session management.
 *
 * A session token is stored in localStorage when "Mantener sesión iniciada" is checked,
 * otherwise in sessionStorage. The token maps to a session record in IndexedDB.
 */

import {
  createSession,
  deleteSession,
  getSession,
  getUserById,
  loginUser,
  type User,
} from '../lib/db';
import { ensureSeeded } from '../lib/db';

const TOKEN_KEY = 'digesty-session-token';

function storageFor(persistent: boolean): Storage {
  return persistent ? localStorage : sessionStorage;
}

export function getStoredToken(): string | null {
  try {
    return sessionStorage.getItem(TOKEN_KEY) ?? localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string, persistent: boolean): void {
  try {
    const target = storageFor(persistent);
    const other = storageFor(!persistent);
    other.removeItem(TOKEN_KEY);
    target.setItem(TOKEN_KEY, token);
  } catch {
    // Storage may be disabled.
  }
}

export function removeStoredToken(): void {
  try {
    sessionStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(TOKEN_KEY);
  } catch {
    // Storage may be disabled.
  }
}

export async function getCurrentUser(): Promise<User | null> {
  await ensureSeeded();
  const token = getStoredToken();
  if (!token) return null;
  const session = await getSession(token);
  if (!session || session.expiresAt < Date.now()) {
    removeStoredToken();
    return null;
  }
  return getUserById(session.userId);
}

const base = (import.meta.env.BASE_URL as string | undefined) ?? '/';
const cleanBase = base.replace(/\/+$/, '') || '/';
const pageHref = (href: string) => {
  const cleanHref = href.replace(/^\/+/, '');
  return cleanBase === '/' ? `/${cleanHref}` : `${cleanBase}/${cleanHref}`;
};

/** Accepts '/login' or an already prefixed URL and returns it under the deploy base. */
const toBaseHref = (href: string) =>
  cleanBase !== '/' && href.startsWith('/') && !href.startsWith(`${cleanBase}/`) ? pageHref(href) : href;

export async function requireAuth(
  redirect = pageHref('/login'),
  next?: string,
): Promise<User> {
  redirect = toBaseHref(redirect);
  const user = await getCurrentUser();
  if (!user) {
    const target = next ? `${redirect}?next=${encodeURIComponent(next)}` : redirect;
    window.location.href = target;
    throw new Error('Unauthorized');
  }
  return user;
}

export async function requireAdmin(
  redirect = pageHref('/login'),
  next?: string,
): Promise<User> {
  redirect = toBaseHref(redirect);
  const user = await requireAuth(redirect, next);
  if (user.role !== 'admin') {
    const target = next ? `${redirect}?next=${encodeURIComponent(next)}` : redirect;
    window.location.href = target;
    throw new Error('Forbidden');
  }
  return user;
}

export async function login(
  email: string,
  password: string,
  persistent: boolean,
): Promise<User | null> {
  await ensureSeeded();
  const user = await loginUser(email, password);
  if (!user) return null;
  const session = await createSession(user.id);
  setStoredToken(session.token, persistent);
  return user;
}

export async function logout(): Promise<void> {
  const token = getStoredToken();
  if (token) {
    try {
      await deleteSession(token);
    } catch {
      // Ignore cleanup errors.
    }
  }
  removeStoredToken();
  window.location.href = cleanBase === '/' ? '/' : `${cleanBase}/`;
}

// Expose a small global API for tests and debugging.
if (typeof window !== 'undefined') {
  const api = {
    getCurrentUser,
    requireAuth,
    requireAdmin,
    login,
    logout,
    getStoredToken,
    setStoredToken,
    removeStoredToken,
  };
  (window as unknown as { __digesty?: { session: typeof api } }).__digesty = {
    ...(window as unknown as { __digesty?: Record<string, unknown> }).__digesty,
    session: api,
  };
}
