"use client";

import { FormEvent, useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import type { MenuCategory, MenuItem, PromoKind, Promotion } from "@/lib/types";

const EMPTY: Promotion = {
  id: "",
  title: "",
  description: "",
  kind: "percent",
  value: 10,
  itemIds: [],
  badge: "",
  active: true,
};

export function KitchenOffers() {
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [editing, setEditing] = useState<Promotion | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    const response = await fetch("/api/kitchen/promotions", { cache: "no-store" });
    const payload = (await response.json()) as {
      promotions?: Promotion[];
      menu?: MenuItem[];
      error?: string;
    };
    if (!response.ok) throw new Error(payload.error ?? "Could not load offers.");
    setPromotions(payload.promotions ?? []);
    setMenu(payload.menu ?? []);
  }

  useEffect(() => {
    void load().catch((err) => setError(err instanceof Error ? err.message : "Could not load offers."));
  }, []);

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!editing) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/kitchen/promotions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editing),
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(payload.error ?? "Could not save offer.");
      setEditing(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save offer.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    if (!window.confirm("Take this offer off the board?")) return;
    const response = await fetch(`/api/kitchen/promotions?id=${id}`, { method: "DELETE" });
    const payload = (await response.json()) as { error?: string };
    if (!response.ok) {
      setError(payload.error ?? "Could not remove offer.");
      return;
    }
    await load();
  }

  function toggleItem(id: string) {
    if (!editing) return;
    const on = editing.itemIds.includes(id);
    setEditing({
      ...editing,
      itemIds: on ? editing.itemIds.filter((itemId) => itemId !== id) : [...editing.itemIds, id],
    });
  }

  return (
    <section className="mt-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">Percent off, cash off, or a featured dish on the student home.</p>
        <Button type="button" onClick={() => setEditing({ ...EMPTY })}>
          Add offer
        </Button>
      </div>
      {error ? <p className="font-semibold text-chili">{error}</p> : null}
      <ul className="grid gap-3 md:grid-cols-2">
        {promotions.map((promo) => (
          <li key={promo.id}>
            <Card>
              <CardHeader>
                <div className="flex items-start justify-between gap-3">
                  <CardTitle>{promo.title}</CardTitle>
                  <Badge variant={promo.active ? "leaf" : "outline"}>{promo.active ? "Live" : "Off"}</Badge>
                </div>
                <CardDescription>{promo.description}</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm font-bold">
                  {promo.kind === "percent"
                    ? `${promo.value}% off`
                    : promo.kind === "amount"
                      ? `$${promo.value.toFixed(2)} off`
                      : "Featured, no price change"}
                  {promo.category ? ` · ${promo.category}` : ""}
                </p>
                <div className="mt-3 flex gap-2">
                  <Button type="button" size="sm" variant="secondary" onClick={() => setEditing(promo)}>
                    Edit
                  </Button>
                  <Button type="button" size="sm" variant="ghost" onClick={() => void remove(promo.id)}>
                    Remove
                  </Button>
                </div>
              </CardContent>
            </Card>
          </li>
        ))}
      </ul>

      <Dialog open={Boolean(editing)} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent>
          <DialogTitle>{editing?.id ? "Edit offer" : "New offer"}</DialogTitle>
          {editing ? (
            <form onSubmit={save} className="mt-4 space-y-3">
              <Label>
                Title
                <Input
                  required
                  value={editing.title}
                  onChange={(event) => setEditing({ ...editing, title: event.target.value })}
                  className="mt-2"
                />
              </Label>
              <Label>
                Description
                <Input
                  value={editing.description}
                  onChange={(event) => setEditing({ ...editing, description: event.target.value })}
                  className="mt-2"
                />
              </Label>
              <Label>
                Badge
                <Input
                  value={editing.badge}
                  onChange={(event) => setEditing({ ...editing, badge: event.target.value })}
                  placeholder="10% off"
                  className="mt-2"
                />
              </Label>
              <div className="grid grid-cols-2 gap-3">
                <Label>
                  Type
                  <select
                    value={editing.kind}
                    onChange={(event) => setEditing({ ...editing, kind: event.target.value as PromoKind })}
                    className="mt-2 h-11 w-full rounded-2xl border border-line bg-paper px-3 text-sm font-semibold"
                  >
                    <option value="percent">Percent off</option>
                    <option value="amount">Amount off</option>
                    <option value="featured">Featured only</option>
                  </select>
                </Label>
                <Label>
                  Value
                  <Input
                    type="number"
                    min="0"
                    step="0.1"
                    value={editing.value}
                    onChange={(event) => setEditing({ ...editing, value: Number(event.target.value) })}
                    className="mt-2"
                  />
                </Label>
              </div>
              <Label>
                Whole category (optional)
                <select
                  value={editing.category ?? ""}
                  onChange={(event) =>
                    setEditing({
                      ...editing,
                      category: (event.target.value || undefined) as MenuCategory | undefined,
                    })
                  }
                  className="mt-2 h-11 w-full rounded-2xl border border-line bg-paper px-3 text-sm font-semibold"
                >
                  <option value="">Selected dishes only</option>
                  <option value="boxes">All boxes</option>
                  <option value="handhelds">All handhelds</option>
                  <option value="sides">All sides</option>
                  <option value="drinks">All drinks</option>
                </select>
              </Label>
              <div>
                <p className="text-xs font-black uppercase tracking-wide text-muted">Dishes</p>
                <div className="mt-2 flex max-h-40 flex-wrap gap-2 overflow-auto">
                  {menu.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleItem(item.id)}
                      className={`rounded-full px-3 py-1 text-xs font-bold ${
                        editing.itemIds.includes(item.id) ? "bg-ink text-ticket" : "bg-paper-deep"
                      }`}
                    >
                      {item.name}
                    </button>
                  ))}
                </div>
              </div>
              <label className="flex items-center justify-between gap-3 text-sm font-bold">
                Live on the student menu
                <Switch
                  checked={editing.active}
                  onCheckedChange={(active) => setEditing({ ...editing, active })}
                />
              </label>
              <Button type="submit" className="w-full" disabled={busy}>
                {busy ? "Saving..." : "Save offer"}
              </Button>
            </form>
          ) : null}
        </DialogContent>
      </Dialog>
    </section>
  );
}
