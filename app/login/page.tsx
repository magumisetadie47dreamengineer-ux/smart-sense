"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SiteHeader } from "@/components/site-header";
import { notifyAuthChanged } from "@/lib/use-user";

export default function LoginPage() {
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone, password }),
    });
    const payload = (await response.json()) as { user?: { role: string }; error?: string };
    if (!response.ok || !payload.user) {
      setError(payload.error ?? "Could not sign in.");
      setBusy(false);
      return;
    }
    notifyAuthChanged();
    router.push(payload.user.role === "kitchen" ? "/kitchen" : "/");
  }

  return (
    <div className="flex min-h-full flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-md px-4 py-16">
        <h1 className="text-3xl font-black">Student sign in</h1>
        <p className="mt-2 text-sm text-muted">
          Use the EcoCash number on your Bite Box account.
        </p>
        <form onSubmit={submit} className="mt-6 rounded-3xl border border-line bg-white p-5">
          <label className="block text-xs font-black uppercase tracking-wide text-muted">
            Mobile number
            <input
              required
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder="0772 123 456"
              className="mt-2 w-full rounded-2xl border border-line bg-paper px-3 py-3 text-sm font-semibold"
            />
          </label>
          <label className="mt-4 block text-xs font-black uppercase tracking-wide text-muted">
            Password
            <input
              required
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="mt-2 w-full rounded-2xl border border-line bg-paper px-3 py-3 text-sm font-semibold"
            />
          </label>
          {error ? <p className="mt-3 text-sm font-semibold text-chili">{error}</p> : null}
          <button
            type="submit"
            disabled={busy}
            className="mt-5 w-full rounded-full bg-chili py-3 text-sm font-black text-white disabled:opacity-60"
          >
            {busy ? "Signing in..." : "Sign in"}
          </button>
        </form>
        <p className="mt-4 text-sm text-muted">
          New here?{" "}
          <Link href="/register" className="font-black text-chili">
            Create a student account
          </Link>
        </p>
      </main>
    </div>
  );
}
