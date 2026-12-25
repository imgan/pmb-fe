<script setup lang="ts">
import { onMounted, ref, watch } from 'vue';
import AppButton from '@/components/ui/AppButton.vue';
import StatusBadge from '@/components/ui/StatusBadge.vue';
import FileInput from '@/components/ui/FileInput.vue';
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue';
import DokumenPreviewModal from '@/components/ui/DokumenPreviewModal.vue';
import { useKelasKuliahApi } from '@/api/kelasKuliah';
import { dosenKontrakKuliahApi, type KontrakKuliahKelas } from '@/api/kontrakKuliah';
import { extractErrorMessage } from '@/api/http';
import { downloadBlob, type NamedBlob } from '@/utils/download';
import { formatDateTime } from '@/utils/format';
import { toastError, toastSuccess } from '@/utils/swal';

/**
 * Detail Kelas → Kontrak Kuliah. Portal Dosen (bisaKelola): unduh template Word berisi identitas kelas, lengkapi
 * secara manual, unggah file final (PDF/Word), lihat & hapus. Prodi hanya melihat kontrak yang sudah diunggah.
 * Mahasiswa kelas ini melihatnya di portal mahasiswa (Akademik → Kontrak Kuliah).
 */
const props = defineProps<{ kelasId: number; bisaKelola: boolean }>();
const kelasKuliahApi = useKelasKuliahApi();

const data = ref<KontrakKuliahKelas | null>(null);
const error = ref<string | null>(null);
const sibuk = ref<'template' | 'lihat' | 'unggah' | null>(null);
const load = async () => {
  error.value = null;
  try {
    data.value = await kelasKuliahApi.kontrak(props.kelasId);
  } catch (err) {
    error.value = extractErrorMessage(err, 'Gagal memuat kontrak kuliah');
  }
};
onMounted(load);
watch(() => props.kelasId, load);

const jalankan = async (jenis: 'template' | 'lihat', fn: () => Promise<void>, pesanGagal: string) => {
  sibuk.value = jenis;
  try {
    await fn();
  } catch (err) {
    toastError(extractErrorMessage(err, pesanGagal));
  } finally {
    sibuk.value = null;
  }
};
const unduhTemplate = () =>
  jalankan('template', async () => {
    const { blob, filename } = await dosenKontrakKuliahApi.template(props.kelasId);
    downloadBlob(blob, filename);
  }, 'Gagal mengunduh template');
// Lihat = popup pratinjau yang bisa di-scroll (PDF / Word).
const pratinjau = ref<NamedBlob | null>(null);
const pratinjauBuka = ref(false);
const lihat = () =>
  jalankan('lihat', async () => {
    pratinjau.value = await kelasKuliahApi.kontrakFile(props.kelasId);
    pratinjauBuka.value = true;
  }, 'Gagal membuka kontrak');

const file = ref<string | null>(null);
const fileName = ref<string | null>(null);
const unggah = async () => {
  if (!file.value || !fileName.value) return;
  sibuk.value = 'unggah';
  try {
    data.value = await dosenKontrakKuliahApi.upload(props.kelasId, fileName.value, file.value);
    file.value = null;
    fileName.value = null;
    toastSuccess('Kontrak kuliah diunggah');
  } catch (err) {
    toastError(extractErrorMessage(err, 'Gagal mengunggah kontrak'));
  } finally {
    sibuk.value = null;
  }
};

const konfirmasiHapus = ref(false);
const menghapus = ref(false);
const hapus = async () => {
  menghapus.value = true;
  try {
    await dosenKontrakKuliahApi.remove(props.kelasId);
    konfirmasiHapus.value = false;
    toastSuccess('Kontrak kuliah dihapus');
    await load();
  } catch (err) {
    toastError(extractErrorMessage(err, 'Gagal menghapus kontrak'));
  } finally {
    menghapus.value = false;
  }
};
</script>

