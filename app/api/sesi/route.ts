import { NextRequest, NextResponse } from "next/server";
import { NAMA_COOKIE, bacaToken } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const p = bacaToken(req.cookies.get(NAMA_COOKIE)?.value);
  return NextResponse.json({ pengguna: p });
}
