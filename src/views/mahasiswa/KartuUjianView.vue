<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import AppButton from '@/components/ui/AppButton.vue';
import { mahasiswaKartuUjianApi, type JenisKartuUjian, type KartuUjianData } from '@/api/mahasiswaPortal';
import { extractErrorMessage } from '@/api/http';
import { openBlob, isLayarKecil } from '@/utils/download';
import { toastError } from '@/utils/swal';

/**
 * Portal Mahasiswa → Cetak → Kartu UTS / Kartu UAS. Pratinjau isi kartu + tombol cetak PDF (A4 landscape).
 * Cetak dikunci bila belum memenuhi batas pembayaran akademik prodi (UTS = min. bayar UTS, UAS = min. bayar UAS, default 100%)
 * atau KRS semester ini belum disetujui.
 */
const props = defineProps<{ jenis: JenisKartuUjian }>();

const kartu = ref<KartuUjianData | null>(null);
const loading = ref(true);
const error = ref<string | null>(null);
const printing = ref(false);
const label = computed(() => (props.jenis === 'uts' ? 'UTS' : 'UAS'));
const judulHalaman = computed(() => `Kartu Ujian ${props.jenis === 'uts' ? 'Tengah' : 'Akhir'} Semester (${label.value})`);

const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const hariTanggal = (iso: string | null) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso ?? '');
  if (!m) return null;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return `${HARI[d.getUTCDay()]}, ${Number(m[3])} ${BULAN[Number(m[2]) - 1]} ${m[1]}`;
};
const belumDijadwalkan = computed(() => (kartu.value?.matakuliah ?? []).filter((m) => !m.tanggal).length);

const load = async () => {
  loading.value = true;
  error.value = null;
  kartu.value = null;
  try {
    kartu.value = await mahasiswaKartuUjianApi.get(props.jenis);
  } catch (err) {
    error.value = extractErrorMessage(err, `Gagal memuat kartu ${label.value}`);
  } finally {
    loading.value = false;
  }
};
watch(() => props.jenis, load, { immediate: true });

