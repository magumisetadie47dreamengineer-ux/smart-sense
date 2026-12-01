import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { createOnlineOrder, listOrders, listOrdersForUser } from "@/lib/store";
import type { PlaceOrderInput } from "@/lib/types";

export async function GET() {
  try {
    const user = await requireUser();
    if (user.role === "kitchen") {
      return NextResponse.json({ orders: await listOrders() });
    }
    return NextResponse.json({ orders: await listOrdersForUser(user.id) });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Sign in first.";
    return NextResponse.json({ error: message }, { status: 401 });
  }
}

export async function POST(request: Request) {
  try {
    const student = await requireUser("student");
    const body = (await request.json()) as PlaceOrderInput;
    const order = await createOnlineOrder(body, student);
    return NextResponse.json({ order }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not place order.";
    const status = message.includes("Sign in") || message.includes("Student") ? 401 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
