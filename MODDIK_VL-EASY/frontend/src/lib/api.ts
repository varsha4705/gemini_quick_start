import { clearSession, getToken } from "./auth";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const headers: Record<string, string> = {
    ...(init?.headers as Record<string, string>),
  };

  // Get token from localStorage
  const token = getToken();
  if (token) headers["Authorization"] = `Bearer ${token}`;

  if (init?.body && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }

  const res = await fetch(`${API_BASE}${path}`, { ...init, headers });

  if (res.status === 401) {
    clearSession();
    if (typeof window !== "undefined") window.location.href = "/login";
    throw new Error("Session expired");
  }

  if (!res.ok) {
    let errMessage = `API error ${res.status}: ${path}`;
    try {
      const errData = await res.json();
      if (errData.error) errMessage = errData.error;
    } catch {
      // Ignore if not JSON
    }
    throw new Error(errMessage);
  }
  return res.json() as Promise<T>;
}

export { API_BASE };
