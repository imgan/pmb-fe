import { dosenHttp } from './dosenHttp';
import { mahasiswaHttp } from './mahasiswaHttp';
import type { ApiResponse } from '@/types/common';
import { filenameFromDisposition, type NamedBlob } from '@/utils/download';

/** Satu kelas (jadwal kuliah) + kontrak perkuliahannya bila sudah diunggah dosen. */
export interface KontrakKuliahKelas {
  jadwalKuliahId: number;
  kodeMataKuliah: string;
  namaMataKuliah: string;
  sks: number | null;
  semester: number | null;
  kelas: string;
  prodi: string | null;
  tahunAjaran: string | null;
  dosen: string;
  kontrak: { fileName: string; ukuran: number | null; diunggahPada: string } | null;
}

const ambilBlob = async (http: typeof dosenHttp, url: string, fallback: string): Promise<NamedBlob> => {
  const { data, headers } = await http.get(url, { responseType: 'blob' });
  return { blob: data, filename: filenameFromDisposition(headers['content-disposition'], fallback) };
};

/** Portal dosen: kelola kontrak satu kelas yang diampu (tab Kontrak Kuliah di Detail Kelas). */
export const dosenKontrakKuliahApi = {
  /** Template Word (.docx) berisi identitas kelas untuk dilengkapi dosen. */
  template: (jadwalKuliahId: number) => ambilBlob(dosenHttp, `/dosen-portal/kontrak-kuliah/${jadwalKuliahId}/template`, 'Kontrak-Perkuliahan.docx'),
  async upload(jadwalKuliahId: number, fileName: string, file: string): Promise<KontrakKuliahKelas> {
    const { data } = await dosenHttp.put<ApiResponse<KontrakKuliahKelas>>(`/dosen-portal/kontrak-kuliah/${jadwalKuliahId}`, { fileName, file });
    return data.data;
  },
  file: (jadwalKuliahId: number) => ambilBlob(dosenHttp, `/dosen-portal/kontrak-kuliah/${jadwalKuliahId}/file`, 'kontrak-kuliah'),
  async remove(jadwalKuliahId: number): Promise<void> {
    await dosenHttp.delete(`/dosen-portal/kontrak-kuliah/${jadwalKuliahId}`);
  },
};

/** Portal mahasiswa: kelas di KRS + kontraknya. */
export const mahasiswaKontrakKuliahApi = {
  async list(): Promise<KontrakKuliahKelas[]> {
    const { data } = await mahasiswaHttp.get<ApiResponse<KontrakKuliahKelas[]>>('/mahasiswa-portal/kontrak-kuliah');
    return data.data;
  },
  file: (jadwalKuliahId: number) =>
    ambilBlob(mahasiswaHttp as unknown as typeof dosenHttp, `/mahasiswa-portal/kontrak-kuliah/${jadwalKuliahId}/file`, 'kontrak-kuliah'),
};
