"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { STORE } from "@/lib/config";
import { formatUsd } from "@/lib/format";
import { CATEGORIES } from "@/lib/menu";
import { discountedPrice, itemPromos } from "@/lib/promos";
import { getCollectionSlots, type CollectionSlot } from "@/lib/slots";
import { useUser } from "@/lib/use-user";
import type { CartLine, MenuItem, PaymentMethod, Promotion } from "@/lib/types";
import { FoodArt } from "./food-art";
import { FoodScene } from "./food-scene";
import { PaymentOptions } from "./payment-options";
import { SiteHeader } from "./site-header";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Card, CardContent } from "./ui/card";

export function StoreFront() {
  const router = useRouter();
  const { user } = useUser();
  const [cart, setCart] = useState<CartLine[]>([]);
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]["id"]>("boxes");
  const [notes, setNotes] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("ecocash");
  const [collectionTime, setCollectionTime] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [slots, setSlots] = useState<CollectionSlot[]>([]);
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [promotions, setPromotions] = useState<Promotion[]>([]);

  useEffect(() => {
    setSlots(getCollectionSlots());
    void fetch("/api/menu", { cache: "no-store" })
      .then((response) => response.json())
      .then((payload: { menu?: MenuItem[]; promotions?: Promotion[] }) => {
        setMenu(payload.menu ?? []);
        setPromotions(payload.promotions ?? []);
      });
  }, []);

  const total = cart.reduce((sum, line) => sum + line.unitPrice * line.qty, 0);
  const count = cart.reduce((sum, line) => sum + line.qty, 0);
  const visible = menu.filter((item) => item.category === category && item.available);

  function addItem(item: MenuItem) {
    const unitPrice = discountedPrice(item, promotions);
    setCart((current) => {
      const existing = current.find((line) => line.id === item.id);
      if (existing) {
        return current.map((line) =>
          line.id === item.id ? { ...line, qty: Math.min(9, line.qty + 1) } : line,
        );
      }
      return [...current, { id: item.id, name: item.name, unitPrice, qty: 1 }];
    });
  }

  function changeQty(id: string, delta: number) {
    setCart((current) =>
      current
        .map((line) => (line.id === id ? { ...line, qty: line.qty + delta } : line))
        .filter((line) => line.qty > 0),
    );
  }

  async function placeOrder(event: FormEvent) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          notes,
          paymentMethod,
          collectionTime,
          items: cart.map((line) => ({ id: line.id, qty: line.qty })),
        }),
      });
      const payload = (await response.json()) as { order?: { code: string }; error?: string };
      if (!response.ok || !payload.order) {
        throw new Error(payload.error ?? "Could not place the order.");
      }
      router.push(`/order/${payload.order.code}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not place the order.");
      setSubmitting(false);
    }
  }

  return (
    <div className="relative flex min-h-full flex-col">
      <FoodScene />
      <div className="relative z-10 flex min-h-full flex-col">
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 py-8 lg:flex-row">
        <section className="flex-1">
          <p className="text-sm font-black uppercase tracking-[0.22em] text-chili">
            Skip the queue
          </p>
          <h1 className="mt-2 max-w-xl text-4xl font-black tracking-tight sm:text-5xl">
            Order from Bite Box, collect on your time.
          </h1>
          <p className="mt-3 max-w-xl text-base leading-7 text-muted">
            {STORE.window} · {STORE.hours}. Pay with EcoCash, InnBucks or OneMoney using a
            unique code that kitchen will check with you.
          </p>

          {promotions.length > 0 ? (
            <ul className="mt-5 grid gap-2 sm:grid-cols-2">
              {promotions.map((promo) => (
                <li
                  key={promo.id}
                  className="rounded-2xl border border-gold/40 bg-white/80 px-4 py-3 backdrop-blur"
                >
                  <Badge variant="gold">{promo.badge}</Badge>
                  <p className="mt-1 font-black">{promo.title}</p>
                  <p className="text-sm text-muted">{promo.description}</p>
                </li>
              ))}
            </ul>
          ) : null}

          <div className="mt-6 flex flex-wrap gap-2">
            {CATEGORIES.map((entry) => (
              <Button
                key={entry.id}
                type="button"
                variant={category === entry.id ? "default" : "secondary"}
                onClick={() => setCategory(entry.id)}
              >
                {entry.label}
              </Button>
            ))}
          </div>

          <ul className="mt-6 grid gap-3 sm:grid-cols-2">
            {visible.map((item) => {
              const sale = discountedPrice(item, promotions);
              const badges = itemPromos(item, promotions);
              return (
                <li key={item.id}>
                  <Card>
                    <FoodArt id={item.id} src={item.image} alt={item.name} className="h-44 w-full rounded-none" />
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h2 className="font-black">{item.name}</h2>
                            {item.tag ? <Badge>{item.tag}</Badge> : null}
                            {badges.map((promo) => (
                              <Badge key={promo.id} variant="gold">
                                {promo.badge}
                              </Badge>
                            ))}
                          </div>
                          <p className="mt-1 text-sm leading-6 text-muted">{item.description}</p>
                        </div>
                        <p className="text-right font-black">
                          {sale < item.price ? (
                            <>
                              <span className="mr-1 text-xs font-semibold text-muted line-through">
                                {formatUsd(item.price)}
                              </span>
                              {formatUsd(sale)}
                            </>
                          ) : (
                            formatUsd(item.price)
                          )}
                        </p>
                      </div>
                      <Button type="button" onClick={() => addItem(item)} className="mt-4 w-full">
                        Add to box
                      </Button>
                    </CardContent>
                  </Card>
                </li>
              );
            })}
          </ul>
        </section>

        <aside className="lg:w-[380px]">
          <form
            onSubmit={placeOrder}
            className="sticky top-24 rounded-[2rem] border border-line bg-white p-5 shadow-[0_18px_0_rgba(28,20,16,0.06)]"
          >
            <h2 className="text-xl font-black">Your box</h2>
            {user === null ? (
              <p className="mt-3 text-sm leading-6 text-muted">
                Create a student account to place an order. Kitchen will match your unique
                payment code to that account.
              </p>
            ) : user?.role === "kitchen" ? (
              <p className="mt-3 text-sm text-muted">
                You&apos;re on a kitchen account. Open the{" "}
                <Link href="/kitchen" className="font-black text-chili">
                  kitchen board
                </Link>{" "}
                for live orders, cash sales and daily totals.
              </p>
            ) : user ? (
              <p className="mt-3 text-sm text-muted">
                Ordering as <span className="font-bold text-ink">{user.name}</span> · {user.phone}
              </p>
            ) : (
              <p className="mt-3 text-sm text-muted">Checking your account...</p>
            )}

            {cart.length === 0 ? (
              <p className="mt-3 text-sm text-muted">
                Add a box, burger or drink. Collection is from {STORE.prepMinutes} minutes.
              </p>
            ) : (
              <ul className="mt-4 space-y-3">
                {cart.map((line) => (
                  <li key={line.id} className="flex items-center justify-between gap-3">
                    <div>
                      <p className="font-bold">{line.name}</p>
                      <p className="text-xs text-muted">{formatUsd(line.unitPrice)}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => changeQty(line.id, -1)}
                        className="h-8 w-8 rounded-full bg-paper-deep font-black"
                        aria-label={`Remove one ${line.name}`}
                      >
                        −
                      </button>
                      <span className="w-4 text-center font-black">{line.qty}</span>
                      <button
                        type="button"
                        onClick={() => changeQty(line.id, 1)}
                        className="h-8 w-8 rounded-full bg-paper-deep font-black"
                        aria-label={`Add one ${line.name}`}
                      >
                        +
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <label className="mt-5 block text-xs font-black uppercase tracking-wide text-muted">
              Collection time
              <select
                required
                value={collectionTime}
                onChange={(event) => setCollectionTime(event.target.value)}
                className="mt-2 w-full rounded-2xl border border-line bg-paper px-3 py-3 text-sm font-semibold text-ink"
              >
                <option value="">Pick a slot</option>
                {slots.map((slot) => (
                  <option key={slot.iso} value={slot.iso}>
                    {slot.label}
                  </option>
                ))}
              </select>
            </label>

            <fieldset className="mt-4">
              <legend className="text-xs font-black uppercase tracking-wide text-muted">
                Pay with
              </legend>
              <div className="mt-2">
                <PaymentOptions value={paymentMethod} onChange={setPaymentMethod} />
              </div>
            </fieldset>

            <label className="mt-4 block text-xs font-black uppercase tracking-wide text-muted">
              Note for kitchen
              <input
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="No peri, extra sadza..."
                className="mt-2 w-full rounded-2xl border border-line bg-paper px-3 py-3 text-sm font-semibold"
              />
            </label>

            {error ? <p className="mt-3 text-sm font-semibold text-chili">{error}</p> : null}

            {user === null ? (
              <div className="mt-5 grid gap-2">
                <Link
                  href="/register"
                  className="rounded-full bg-chili py-3 text-center text-sm font-black text-white"
                >
                  Create account to order
                </Link>
                <Link
                  href="/login"
                  className="rounded-full bg-paper-deep py-3 text-center text-sm font-black"
                >
                  I already have an account
                </Link>
              </div>
            ) : (
              <button
                type="submit"
                disabled={cart.length === 0 || submitting || user?.role !== "student"}
                className="mt-5 w-full rounded-full bg-chili py-3 text-sm font-black text-white hover:bg-chili-dark disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting
                  ? "Placing order..."
                  : `Place order · ${formatUsd(total)} · ${count} item${count === 1 ? "" : "s"}`}
              </button>
            )}
          </form>
        </aside>
      </main>
      </div>
    </div>
  );
}
