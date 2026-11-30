/**
 * MODEL OOP APLIKASI KAS TAHLILAN
 *
 * ABSTRAKSI    : Transaksi & Kas adalah abstract class (kerangka umum, tidak bisa di-new).
 * PEWARISAN    : Pemasukan & Pengeluaran extends Transaksi;
 *                KasMingguan & KasBulanan extends Kas.
 * POLIMORFISME : jenis, label, efekSaldo (Transaksi) dan termasuk(), judul (Kas)
 *                di-override tiap subclass. BukuKas memperlakukan semuanya
 *                sebagai Transaksi / Kas tanpa peduli jenis aslinya.
 * ENKAPSULASI  : semua field private, diakses lewat getter; validasi di constructor.
 */

export type JenisData = "masuk" | "keluar";

export interface TransaksiData {
  id: string;
  jenis: JenisData;
  tanggal: string; // yyyy-mm-dd
  keterangan: string;
  jumlah: number;
}

export interface Ringkasan {
  judul: string;
  transaksi: Transaksi[];
  totalMasuk: number;
  totalKeluar: number;
  saldo: number;
}

// ---------- util tanggal ----------
const HARI = 86_400_000;
const keMs = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
};
const keTanggal = (ms: number) => new Date(ms).toISOString().slice(0, 10);

// ================= ABSTRAKSI + ENKAPSULASI =================
export abstract class Transaksi {
  private readonly _id: string;
  private readonly _tanggal: string;
  private readonly _keterangan: string;
  private readonly _jumlah: number;

  protected constructor(id: string, tanggal: string, keterangan: string, jumlah: number) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal) || keTanggal(keMs(tanggal)) !== tanggal)
      throw new Error("Tanggal tidak valid");
    if (!keterangan || !keterangan.trim()) throw new Error("Keterangan wajib diisi");
    if (!Number.isFinite(jumlah) || jumlah <= 0) throw new Error("Jumlah harus lebih dari 0");
    this._id = id;
    this._tanggal = tanggal;
    this._keterangan = keterangan.trim();
    this._jumlah = Math.round(jumlah);
  }

  get id() { return this._id; }
  get tanggal() { return this._tanggal; }
  get keterangan() { return this._keterangan; }
  get jumlah() { return this._jumlah; }

  // method abstrak: wajib diisi subclass
  abstract get jenis(): JenisData;
  abstract get label(): string;
  abstract get efekSaldo(): number;

  toData(): TransaksiData {
    return {
      id: this._id,
      jenis: this.jenis,
      tanggal: this._tanggal,
      keterangan: this._keterangan,
      jumlah: this._jumlah,
    };
  }
}

// ================= PEWARISAN + POLIMORFISME =================
export class Pemasukan extends Transaksi {
  // keterangan = sumber uang, mis. "Iuran warga RT 02", "Infaq"
  constructor(id: string, tanggal: string, sumber: string, jumlah: number) {
    super(id, tanggal, sumber, jumlah);
  }
  get jenis(): JenisData { return "masuk"; }
  get label() { return "Pemasukan"; }
  get efekSaldo() { return this.jumlah; }
}

export class Pengeluaran extends Transaksi {
  // keterangan = keperluan, mis. "Konsumsi", "Sewa terop"
  constructor(id: string, tanggal: string, keperluan: string, jumlah: number) {
    super(id, tanggal, keperluan, jumlah);
  }
  get jenis(): JenisData { return "keluar"; }
  get label() { return "Pengeluaran"; }
  get efekSaldo() { return -this.jumlah; }
}

// ================= ABSTRAKSI: KAS =================
export abstract class Kas {
  abstract get judul(): string;
  abstract termasuk(tanggal: string): boolean;

  // template method: sama untuk semua jenis kas, periodenya ditentukan subclass
  ringkas(semua: Transaksi[]): Ringkasan {
    const terpilih = semua
      .filter((t) => this.termasuk(t.tanggal))
      .sort((a, b) => a.tanggal.localeCompare(b.tanggal));
    let masuk = 0;
    let keluar = 0;
    for (const t of terpilih) {
      if (t.efekSaldo > 0) masuk += t.efekSaldo;
      else keluar += -t.efekSaldo;
    }
    return { judul: this.judul, transaksi: terpilih, totalMasuk: masuk, totalKeluar: keluar, saldo: masuk - keluar };
  }
}

export class KasBulanan extends Kas {
  private readonly _bulan: string; // yyyy-mm
  constructor(bulan: string) { super(); this._bulan = bulan; }
  get judul() { return `Kas Bulanan Tahlil (${this._bulan})`; }
  termasuk(tanggal: string) { return tanggal.startsWith(this._bulan); }
}

export class KasMingguan extends Kas {
  private readonly _awal: number;
  private readonly _akhir: number;
  constructor(acuan: string) {
    super();
    const ms = keMs(acuan);
    const selisihKeSenin = (new Date(ms).getUTCDay() + 6) % 7;
    this._awal = ms - selisihKeSenin * HARI;
    this._akhir = this._awal + 6 * HARI;
  }
  get judul() { return `Kas Mingguan Tahlil (${keTanggal(this._awal)} s/d ${keTanggal(this._akhir)})`; }
  termasuk(tanggal: string) {
    const t = keMs(tanggal);
    return t >= this._awal && t <= this._akhir;
  }
}

// ================= PENGELOLA =================
export class BukuKas {
  private readonly _daftar: Transaksi[];

  private constructor(daftar: Transaksi[]) { this._daftar = daftar; }

  // factory: ubah data mentah jadi objek Pemasukan / Pengeluaran (polimorfisme)
  static dariData(data: TransaksiData[]): BukuKas {
    const objek = data.map((d) =>
      d.jenis === "masuk"
        ? new Pemasukan(d.id, d.tanggal, d.keterangan, d.jumlah)
        : new Pengeluaran(d.id, d.tanggal, d.keterangan, d.jumlah)
    );
    return new BukuKas(objek);
  }

  static buat(jenis: JenisData, id: string, tanggal: string, keterangan: string, jumlah: number): Transaksi {
    return jenis === "masuk"
      ? new Pemasukan(id, tanggal, keterangan, jumlah)
      : new Pengeluaran(id, tanggal, keterangan, jumlah);
  }

  get daftar(): readonly Transaksi[] { return this._daftar; }

  saldoTotal(): number {
    return this._daftar.reduce((s, t) => s + t.efekSaldo, 0);
  }

  hitung(kas: Kas): Ringkasan { return kas.ringkas([...this._daftar]); }

  toData(): TransaksiData[] { return this._daftar.map((t) => t.toData()); }
}
