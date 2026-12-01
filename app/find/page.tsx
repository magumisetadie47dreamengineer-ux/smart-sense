"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { SiteHeader } from "@/components/site-header";

export default function FindOrderPage() {
  const router = useRouter();
  const [code, setCode] = useState("");

  function submit(event: FormEvent) {
    event.preventDefault();
    const cleaned = code.trim().toUpperCase().replace(/\s+/g, "");
    if (!cleaned) return;
    router.push(`/order/${cleaned}`);
  }

  return (
    <div className="flex min-h-full flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-lg px-4 py-16">
        <h1 className="text-3xl font-black tracking-tight">Find your order</h1>
        <p className="mt-2 text-muted">
          Enter the Bite Box code from your ticket — kitchen will ask for the same one.
        </p>
        <form onSubmit={submit} className="mt-8 rounded-3xl border border-line bg-white p-5">
          <label className="text-xs font-black uppercase tracking-wide text-muted">
            Order code
            <input
              value={code}
              onChange={(event) => setCode(event.target.value)}
              placeholder="BX-7K4P"
              className="mt-2 w-full rounded-2xl border border-line bg-paper px-3 py-3 font-mono text-lg font-black uppercase tracking-[0.2em]"
            />
          </label>
          <button
            type="submit"
            className="mt-4 w-full rounded-full bg-chili py-3 text-sm font-black text-white hover:bg-chili-dark"
          >
            Open ticket
          </button>
        </form>
      </main>
    </div>
  );
}