<template>
  <div class="space-y-4">
    <div v-if="error" class="px-3 py-2 rounded-md bg-error-container text-on-error-container text-body-sm">{{ error }}</div>

    <section class="bg-surface-container-lowest border border-outline-variant rounded-lg p-4 md:p-6">
      <div class="flex flex-col md:flex-row md:items-center gap-4">
        <span class="material-symbols-outlined text-primary" style="font-size: 40px">contract</span>
        <div class="flex-1 min-w-0">
          <template v-if="data?.kontrak">
            <div class="flex flex-wrap items-center gap-2">
              <p class="font-medium text-on-surface truncate">{{ data.kontrak.fileName }}</p>
              <StatusBadge variant="success" label="Sudah diunggah" />
            </div>
            <p class="text-body-sm text-on-surface-variant">Diunggah {{ formatDateTime(data.kontrak.diunggahPada) }} · dapat dilihat mahasiswa kelas ini.</p>
          </template>
          <template v-else-if="data">
            <div class="flex flex-wrap items-center gap-2">
              <p class="font-medium text-on-surface">Kontrak kuliah belum diunggah</p>
              <StatusBadge variant="warning" label="Belum diunggah" />
            </div>
            <p class="text-body-sm text-on-surface-variant">
              {{ bisaKelola ? 'Unduh template, lengkapi, lalu unggah file finalnya di bawah.' : 'Dosen pengampu belum mengunggah kontrak perkuliahan untuk kelas ini.' }}
            </p>
          </template>
          <p v-else class="text-body-sm text-on-surface-variant">Memuat...</p>
        </div>
        <div class="flex flex-wrap gap-2">
          <AppButton v-if="data?.kontrak" variant="secondary" icon="visibility" :disabled="sibuk === 'lihat'" @click="lihat">Lihat</AppButton>
          <AppButton v-if="bisaKelola && data?.kontrak" variant="secondary" icon="delete" @click="konfirmasiHapus = true">Hapus</AppButton>
        </div>
      </div>
    </section>

    <section v-if="bisaKelola" class="bg-surface-container-lowest border border-outline-variant rounded-lg p-4 md:p-6 space-y-4">
      <div class="flex flex-col md:flex-row md:items-start gap-3">
        <div class="flex-1">
          <p class="font-medium text-on-surface">1. Unduh template</p>
          <p class="text-body-sm text-on-surface-variant">File Word berisi identitas mata kuliah & kelas ini (serta CPMK dari RPS bila ada). Lengkapi deskripsi, standar kompetensi, materi, referensi, rencana kuliah, dan tanda tangan.</p>
        </div>
        <AppButton variant="secondary" icon="download" :disabled="sibuk === 'template'" @click="unduhTemplate">{{ sibuk === 'template' ? 'Mengunduh...' : 'Unduh Template' }}</AppButton>
      </div>
      <div class="border-t border-outline-variant pt-4 space-y-3">
        <p class="font-medium text-on-surface">2. {{ data?.kontrak ? 'Ganti kontrak' : 'Unggah kontrak' }}</p>
        <FileInput v-model="file" v-model:file-name="fileName" accept=".pdf,.doc,.docx" hint="PDF atau Word, maksimal 10 MB. PDF disarankan agar tampilan sama di semua perangkat." />
        <div class="flex justify-end">
          <AppButton icon="upload" :disabled="!file || sibuk === 'unggah'" @click="unggah">{{ sibuk === 'unggah' ? 'Mengunggah...' : 'Unggah Kontrak' }}</AppButton>
        </div>
      </div>
    </section>

    <DokumenPreviewModal
      v-model="pratinjauBuka"
      title="Kontrak Kuliah"
      :subtitle="data ? `${data.namaMataKuliah} · Kelas ${data.kelas}` : ''"
      :blob="pratinjau?.blob ?? null"
      :filename="data?.kontrak?.fileName ?? pratinjau?.filename ?? 'kontrak-kuliah'"
    />

    <ConfirmDialog
      :open="konfirmasiHapus"
      title="Hapus Kontrak Kuliah"
      message="Hapus kontrak kuliah kelas ini? Mahasiswa tidak dapat melihatnya lagi."
      :loading="menghapus"
      @confirm="hapus"
      @cancel="konfirmasiHapus = false"
    />
  </div>
</template>
