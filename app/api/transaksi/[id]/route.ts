import { NextRequest, NextResponse } from "next/server";
import { NAMA_COOKIE, bacaToken } from "@/lib/auth";
import { Pengguna } from "@/lib/pengguna";
import { repositori } from "@/lib/repo";

export const dynamic = "force-dynamic";

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const d = bacaToken(req.cookies.get(NAMA_COOKIE)?.value);
  if (!d) return NextResponse.json({ pesan: "Belum masuk" }, { status: 401 });
  if (!Pengguna.dariData(d).bolehMengubah())
    return NextResponse.json({ pesan: "Peran Anda hanya bisa melihat data" }, { status: 403 });

  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ pesan: "ID tidak valid" }, { status: 400 });

  try {
    await repositori.hapus(id);
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ pesan: e instanceof Error ? e.message : "Terjadi kesalahan" }, { status: 500 });
  }
}
