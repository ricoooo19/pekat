"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BukuKas, KasBulanan, KasMingguan,
  type JenisData, type Ringkasan, type TransaksiData,
} from "@/lib/oop";
import { Pengguna } from "@/lib/pengguna";

const rp = (n: number) =>
  new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(n);
const idBaru = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

function KartuKas({ r }: { r: Ringkasan }) {
  return (
    <section className="card">
      <h2>{r.judul}</h2>
      <div className="angka">
        <div><small>Terkumpul</small><strong className="masuk">{rp(r.totalMasuk)}</strong></div>
        <div><small>Pengeluaran</small><strong className="keluar">{rp(r.totalKeluar)}</strong></div>
        <div><small>Saldo kas</small><strong>{rp(r.saldo)}</strong></div>
      </div>
      {r.transaksi.length === 0 ? (
        <p>Belum ada transaksi pada periode ini.</p>
      ) : (
        <div className="scroll">
          <table>
            <thead><tr><th>Tanggal</th><th>Jenis</th><th>Keterangan</th><th className="r">Jumlah</th></tr></thead>
            <tbody>
              {r.transaksi.map((t) => (
                <tr key={t.id}>
                  <td>{t.tanggal}</td>
                  <td>{t.label}</td>
                  <td>{t.keterangan}</td>
                  <td className={"r " + t.jenis}>{rp(t.efekSaldo)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function FormLogin({ onMasuk }: { onMasuk: (p: Pengguna) => void }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [galat, setGalat] = useState("");
  const [proses, setProses] = useState(false);

  async function masuk(e: React.FormEvent) {
    e.preventDefault();
    setProses(true);
    setGalat("");
    try {
      const res = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const d = await res.json();
      if (!res.ok) setGalat(d.pesan ?? "Gagal masuk");
      else onMasuk(Pengguna.dariData(d));
    } catch {
      setGalat("Tidak bisa terhubung ke server");
    }
    setProses(false);
  }

  return (
    <main>
      <h1>Kas Tahlilan</h1>
      <p className="sub">Silakan masuk untuk melihat kas.</p>
      <section className="card" style={{ maxWidth: 380 }}>
        <h2>Masuk</h2>
        <form onSubmit={masuk}>
          <div className="grid" style={{ gridTemplateColumns: "1fr" }}>
            <label>Username
              <input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" />
            </label>
            <label>Password
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
            </label>
          </div>
          {galat && <p className="err">{galat}</p>}
          <p><button type="submit" disabled={proses}>{proses ? "Memeriksa..." : "Masuk"}</button></p>
        </form>
      </section>
    </main>
  );
}

export default function Halaman() {
  // undefined = sedang memeriksa sesi, null = belum masuk
  const [pengguna, setPengguna] = useState<Pengguna | null | undefined>(undefined);

  const [data, setData] = useState<TransaksiData[]>([]);
  const [memuat, setMemuat] = useState(false);
  const [galatData, setGalatData] = useState("");
  const [jenis, setJenis] = useState<JenisData>("masuk");
  const [tanggal, setTanggal] = useState("");
  const [keterangan, setKeterangan] = useState("");
  const [jumlah, setJumlah] = useState("");
  const [galat, setGalat] = useState("");
  const [acuanMinggu, setAcuanMinggu] = useState("");
  const [bulan, setBulan] = useState("");

  useEffect(() => {
    fetch("/api/sesi")
      .then((r) => r.json())
      .then((d) => setPengguna(d.pengguna ? Pengguna.dariData(d.pengguna) : null))
      .catch(() => setPengguna(null));
  }, []);

  useEffect(() => {
    const hariIni = new Date().toISOString().slice(0, 10);
    setTanggal(hariIni);
    setAcuanMinggu(hariIni);
    setBulan(hariIni.slice(0, 7));
  }, []);

  // ambil data dari server (Supabase) setelah login
  useEffect(() => {
    if (!pengguna) { setData([]); return; }
    let batal = false;
    setMemuat(true);
    setGalatData("");
    fetch("/api/transaksi")
      .then(async (r) => {
        if (r.status === 401) { setPengguna(null); return; }
        const d = await r.json();
        if (!r.ok) throw new Error(d.pesan ?? "Gagal memuat data");
        if (!batal) setData(d);
      })
      .catch((e) => { if (!batal) setGalatData(e instanceof Error ? e.message : "Gagal memuat data"); })
      .finally(() => { if (!batal) setMemuat(false); });
    return () => { batal = true; };
  }, [pengguna]);

  const buku = useMemo(() => BukuKas.dariData(data), [data]);
  const mingguan = acuanMinggu ? buku.hitung(new KasMingguan(acuanMinggu)) : null;
  const bulanan = bulan ? buku.hitung(new KasBulanan(bulan)) : null;

  async function simpan(e: React.FormEvent) {
    e.preventDefault();
    if (!pengguna?.bolehMengubah()) return;
    setGalat("");
    try {
      const res = await fetch("/api/transaksi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jenis, tanggal, keterangan, jumlah: Number(jumlah) }),
      });
      const d = await res.json();
      if (!res.ok) { setGalat(d.pesan ?? "Gagal menyimpan"); return; }
      setData((lama) => [...lama, d]);
      setKeterangan("");
      setJumlah("");
    } catch {
      setGalat("Tidak bisa terhubung ke server");
    }
  }

  async function keluar() {
    await fetch("/api/logout", { method: "POST" });
    setPengguna(null);
  }

  async function hapus(id: string) {
    if (!pengguna?.bolehMengubah()) return;
    try {
      const res = await fetch("/api/transaksi/" + id, { method: "DELETE" });
      if (!res.ok) {
        const d = await res.json();
        setGalatData(d.pesan ?? "Gagal menghapus");
        return;
      }
      setData((lama) => lama.filter((x) => x.id !== id));
    } catch {
      setGalatData("Tidak bisa terhubung ke server");
    }
  }

  const semua = [...buku.daftar].sort((a, b) => b.tanggal.localeCompare(a.tanggal));

  if (pengguna === undefined) return <main><p>Memuat...</p></main>;
  if (pengguna === null) return <FormLogin onMasuk={setPengguna} />;

  const boleh = pengguna.bolehMengubah();

  return (
    <main>
      <div className="atas">
        <div>
          <h1>Kas Tahlilan</h1>
          <p className="sub">Saldo total: <strong>{rp(buku.saldoTotal())}</strong></p>
        </div>
        <div className="akun">
          <small>{pengguna.username} - {pengguna.label}</small>
          <button className="hapus" onClick={keluar}>Keluar</button>
        </div>
      </div>

      {memuat && <p className="info">Memuat data...</p>}
      {galatData && <p className="err">{galatData}</p>}

      {boleh ? (
      <section className="card">
        <h2>Catat transaksi</h2>
        <form onSubmit={simpan}>
          <div className="grid">
            <label>Jenis
              <select value={jenis} onChange={(e) => setJenis(e.target.value as JenisData)}>
                <option value="masuk">Uang masuk</option>
                <option value="keluar">Uang keluar</option>
              </select>
            </label>
            <label>Tanggal
              <input type="date" value={tanggal} onChange={(e) => setTanggal(e.target.value)} />
            </label>
            <label>{jenis === "masuk" ? "Sumber" : "Keperluan"}
              <input value={keterangan} onChange={(e) => setKeterangan(e.target.value)}
                placeholder={jenis === "masuk" ? "Iuran warga" : "Konsumsi"} />
            </label>
            <label>Jumlah (Rp)
              <input type="number" min="1" value={jumlah} onChange={(e) => setJumlah(e.target.value)} />
            </label>
          </div>
          {galat && <p className="err">{galat}</p>}
          <p><button type="submit">Simpan</button></p>
        </form>
      </section>
      ) : (
        <p className="info">Anda masuk sebagai warga: data hanya bisa dilihat, tidak bisa diubah.</p>
      )}

      <section className="card">
        <h2>Pilih periode</h2>
        <div className="grid">
          <label>Minggu yang memuat tanggal
            <input type="date" value={acuanMinggu} onChange={(e) => setAcuanMinggu(e.target.value)} />
          </label>
          <label>Bulan
            <input type="month" value={bulan} onChange={(e) => setBulan(e.target.value)} />
          </label>
        </div>
      </section>

      {mingguan && <KartuKas r={mingguan} />}
      {bulanan && <KartuKas r={bulanan} />}

      <section className="card">
        <h2>Semua transaksi</h2>
        {semua.length === 0 ? <p>Belum ada data.</p> : (
          <div className="scroll">
            <table>
              <thead><tr><th>Tanggal</th><th>Jenis</th><th>Keterangan</th><th className="r">Jumlah</th>{boleh && <th></th>}</tr></thead>
              <tbody>
                {semua.map((t) => (
                  <tr key={t.id}>
                    <td>{t.tanggal}</td>
                    <td>{t.label}</td>
                    <td>{t.keterangan}</td>
                    <td className={"r " + t.jenis}>{rp(t.efekSaldo)}</td>
                    {boleh && <td><button className="hapus" onClick={() => hapus(t.id)}>Hapus</button></td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
