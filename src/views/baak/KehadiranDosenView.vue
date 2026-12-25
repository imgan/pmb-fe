<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue';
import PageHeader from '@/components/layout/PageHeader.vue';
import DataTable, { type DataTableColumn } from '@/components/ui/DataTable.vue';
import Pagination from '@/components/ui/Pagination.vue';
import PageSizeSelect from '@/components/ui/PageSizeSelect.vue';
import SelectInput from '@/components/ui/SelectInput.vue';
import SearchInput from '@/components/ui/SearchInput.vue';
import TextareaInput from '@/components/ui/TextareaInput.vue';
import DateInput from '@/components/ui/DateInput.vue';
import RowActions from '@/components/ui/RowActions.vue';
import PresensiMahasiswaBaakModal from '@/components/baak/PresensiMahasiswaBaakModal.vue';
import AppButton from '@/components/ui/AppButton.vue';
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue';
import Modal from '@/components/ui/Modal.vue';
import StatusBadge from '@/components/ui/StatusBadge.vue';
import { kehadiranDosenApi, type KehadiranDosenPayload, type PilihanKehadiranDosen, type PertemuanJadwal } from '@/api/kehadiranDosen';
import { confirmAction, toastError } from '@/utils/swal';
import TextInput from '@/components/ui/TextInput.vue';
import { jadwalKuliahApi } from '@/api/jadwalKuliah';
import { extractErrorMessage } from '@/api/http';
import { formatDate, toDateInputValue } from '@/utils/format';
import { useCrudPage } from '@/composables/useCrudPage';
import { usePermission } from '@/composables/usePermission';
import { MENU } from '@/constants/menuCodes';
import type { KehadiranDosen, StatusKehadiranDosen } from '@/types/entities';

const { canCreate, canUpdate, canDelete } = usePermission(MENU.KEHADIRAN_DOSEN_MANAGEMENT);

const STATUS_OPTIONS: { value: StatusKehadiranDosen; label: string }[] = [
  { value: 'HADIR', label: 'Hadir' },
  { value: 'TIDAK_HADIR', label: 'Tidak Hadir' },
  { value: 'IZIN', label: 'Izin' },
  { value: 'SAKIT', label: 'Sakit' },
];
const statusLabel = (status: StatusKehadiranDosen) => STATUS_OPTIONS.find((o) => o.value === status)?.label ?? status;
const STATUS_VARIANTS: Record<StatusKehadiranDosen, 'success' | 'warning' | 'danger' | 'neutral'> = {
  HADIR: 'success',
  TIDAK_HADIR: 'danger',
  IZIN: 'warning',
  SAKIT: 'warning',
};
const statusVariant = (status: StatusKehadiranDosen): 'success' | 'warning' | 'danger' | 'neutral' =>
  STATUS_VARIANTS[status] ?? 'neutral';

// Jam realisasi "HH:MM:SS" → "HH.MM".
const jamRealisasi = (jam: string | null | undefined) => (jam ? jam.slice(0, 5).replace(':', '.') : '');

const programOptions = ref<{ value: string; label: string }[]>([]);
const selectedProgram = ref('');
const appliedProgram = ref('');

const jadwalOptions = ref<{ value: number; label: string }[]>([]);
const dosenOptions = ref<{ value: number; label: string }[]>([]);

onMounted(async () => {
  try {
    const kelasList = await jadwalKuliahApi.kelasOptionsDetail();
    // Label informatif: "F26 — D3 Farmasi · 8 MK" (nilai filter tetap kode kelas).
    programOptions.value = kelasList.map((k) => ({
      value: k.kelas,
      label: k.prodi ? `${k.kelas} — ${k.prodi} · ${k.jumlahMk} MK` : `${k.kelas} · ${k.jumlahMk} MK`,
    }));
  } catch {
    programOptions.value = [];
  }
  try {
    // Endpoint khusus form: peran BAAK tidak punya akses daftar Master Dosen (dulu 403 → pilihan jadwal & dosen tidak lengkap).
    const pilihan = await kehadiranDosenApi.pilihan();
    jadwalSemua.value = pilihan.jadwal;
    dosenOptions.value = pilihan.dosen.map((d) => ({ value: d.id, label: d.gelar ? `${d.namaLengkap}, ${d.gelar}` : d.namaLengkap }));
    susunJadwalOptions();
  } catch (err) {
    toastError(extractErrorMessage(err, 'Gagal memuat pilihan jadwal & dosen'));
  }
});

