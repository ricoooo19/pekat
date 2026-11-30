import { NextRequest, NextResponse } from "next/server";
import { MASA_SESI_DETIK, NAMA_COOKIE, buatToken, periksaLogin } from "@/lib/auth";

export async function POST(req: NextRequest) {
  let body: { username?: string; password?: string } = {};
  try { body = await req.json(); } catch {}
  const p = periksaLogin(String(body.username ?? ""), String(body.password ?? ""));
  if (!p) return NextResponse.json({ pesan: "Username atau password salah" }, { status: 401 });

  const res = NextResponse.json(p);
  res.cookies.set(NAMA_COOKIE, buatToken(p), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MASA_SESI_DETIK,
  });
  return res;
}
