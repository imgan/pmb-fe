import { http } from './http';
import type { ApiResponse } from '@/types/common';

/** Panduan dosen (popup saat login modul dosen) — Modul Admin → Panduan Dosen. */
export interface PanduanDosen {
  id: number;
  kode: string;
  judul: string;
  ikon: string | null;
  /** Isi panduan: satu langkah per baris. */
  konten: string;
  urutan: number;
  aktif: boolean;
  updatedAt?: string;
}

export interface PanduanDosenPayload {
  kode?: string;
  judul?: string;
  ikon?: string | null;
  konten?: string;
  urutan?: number;
  aktif?: boolean;
}

export const panduanDosenApi = {
  async list(): Promise<PanduanDosen[]> {
    const { data } = await http.get<ApiResponse<PanduanDosen[]>>('/panduan-dosen');
    return data.data;
  },
  async create(payload: PanduanDosenPayload): Promise<PanduanDosen> {
    const { data } = await http.post<ApiResponse<PanduanDosen>>('/panduan-dosen', payload);
    return data.data;
  },
  async update(id: number, payload: PanduanDosenPayload): Promise<PanduanDosen> {
    const { data } = await http.put<ApiResponse<PanduanDosen>>(`/panduan-dosen/${id}`, payload);
    return data.data;
  },
  async remove(id: number): Promise<void> {
    await http.delete(`/panduan-dosen/${id}`);
  },
};
