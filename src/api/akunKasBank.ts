import { http } from './http';
import type { ApiResponse } from '@/types/common';

/** Akun COA kas/bank Finance (akun rincian aktif) untuk pilihan "Masuk ke Akun" di form pembayaran. */
export interface AkunKasBank {
  id: number;
  kode: string;
  nama: string;
  namaBank: string | null;
  noRekening: string | null;
}

let cache: Promise<AkunKasBank[]> | null = null;

export const akunKasBankApi = {
  /** Disimpan sekali per sesi halaman; reset=true untuk muat ulang. */
  list(reset = false): Promise<AkunKasBank[]> {
    if (reset || !cache) {
      cache = http.get<ApiResponse<AkunKasBank[]>>('/keuangan/akun-kas-bank').then((r) => r.data.data);
      cache.catch(() => (cache = null));
    }
    return cache;
  },
};
