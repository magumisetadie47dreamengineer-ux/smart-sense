import { NextResponse } from "next/server";
import { setSessionCookie } from "@/lib/auth";
import { authenticateUser, createSession } from "@/lib/store";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { phone?: string; password?: string };
    const user = await authenticateUser(body.phone ?? "", body.password ?? "");
    const token = await createSession(user.id);
    await setSessionCookie(token);
    return NextResponse.json({ user });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not sign in.";
    return NextResponse.json({ error: message }, { status: 401 });
  }
}
