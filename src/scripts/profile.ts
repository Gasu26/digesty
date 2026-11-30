/**
 * Client-side profile for the digestive questionnaire.
 * Everything stays in the browser; nothing is sent to any server.
 * The profile travels only in the page URL fragment (#...), so it is never
 * included in HTTP requests and no personal data is written to sessionStorage,
 * localStorage or cookies.
 */

import { getProfile, saveProfile } from '../lib/db';
import { getCurrentUser } from './session';
import type { DbProfile } from '../lib/db';

export type Profile = {
  conditions: string[];
  allergies: string[];
  intolerances: string[];
  preferences: string[];
  avoidFoods: string[];
  updatedAt: number;
};

export const PROFILE_PARAM_KEYS = {
  conditions: 'condiciones',
  allergies: 'alergias',
  intolerances: 'intolerancias',
  preferences: 'preferencias',
  avoidFoods: 'evitar',
} as const;

export const emptyProfile = (): Profile => ({
  conditions: [],
  allergies: [],
  intolerances: [],
  preferences: [],
  avoidFoods: [],
  updatedAt: 0,
});

/** Read a comma-separated list from a URL fragment parameter. */
function readParamList(params: URLSearchParams, key: string): string[] {
  const raw = params.get(key);
  if (!raw) return [];
  return raw
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);
}

/** Build a Profile from the current page URL fragment, or null if no answers are present. */
export function profileFromUrl(url?: URL | string | Location): Profile | null {
  const source =
    url instanceof URL
      ? url
      : typeof url === 'string'
        ? new URL(url, 'http://localhost')
        : typeof window !== 'undefined'
          ? new URL(window.location.href)
          : null;
  if (!source) return null;

  const params = new URLSearchParams(source.hash.slice(1));

  const profile: Profile = {
    ...emptyProfile(),
    conditions: readParamList(params, PROFILE_PARAM_KEYS.conditions),
    allergies: readParamList(params, PROFILE_PARAM_KEYS.allergies),
    intolerances: readParamList(params, PROFILE_PARAM_KEYS.intolerances),
    preferences: readParamList(params, PROFILE_PARAM_KEYS.preferences),
    avoidFoods: readParamList(params, PROFILE_PARAM_KEYS.avoidFoods),
    updatedAt: Date.now(),
  };

  const hasAnswers =
    profile.conditions.length > 0 ||
    profile.allergies.length > 0 ||
    profile.intolerances.length > 0 ||
    profile.preferences.length > 0 ||
    profile.avoidFoods.length > 0;

  return hasAnswers ? profile : null;
}

/** Build a URL fragment string from a partial profile. Returns an empty string when there are no answers. */
export function profileToHashString(profile: Partial<Profile>): string {
  const params = new URLSearchParams();
  if (profile.allergies?.length) {
    params.set(PROFILE_PARAM_KEYS.allergies, profile.allergies.join(','));
  }
  if (profile.intolerances?.length) {
    params.set(PROFILE_PARAM_KEYS.intolerances, profile.intolerances.join(','));
  }
  if (profile.conditions?.length) {
    params.set(PROFILE_PARAM_KEYS.conditions, profile.conditions.join(','));
  }
  if (profile.preferences?.length) {
    params.set(PROFILE_PARAM_KEYS.preferences, profile.preferences.join(','));
  }
  if (profile.avoidFoods?.length) {
    params.set(PROFILE_PARAM_KEYS.avoidFoods, profile.avoidFoods.join(','));
  }
  const query = params.toString();
  return query ? `#${query}` : '';
}

/** Whether the current URL contains any questionnaire answers. */
export function hasProfile(): boolean {
  return profileFromUrl() !== null;
}

function dbProfileToProfile(db: DbProfile | null): Profile | null {
  if (!db) return null;
  return {
    conditions: db.conditions,
    allergies: db.allergies,
    intolerances: db.intolerances,
    preferences: db.preferences,
    avoidFoods: db.avoidFoods,
    updatedAt: db.updatedAt,
  };
}

/**
 * Return the active digestive profile for the current visitor.
 *
 * If the visitor is logged in, the profile comes from IndexedDB.
 * Otherwise it falls back to the URL fragment, preserving the previous
 * guest-only behavior.
 */
export async function getActiveProfile(): Promise<Profile | null> {
  const user = await getCurrentUser();
  if (user) {
    const db = await getProfile(user.id);
    return dbProfileToProfile(db);
  }
  return profileFromUrl();
}

/**
 * Save the active profile. Logged-in users write to IndexedDB; guests keep
 * using the URL fragment so nothing is stored.
 */
export async function saveActiveProfile(profile: Partial<Profile>): Promise<void> {
  const user = await getCurrentUser();
  if (user) {
    await saveProfile(user.id, profile);
    return;
  }
  // Guests: the caller is responsible for updating the URL fragment via
  // profileToHashString, because navigation is synchronous.
}

/** Normalize a Spanish string for safe matching (case and accent insensitive). */
export function normalizeTerm(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

/** Check whether a user value matches any of the dish values. */
export function matchesAny(userValues: string[], dishValues: string[]): boolean {
  const normalizedDish = dishValues.map(normalizeTerm);
  return userValues.some((userValue) =>
    normalizedDish.includes(normalizeTerm(userValue)),
  );
}

/** Check whether a dish contains any of the user's allergens/intolerances. */
export function hasAnyAllergen(
  userAllergens: string[],
  dishAllergens: string[],
): boolean {
  return matchesAny(userAllergens, dishAllergens);
}

// Expose a small global API for tests and debugging.
if (typeof window !== 'undefined') {
  const api = {
    getActiveProfile,
    saveActiveProfile,
    profileFromUrl,
    profileToHashString,
  };
  (window as unknown as { __digesty?: { profile: typeof api } }).__digesty = {
    ...(window as unknown as { __digesty?: Record<string, unknown> }).__digesty,
    profile: api,
  };
}