const jadwalSemua = ref<PilihanKehadiranDosen['jadwal']>([]);
/** Jadwal kelas yang sedang difilter (mis. A26) ditaruh paling atas. */
const susunJadwalOptions = () => {
  const kelas = appliedProgram.value;
  jadwalOptions.value = [...jadwalSemua.value]
    .sort((a, b) => Number(b.kelas === kelas) - Number(a.kelas === kelas))
    .map((j) => ({ value: j.id, label: `${j.kelas} - ${j.kodeMataKuliah} - ${j.namaMataKuliah}` }));
};
watch(appliedProgram, susunJadwalOptions);

// ---- Presensi mahasiswa (input / revisi oleh BAAK) ----
const presensiOpen = ref(false);
const presensiTarget = ref<KehadiranDosen | null>(null);
const bukaPresensi = (item: KehadiranDosen) => {
  presensiTarget.value = item;
  presensiOpen.value = true;
};

const {
  items,
  meta,
  page,
  limit,
  search,
  loading,
  error,
  sortBy,
  sortDir,
  handleSort,
  deleteTarget,
  deleting,
  isFormOpen,
  editingItem,
  fetchItems,
  openCreate,
  openEdit,
  closeForm,
  onSaved,
  requestDelete,
  cancelDelete,
  confirmDelete,
} = useCrudPage({
  fetchList: kehadiranDosenApi.list,
  remove: kehadiranDosenApi.remove,
  extraQuery: () => ({ kelas: appliedProgram.value || undefined }),
});

fetchItems();

const handlePeriksa = () => {
  appliedProgram.value = selectedProgram.value;
  page.value = 1;
  fetchItems();
};

const columns: DataTableColumn[] = [
  { key: 'dosen', label: 'Dosen', sortable: true },
  { key: 'tanggalRealisasi', label: 'Realisasi', sortable: true },
  { key: 'status', label: 'Status', align: 'center', sortable: true },
  { key: 'mataKuliah', label: 'Mata Kuliah' },
  { key: 'kelas', label: 'Kelas' },
];

interface FormState {
  jadwalKuliahId: number | '';
  dosenId: number | '';
  tanggalRealisasi: string;
  pertemuanKe: string;
  status: StatusKehadiranDosen;
  uraian: string;
  keterangan: string;
}

const emptyForm = (): FormState => ({
  jadwalKuliahId: '',
  dosenId: '',
  tanggalRealisasi: '',
  pertemuanKe: '',
  status: 'HADIR',
  uraian: '',
  keterangan: '',
});

const form = reactive(emptyForm());
const formError = ref<string | null>(null);
const errors = reactive<Record<string, string>>({});
const submitting = ref(false);

// Pilih jadwal → dosen terisi otomatis (koordinator / pengampu pertama) bila kolom dosen masih kosong;
// pilihan dosen yang sudah ada (mis. dosen pengganti saat edit) tidak ditimpa.
watch(
  () => form.jadwalKuliahId,
  (id) => {
    const j = jadwalSemua.value.find((x) => x.id === Number(id));
    if (j?.dosenIds.length && !form.dosenId) form.dosenId = j.dosenIds[0]!;
    muatPertemuan();
  }
);

