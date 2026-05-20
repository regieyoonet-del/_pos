import type { Staff } from "../types";

const SESSION_KEY = "pos_staff_session_v1";

export function loadSession(): Staff | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.code && parsed.name && parsed.role) {
      return parsed as Staff;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveSession(staff: Staff) {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(staff));
  } catch {
    // ignore quota errors
  }
}

export function clearSession() {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore
  }
}
