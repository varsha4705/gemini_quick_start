export interface AuthUser {
  id:    string;
  email: string;
  name:  string;
  role:  "admin" | "staff" | "student";
}

const USER_KEY  = "moddik_user";
const TOKEN_KEY = "moddik_token";

// ── Token ────────────────────────────────────────────────────────────

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

export async function getTokenAsync(): Promise<string | null> {
  return getToken();
}

export async function refreshToken(): Promise<string | null> {
  return getToken();
}

// ── User (stored in localStorage) ───────────────────────────────────

export function getUser(): AuthUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
}

export function saveSession(token: string, user: AuthUser) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearSession() {
  localStorage.removeItem(USER_KEY);
  localStorage.removeItem(TOKEN_KEY);
}

export function isLoggedIn(): boolean {
  return !!getUser() && !!getToken();
}
