import { NextResponse } from "next/server";
import { getCatalogue } from "@/lib/store";

export async function GET() {
  const catalogue = await getCatalogue();
  return NextResponse.json(catalogue);
}
