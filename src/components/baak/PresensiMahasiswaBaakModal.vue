<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import Modal from '@/components/ui/Modal.vue';
import AppButton from '@/components/ui/AppButton.vue';
import { kehadiranDosenApi } from '@/api/kehadiranDosen';
import { extractErrorMessage } from '@/api/http';
import { formatDate } from '@/utils/format';
import { toastError, toastSuccess } from '@/utils/swal';
import type { KehadiranDosen, PresensiMahasiswaRow, StatusKehadiranMahasiswa } from '@/types/entities';

/**
 * BAAK → Monitoring Kehadiran Dosen → Presensi Mahasiswa: input / revisi presensi mahasiswa satu pertemuan bila dosen
 * lupa mengisi atau ada koreksi. Roster = mahasiswa KRS disetujui di kelas tersebut; perubahan tercatat atas nama user BAAK.
 */
const props = defineProps<{ kehadiran: KehadiranDosen | null; bolehUbah: boolean }>();
const open = defineModel<boolean>({ default: false });

const STATUS: { value: StatusKehadiranMahasiswa; label: string; warna: string }[] = [
  { value: 'HADIR', label: 'Hadir', warna: 'text-[#05603a]' },
  { value: 'IZIN', label: 'Izin', warna: 'text-[#854d0e]' },
  { value: 'SAKIT', label: 'Sakit', warna: 'text-[#075985]' },
  { value: 'ALPA', label: 'Alpa', warna: 'text-error' },
];

const rows = ref<PresensiMahasiswaRow[]>([]);
const loading = ref(false);
const saving = ref(false);
const error = ref<string | null>(null);
const cari = ref('');

const muat = async () => {
  if (!props.kehadiran) return;
  loading.value = true;
  error.value = null;
  rows.value = [];
  try {
    rows.value = await kehadiranDosenApi.presensi(props.kehadiran.id);
  } catch (err) {
    error.value = extractErrorMessage(err, 'Gagal memuat presensi mahasiswa');
  } finally {
    loading.value = false;
  }
};
watch(open, (v) => {
  if (v) {
    cari.value = '';
    muat();
  }
});

const tampil = computed(() => {
  const q = cari.value.trim().toLowerCase();
  return q ? rows.value.filter((r) => r.nim.toLowerCase().includes(q) || r.namaLengkap.toLowerCase().includes(q)) : rows.value;
});
const ringkas = computed(() => {
  const n = (s: StatusKehadiranMahasiswa) => rows.value.filter((r) => r.status === s).length;
  return { HADIR: n('HADIR'), IZIN: n('IZIN'), SAKIT: n('SAKIT'), ALPA: n('ALPA'), kosong: rows.value.filter((r) => !r.status).length };
});

/** Isi semua (atau hanya yang belum diisi) dengan satu status. */
const setSemua = (status: StatusKehadiranMahasiswa, hanyaKosong = false) => {
  rows.value.forEach((r) => {
    if (!hanyaKosong || !r.status) r.status = status;
  });
};

const simpan = async () => {
  if (!props.kehadiran) return;
  if (ringkas.value.kosong) {
    toastError(`Masih ada ${ringkas.value.kosong} mahasiswa yang belum diisi status kehadirannya`);
    return;
  }
  saving.value = true;
  try {
    rows.value = await kehadiranDosenApi.simpanPresensi(
      props.kehadiran.id,
      rows.value.map((r) => ({ mahasiswaId: r.mahasiswaId, status: r.status as StatusKehadiranMahasiswa, keterangan: r.keterangan?.trim() || null }))
    );
    toastSuccess('Presensi mahasiswa berhasil disimpan');
    open.value = false;
  } catch (err) {
    toastError(extractErrorMessage(err, 'Gagal menyimpan presensi mahasiswa'));
  } finally {
    saving.value = false;
  }
};

const subjudul = computed(() => {
  const k = props.kehadiran;
  if (!k) return '';
  return [
    k.jadwalKuliah ? `${k.jadwalKuliah.kelas} · ${k.jadwalKuliah.namaMataKuliah}` : null,
    k.pertemuanKe ? `Pertemuan ${k.pertemuanKe}` : null,
    formatDate(k.tanggalRealisasi),
    k.dosen?.namaLengkap ?? null,
  ]
    .filter(Boolean)
    .join(' · ');
});
</script>

