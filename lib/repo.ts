import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { TransaksiData } from "./oop";

/**
 * REPOSITORI (akses data)
 * ABSTRAKSI : RepositoriTransaksi hanya mendefinisikan "apa" yang bisa dilakukan.
 * PEWARISAN : RepositoriSupabase mewarisinya dan mengisi "bagaimana" caranya.
 * ENKAPSULASI: klien Supabase private; kunci rahasia tidak pernah keluar dari server.
 * Kalau nanti ganti database, cukup buat subclass baru.
 */
export abstract class RepositoriTransaksi {
  abstract semua(): Promise<TransaksiData[]>;
  abstract tambah(d: Omit<TransaksiData, "id">): Promise<TransaksiData>;
  abstract hapus(id: string): Promise<void>;
}

type Baris = { id: string; jenis: "masuk" | "keluar"; tanggal: string; keterangan: string; jumlah: number | string };

const keData = (b: Baris): TransaksiData => ({
  id: b.id,
  jenis: b.jenis,
  tanggal: b.tanggal,
  keterangan: b.keterangan,
  jumlah: Number(b.jumlah),
});

export class RepositoriSupabase extends RepositoriTransaksi {
  private _klien: SupabaseClient | null = null;

  private get klien(): SupabaseClient {
    if (!this._klien) {
      const url = process.env.SUPABASE_URL;
      const kunci = process.env.SUPABASE_SERVICE_ROLE_KEY;
      if (!url || !kunci) throw new Error("Konfigurasi Supabase belum diisi (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY)");
      this._klien = createClient(url, kunci, { auth: { persistSession: false, autoRefreshToken: false } });
    }
    return this._klien;
  }

  async semua(): Promise<TransaksiData[]> {
    const { data, error } = await this.klien
      .from("transaksi")
      .select("id,jenis,tanggal,keterangan,jumlah")
      .order("tanggal", { ascending: true })
      .order("dibuat_pada", { ascending: true });
    if (error) throw new Error(error.message);
    return ((data ?? []) as Baris[]).map(keData);
  }

  async tambah(d: Omit<TransaksiData, "id">): Promise<TransaksiData> {
    const { data, error } = await this.klien
      .from("transaksi")
      .insert({ jenis: d.jenis, tanggal: d.tanggal, keterangan: d.keterangan, jumlah: d.jumlah })
      .select("id,jenis,tanggal,keterangan,jumlah")
      .single();
    if (error) throw new Error(error.message);
    return keData(data as Baris);
  }

  async hapus(id: string): Promise<void> {
    const { error } = await this.klien.from("transaksi").delete().eq("id", id);
    if (error) throw new Error(error.message);
  }
}

export const repositori: RepositoriTransaksi = new RepositoriSupabase();
