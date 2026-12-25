import { http } from './http';
import type { ApiResponse } from '@/types/common';

/** Statistik unduhan APK aplikasi mobile (Modul Admin → Unduhan Aplikasi). */
export interface ApkUnduhanBerkas {
  berkas: string;
  label: string;
  jumlah: number;
  terakhirAt: string | null;
  ukuran: number | null;
  tersedia: boolean;
}

export interface ApkUnduhanStat {
  total: number;
  berkas: ApkUnduhanBerkas[];
}

export const apkUnduhanApi = {
  async stat(): Promise<ApkUnduhanStat> {
    const { data } = await http.get<ApiResponse<ApkUnduhanStat>>('/apk-unduhan');
    return data.data;
  },
};
