"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SiteHeader } from "@/components/site-header";
import { notifyAuthChanged } from "@/lib/use-user";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("DreamChasers");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const response = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, phone, password, role: "student" }),
    });
    const payload = (await response.json()) as { user?: { id: string }; error?: string };
    if (!response.ok || !payload.user) {
      setError(payload.error ?? "Could not create account.");
      setBusy(false);
      return;
    }
    notifyAuthChanged();
    router.push("/");
  }

  return (
    <div className="flex min-h-full flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-md px-4 py-16">
        <h1 className="text-3xl font-black">Create student account</h1>
        <p className="mt-2 text-sm text-muted">
          You need an account to place an order. Kitchen will call the name on the account.
        </p>
        <form onSubmit={submit} className="mt-6 rounded-3xl border border-line bg-white p-5">
          <label className="block text-xs font-black uppercase tracking-wide text-muted">
            Name at the window
            <input
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Tariro"
              className="mt-2 w-full rounded-2xl border border-line bg-paper px-3 py-3 text-sm font-semibold"
            />
          </label>
          <label className="mt-4 block text-xs font-black uppercase tracking-wide text-muted">
            EcoCash / WhatsApp number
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
              minLength={6}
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
            {busy ? "Creating account..." : "Create account"}
          </button>
        </form>
        <p className="mt-4 text-sm text-muted">
          Already have one?{" "}
          <Link href="/login" className="font-black text-chili">
            Sign in
          </Link>
        </p>
      </main>
    </div>
  );
}
