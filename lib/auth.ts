import { cookies } from "next/headers";
import { deleteSession, getUserBySession } from "./store";
import type { PublicUser, Role } from "./types";

export const SESSION_COOKIE = "bb_session";
const STAFF_CODE = process.env.KITCHEN_PIN ?? "2244";

export function isStaffCode(code: string | null | undefined) {
  return Boolean(code && code.trim() === STAFF_CODE);
}

export async function setSessionCookie(token: string) {
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 14,
  });
}

export async function clearSessionCookie() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) await deleteSession(token);
  store.delete(SESSION_COOKIE);
}

export async function getSessionUser() {
  const store = await cookies();
  return getUserBySession(store.get(SESSION_COOKIE)?.value);
}

export async function requireUser(role?: Role): Promise<PublicUser> {
  const user = await getSessionUser();
  if (!user) throw new Error("Sign in first.");
  if (role && user.role !== role) {
    throw new Error(role === "kitchen" ? "Kitchen staff only." : "Student account required.");
  }
  return user;
}