// ---- Pertemuan ke ----
// Pertemuan yang sudah tercatat di jadwal terpilih; saran = nomor terbesar + 1 (hanya saat tambah / belum diisi manual).
const pertemuanList = ref<PertemuanJadwal[]>([]);
const pertemuanOtomatis = ref(false);
const muatPertemuan = async () => {
  const id = Number(form.jadwalKuliahId);
  pertemuanList.value = [];
  if (!id) return;
  try {
    const list = await kehadiranDosenApi.pertemuanJadwal(id);
    if (Number(form.jadwalKuliahId) !== id) return; // jadwal sudah diganti lagi
    pertemuanList.value = list;
    if (!editingItem.value && (!form.pertemuanKe || pertemuanOtomatis.value)) {
      const maks = Math.max(0, ...list.map((p) => p.pertemuanKe ?? 0));
      form.pertemuanKe = String(Math.min(maks + 1, 32));
      pertemuanOtomatis.value = true;
    }
  } catch {
    /* saran opsional */
  }
};
const onPertemuanInput = () => (pertemuanOtomatis.value = false);
const pertemuanLain = computed(() => pertemuanList.value.filter((p) => p.id !== editingItem.value?.id));
const ringkasPertemuan = computed(() => {
  const n = [...new Set(pertemuanLain.value.map((p) => p.pertemuanKe).filter((x): x is number => !!x))].sort((a, b) => a - b);
  return n.length ? `Sudah tercatat: pertemuan ${n.join(', ')}` : 'Belum ada pertemuan tercatat';
});

watch(
  () => [isFormOpen.value, editingItem.value] as const,
  ([open, editing]) => {
    if (!open) return;
    Object.keys(errors).forEach((k) => delete errors[k]);
    formError.value = null;
    Object.assign(form, emptyForm());
    pertemuanOtomatis.value = false;
    if (editing) {
      // Jadwal/dosen data ini bisa di luar daftar pilihan (mis. tahun ajaran lain): tambahkan supaya tetap tampil.
      const j = editing.jadwalKuliah;
      if (j && !jadwalOptions.value.some((o) => o.value === editing.jadwalKuliahId)) {
        jadwalOptions.value = [{ value: editing.jadwalKuliahId, label: `${j.kelas} - ${j.kodeMataKuliah} - ${j.namaMataKuliah}` }, ...jadwalOptions.value];
      }
      if (editing.dosen && !dosenOptions.value.some((o) => o.value === editing.dosenId)) {
        dosenOptions.value = [{ value: editing.dosenId, label: editing.dosen.namaLengkap }, ...dosenOptions.value];
      }
      form.jadwalKuliahId = editing.jadwalKuliahId;
      form.dosenId = editing.dosenId;
      form.tanggalRealisasi = toDateInputValue(editing.tanggalRealisasi);
      form.pertemuanKe = editing.pertemuanKe ? String(editing.pertemuanKe) : '';
      form.status = editing.status;
      form.uraian = editing.uraian ?? '';
      form.keterangan = editing.keterangan ?? '';
    }
  },
  { immediate: true }
);

const handleSubmit = async () => {
  Object.keys(errors).forEach((k) => delete errors[k]);
  if (!form.jadwalKuliahId) errors.jadwalKuliahId = 'Jadwal kuliah wajib dipilih';
  if (!form.dosenId) errors.dosenId = 'Dosen wajib dipilih';
  if (!form.tanggalRealisasi) errors.tanggalRealisasi = 'Tanggal realisasi wajib diisi';
  const pertemuanKe = Number(form.pertemuanKe);
  if (!Number.isInteger(pertemuanKe) || pertemuanKe < 1 || pertemuanKe > 32) errors.pertemuanKe = 'Pertemuan ke wajib diisi (1–32)';
  if (Object.keys(errors).length > 0) return;

  // Pertemuan yang sama sudah ada di jadwal ini → minta konfirmasi dulu (data dimuat ulang supaya terbaru).
  await muatPertemuan();
  const sama = pertemuanLain.value.filter((p) => p.pertemuanKe === pertemuanKe);
  if (sama.length) {
    const detail = sama.map((p) => `${formatDate(p.tanggalRealisasi)}${p.dosen ? ` oleh ${p.dosen}` : ''}`).join('; ');
    const lanjut = await confirmAction({
      title: `Pertemuan ${pertemuanKe} sudah ada`,
      text: `Jadwal ini sudah punya data pertemuan ${pertemuanKe} (${detail}). Tetap simpan sebagai pertemuan ${pertemuanKe}?`,
      confirmLabel: 'Ya, lanjutkan',
      danger: false,
    });
    if (!lanjut) return;
  }

  submitting.value = true;
  formError.value = null;
  try {
    const payload: KehadiranDosenPayload = {
      jadwalKuliahId: Number(form.jadwalKuliahId),
      dosenId: Number(form.dosenId),
      tanggalRealisasi: form.tanggalRealisasi,
      pertemuanKe,
      status: form.status,
      uraian: form.uraian.trim() || null,
      keterangan: form.keterangan.trim() || null,
    };
    if (editingItem.value) {
      await kehadiranDosenApi.update(editingItem.value.id, payload);
    } else {
      await kehadiranDosenApi.create(payload);
    }
    onSaved();
  } catch (err) {
    formError.value = extractErrorMessage(err, 'Gagal menyimpan kehadiran dosen');
  } finally {
    submitting.value = false;
  }
};
</script>

