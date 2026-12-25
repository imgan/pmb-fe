import { http } from './http';
import type { ApiResponse } from '@/types/common';

/** Saklar fitur aplikasi (Modul Admin → Pengaturan Fitur). */
export interface PengaturanFitur {
  kode: string;
  nama: string;
  modul: string | null;
  keterangan: string | null;
  aktif: boolean;
  updatedAt: string;
  updater?: { id: number; name: string } | null;
}

export const pengaturanFiturApi = {
  async list(): Promise<PengaturanFitur[]> {
    const { data } = await http.get<ApiResponse<PengaturanFitur[]>>('/pengaturan-fitur');
    return data.data;
  },
  async setAktif(kode: string, aktif: boolean): Promise<{ message: string; data: PengaturanFitur }> {
    const { data } = await http.put<ApiResponse<PengaturanFitur>>(`/pengaturan-fitur/${kode}`, { aktif });
    return { message: data.message, data: data.data };
  },
};
