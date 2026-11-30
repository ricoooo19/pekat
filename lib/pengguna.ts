/**
 * MODEL PENGGUNA (OOP)
 *
 * ABSTRAKSI    : Pengguna adalah abstract class.
 * PEWARISAN    : Bendahara & Warga extends Pengguna.
 * POLIMORFISME : bolehMengubah() dan label di-override; halaman cukup memanggil
 *                pengguna.bolehMengubah() tanpa peduli jenis aslinya.
 * ENKAPSULASI  : username & nama bersifat private, diakses lewat getter.
 */

export type Peran = "bendahara" | "warga";

export interface DataPengguna {
  username: string;
  peran: Peran;
}

export abstract class Pengguna {
  private readonly _username: string;

  protected constructor(username: string) {
    if (!username || !username.trim()) throw new Error("Username wajib diisi");
    this._username = username.trim();
  }

  get username() { return this._username; }

  abstract get peran(): Peran;
  abstract get label(): string;
  abstract bolehMengubah(): boolean;

  toData(): DataPengguna { return { username: this._username, peran: this.peran }; }

  // factory: ubah data mentah dari server menjadi objek yang sesuai
  static dariData(d: DataPengguna): Pengguna {
    return d.peran === "bendahara" ? new Bendahara(d.username) : new Warga(d.username);
  }
}

// Use case 1: bisa melihat dan menginput / menghapus data
export class Bendahara extends Pengguna {
  constructor(username: string) { super(username); }
  get peran(): Peran { return "bendahara"; }
  get label() { return "Bendahara (bisa input data)"; }
  bolehMengubah() { return true; }
}

// Use case 2: hanya bisa melihat data
export class Warga extends Pengguna {
  constructor(username: string) { super(username); }
  get peran(): Peran { return "warga"; }
  get label() { return "Warga (hanya lihat)"; }
  bolehMengubah() { return false; }
}
