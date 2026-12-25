import { http } from './http';
import { createCrudApi } from './crudFactory';
import type { ApiResponse } from '@/types/common';
import type { KehadiranDosen, KehadiranStatusSummaryItem, PresensiMahasiswaRow, SavePresensiMahasiswaItem, StatusKehadiranDosen } from '@/types/entities';

export interface KehadiranDosenPayload {
  jadwalKuliahId: number;
  dosenId: number;
  tanggalRealisasi: string;
  status?: StatusKehadiranDosen;
  pertemuanKe?: number | null;
  uraian?: string | null;
  keterangan?: string | null;
}

const baseApi = createCrudApi<KehadiranDosen, KehadiranDosenPayload, Partial<KehadiranDosenPayload>>(
  'kehadiran-dosen'
);

/** Pilihan form kehadiran dosen (boleh diakses peran BAAK tanpa menu Master Dosen). */
export interface PilihanKehadiranDosen {
  jadwal: { id: number; kelas: string; kodeMataKuliah: string; namaMataKuliah: string; dosenIds: number[] }[];
  dosen: { id: number; namaLengkap: string; gelar: string | null }[];
}

export interface PertemuanJadwal {
  id: number;
  pertemuanKe: number | null;
  tanggalRealisasi: string;
  status: StatusKehadiranDosen;
  dosen: string | null;
}

export const kehadiranDosenApi = {
  ...baseApi,

  /** Pertemuan yang sudah tercatat pada satu jadwal kuliah (saran pertemuan berikutnya & cek duplikat). */
  async pertemuanJadwal(jadwalKuliahId: number): Promise<PertemuanJadwal[]> {
    const { data } = await http.get<ApiResponse<PertemuanJadwal[]>>(`/kehadiran-dosen/pertemuan/${jadwalKuliahId}`);
    return data.data;
  },

  /** BAAK: presensi mahasiswa (roster KRS disetujui) untuk satu data kehadiran dosen. */
  async presensi(id: number): Promise<PresensiMahasiswaRow[]> {
    const { data } = await http.get<ApiResponse<PresensiMahasiswaRow[]>>(`/kehadiran-dosen/${id}/presensi`);
    return data.data;
  },

  /** BAAK: simpan / revisi presensi mahasiswa (tercatat atas nama user BAAK). */
  async simpanPresensi(id: number, items: SavePresensiMahasiswaItem[]): Promise<PresensiMahasiswaRow[]> {
    const { data } = await http.put<ApiResponse<PresensiMahasiswaRow[]>>(`/kehadiran-dosen/${id}/presensi`, { items });
    return data.data;
  },

  async pilihan(): Promise<PilihanKehadiranDosen> {
    const { data } = await http.get<ApiResponse<PilihanKehadiranDosen>>('/kehadiran-dosen/pilihan');
    return data.data;
  },

  async statusSummary(): Promise<KehadiranStatusSummaryItem[]> {
    const { data } = await http.get<ApiResponse<KehadiranStatusSummaryItem[]>>('/kehadiran-dosen/status-summary');
    return data.data;
  },
};