<template>
  <div>
    <PageHeader title="Master Monitoring Kehadiran Dosen" subtitle="Realisasi kehadiran mengajar dosen per sesi jadwal kuliah.">
      <template v-if="canCreate" #actions>
        <AppButton icon="add" @click="openCreate">Tambah Data</AppButton>
      </template>
    </PageHeader>

    <section class="bg-surface-container-lowest border border-outline-variant rounded-lg overflow-hidden">
      <div class="p-4 border-b border-outline-variant flex flex-col md:flex-row gap-3 bg-surface-bright">
        <div class="w-full md:w-64">
          <SelectInput v-model="selectedProgram" placeholder="-- Pilih Program --" :options="programOptions" />
        </div>
        <AppButton icon="search" @click="handlePeriksa">Periksa</AppButton>
      </div>

      <div class="px-4 py-3 bg-primary text-on-primary text-label-md font-medium">
        {{ appliedProgram ? `Data Master Monitoring Kehadiran Dosen - Kelas ${appliedProgram}` : 'Semua Data Master Monitoring Kehadiran Dosen' }}
      </div>

      <div class="p-4 border-b border-outline-variant flex flex-col md:flex-row md:items-center md:justify-end gap-3">
        <div class="w-full md:w-72">
          <SearchInput v-model="search" placeholder="Cari dosen atau mata kuliah..." />
        </div>
      </div>

      <div v-if="error" class="p-4 text-body-sm text-error bg-error-container">{{ error }}</div>

      <div class="px-4 py-3 border-b border-outline-variant">
        <PageSizeSelect v-model="limit" />
      </div>

      <DataTable
        :columns="columns"
        :items="items"
        :loading="loading"
        empty-message="Belum ada data kehadiran dosen"
        :sort-key="sortBy"
        :sort-dir="sortDir"
        @sort="handleSort"
      >
        <template #cell-dosen="{ item }">{{ item.dosen?.namaLengkap ?? '-' }}</template>
        <template #cell-tanggalRealisasi="{ item }">
          <div class="space-y-0.5 max-w-sm">
            <div class="flex items-center gap-2 flex-wrap">
              <span v-if="item.pertemuanKe" class="px-1.5 py-0.5 rounded bg-primary-container text-on-primary-container text-label-sm font-semibold">Pertemuan {{ item.pertemuanKe }}</span>
              <span class="font-medium text-on-surface">{{ formatDate(item.tanggalRealisasi) }}</span>
              <span v-if="item.jamMasuk || item.jamKeluar" class="text-label-sm text-on-surface-variant">
                {{ jamRealisasi(item.jamMasuk) }}<template v-if="item.jamKeluar">–{{ jamRealisasi(item.jamKeluar) }}</template><template v-else> (berlangsung)</template>
              </span>
            </div>
            <p v-if="item.uraian" class="text-body-sm text-on-surface break-words">
              <span class="text-on-surface-variant">Materi:</span> {{ item.uraian }}
            </p>
            <p v-if="item.keterangan" class="text-label-sm text-on-surface-variant italic break-words">{{ item.keterangan }}</p>
            <p v-if="!item.uraian && !item.keterangan" class="text-label-sm text-on-surface-variant">Belum ada uraian materi</p>
          </div>
        </template>
        <template #cell-status="{ item }">
          <StatusBadge :label="statusLabel(item.status)" :variant="statusVariant(item.status)" />
        </template>
        <template #cell-mataKuliah="{ item }">{{ item.jadwalKuliah?.namaMataKuliah ?? '-' }}</template>
        <template #cell-kelas="{ item }">{{ item.jadwalKuliah?.kelas ?? '-' }}</template>
        <template #actions="{ item }">
          <div class="flex items-center justify-end gap-1">
            <button
              type="button"
              class="inline-flex items-center gap-1 px-2 py-1 rounded-md text-label-sm font-medium text-primary hover:bg-primary-container/40"
              title="Isi / revisi presensi mahasiswa pertemuan ini"
              @click="bukaPresensi(item)"
            >
              <span class="material-symbols-outlined" style="font-size: 18px">groups</span>
              Presensi
            </button>
            <RowActions :can-update="canUpdate" :can-delete="canDelete" @edit="openEdit(item)" @delete="requestDelete(item)" />
          </div>
        </template>
      </DataTable>

      <Pagination v-model="page" :meta="meta" />
    </section>

    <Modal
      :model-value="isFormOpen"
      :title="editingItem ? 'Ubah Kehadiran Dosen' : 'Tambah Kehadiran Dosen'"
      size="lg"
      @update:model-value="closeForm"
    >
      <form class="space-y-4" @submit.prevent="handleSubmit">
        <div v-if="formError" class="px-3 py-2 rounded-md bg-error-container text-on-error-container text-body-sm">
          {{ formError }}
        </div>
        <SelectInput
          v-model="form.jadwalKuliahId"
          label="Jadwal Kuliah"
          required
          placeholder="Pilih kelas - mata kuliah..."
          :options="jadwalOptions"
          :error="errors.jadwalKuliahId"
        />
        <SelectInput
          v-model="form.dosenId"
          label="Dosen"
          required
          placeholder="Pilih dosen..."
          :options="dosenOptions"
          :error="errors.dosenId"
        />
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <TextInput
            v-model="form.pertemuanKe"
            type="number"
            label="Pertemuan Ke"
            required
            :error="errors.pertemuanKe"
            :hint="form.jadwalKuliahId ? ringkasPertemuan : 'Pilih jadwal kuliah dulu'"
            @update:model-value="onPertemuanInput"
          />
          <DateInput v-model="form.tanggalRealisasi" label="Tanggal Realisasi" required :error="errors.tanggalRealisasi" />
          <SelectInput v-model="form.status" label="Status" :options="STATUS_OPTIONS" />
        </div>
        <TextareaInput v-model="form.uraian" label="Uraian Materi (Pokok Bahasan)" :rows="3" />
        <TextareaInput v-model="form.keterangan" label="Rincian Materi" :rows="3" />
      </form>
      <template #footer>
        <AppButton variant="secondary" @click="closeForm">Batal</AppButton>
        <AppButton :disabled="submitting" @click="handleSubmit">{{ submitting ? 'Menyimpan...' : 'Simpan' }}</AppButton>
      </template>
    </Modal>

    <ConfirmDialog
      :open="!!deleteTarget"
      title="Hapus Kehadiran Dosen"
      :message="`Yakin ingin menghapus data kehadiran ${deleteTarget?.dosen?.namaLengkap ?? ''}?`"
      :loading="deleting"
      @confirm="confirmDelete"
      @cancel="cancelDelete"
    />

    <PresensiMahasiswaBaakModal v-model="presensiOpen" :kehadiran="presensiTarget" :boleh-ubah="canUpdate" />
  </div>
</template>
