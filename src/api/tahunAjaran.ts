import { http } from './http';
import { createCrudApi } from './crudFactory';
import type { ApiResponse } from '@/types/common';
import type { SemesterGanjilGenap, TahunAjaran } from '@/types/entities';

export interface TahunAjaranPayload {
  nama: string;
  tahunMulai: number;
  tahunSelesai: number;
  jenisSemester: SemesterGanjilGenap;
  isActive?: boolean;
}

export interface MahasiswaLebihMasaStudi {
  id: number;
  nim: string;
  namaLengkap: string;
  semester: number;
  maxSemesterWajar: number;
}

export interface MahasiswaCutiDiproses {
  id: number;
  nim: string;
  namaLengkap: string;
  jumlahSemesterCutiBaru: number;
}

export interface AktivasiTahunAjaranResult {
  tahunAjaran: TahunAjaran;
  totalMahasiswaAktif: number;
  /** true = periode ini pernah diaktifkan sebelumnya, counter cuti tidak ditambah lagi. */
  cutiSudahDiproses: boolean;
  cutiDiproses: MahasiswaCutiDiproses[];
  melebihiMasaStudi: MahasiswaLebihMasaStudi[];
}

const baseApi = createCrudApi<TahunAjaran, TahunAjaranPayload, Partial<TahunAjaranPayload>>('tahun-ajaran');

export const tahunAjaranApi = {
  ...baseApi,

  async activate(id: number | string): Promise<AktivasiTahunAjaranResult> {
    const { data } = await http.post<ApiResponse<AktivasiTahunAjaranResult>>(`/tahun-ajaran/${id}/aktifkan`);
    return data.data;
  },

  /** LULUS = dibuatkan data yudisium; NONAKTIF = status keluar HABIS_MASA_STUDI. */
  async tindakLanjutMasaStudi(payload: { mahasiswaIds: number[]; aksi: AksiMasaStudi }): Promise<TindakLanjutMasaStudiResult> {
    const { data } = await http.post<ApiResponse<TindakLanjutMasaStudiResult>>('/tahun-ajaran/tindak-lanjut-masa-studi', payload);
    return data.data;
  },
};

export type AksiMasaStudi = 'LULUS' | 'NONAKTIF';

export interface TindakLanjutMasaStudiResult {
  aksi: AksiMasaStudi;
  diproses: number[];
  dilewati: number[];
}
