"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { formatUsd, statusLabel } from "@/lib/format";
import { useUser } from "@/lib/use-user";
import type { Order } from "@/lib/types";

export default function AccountPage() {
  const { user } = useUser();
  const [orders, setOrders] = useState<Order[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    if (user === undefined) return;
    if (!user) return;
    void fetch("/api/orders", { cache: "no-store" })
      .then((response) => response.json())
      .then((payload: { orders?: Order[]; error?: string }) => {
        if (payload.error) setError(payload.error);
        setOrders(payload.orders ?? []);
      });
  }, [user]);

  return (
    <div className="flex min-h-full flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-2xl px-4 py-10">
        <h1 className="text-3xl font-black">My orders</h1>
        {user === null ? (
          <p className="mt-4 text-muted">
            <Link href="/login" className="font-black text-chili">
              Sign in
            </Link>{" "}
            to see tickets on this account.
          </p>
        ) : (
          <>
            <p className="mt-2 text-sm text-muted">
              {user?.name} · {user?.phone}
            </p>
            {error ? <p className="mt-3 font-semibold text-chili">{error}</p> : null}
            {orders.length === 0 ? (
              <p className="mt-6 rounded-3xl border border-dashed border-line bg-white p-6 text-muted">
                No orders yet.{" "}
                <Link href="/" className="font-black text-chili">
                  Order a box
                </Link>
              </p>
            ) : (
              <ul className="mt-6 space-y-3">
                {orders.map((order) => (
                  <li key={order.code}>
                    <Link
                      href={`/order/${order.code}`}
                      className="block rounded-3xl border border-line bg-white p-4 hover:border-chili"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <p className="font-mono text-xl font-black">{order.code}</p>
                        <span className="text-xs font-black uppercase">{statusLabel(order.status)}</span>
                      </div>
                      <p className="mt-1 text-sm text-muted">
                        {order.collectionLabel} · {formatUsd(order.total)}
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </main>
    </div>
  );
}
