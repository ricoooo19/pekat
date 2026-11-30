import { NextRequest, NextResponse } from "next/server";
import { NAMA_COOKIE, bacaToken } from "@/lib/auth";
import { Pengguna } from "@/lib/pengguna";
import { BukuKas } from "@/lib/oop";
import { repositori } from "@/lib/repo";

export const dynamic = "force-dynamic";

function penggunaDari(req: NextRequest): Pengguna | null {
  const d = bacaToken(req.cookies.get(NAMA_COOKIE)?.value);
  return d ? Pengguna.dariData(d) : null;
}

const galat = (e: unknown) => {
  console.error(e);
  return NextResponse.json({ pesan: e instanceof Error ? e.message : "Terjadi kesalahan" }, { status: 500 });
};

// Semua yang sudah login (bendahara & warga) boleh melihat
export async function GET(req: NextRequest) {
  if (!penggunaDari(req)) return NextResponse.json({ pesan: "Belum masuk" }, { status: 401 });
  try {
    return NextResponse.json(await repositori.semua());
  } catch (e) {
    return galat(e);
  }
}

// Hanya bendahara yang boleh menambah (dicek di server, polimorfisme bolehMengubah)
export async function POST(req: NextRequest) {
  const p = penggunaDari(req);
  if (!p) return NextResponse.json({ pesan: "Belum masuk" }, { status: 401 });
  if (!p.bolehMengubah()) return NextResponse.json({ pesan: "Peran Anda hanya bisa melihat data" }, { status: 403 });

  let b: { jenis?: string; tanggal?: string; keterangan?: string; jumlah?: number } = {};
  try { b = await req.json(); } catch {}

  let data;
  try {
    if (b.jenis !== "masuk" && b.jenis !== "keluar") throw new Error("Jenis transaksi tidak valid");
    // validasi memakai class OOP (enkapsulasi: aturan ada di dalam class)
    data = BukuKas.buat(b.jenis, "sementara", String(b.tanggal ?? ""), String(b.keterangan ?? ""), Number(b.jumlah)).toData();
  } catch (e) {
    return NextResponse.json({ pesan: e instanceof Error ? e.message : "Data tidak valid" }, { status: 400 });
  }

  try {
    const { id: _abaikan, ...tanpaId } = data;
    return NextResponse.json(await repositori.tambah(tanpaId), { status: 201 });
  } catch (e) {
    return galat(e);
  }
}
