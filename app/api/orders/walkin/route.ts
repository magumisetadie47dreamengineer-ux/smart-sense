import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { createWalkInOrder } from "@/lib/store";
import type { WalkInOrderInput } from "@/lib/types";

export async function POST(request: Request) {
  try {
    const staff = await requireUser("kitchen");
    const body = (await request.json()) as WalkInOrderInput;
    const order = await createWalkInOrder(body, staff);
    return NextResponse.json({ order }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not save cash order.";
    const status = message.includes("Kitchen") || message.includes("Sign in") ? 401 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
