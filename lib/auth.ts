import { createHash, createHmac, timingSafeEqual } from "crypto";
import type { DataPengguna, Peran } from "./pengguna";

export const NAMA_COOKIE = "kas_sesi";
export const MASA_SESI_DETIK = 60 * 60 * 8; // 8 jam

// Akun diambil dari environment variable. Nilai bawaan hanya untuk uji lokal;
// di Vercel WAJIB diganti lewat Settings > Environment Variables.
const AKUN: { username: string; password: string; peran: Peran }[] = [
  { username: "bendahara", password: process.env.BENDAHARA_PASSWORD ?? "bendahara123", peran: "bendahara" },
  { username: "warga", password: process.env.WARGA_PASSWORD ?? "warga123", peran: "warga" },
];

const RAHASIA = process.env.AUTH_SECRET ?? "ganti-rahasia-ini-di-vercel";

const hash = (s: string) => createHash("sha256").update(s).digest();
const samaAman = (a: string, b: string) => timingSafeEqual(hash(a), hash(b));
const tanda = (isi: string) => createHmac("sha256", RAHASIA).update(isi).digest("base64url");

export function periksaLogin(username: string, password: string): DataPengguna | null {
  const akun = AKUN.find((a) => a.username === username);
  if (!akun || !samaAman(akun.password, password)) return null;
  return { username: akun.username, peran: akun.peran };
}

export function buatToken(p: DataPengguna): string {
  const isi = Buffer.from(
    JSON.stringify({ u: p.username, p: p.peran, exp: Date.now() + MASA_SESI_DETIK * 1000 })
  ).toString("base64url");
  return `${isi}.${tanda(isi)}`;
}

export function bacaToken(token: string | undefined): DataPengguna | null {
  if (!token) return null;
  const [isi, ttd] = token.split(".");
  if (!isi || !ttd || !samaAman(tanda(isi), ttd)) return null;
  try {
    const d = JSON.parse(Buffer.from(isi, "base64url").toString());
    if (typeof d.exp !== "number" || d.exp < Date.now()) return null;
    if (d.p !== "bendahara" && d.p !== "warga") return null;
    return { username: String(d.u), peran: d.p };
  } catch {
    return null;
  }
}
