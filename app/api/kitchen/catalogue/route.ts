import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { getCatalogue, removeMenuItem, saveMenuItem } from "@/lib/store";
import type { MenuItem } from "@/lib/types";

export async function GET() {
  try {
    await requireUser("kitchen");
    return NextResponse.json(await getCatalogue({ includeHidden: true }));
  } catch (error) {
    const message = error instanceof Error ? error.message : "Kitchen staff only.";
    return NextResponse.json({ error: message }, { status: 401 });
  }
}

export async function POST(request: Request) {
  try {
    await requireUser("kitchen");
    const body = (await request.json()) as Partial<MenuItem>;
    const item = await saveMenuItem(body);
    return NextResponse.json({ item });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not save dish.";
    const status = message.includes("Kitchen") || message.includes("Sign in") ? 401 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}

export async function DELETE(request: Request) {
  try {
    await requireUser("kitchen");
    const id = new URL(request.url).searchParams.get("id") ?? "";
    await removeMenuItem(id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not remove dish.";
    const status = message.includes("Kitchen") || message.includes("Sign in") ? 401 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
