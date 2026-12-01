"use client";

import { FormEvent, useEffect, useState } from "react";
import { FoodArt } from "@/components/food-art";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { formatUsd } from "@/lib/format";
import { CATEGORIES } from "@/lib/menu";
import type { MenuCategory, MenuItem } from "@/lib/types";

const EMPTY: MenuItem = {
  id: "",
  name: "",
  description: "",
  price: 0,
  category: "boxes",
  tag: "",
  image: "",
  available: true,
};

export function KitchenCatalogue() {
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<MenuItem | null>(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    const response = await fetch("/api/kitchen/catalogue", { cache: "no-store" });
    const payload = (await response.json()) as { menu?: MenuItem[]; error?: string };
    if (!response.ok) throw new Error(payload.error ?? "Could not load catalogue.");
    setMenu(payload.menu ?? []);
  }

  useEffect(() => {
    void load().catch((err) => setError(err instanceof Error ? err.message : "Could not load catalogue."));
  }, []);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/kitchen/catalogue", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editing),
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(payload.error ?? "Could not save dish.");
      setEditing(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save dish.");
    } finally {
      setBusy(false);
    }
  }

  async function upload(file: File) {
    if (!editing) return;
    const data = new FormData();
    data.set("file", file);
    data.set("itemId", editing.id || "dish");
    const response = await fetch("/api/kitchen/media", { method: "POST", body: data });
    const payload = (await response.json()) as { url?: string; error?: string };
    if (!response.ok || !payload.url) throw new Error(payload.error ?? "Could not upload photo.");
    setEditing({ ...editing, image: payload.url });
  }

  async function remove(id: string) {
    if (!window.confirm("Remove this dish from the catalogue?")) return;
    setError("");
    const response = await fetch(`/api/kitchen/catalogue?id=${id}`, { method: "DELETE" });
    const payload = (await response.json()) as { error?: string };
    if (!response.ok) {
      setError(payload.error ?? "Could not remove dish.");
      return;
    }
    await load();
  }

  return (
    <section className="mt-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">Change names, prices, photos and what students can order.</p>
        <Button type="button" onClick={() => setEditing({ ...EMPTY })}>
          Add dish
        </Button>
      </div>
      {error ? <p className="font-semibold text-chili">{error}</p> : null}
      <ul className="grid gap-3 md:grid-cols-2">
        {menu.map((item) => (
          <li key={item.id}>
            <Card>
              <div className="flex gap-3 p-3">
                <FoodArt id={item.id} src={item.image} className="h-20 w-20 shrink-0" alt={item.name} />
                <CardContent className="flex-1 p-0">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-black">{item.name}</p>
                    <p className="font-black">{formatUsd(item.price)}</p>
                  </div>
                  <p className="text-xs text-muted">{item.description}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Badge variant="outline">{item.category}</Badge>
                    {item.available ? <Badge variant="leaf">On menu</Badge> : <Badge>Hidden</Badge>}
                    {item.tag ? <Badge>{item.tag}</Badge> : null}
                  </div>
                  <div className="mt-3 flex gap-2">
                    <Button type="button" size="sm" variant="secondary" onClick={() => setEditing(item)}>
                      Edit
                    </Button>
                    <Button type="button" size="sm" variant="ghost" onClick={() => void remove(item.id)}>
                      Remove
                    </Button>
                  </div>
                </CardContent>
              </div>
            </Card>
          </li>
        ))}
      </ul>

      <Dialog open={Boolean(editing)} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent>
          <DialogTitle>{editing?.id ? "Edit dish" : "New dish"}</DialogTitle>
          {editing ? (
            <form onSubmit={save} className="mt-4 space-y-3">
              <Label>
                Name
                <Input
                  required
                  value={editing.name}
                  onChange={(event) => setEditing({ ...editing, name: event.target.value })}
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
              <div className="grid grid-cols-2 gap-3">
                <Label>
                  Price USD
                  <Input
                    required
                    type="number"
                    min="0"
                    step="0.1"
                    value={editing.price}
                    onChange={(event) => setEditing({ ...editing, price: Number(event.target.value) })}
                    className="mt-2"
                  />
                </Label>
                <Label>
                  Category
                  <select
                    value={editing.category}
                    onChange={(event) =>
                      setEditing({ ...editing, category: event.target.value as MenuCategory })
                    }
                    className="mt-2 h-11 w-full rounded-2xl border border-line bg-paper px-3 text-sm font-semibold"
                  >
                    {CATEGORIES.map((entry) => (
                      <option key={entry.id} value={entry.id}>
                        {entry.label}
                      </option>
                    ))}
                  </select>
                </Label>
              </div>
              <Label>
                Tag
                <Input
                  value={editing.tag ?? ""}
                  onChange={(event) => setEditing({ ...editing, tag: event.target.value })}
                  placeholder="Popular, New..."
                  className="mt-2"
                />
              </Label>
              <Label>
                Photo
                <Input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="mt-2"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) void upload(file).catch((err) => setError(err instanceof Error ? err.message : "Upload failed."));
                  }}
                />
              </Label>
              {editing.image ? (
                <FoodArt id={editing.id || "new"} src={editing.image} className="h-28 w-full" alt="" />
              ) : null}
              <label className="flex items-center justify-between gap-3 text-sm font-bold">
                On the student menu
                <Switch
                  checked={editing.available}
                  onCheckedChange={(available) => setEditing({ ...editing, available })}
                />
              </label>
              <Button type="submit" className="w-full" disabled={busy}>
                {busy ? "Saving..." : "Save dish"}
              </Button>
            </form>
          ) : null}
        </DialogContent>
      </Dialog>
    </section>
  );
}
