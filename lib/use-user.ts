"use client";

import { useCallback, useEffect, useState } from "react";
import type { PublicUser } from "./types";

const AUTH_EVENT = "bb-auth";

export function notifyAuthChanged() {
  window.dispatchEvent(new Event(AUTH_EVENT));
}

export function useUser() {
  const [user, setUser] = useState<PublicUser | null | undefined>(undefined);

  const refresh = useCallback(async () => {
    const response = await fetch("/api/auth/me", { cache: "no-store" });
    const payload = (await response.json()) as { user?: PublicUser | null };
    setUser(payload.user ?? null);
  }, []);

  useEffect(() => {
    void refresh();
    window.addEventListener(AUTH_EVENT, refresh);
    return () => window.removeEventListener(AUTH_EVENT, refresh);
  }, [refresh]);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    notifyAuthChanged();
  }

  return { user, refresh, logout };
}