const cetak = async () => {
  printing.value = true;
  try {
    const nim = kartu.value?.mahasiswa.nim ?? '';
    const nama = (kartu.value?.mahasiswa.namaLengkap ?? '').replace(/[\\/:*?"<>|]/g, '');
    const namaFile = `Kartu-${label.value}-${nama}-${nim}.pdf`.replace(/\s+/g, '-').replace(/-+/g, '-');
    // Di HP PDF langsung terunduh; di desktop dibuka di tab baru untuk pratinjau.
    openBlob(await mahasiswaKartuUjianApi.cetakPdf(props.jenis), namaFile);
  } catch (err) {
    toastError(extractErrorMessage(err, `Gagal menyiapkan kartu ${label.value}`));
  } finally {
    printing.value = false;
  }
};
</script>

<template>
  <div>
    <header class="mb-6 flex items-start justify-between gap-4 flex-wrap">
      <div>
        <h1 class="font-semibold text-headline-lg-mobile md:text-headline-lg text-primary">{{ judulHalaman }}</h1>
        <p class="text-body-md text-on-surface-variant mt-1">
          Kartu ujian kertas A4. Bawa dan tunjukkan kepada pengawas setiap mengikuti ujian.
        </p>
      </div>
      <AppButton v-if="kartu" :icon="isLayarKecil() ? 'download' : 'print'" :disabled="printing || !kartu.bolehCetak" @click="cetak">
        {{ printing ? 'Menyiapkan...' : isLayarKecil() ? `Unduh Kartu ${label}` : `Cetak Kartu ${label}` }}
      </AppButton>
    </header>

    <div v-if="error" class="mb-4 px-3 py-2 rounded-md bg-error-container text-on-error-container text-body-sm">{{ error }}</div>
    <div v-if="loading" class="text-body-sm text-on-surface-variant">Memuat data...</div>

    <template v-else-if="kartu">
      <div
        v-if="!kartu.bolehCetak"
        class="mb-4 px-4 py-3 rounded-lg bg-error-container text-on-error-container text-body-sm flex items-start gap-2"
      >
        <span class="material-symbols-outlined shrink-0" style="font-size: 20px">lock</span>
        <div>
          <p class="font-semibold mb-0.5">Kartu {{ label }} belum bisa dicetak</p>
          <p>{{ kartu.pesanCekal }}</p>
        </div>
      </div>
      <div
        v-else-if="kartu.syaratPembayaran.aktif"
        class="mb-4 px-4 py-2 rounded-lg bg-[#059669]/10 text-[#05603a] text-body-sm flex items-center gap-2"
      >
        <span class="material-symbols-outlined" style="font-size: 18px">verified</span>
        Syarat pembayaran {{ label }} (minimal {{ kartu.syaratPembayaran.minBayar }}% tagihan semester ini) sudah terpenuhi.
      </div>
      <div
        v-if="belumDijadwalkan"
        class="mb-4 px-4 py-2 rounded-lg bg-warning-container text-on-warning-container text-body-sm flex items-start gap-2"
      >
        <span class="material-symbols-outlined shrink-0" style="font-size: 18px">info</span>
        <span>{{ belumDijadwalkan }} mata kuliah belum dijadwalkan tanggal ujiannya oleh prodi. Cetak ulang kartu setelah jadwal lengkap.</span>
      </div>

      <section class="rounded-xl border border-outline-variant bg-surface-container-lowest p-4 sm:p-5">
        <div class="flex gap-4 flex-col sm:flex-row">
          <dl class="flex-1 grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-1 text-body-sm">
            <div class="flex gap-2"><dt class="w-32 shrink-0 text-on-surface-variant">Program Studi</dt><dd>: {{ kartu.mahasiswa.programStudi ?? '-' }}</dd></div>
            <div class="flex gap-2"><dt class="w-32 shrink-0 text-on-surface-variant">Tahun Akademik</dt><dd>: {{ kartu.tahunAkademik }} {{ kartu.jenisSemester }}</dd></div>
            <div class="flex gap-2"><dt class="w-32 shrink-0 text-on-surface-variant">Nama Lengkap</dt><dd class="font-semibold">: {{ kartu.mahasiswa.namaLengkap }}</dd></div>
            <div class="flex gap-2"><dt class="w-32 shrink-0 text-on-surface-variant">Semester</dt><dd>: {{ kartu.semesterLabel }}</dd></div>
            <div class="flex gap-2"><dt class="w-32 shrink-0 text-on-surface-variant">NIM</dt><dd>: {{ kartu.mahasiswa.nim }}</dd></div>
            <div class="flex gap-2"><dt class="w-32 shrink-0 text-on-surface-variant">Ruangan / Meja</dt><dd class="text-on-surface-variant">: diisi panitia ujian</dd></div>
            <div class="flex gap-2"><dt class="w-32 shrink-0 text-on-surface-variant">Kelas</dt><dd>: {{ kartu.mahasiswa.kelas ?? '-' }}</dd></div>
          </dl>
          <div class="w-24 aspect-[3/4] shrink-0 border border-outline-variant bg-surface-container overflow-hidden flex items-center justify-center self-start">
            <img v-if="kartu.mahasiswa.photo" :src="kartu.mahasiswa.photo" alt="Foto mahasiswa" class="w-full h-full object-cover" />
            <span v-else class="text-[10px] text-on-surface-variant text-center">FOTO<br />3 x 4</span>
          </div>
        </div>
        <p v-if="!kartu.mahasiswa.photo" class="mt-2 text-label-sm text-on-surface-variant">Foto belum ada — atur lewat menu profil di pojok kanan atas.</p>

        <div class="mt-4 overflow-x-auto">
          <table class="w-full text-body-sm border-collapse min-w-[720px]">
            <thead>
              <tr class="bg-surface-container text-left">
                <th class="px-3 py-2 border border-outline-variant w-10 text-center">No</th>
                <th class="px-3 py-2 border border-outline-variant">Hari, Tanggal</th>
                <th class="px-3 py-2 border border-outline-variant">Kode</th>
                <th class="px-3 py-2 border border-outline-variant">Mata Kuliah</th>
                <th class="px-3 py-2 border border-outline-variant text-center">SKS (T/P)</th>
                <th class="px-3 py-2 border border-outline-variant">Ruangan</th>
                <th class="px-3 py-2 border border-outline-variant">Dosen Pengampu</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="!kartu.matakuliah.length">
                <td colspan="7" class="px-3 py-6 border border-outline-variant text-center text-on-surface-variant">
                  Belum ada mata kuliah di KRS yang disetujui pada semester ini.
                </td>
              </tr>
              <tr v-for="(m, i) in kartu.matakuliah" :key="m.jadwalKuliahId">
                <td class="px-3 py-2 border border-outline-variant text-center">{{ i + 1 }}</td>
                <td class="px-3 py-2 border border-outline-variant whitespace-nowrap">
                  <span v-if="hariTanggal(m.tanggal)">{{ hariTanggal(m.tanggal) }}</span>
                  <span v-else class="italic text-on-surface-variant">Belum dijadwalkan</span>
                </td>
                <td class="px-3 py-2 border border-outline-variant">{{ m.kode }}</td>
                <td class="px-3 py-2 border border-outline-variant">{{ m.nama }}</td>
                <td class="px-3 py-2 border border-outline-variant text-center">{{ m.sksTeori }} / {{ m.sksPraktik }}</td>
                <td class="px-3 py-2 border border-outline-variant">{{ m.ruangan ?? '-' }}</td>
                <td class="px-3 py-2 border border-outline-variant">{{ m.dosen ?? '-' }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </template>
  </div>
</template>
