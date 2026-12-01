import { NextResponse } from "next/server";
import { isStaffCode, setSessionCookie } from "@/lib/auth";
import { createSession, createUser } from "@/lib/store";
import type { Role } from "@/lib/types";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      name?: string;
      phone?: string;
      password?: string;
      role?: Role;
      staffCode?: string;
    };
    const role: Role = body.role === "kitchen" ? "kitchen" : "student";
    if (role === "kitchen" && !isStaffCode(body.staffCode)) {
      return NextResponse.json({ error: "Enter the kitchen staff code." }, { status: 403 });
    }

    const user = await createUser({
      name: body.name ?? "",
      phone: body.phone ?? "",
      password: body.password ?? "",
      role,
    });
    const token = await createSession(user.id);
    await setSessionCookie(token);
    return NextResponse.json({ user }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not create account.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
