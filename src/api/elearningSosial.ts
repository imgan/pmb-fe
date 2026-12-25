import { dosenHttp } from './dosenHttp';
import { mahasiswaHttp } from './mahasiswaHttp';
import type { ApiResponse } from '@/types/common';
import type { BadgeMedali } from './medali';
import type { BerkasMateri } from './elearning';

// ---------------------------------------------------------------- Jelajah

/** Konten jelajah: materi / video dari kelas lain yang terbit untuk peserta kelas atau seluruh kampus. */
export interface KontenJelajah {
  id: number;
  jenis: 'MATERI' | 'VIDEO';
  judul: string;
  deskripsi: string | null;
  url: string | null;
  kategori: string | null;
  tagline: string[];
  lampiranNama: string | null;
  pertemuanKe: number | null;
  createdAt: string;
  videoUrls: string[];
  /** Thumbnail gambar pertama materi (sampul). */
  sampul: string | null;
  kelas: { id: number; kelas: string; kodeMataKuliah: string; namaMataKuliah: string; ikon: string | null; tahunAjaran: string | null };
  dosen: string | null;
  dilihat: number;
  suka: number;
  // Detail
  isi?: string | null;
  lampiran?: string | null;
  gambar?: BerkasMateri[];
  dokumen?: BerkasMateri[];
}

export interface JelajahQuery {
  cari?: string;
  jenis?: '' | 'MATERI' | 'VIDEO';
  urut?: 'terbaru' | 'populer';
  /** lain = kelas lain (default), semua = termasuk kelas sendiri. */
  asal?: 'lain' | 'semua';
  page?: number;
  limit?: number;
}

export interface JelajahHasil {
  data: KontenJelajah[];
  total: number;
  page: number;
  limit: number;
}

export interface JelajahApi {
  list(query: JelajahQuery): Promise<JelajahHasil>;
  detail(id: number): Promise<KontenJelajah>;
  berkas(id: number, berkasId: number): Promise<{ nama: string; tipe: string | null; data: string }>;
}

const jelajahApi = (http: typeof dosenHttp, dasar: string): JelajahApi => ({
  async list(query) {
    const { data } = await http.get<ApiResponse<JelajahHasil>>(dasar, { params: query });
    return data.data;
  },
  async detail(id) {
    const { data } = await http.get<ApiResponse<KontenJelajah>>(`${dasar}/${id}`);
    return data.data;
  },
  async berkas(id, berkasId) {
    const { data } = await http.get<ApiResponse<{ nama: string; tipe: string | null; data: string }>>(`${dasar}/${id}/berkas/${berkasId}`);
    return data.data;
  },
});

export const dosenJelajahApi = jelajahApi(dosenHttp, '/dosen-portal/jelajah');
export const mahasiswaJelajahApi = jelajahApi(mahasiswaHttp, '/mahasiswa-portal/jelajah');

// ---------------------------------------------------------------- Obrolan (mahasiswa & dosen)

/** M = mahasiswa, D = dosen. */
export type TipePihak = 'M' | 'D';

export interface ObrolanRingkas {
  id: number;
  /** KELAS = grup per kelas, PRIBADI = chat dua orang. */
  jenis: 'KELAS' | 'PRIBADI';
  nama: string;
  keterangan: string;
  kodeMataKuliah?: string;
  ikon?: string | null;
  /** tipe 'A' = admin LMS yang memulai chat pribadi. */
  lawan?: { tipe: TipePihak | 'A'; id: number };
  terakhir: { isi: string; waktu: string; pengirim: string; dariDosen: boolean } | null;
  belumDibaca: number;
}

export interface LampiranPesan {
  nama: string;
  tipe: string | null;
  ukuran: number;
}

export interface PesanObrolan {
  id: number;
  isi: string;
  waktu: string;
  saya: boolean;
  /** tipe 'A' = admin LMS yang ikut obrolan; label = badgenya (mis. Superadmin / Developer); nomor null untuk admin. */
  pengirim: { tipe: TipePihak | 'A'; id: number; nomor: string | null; nama: string; label?: string | null };
  lampiran: LampiranPesan | null;
  /** true = pesan sudah ditarik pengirimnya (isi & lampiran sudah dihapus). */
  ditarik?: boolean;
  /** Kutipan pesan yang dibalas (seperti WhatsApp). */
  balas?: BalasanPesan | null;
}