<template>
  <Modal v-model="open" title="Presensi Mahasiswa" :subtitle="subjudul" size="lg">
    <div v-if="error" class="mb-4 px-3 py-2 rounded-md bg-error-container text-on-error-container text-body-sm">{{ error }}</div>
    <div v-if="loading" class="text-center py-8 text-body-sm text-on-surface-variant">Memuat data mahasiswa...</div>
    <p v-else-if="!rows.length && !error" class="text-center py-8 text-body-sm text-on-surface-variant">
      Belum ada mahasiswa dengan KRS disetujui pada kelas ini.
    </p>

    <template v-else-if="rows.length">
      <div class="mb-3 flex flex-wrap items-center gap-2 text-label-sm">
        <span v-for="s in STATUS" :key="s.value" class="px-2 py-1 rounded-md bg-surface-container-low">
          <span :class="s.warna" class="font-semibold">{{ s.label }}</span> {{ ringkas[s.value] }}
        </span>
        <span v-if="ringkas.kosong" class="px-2 py-1 rounded-md bg-warning-container text-on-warning-container">Belum diisi {{ ringkas.kosong }}</span>
        <span class="flex-1" />
        <template v-if="bolehUbah">
          <AppButton variant="secondary" icon="done_all" @click="setSemua('HADIR')">Hadirkan semua</AppButton>
          <AppButton v-if="ringkas.kosong" variant="secondary" @click="setSemua('ALPA', true)">Sisanya Alpa</AppButton>
        </template>
      </div>
      <input
        v-model="cari"
        type="search"
        placeholder="Cari NIM / nama..."
        class="mb-3 w-full px-3 py-2 border border-outline-variant rounded-md bg-surface-container-lowest text-body-sm outline-none focus:border-primary"
      />

      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse text-body-sm">
          <thead class="bg-surface-container text-label-md text-primary font-semibold">
            <tr>
              <th class="p-2 w-10 text-center">No</th>
              <th class="p-2">NIM</th>
              <th class="p-2">Nama Mahasiswa</th>
              <th class="p-2">Status</th>
              <th class="p-2">Keterangan</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-outline-variant">
            <tr v-for="(row, i) in tampil" :key="row.mahasiswaId" :class="!row.status ? 'bg-warning-container/30' : ''">
              <td class="p-2 text-center text-on-surface-variant">{{ i + 1 }}</td>
              <td class="p-2 whitespace-nowrap">{{ row.nim }}</td>
              <td class="p-2">
                {{ row.namaLengkap }}
                <span v-if="row.sistemKuliah" class="block text-label-sm text-on-surface-variant">{{ row.sistemKuliah }}</span>
              </td>
              <td class="p-2">
                <div class="flex gap-3 flex-wrap">
                  <label v-for="opt in STATUS" :key="opt.value" class="flex items-center gap-1 cursor-pointer whitespace-nowrap">
                    <input v-model="row.status" type="radio" :name="`presensi-${row.mahasiswaId}`" :value="opt.value" :disabled="!bolehUbah" class="w-4 h-4" />
                    <span :class="row.status === opt.value ? `${opt.warna} font-semibold` : 'text-on-surface'">{{ opt.label }}</span>
                  </label>
                </div>
              </td>
              <td class="p-2 min-w-[10rem]">
                <input
                  v-model="row.keterangan"
                  type="text"
                  :disabled="!bolehUbah"
                  placeholder="mis. surat sakit"
                  class="w-full px-2 py-1 border border-outline-variant rounded bg-surface-container-lowest text-body-sm outline-none focus:border-primary"
                />
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>

    <template #footer>
      <AppButton variant="secondary" @click="open = false">{{ bolehUbah ? 'Batal' : 'Tutup' }}</AppButton>
      <AppButton v-if="bolehUbah" :disabled="saving || loading || !rows.length" @click="simpan">
        {{ saving ? 'Menyimpan...' : 'Simpan Presensi' }}
      </AppButton>
    </template>
  </Modal>
</template>
