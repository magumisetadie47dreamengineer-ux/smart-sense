import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { getCatalogue, removePromotion, savePromotion } from "@/lib/store";
import type { Promotion } from "@/lib/types";

export async function GET() {
  try {
    await requireUser("kitchen");
    const { promotions, menu } = await getCatalogue({ includeHidden: true });
    return NextResponse.json({ promotions, menu });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Kitchen staff only.";
    return NextResponse.json({ error: message }, { status: 401 });
  }
}

export async function POST(request: Request) {
  try {
    await requireUser("kitchen");
    const body = (await request.json()) as Partial<Promotion>;
    const promotion = await savePromotion(body);
    return NextResponse.json({ promotion });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not save offer.";
    const status = message.includes("Kitchen") || message.includes("Sign in") ? 401 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}

export async function DELETE(request: Request) {
  try {
    await requireUser("kitchen");
    const id = new URL(request.url).searchParams.get("id") ?? "";
    await removePromotion(id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not remove offer.";
    const status = message.includes("Kitchen") || message.includes("Sign in") ? 401 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
