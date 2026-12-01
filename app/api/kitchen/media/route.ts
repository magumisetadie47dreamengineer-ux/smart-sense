import { randomBytes } from "crypto";
import { promises as fs } from "fs";
import path from "path";
import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";

const TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export async function POST(request: Request) {
  try {
    await requireUser("kitchen");
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) throw new Error("Choose a photo.");
    const ext = TYPES[file.type];
    if (!ext) throw new Error("Use a JPG, PNG or WebP photo.");
    if (file.size > 2_000_000) throw new Error("Keep photos under 2 MB.");

    const bytes = Buffer.from(await file.arrayBuffer());
    const name = `${(form.get("itemId") as string | null)?.replace(/[^a-z0-9-]/gi, "") || "dish"}-${randomBytes(3).toString("hex")}.${ext}`;
    const folder = path.join(process.cwd(), "public", "food");
    await fs.mkdir(folder, { recursive: true });
    await fs.writeFile(path.join(folder, name), bytes);
    return NextResponse.json({ url: `/food/${name}` });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not save photo.";
    const status = message.includes("Kitchen") || message.includes("Sign in") ? 401 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
