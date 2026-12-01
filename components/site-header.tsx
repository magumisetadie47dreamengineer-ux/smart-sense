"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { BurgerLogo } from "@/components/burger-logo";
import { STORE } from "@/lib/config";
import { useUser } from "@/lib/use-user";

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useUser();
  const kitchen = pathname.startsWith("/kitchen");

  async function signOut() {
    await logout();
    router.push(kitchen ? "/kitchen" : "/");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-20 border-b border-line/80 bg-paper/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <Link href="/" className="flex items-center gap-3">
          <BurgerLogo className="h-12 w-12 drop-shadow-[0_4px_0_#9b2e1a]" />
          <span>
            <span className="block font-black tracking-tight">{STORE.name}</span>
            <span className="block text-xs text-muted">{STORE.area}</span>
          </span>
        </Link>
        <nav className="flex flex-wrap items-center justify-end gap-1 text-sm font-semibold">
          {user?.role === "student" ? (
            <Link
              href="/account"
              className={`rounded-full px-3 py-2 ${
                pathname === "/account"
                  ? "bg-ink text-ticket"
                  : "text-muted hover:bg-paper-deep hover:text-ink"
              }`}
            >
              My orders
            </Link>
          ) : null}
          <Link
            href="/find"
            className="rounded-full px-3 py-2 text-muted hover:bg-paper-deep hover:text-ink"
          >
            Find order
          </Link>
          <Link
            href="/kitchen"
            className={`rounded-full px-3 py-2 ${
              kitchen ? "bg-ink text-ticket" : "text-muted hover:bg-paper-deep hover:text-ink"
            }`}
          >
            Kitchen
          </Link>
          {user ? (
            <button
              type="button"
              onClick={signOut}
              className="rounded-full px-3 py-2 text-muted hover:bg-paper-deep hover:text-ink"
            >
              Log out
            </button>
          ) : user === null ? (
            <Link
              href={kitchen ? "/kitchen" : "/login"}
              className="rounded-full bg-chili px-3 py-2 text-white"
            >
              {kitchen ? "Staff login" : "Sign in"}
            </Link>
          ) : null}
        </nav>
      </div>
    </header>
  );
}
