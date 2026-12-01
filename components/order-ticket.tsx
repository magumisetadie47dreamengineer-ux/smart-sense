"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { PaymentGuide } from "@/components/payment-guide";
import { SiteHeader } from "@/components/site-header";
import { STORE } from "@/lib/config";
import { formatUsd, statusLabel } from "@/lib/format";
import type { Order } from "@/lib/types";

export function OrderTicket({ code }: { code: string }) {
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const response = await fetch(`/api/orders/${code}`, { cache: "no-store" });
    const payload = (await response.json()) as { order?: Order; error?: string };
    if (!response.ok || !payload.order) {
      setError(payload.error ?? "Could not load that order.");
      setOrder(null);
      return;
    }
    setError("");
    setOrder(payload.order);
  }, [code]);

  useEffect(() => {
    void load();
    const timer = window.setInterval(() => void load(), 4000);
    return () => window.clearInterval(timer);
  }, [load]);

  async function markPaid() {
    if (!order) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/orders/${order.code}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "payment_sent" }),
      });
      const payload = (await response.json()) as { order?: Order; error?: string };
      if (!response.ok || !payload.order) {
        throw new Error(payload.error ?? "Could not update payment.");
      }
      setOrder(payload.order);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update payment.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-full flex-col">
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-8">
        {!order ? (
          <div className="rounded-3xl border border-line bg-white p-6">
            <p className="font-bold">{error || "Loading your ticket..."}</p>
            <Link href="/" className="mt-4 inline-block font-black text-chili">
              Back to menu
            </Link>
          </div>
        ) : (
          <>
            <section className="rounded-[2rem] border border-dashed border-chili bg-ticket p-6 text-center shadow-[0_18px_0_rgba(194,60,34,0.08)]">
              <p className="text-sm font-black uppercase tracking-[0.25em] text-chili">
                Show this code at Bite Box
              </p>
              <p className="mt-4 font-mono text-5xl font-black tracking-[0.18em] sm:text-6xl">
                {order.code}
              </p>
              <p className="mt-4 text-lg font-bold">{statusLabel(order.status)}</p>
              <p className="mt-1 text-sm text-muted">
                {order.collectionLabel} · {STORE.window}
              </p>
            </section>

            <PaymentGuide order={order} />

            {order.status === "awaiting_payment" ? (
              <button
                type="button"
                disabled={busy}
                onClick={markPaid}
                className="rounded-full bg-leaf py-3 text-sm font-black text-white hover:bg-[#244a2e] disabled:opacity-60"
              >
                {busy ? "Telling kitchen..." : "I’ve paid — match this code"}
              </button>
            ) : null}

            {order.status === "ready" ? (
              <p className="rounded-3xl bg-leaf px-5 py-4 text-center font-black text-white">
                Your box is ready. Come to the window and say {order.code}.
              </p>
            ) : null}

            <section className="rounded-3xl border border-line bg-white p-5">
              <h2 className="font-black">Order for {order.customerName}</h2>
              <ul className="mt-3 space-y-2 text-sm">
                {order.items.map((item) => (
                  <li key={item.id} className="flex justify-between gap-3">
                    <span>
                      {item.qty} × {item.name}
                    </span>
                    <span className="font-bold">{formatUsd(item.unitPrice * item.qty)}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-4 flex justify-between border-t border-line pt-3 font-black">
                <span>Total</span>
                <span>{formatUsd(order.total)}</span>
              </p>
              {order.notes ? (
                <p className="mt-3 text-sm text-muted">Note: {order.notes}</p>
              ) : null}
            </section>

            {error ? <p className="text-sm font-semibold text-chili">{error}</p> : null}
          </>
        )}
      </main>
    </div>
  );
}
