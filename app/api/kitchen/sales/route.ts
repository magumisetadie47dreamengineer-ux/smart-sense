import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { harareDayKey } from "@/lib/slots";
import { getDailySales } from "@/lib/store";

export async function GET(request: Request) {
  try {
    await requireUser("kitchen");
    const day = new URL(request.url).searchParams.get("day") ?? harareDayKey();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) {
      return NextResponse.json({ error: "Use a day like 2026-11-02." }, { status: 400 });
    }
    return NextResponse.json({ sales: await getDailySales(day) });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Kitchen staff only.";
    return NextResponse.json({ error: message }, { status: 401 });
  }
}
