import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { getOrder, updateOrder } from "@/lib/store";

type RouteContext = { params: Promise<{ code: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const { code } = await context.params;
  const order = await getOrder(code);
  if (!order) {
    return NextResponse.json({ error: "No order found for that code." }, { status: 404 });
  }
  return NextResponse.json({ order });
}

export async function PATCH(request: Request, context: RouteContext) {
  const { code } = await context.params;
  const body = (await request.json()) as { action?: string };
  if (!body.action) {
    return NextResponse.json({ error: "Missing action." }, { status: 400 });
  }

  try {
    const user = await requireUser();
    const order = await updateOrder(code, body.action, user);
    return NextResponse.json({ order });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not update order.";
    const status = message.includes("Sign in") || message.includes("not on your") ? 401 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
