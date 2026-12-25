import { http } from './http';
import { mahasiswaHttp } from './mahasiswaHttp';
import type { ApiResponse, ListQuery, ListResult, PagingMeta } from '@/types/common';

/** Sistem Medali & Badge Mahasiswa: Modul Admin → Medali Mahasiswa, dan tampilan medali di e-learning mahasiswa. */
export type KodeTingkat = 'PERUNGGU' | 'PERAK' | 'EMAS' | 'BERLIAN';
export type KategoriMedali = 'IPK' | 'KONSISTENSI' | 'TUGAS' | 'KEHADIRAN' | 'KELULUSAN';
export const TINGKAT_LIST: KodeTingkat[] = ['PERUNGGU', 'PERAK', 'EMAS', 'BERLIAN'];
export const KATEGORI_LABEL: Record<KategoriMedali, string> = {
  IPK: 'IPK & Nilai',
  KONSISTENSI: 'Konsistensi',
  TUGAS: 'Tugas',
  KEHADIRAN: 'Kehadiran',
  KELULUSAN: 'Kelulusan',
};

export interface TingkatMedali {
  kode: KodeTingkat;
  nama: string;
  urutan: number;
  warna: string;
  poin: number;
}

export interface Medali {
  id: number;
  kode: string;
  nama: string;
  kategori: KategoriMedali;
  rumus: string;
  deskripsi: string | null;
  kriteria: string;
  bertingkat: boolean;
  /** Tingkat tetap untuk medali tidak bertingkat. */
  tingkat: KodeTingkat | null;
  ambang: Record<KodeTingkat, number> | null;
  parameter: Record<string, string | number>;
  /** Nama Material Symbol, atau 'teks:A' untuk huruf. */
  ikon: string;
  warnaPita: string;
  urutan: number;
  isActive: boolean;
  jumlahMahasiswa?: number;
}

export interface RumusMedali {
  kode: string;
  label: string;
  bertingkat: boolean;
  satuan: string;
  parameter?: string[];
}

export interface SinkronMedali {
  id: number;
  pemicu: 'JADWAL' | 'MANUAL';
  mulai: string;
  selesai: string | null;
  jumlahMahasiswa: number;
  jumlahBaru: number;
  galat: string | null;
  oleh: string | null;
}

export interface RingkasanAdminMedali {
  medali: Medali[];
  tingkat: TingkatMedali[];
  rumus: RumusMedali[];
  kategori: KategoriMedali[];
  sinkron: { berjalan: boolean; riwayat: SinkronMedali[] };
}

export interface PerolehanMedali {
  id: number;
  tingkat: KodeTingkat;
  semester: number;
  nilai: number | null;
  tanggal: string;
  sumber: 'OTOMATIS' | 'MANUAL';
  keterangan: string | null;
  dicabutAt: string | null;
  alasanCabut: string | null;
  mahasiswaId: number;
  nim: string;
  nama: string;
  medaliId: number;
  kode: string;
  medali: string;
  ikon: string;
  warnaPita: string;
  diberiOleh: string | null;
  dicabutOleh: string | null;
}

export interface LogMedali {
  id: number;
  tingkat: KodeTingkat;
  semester: number;
  aksi: 'BERI' | 'CABUT';
  sumber: 'OTOMATIS' | 'MANUAL';
  alasan: string | null;
  waktu: string;
  nim: string;
  nama: string;
  kode: string;
  medali: string;
  oleh: string | null;
}

export type MedaliPayload = Partial<Omit<Medali, 'id' | 'urutan' | 'jumlahMahasiswa'>>;

const daftar = async <T>(url: string, query: ListQuery): Promise<ListResult<T>> => {
  const { data } = await http.get<ApiResponse<T[]> & { meta: PagingMeta }>(url, { params: query });
  return { data: data.data, meta: data.meta };
};

export const medaliAdminApi = {
  async ringkasan(): Promise<RingkasanAdminMedali> {
    const { data } = await http.get<ApiResponse<RingkasanAdminMedali>>('/medali');
    return data.data;
  },
  async simpan(id: number | null, body: MedaliPayload): Promise<string> {
    const { data } = id ? await http.put<ApiResponse<unknown>>(`/medali/${id}`, body) : await http.post<ApiResponse<unknown>>('/medali', body);
    return data.message;
  },
  async setAktif(id: number, aktif: boolean): Promise<string> {
    const { data } = await http.put<ApiResponse<unknown>>(`/medali/${id}/aktif`, { aktif });
    return data.message;
  },
  async simpanTingkat(tingkat: Pick<TingkatMedali, 'kode' | 'poin'>[]): Promise<TingkatMedali[]> {
    const { data } = await http.put<ApiResponse<TingkatMedali[]>>('/medali/tingkat', { tingkat });
    return data.data;
  },
  async sinkron(): Promise<string> {
    const { data } = await http.post<ApiResponse<unknown>>('/medali/sinkron', {}, { timeout: 300_000 });
    return data.message;
  },
  perolehan: (query: ListQuery) => daftar<PerolehanMedali>('/medali/perolehan', query),
  async beri(body: { mahasiswaId: number; medaliId: number; tingkat?: KodeTingkat | null; semester?: number | null; alasan: string }): Promise<string> {
    const { data } = await http.post<ApiResponse<unknown>>('/medali/perolehan', body);
    return data.message;
  },
  async cabut(id: number, alasan: string): Promise<string> {
    const { data } = await http.post<ApiResponse<unknown>>(`/medali/perolehan/${id}/cabut`, { alasan });
    return data.message;
  },
  log: (query: ListQuery) => daftar<LogMedali>('/medali/log', query),
  async cariMahasiswa(search: string): Promise<{ id: number; nim: string; nama: string }[]> {
    const { data } = await http.get<ApiResponse<{ id: number; nim: string; nama: string }[]>>('/medali/mahasiswa', { params: { search } });
    return data.data;
  },
};

export interface MedaliSaya {
  id: number;
  kode: string;
  nama: string;
  kategori: KategoriMedali;
  kriteria: string;
  deskripsi: string | null;
  bertingkat: boolean;
  ambang: Record<KodeTingkat, number> | null;
  tingkatTetap: KodeTingkat | null;
  ikon: string;
  warnaPita: string;
  satuan: string;
  perSemester: boolean;
  dimiliki: boolean;
  /** Tingkat tertinggi yang dimiliki. */
  tingkat: KodeTingkat | null;
  tanggal: string | null;
  jumlah: number;
  riwayat: { tingkat: KodeTingkat; semester: number; nilai: number | null; tanggal: string; sumber: string; keterangan: string | null }[];
  progres: { nilai: number; berikut: KodeTingkat | null; target: number | null };
}

export const medaliMahasiswaApi = {
  async saya(): Promise<{ medali: MedaliSaya[]; tingkat: TingkatMedali[]; poin: number }> {
    const { data } = await mahasiswaHttp.get<ApiResponse<{ medali: MedaliSaya[]; tingkat: TingkatMedali[]; poin: number }>>('/mahasiswa-portal/medali');
    return data.data;
  },
};

/** Badge ringkas medali seorang mahasiswa (tingkat tertinggi per medali), mis. di komentar e-learning. */
export interface BadgeMedali {
  nama: string;
  tingkat: KodeTingkat;
  namaTingkat: string;
  ikon: string;
  warnaPita: string;
}