export interface BalasanPesan {
  id: number;
  nama: string;
  tipe: TipePihak | 'A';
  /** true = yang dikutip pesan saya sendiri ("Anda"). */
  saya: boolean;
  isi: string;
  lampiranNama: string | null;
  ditarik: boolean;
}

export interface KontakObrolan {
  /** 'A' = admin kampus (SUPERADMIN / ADMIN). */
  tipe: TipePihak | 'A';
  id: number;
  /** NIM / NIDN. */
  nomor: string;
  nama: string;
  /** Mata kuliah bersama. */
  keterangan: string;
}

export interface ObrolanApi {
  list(): Promise<{ obrolan: ObrolanRingkas[]; belumDibaca: number }>;
  belumDibaca(): Promise<number>;
  kontak(): Promise<KontakObrolan[]>;
  mulaiPribadi(lawan: { tipe: TipePihak | 'A'; id: number }): Promise<number>;
  /**
   * setelah = pesan lebih baru dari id tsb (polling); sebelum = muat pesan lebih lama;
   * dari = id pesan tertua di layar → 'ditarik' berisi id pesan yang ditarik dalam rentang dari..setelah.
   */
  pesan(
    id: number,
    opsi?: { setelah?: number; sebelum?: number; dari?: number }
  ): Promise<{ pesan: PesanObrolan[]; adaLebihLama: boolean; ditarik?: number[] }>;
  /** Tarik pesan milik sendiri. */
  tarik(id: number, pesanId: number): Promise<void>;
  /** Isi lampiran (data URL). */
  lampiran(id: number, pesanId: number): Promise<{ lampiran: string; nama: string; tipe: string | null }>;
  kirim(id: number, body: { isi?: string | null; lampiran?: string | null; lampiranNama?: string | null; balasId?: number | null }): Promise<number>;
  /** Foto profil (thumbnail data URL) per kunci 'M12' / 'D3'; yang tidak punya foto tidak dicantumkan. */
  foto(kunci: string[]): Promise<Record<string, string>>;
  /** Badge medali mahasiswa per kunci 'M12' (yang tanpa medali tidak dicantumkan). */
  medali(kunci: string[]): Promise<Record<string, BadgeMedali[]>>;
}

const obrolanApiDari = (http: typeof dosenHttp, dasar: string): ObrolanApi => ({
  async list() {
    const { data } = await http.get<ApiResponse<{ obrolan: ObrolanRingkas[]; belumDibaca: number }>>(dasar);
    return data.data;
  },
  async belumDibaca() {
    const { data } = await http.get<ApiResponse<{ belumDibaca: number }>>(`${dasar}/belum-dibaca`);
    return data.data.belumDibaca;
  },
  async kontak() {
    const { data } = await http.get<ApiResponse<KontakObrolan[]>>(`${dasar}/kontak`);
    return data.data;
  },
  async mulaiPribadi(lawan) {
    const { data } = await http.post<ApiResponse<{ id: number }>>(`${dasar}/pribadi`, lawan);
    return data.data.id;
  },
  async pesan(id, opsi = {}) {
    const { data } = await http.get<ApiResponse<{ pesan: PesanObrolan[]; adaLebihLama: boolean; ditarik?: number[] }>>(`${dasar}/${id}/pesan`, { params: opsi });
    return data.data;
  },
  async lampiran(id, pesanId) {
    const { data } = await http.get<ApiResponse<{ lampiran: string; nama: string; tipe: string | null }>>(`${dasar}/${id}/pesan/${pesanId}/lampiran`);
    return data.data;
  },
  async tarik(id, pesanId) {
    await http.delete(`${dasar}/${id}/pesan/${pesanId}`);
  },
  async kirim(id, body) {
    const { data } = await http.post<ApiResponse<{ id: number }>>(`${dasar}/${id}/pesan`, body);
    return data.data.id;
  },
  async medali(kunci) {
    const { data } = await http.get<ApiResponse<Record<string, BadgeMedali[]>>>(`${dasar}/medali`, { params: { kunci: kunci.join(',') } });
    return data.data;
  },
  async foto(kunci) {
    const { data } = await http.get<ApiResponse<Record<string, string>>>(`${dasar}/foto`, { params: { kunci: kunci.join(',') } });
    return data.data;
  },
});

export const obrolanApi = {
  mahasiswa: obrolanApiDari(mahasiswaHttp, '/mahasiswa-portal/obrolan'),
  dosen: obrolanApiDari(dosenHttp, '/dosen-portal/obrolan'),
};
