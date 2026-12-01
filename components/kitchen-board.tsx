"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { FoodArt } from "@/components/food-art";
import { KitchenCatalogue } from "@/components/kitchen-catalogue";
import { KitchenOffers } from "@/components/kitchen-offers";
import { PaymentMark } from "@/components/payment-mark";
import { PaymentOptions } from "@/components/payment-options";
import { SiteHeader } from "@/components/site-header";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatUsd, paymentLabel, statusLabel } from "@/lib/format";
import { discountedPrice } from "@/lib/promos";
import { harareDayKey } from "@/lib/slots";
import { notifyAuthChanged, useUser } from "@/lib/use-user";
import type { DailySales, MenuItem, Order, OrderStatus, PaymentMethod, Promotion } from "@/lib/types";

const LIVE: OrderStatus[] = ["awaiting_payment", "payment_sent", "paid", "ready"];

type Tab = "live" | "walkin" | "sales" | "menu" | "offers";

export function KitchenBoard() {
  const { user, refresh } = useUser();
  const [tab, setTab] = useState<Tab>("live");
  const [orders, setOrders] = useState<Order[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  async function loadOrders() {
    const response = await fetch("/api/orders", { cache: "no-store" });
    if (response.status === 401) {
      await refresh();
      return;
    }
    const payload = (await response.json()) as { orders?: Order[] };
    setOrders(payload.orders ?? []);
  }

  useEffect(() => {
    if (user?.role !== "kitchen") return;
    void loadOrders();
    const timer = window.setInterval(() => void loadOrders(), 4000);
    return () => window.clearInterval(timer);
  }, [user?.role]);

  async function act(code: string, action: string) {
    setBusy(code + action);
    setError("");
    try {
      const response = await fetch(`/api/orders/${code}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(payload.error ?? "Update failed.");
      await loadOrders();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed.");
    } finally {
      setBusy(null);
    }
  }

  const live = useMemo(
    () => orders.filter((order) => LIVE.includes(order.status)),
    [orders],
  );
  const done = useMemo(
    () => orders.filter((order) => !LIVE.includes(order.status)).slice(0, 8),
    [orders],
  );

  if (user === undefined) {
    return (
      <div className="flex min-h-full flex-col">
        <SiteHeader />
        <p className="p-8 font-bold">Loading kitchen...</p>
      </div>
    );
  }

  if (user?.role !== "kitchen") {
    return (
      <div className="flex min-h-full flex-col">
        <SiteHeader />
        <KitchenAuth
          studentSignedIn={Boolean(user)}
          onReady={() => void refresh()}
        />
      </div>
    );
  }

  return (
    <div className="flex min-h-full flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-3xl font-black">Kitchen</h1>
            <p className="text-sm text-muted">
              Signed in as {user.name}. Match codes, take cash at the till, check today&apos;s sales.
            </p>
          </div>
          <Tabs value={tab} onValueChange={(value) => setTab(value as Tab)}>
            <TabsList>
              <TabsTrigger value="live">Live</TabsTrigger>
              <TabsTrigger value="walkin">Cash / walk-in</TabsTrigger>
              <TabsTrigger value="menu">Catalogue</TabsTrigger>
              <TabsTrigger value="offers">Offers</TabsTrigger>
              <TabsTrigger value="sales">Daily sales</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
        {error ? <p className="mt-3 font-semibold text-chili">{error}</p> : null}

        {tab === "live" ? (
          <LiveOrders live={live} done={done} busy={busy} onAct={act} />
        ) : null}
        {tab === "walkin" ? (
          <WalkInForm
            onCreated={async () => {
              await loadOrders();
              setTab("live");
            }}
          />
        ) : null}
        {tab === "menu" ? <KitchenCatalogue /> : null}
        {tab === "offers" ? <KitchenOffers /> : null}
        {tab === "sales" ? <SalesPanel /> : null}
      </main>
    </div>
  );
}

function KitchenAuth({
  studentSignedIn,
  onReady,
}: {
  studentSignedIn: boolean;
  onReady: () => void;
}) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [staffCode, setStaffCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const url = mode === "login" ? "/api/auth/login" : "/api/auth/register";
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        mode === "login"
          ? { phone, password }
          : { name, phone, password, role: "kitchen", staffCode },
      ),
    });
    const payload = (await response.json()) as { user?: { role: string }; error?: string };
    if (!response.ok || payload.user?.role !== "kitchen") {
      setError(
        payload.error ??
          (payload.user ? "That account is a student login. Use a kitchen account." : "Could not sign in."),
      );
      setBusy(false);
      return;
    }
    notifyAuthChanged();
    onReady();
  }

  return (
    <main className="mx-auto w-full max-w-md px-4 py-16">
      <h1 className="text-3xl font-black">Kitchen account</h1>
      <p className="mt-2 text-sm text-muted">
        Staff sign in to receive student orders, enter till sales, and see daily totals.
        {studentSignedIn ? " Log out of the student account first, or use a kitchen login below." : null}
      </p>
      <div className="mt-5 flex gap-2">
        <button
          type="button"
          onClick={() => setMode("login")}
          className={`rounded-full px-4 py-2 text-sm font-black ${
            mode === "login" ? "bg-ink text-ticket" : "bg-white"
          }`}
        >
          Sign in
        </button>
        <button
          type="button"
          onClick={() => setMode("register")}
          className={`rounded-full px-4 py-2 text-sm font-black ${
            mode === "register" ? "bg-ink text-ticket" : "bg-white"
          }`}
        >
          Create staff account
        </button>
      </div>
      <form onSubmit={submit} className="mt-4 rounded-3xl border border-line bg-white p-5">
        {mode === "register" ? (
          <>
            <label className="block text-xs font-black uppercase tracking-wide text-muted">
              Staff name
              <input
                required
                value={name}
                onChange={(event) => setName(event.target.value)}
                className="mt-2 w-full rounded-2xl border border-line bg-paper px-3 py-3 text-sm font-semibold"
              />
            </label>
            <label className="mt-4 block text-xs font-black uppercase tracking-wide text-muted">
              Kitchen staff code
              <input
                required
                value={staffCode}
                onChange={(event) => setStaffCode(event.target.value)}
                className="mt-2 w-full rounded-2xl border border-line bg-paper px-3 py-3 font-mono text-sm font-black tracking-[0.2em]"
              />
            </label>
          </>
        ) : null}
        <label className="mt-4 block text-xs font-black uppercase tracking-wide text-muted">
          Mobile number
          <input
            required
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            placeholder="0772 000 111"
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
          className="mt-5 w-full rounded-full bg-ink py-3 text-sm font-black text-ticket disabled:opacity-60"
        >
          {busy ? "Please wait..." : mode === "login" ? "Open kitchen" : "Create kitchen account"}
        </button>
        {mode === "register" ? (
          <p className="mt-3 text-xs text-muted">Default staff code is 2244 until you set KITCHEN_PIN.</p>
        ) : null}
      </form>
    </main>
  );
}

function LiveOrders({
  live,
  done,
  busy,
  onAct,
}: {
  live: Order[];
  done: Order[];
  busy: string | null;
  onAct: (code: string, action: string) => void;
}) {
  return (
    <>
      <div className="mt-4 flex justify-end">
        <p className="rounded-full bg-white px-3 py-1 text-sm font-bold">{live.length} open</p>
      </div>
      {live.length === 0 ? (
        <p className="mt-6 rounded-3xl border border-dashed border-line bg-white p-8 text-muted">
          No live orders. Walk-ins and student tickets will show here.
        </p>
      ) : (
        <ul className="mt-6 grid gap-4 lg:grid-cols-2">
          {live.map((order) => (
            <li
              key={order.code}
              className={`rounded-[1.8rem] border bg-white p-5 ${
                order.status === "payment_sent" ? "border-chili" : "border-line"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <p className="font-mono text-3xl font-black tracking-[0.12em]">{order.code}</p>
                <span className="rounded-full bg-paper-deep px-3 py-1 text-xs font-black uppercase">
                  {order.source === "walkin" ? "Walk-in" : statusLabel(order.status)}
                </span>
              </div>
              <p className="mt-2 font-bold">
                {order.customerName} · {order.phone}
              </p>
              <p className="mt-1 flex items-center gap-2 text-sm text-muted">
                <PaymentMark method={order.paymentMethod} className="h-7 w-7" />
                {order.collectionLabel} · {paymentLabel(order.paymentMethod)} · {formatUsd(order.total)}
              </p>
              <ul className="mt-3 text-sm">
                {order.items.map((item) => (
                  <li key={item.id}>
                    {item.qty} × {item.name}
                  </li>
                ))}
              </ul>
              {order.notes ? <p className="mt-2 text-sm italic text-muted">{order.notes}</p> : null}
              <div className="mt-4 flex flex-wrap gap-2">
                {order.status === "payment_sent" || order.status === "awaiting_payment" ? (
                  <button
                    type="button"
                    disabled={busy === order.code + "paid"}
                    onClick={() => onAct(order.code, "paid")}
                    className="rounded-full bg-leaf px-4 py-2 text-xs font-black text-white"
                  >
                    Payment received
                  </button>
                ) : null}
                {order.status === "paid" ? (
                  <button
                    type="button"
                    disabled={busy === order.code + "ready"}
                    onClick={() => onAct(order.code, "ready")}
                    className="rounded-full bg-chili px-4 py-2 text-xs font-black text-white"
                  >
                    {order.source === "walkin" ? "Handed over" : "Ready for collection"}
                  </button>
                ) : null}
                {order.status === "ready" ? (
                  <button
                    type="button"
                    disabled={busy === order.code + "collected"}
                    onClick={() => onAct(order.code, "collected")}
                    className="rounded-full bg-ink px-4 py-2 text-xs font-black text-ticket"
                  >
                    Collected · {order.code}
                  </button>
                ) : null}
                <button
                  type="button"
                  disabled={busy === order.code + "cancelled"}
                  onClick={() => onAct(order.code, "cancelled")}
                  className="rounded-full bg-paper-deep px-4 py-2 text-xs font-black"
                >
                  Cancel
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {done.length > 0 ? (
        <section className="mt-10">
          <h2 className="font-black">Closed</h2>
          <ul className="mt-3 space-y-2 text-sm text-muted">
            {done.map((order) => (
              <li key={order.code} className="flex justify-between gap-3">
                <span className="font-mono font-bold text-ink">{order.code}</span>
                <span>
                  {order.customerName} · {statusLabel(order.status)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}

function WalkInForm({ onCreated }: { onCreated: () => Promise<void> }) {
  const [name, setName] = useState("");
  const [qty, setQty] = useState<Record<string, number>>({});
  const [method, setMethod] = useState<PaymentMethod>("cash");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [promotions, setPromotions] = useState<Promotion[]>([]);

  useEffect(() => {
    void fetch("/api/kitchen/catalogue", { cache: "no-store" })
      .then((response) => response.json())
      .then((payload: { menu?: MenuItem[]; promotions?: Promotion[] }) => {
        setMenu(payload.menu ?? []);
        setPromotions(payload.promotions ?? []);
      });
  }, []);

  const items = Object.entries(qty)
    .filter(([, count]) => count > 0)
    .map(([id, count]) => ({ id, qty: count }));
  const total = items.reduce((sum, item) => {
    const menuItem = menu.find((entry) => entry.id === item.id);
    if (!menuItem) return sum;
    return sum + discountedPrice(menuItem, promotions) * item.qty;
  }, 0);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/orders/walkin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: name,
          items,
          paymentMethod: method,
          notes,
        }),
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(payload.error ?? "Could not save till order.");
      setName("");
      setQty({});
      setNotes("");
      await onCreated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save till order.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
      <section className="rounded-3xl border border-line bg-white p-5">
        <h2 className="text-xl font-black">Till order</h2>
        <p className="mt-1 text-sm text-muted">
          For someone paying at the window. A unique code still prints so you can match the plate.
        </p>
        <ul className="mt-4 space-y-2">
          {menu.filter((item) => item.available).map((item) => (
            <li key={item.id} className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-3">
                <FoodArt id={item.id} src={item.image} className="h-12 w-12 shrink-0 rounded-xl" alt="" />
                <span>
                  <span className="font-bold">{item.name}</span>
                  <span className="ml-2 text-sm text-muted">
                    {formatUsd(discountedPrice(item, promotions))}
                  </span>
                </span>
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setQty((current) => ({
                      ...current,
                      [item.id]: Math.max(0, (current[item.id] ?? 0) - 1),
                    }))
                  }
                  className="h-8 w-8 rounded-full bg-paper-deep font-black"
                >
                  −
                </button>
                <span className="w-4 text-center font-black">{qty[item.id] ?? 0}</span>
                <button
                  type="button"
                  onClick={() =>
                    setQty((current) => ({
                      ...current,
                      [item.id]: Math.min(9, (current[item.id] ?? 0) + 1),
                    }))
                  }
                  className="h-8 w-8 rounded-full bg-paper-deep font-black"
                >
                  +
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>
      <section className="rounded-3xl border border-line bg-white p-5">
        <label className="block text-xs font-black uppercase tracking-wide text-muted">
          Name (optional)
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Walk-in"
            className="mt-2 w-full rounded-2xl border border-line bg-paper px-3 py-3 text-sm font-semibold"
          />
        </label>
        <fieldset className="mt-4">
          <legend className="text-xs font-black uppercase tracking-wide text-muted">Paid with</legend>
          <div className="mt-2">
            <PaymentOptions name="walkin-payment" value={method} onChange={setMethod} showHint={false} />
          </div>
        </fieldset>
        <label className="mt-4 block text-xs font-black uppercase tracking-wide text-muted">
          Note
          <input
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            className="mt-2 w-full rounded-2xl border border-line bg-paper px-3 py-3 text-sm font-semibold"
          />
        </label>
        {error ? <p className="mt-3 text-sm font-semibold text-chili">{error}</p> : null}
        <button
          type="submit"
          disabled={busy || items.length === 0}
          className="mt-5 w-full rounded-full bg-chili py-3 text-sm font-black text-white disabled:opacity-50"
        >
          {busy ? "Saving..." : `Take payment · ${formatUsd(total)}`}
        </button>
      </section>
    </form>
  );
}

function SalesPanel() {
  const [day, setDay] = useState("");
  const [sales, setSales] = useState<DailySales | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    setDay(harareDayKey());
  }, []);

  useEffect(() => {
    if (!day) return;
    void fetch(`/api/kitchen/sales?day=${day}`, { cache: "no-store" })
      .then((response) => response.json())
      .then((payload: { sales?: DailySales; error?: string }) => {
        if (payload.error) {
          setError(payload.error);
          setSales(null);
          return;
        }
        setError("");
        setSales(payload.sales ?? null);
      });
  }, [day]);

  return (
    <section className="mt-6 space-y-4">
      <label className="block text-xs font-black uppercase tracking-wide text-muted">
        Day (Harare)
        <input
          type="date"
          value={day}
          onChange={(event) => setDay(event.target.value)}
          className="mt-2 rounded-2xl border border-line bg-white px-3 py-3 font-semibold"
        />
      </label>
      {error ? <p className="font-semibold text-chili">{error}</p> : null}
      {sales ? (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <article className="rounded-3xl bg-ink p-5 text-ticket">
              <p className="text-xs font-black uppercase tracking-wide text-white/70">Revenue</p>
              <p className="mt-2 text-3xl font-black">{formatUsd(sales.revenue)}</p>
            </article>
            <article className="rounded-3xl border border-line bg-white p-5">
              <p className="text-xs font-black uppercase tracking-wide text-muted">Paid orders</p>
              <p className="mt-2 text-3xl font-black">{sales.orderCount}</p>
            </article>
            <article className="rounded-3xl border border-line bg-white p-5">
              <p className="text-xs font-black uppercase tracking-wide text-muted">Cancelled</p>
              <p className="mt-2 text-3xl font-black">{sales.cancelledCount}</p>
            </article>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <article className="rounded-3xl border border-line bg-white p-5">
              <h2 className="font-black">By payment</h2>
              <ul className="mt-3 space-y-2 text-sm">
                {(["cash", "ecocash", "innbucks", "onemoney"] as PaymentMethod[]).map((id) => (
                  <li key={id} className="flex items-center justify-between gap-3">
                    <span className="flex items-center gap-2">
                      <PaymentMark method={id} className="h-7 w-7" />
                      {paymentLabel(id)}
                    </span>
                    <span className="font-bold">{formatUsd(sales.byMethod[id])}</span>
                  </li>
                ))}
              </ul>
            </article>
            <article className="rounded-3xl border border-line bg-white p-5">
              <h2 className="font-black">By source</h2>
              <ul className="mt-3 space-y-2 text-sm">
                <li className="flex justify-between">
                  <span>Student app</span>
                  <span className="font-bold">{formatUsd(sales.bySource.online)}</span>
                </li>
                <li className="flex justify-between">
                  <span>Walk-in / till</span>
                  <span className="font-bold">{formatUsd(sales.bySource.walkin)}</span>
                </li>
              </ul>
            </article>
          </div>
          <ul className="rounded-3xl border border-line bg-white p-5 text-sm">
            {sales.orders.length === 0 ? (
              <li className="text-muted">No paid sales on this day yet.</li>
            ) : (
              sales.orders.map((order) => (
                <li key={order.code} className="flex justify-between gap-3 border-b border-line py-2 last:border-0">
                  <span className="flex items-center gap-2">
                    <PaymentMark method={order.paymentMethod} className="h-6 w-6" />
                    <span>
                      <span className="font-mono font-black">{order.code}</span> · {order.customerName} ·{" "}
                      {order.source === "walkin" ? "walk-in" : "app"}
                    </span>
                  </span>
                  <span className="font-bold">{formatUsd(order.total)}</span>
                </li>
              ))
            )}
          </ul>
        </>
      ) : null}
    </section>
  );
}
