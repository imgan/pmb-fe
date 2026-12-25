import { dosenHttp } from './dosenHttp';
import type { ApiResponse } from '@/types/common';

/** Panduan dosen aktif (popup saat login). Hanya baca; dikelola admin di Modul Admin → Panduan Dosen. */
export interface PanduanDosenItem {
  id: number;
  kode: string;
  judul: string;
  ikon: string | null;
  konten: string;
  urutan: number;
}

export const dosenPanduanApi = {
  async list(): Promise<PanduanDosenItem[]> {
    const { data } = await dosenHttp.get<ApiResponse<PanduanDosenItem[]>>('/dosen-portal/panduan');
    return data.data;
  },
};
