<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import PageHeader from '@/components/layout/PageHeader.vue';
import DataTable, { type DataTableColumn } from '@/components/ui/DataTable.vue';
import Pagination from '@/components/ui/Pagination.vue';
import PageSizeSelect from '@/components/ui/PageSizeSelect.vue';
import SearchInput from '@/components/ui/SearchInput.vue';
import SelectInput from '@/components/ui/SelectInput.vue';
import TextInput from '@/components/ui/TextInput.vue';
import TextareaInput from '@/components/ui/TextareaInput.vue';
import RemoteLookupInput from '@/components/ui/RemoteLookupInput.vue';
import StatusBadge from '@/components/ui/StatusBadge.vue';
import AppButton from '@/components/ui/AppButton.vue';
import Modal from '@/components/ui/Modal.vue';
import MedaliIkon from '@/components/medali/MedaliIkon.vue';
import {
  medaliAdminApi,
  KATEGORI_LABEL,
  TINGKAT_LIST,
  type KodeTingkat,
  type LogMedali,
  type Medali,
  type PerolehanMedali,
  type RingkasanAdminMedali,
  type RumusMedali,
} from '@/api/medali';
import { extractErrorMessage } from '@/api/http';
import { usePermission } from '@/composables/usePermission';
import { MENU } from '@/constants/menuCodes';
import { confirmAction, toastError, toastSuccess } from '@/utils/swal';
import { formatDateTime } from '@/utils/format';
import type { PagingMeta } from '@/types/common';

/**
 * Modul Admin → Medali Mahasiswa (FSD Sistem Medali & Badge):
 * - Medali: atur nama, kriteria, ambang per tingkat / parameter, ikon, aktif/nonaktif, tambah medali baru;
 * - Perolehan: daftar medali yang diperoleh mahasiswa, beri manual & cabut (wajib alasan);
 * - Log: riwayat pemberian & pencabutan; Tingkat & Poin: poin tiap tingkat.
 * Penghitungan otomatis berjalan tiap 1 jam (scheduler server); tombol "Sinkron sekarang" menjalankannya segera.
 */
const { canCreate, canUpdate } = usePermission(MENU.ADMIN_MEDALI_MANAGEMENT);
const TABS = [
  { key: 'medali', label: 'Daftar Medali', icon: 'military_tech' },
  { key: 'perolehan', label: 'Perolehan Mahasiswa', icon: 'emoji_events' },
  { key: 'log', label: 'Log', icon: 'history' },
  { key: 'tingkat', label: 'Tingkat & Poin', icon: 'leaderboard' },
] as const;
type Tab = (typeof TABS)[number]['key'];
const tab = ref<Tab>('medali');

const ringkasan = ref<RingkasanAdminMedali | null>(null);
const loading = ref(false);
const error = ref<string | null>(null);
const muatRingkasan = async () => {
  loading.value = true;
  try {
    ringkasan.value = await medaliAdminApi.ringkasan();
    error.value = null;
  } catch (err) {
    error.value = extractErrorMessage(err, 'Gagal memuat data medali');
  } finally {
    loading.value = false;
  }
};
const namaTingkat = (k: string | null) => ringkasan.value?.tingkat.find((t) => t.kode === k)?.nama ?? k ?? '-';
const rumusOf = (kode: string) => ringkasan.value?.rumus.find((r) => r.kode === kode);
const sinkronTerakhir = computed(() => ringkasan.value?.sinkron.riwayat[0] ?? null);

// ---- Sinkron ----
const menyinkron = ref(false);
const sinkronSekarang = async () => {
  menyinkron.value = true;
  try {
    toastSuccess(await medaliAdminApi.sinkron());
    await Promise.all([muatRingkasan(), tab.value === 'perolehan' ? muatPerolehan() : null, tab.value === 'log' ? muatLog() : null]);
  } catch (err) {
    toastError(extractErrorMessage(err, 'Sinkron gagal'));
  } finally {
    menyinkron.value = false;
  }
};

// ---- Form medali ----
const LABEL_PARAM: Record<string, { label: string; type: string; step?: string; hint?: string }> = {
  min: { label: 'IPS minimum', type: 'number', step: '0.01' },
  max: { label: 'IPS maksimum', type: 'number', step: '0.01' },
  minIps: { label: 'IPS minimum', type: 'number', step: '0.01' },
  jumlahSemester: { label: 'Jumlah semester berturut-turut', type: 'number', step: '1' },
  minIpk: { label: 'IPK minimum', type: 'number', step: '0.01' },
  maksSemester: { label: 'Masa studi maksimum (semester)', type: 'number', step: '1' },
  jamSebelum: { label: 'Jam sebelum tenggat', type: 'number', step: '1' },
  nilai: { label: 'Nilai tugas minimum', type: 'number', step: '1' },
  batasMenit: { label: 'Batas telat (menit setelah kelas dimulai)', type: 'number', step: '1' },
};
interface FormMedali {
  id: number | null;
  kode: string;
  rumus: string;
  nama: string;
  kategori: string;
  kriteria: string;
  deskripsi: string;
  tingkat: KodeTingkat | '';
  ambang: Record<KodeTingkat, number | string>;
  parameter: Record<string, string | number>;
  ikon: string;
  warnaPita: string;
  isActive: boolean;
}
const kosong = (): FormMedali => ({
  id: null,
  kode: '',
  rumus: '',
  nama: '',
  kategori: 'TUGAS',
  kriteria: '',
  deskripsi: '',
  tingkat: 'EMAS',
  ambang: { PERUNGGU: '', PERAK: '', EMAS: '', BERLIAN: '' },
  parameter: {},
  ikon: 'star',
  warnaPita: '#2f74d0',
  isActive: true,
});
const formOpen = ref(false);
const form = ref<FormMedali>(kosong());
const menyimpan = ref(false);
const rumusForm = computed<RumusMedali | undefined>(() => rumusOf(form.value.rumus));
const bukaForm = (m?: Medali) => {
  form.value = m
    ? {
        id: m.id,
        kode: m.kode,
        rumus: m.rumus,
        nama: m.nama,
        kategori: m.kategori,
        kriteria: m.kriteria,
        deskripsi: m.deskripsi ?? '',
        tingkat: m.tingkat ?? 'EMAS',
        ambang: { ...{ PERUNGGU: '', PERAK: '', EMAS: '', BERLIAN: '' }, ...(m.ambang ?? {}) },
        parameter: { ...m.parameter },
        ikon: m.ikon,
        warnaPita: m.warnaPita,
        isActive: m.isActive,
      }
    : kosong();
  formOpen.value = true;
};
const simpanForm = async () => {
  const f = form.value;
  if (!f.id && !f.rumus) return toastError('Pilih rumus penghitungan');
  menyimpan.value = true;
  try {
    const bertingkat = rumusForm.value?.bertingkat;
    const pesan = await medaliAdminApi.simpan(f.id, {
      kode: f.kode,
      rumus: f.rumus,
      nama: f.nama,
      kategori: f.kategori as Medali['kategori'],
      kriteria: f.kriteria,
      deskripsi: f.deskripsi || null,
      tingkat: bertingkat ? null : (f.tingkat as KodeTingkat),
      ambang: bertingkat ? (Object.fromEntries(TINGKAT_LIST.map((t) => [t, Number(f.ambang[t])])) as Record<KodeTingkat, number>) : null,
      parameter: Object.fromEntries((rumusForm.value?.parameter ?? []).map((k) => [k, LABEL_PARAM[k]?.type === 'number' ? Number(f.parameter[k]) : f.parameter[k]])),
      ikon: f.ikon,
      warnaPita: f.warnaPita,
      isActive: f.isActive,
    });
    toastSuccess(pesan);
    formOpen.value = false;
    await muatRingkasan();
  } catch (err) {
    toastError(extractErrorMessage(err, 'Gagal menyimpan medali'));
  } finally {
    menyimpan.value = false;
  }
};
const toggleAktif = async (m: Medali) => {
  const ok = await confirmAction({
    title: `${m.isActive ? 'Nonaktifkan' : 'Aktifkan'} medali "${m.nama}"?`,
    text: m.isActive ? 'Medali tidak dihitung & tidak ditampilkan ke mahasiswa. Perolehan yang sudah ada tetap tersimpan.' : 'Medali akan dihitung lagi pada sinkron berikutnya.',
    confirmLabel: m.isActive ? 'Nonaktifkan' : 'Aktifkan',
  });
  if (!ok) return;
  try {
    toastSuccess(await medaliAdminApi.setAktif(m.id, !m.isActive));
    await muatRingkasan();
  } catch (err) {
    toastError(extractErrorMessage(err, 'Gagal mengubah status medali'));
  }
};
const ringkasAmbang = (m: Medali) =>
  m.bertingkat && m.ambang ? TINGKAT_LIST.map((t) => m.ambang![t]).join(' / ') + ` ${rumusOf(m.rumus)?.satuan ?? ''}` : namaTingkat(m.tingkat);

// ---- Perolehan ----
const PEROLEHAN_COL: DataTableColumn[] = [
  { key: 'tanggal', label: 'Tanggal' },
  { key: 'mahasiswa', label: 'Mahasiswa' },
  { key: 'medali', label: 'Medali' },
  { key: 'tingkat', label: 'Tingkat' },
  { key: 'semester', label: 'Smt', align: 'center' },
  { key: 'sumber', label: 'Sumber' },
  { key: 'keterangan', label: 'Keterangan' },
  { key: 'status', label: 'Status' },
];
const perolehan = ref<PerolehanMedali[]>([]);
const pMeta = ref<PagingMeta>({ total: 0, page: 1, limit: 20, totalPages: 1 });
const pPage = ref(1);
const pSize = ref(20);
const pSearch = ref('');
const pMedali = ref<string | number | null>(null);
const pStatus = ref<string | number | null>('AKTIF');
const pLoading = ref(false);
const muatPerolehan = async () => {
  pLoading.value = true;
  try {
    const r = await medaliAdminApi.perolehan({
      page: pPage.value,
      limit: pSize.value,
      search: pSearch.value || undefined,
      medaliId: pMedali.value ? Number(pMedali.value) : undefined,
      status: pStatus.value ? String(pStatus.value) : undefined,
    });
    perolehan.value = r.data;
    pMeta.value = r.meta;
  } catch (err) {
    toastError(extractErrorMessage(err, 'Gagal memuat perolehan medali'));
  } finally {
    pLoading.value = false;
  }
};
const medaliOptions = computed(() => (ringkasan.value?.medali ?? []).map((m) => ({ value: m.id, label: `${m.kode} · ${m.nama}` })));

const beriOpen = ref(false);
const beri = ref<{ mahasiswaId: number | string | null; medaliId: number | string | null; tingkat: string | number | null; semester: string | number | null; alasan: string }>({
  mahasiswaId: null,
  medaliId: null,
  tingkat: null,
  semester: null,
  alasan: '',
});
const medaliBeri = computed(() => ringkasan.value?.medali.find((m) => m.id === Number(beri.value.medaliId)));
const bukaBeri = () => {
  beri.value = { mahasiswaId: null, medaliId: null, tingkat: null, semester: null, alasan: '' };
  beriOpen.value = true;
};
const cariMahasiswa = async (s: string) => (await medaliAdminApi.cariMahasiswa(s)).map((m) => ({ value: m.id, label: `${m.nim} · ${m.nama}` }));
const simpanBeri = async () => {
  const b = beri.value;
  if (!b.mahasiswaId || !b.medaliId) return toastError('Pilih mahasiswa dan medali');
  if (b.alasan.trim().length < 3) return toastError('Alasan wajib diisi');
  menyimpan.value = true;
  try {
    toastSuccess(
      await medaliAdminApi.beri({
        mahasiswaId: Number(b.mahasiswaId),
        medaliId: Number(b.medaliId),
        tingkat: medaliBeri.value?.bertingkat ? (b.tingkat as KodeTingkat) : null,
        semester: b.semester ? Number(b.semester) : 0,
        alasan: b.alasan.trim(),
      })
    );
    beriOpen.value = false;
    await Promise.all([muatPerolehan(), muatRingkasan()]);
  } catch (err) {
    toastError(extractErrorMessage(err, 'Gagal memberi medali'));
  } finally {
    menyimpan.value = false;
  }
};

const cabutTarget = ref<PerolehanMedali | null>(null);
const alasanCabut = ref('');
const bukaCabut = (p: PerolehanMedali) => {
  cabutTarget.value = p;
  alasanCabut.value = '';
};
const cabutOpen = computed({
  get: () => !!cabutTarget.value,
  set: (v) => {
    if (!v) cabutTarget.value = null;
  },
});
const simpanCabut = async () => {
  if (!cabutTarget.value) return;
  if (alasanCabut.value.trim().length < 3) return toastError('Alasan pencabutan wajib diisi');
  menyimpan.value = true;
  try {
    toastSuccess(await medaliAdminApi.cabut(cabutTarget.value.id, alasanCabut.value.trim()));
    cabutTarget.value = null;
    await Promise.all([muatPerolehan(), muatRingkasan()]);
  } catch (err) {
    toastError(extractErrorMessage(err, 'Gagal mencabut medali'));
  } finally {
    menyimpan.value = false;
  }
};

// ---- Log ----
const LOG_COL: DataTableColumn[] = [
  { key: 'waktu', label: 'Waktu' },
  { key: 'aksi', label: 'Aksi' },
  { key: 'mahasiswa', label: 'Mahasiswa' },
  { key: 'medali', label: 'Medali' },
  { key: 'tingkat', label: 'Tingkat' },
  { key: 'sumber', label: 'Sumber' },
  { key: 'alasan', label: 'Alasan / Keterangan' },
];
const logs = ref<LogMedali[]>([]);
const lMeta = ref<PagingMeta>({ total: 0, page: 1, limit: 20, totalPages: 1 });
const lPage = ref(1);
const lSize = ref(20);
const lSearch = ref('');
const lLoading = ref(false);
const muatLog = async () => {
  lLoading.value = true;
  try {
    const r = await medaliAdminApi.log({ page: lPage.value, limit: lSize.value, search: lSearch.value || undefined });
    logs.value = r.data;
    lMeta.value = r.meta;
  } catch (err) {
    toastError(extractErrorMessage(err, 'Gagal memuat log medali'));
  } finally {
    lLoading.value = false;
  }
};

// ---- Tingkat & poin ----
const poin = ref<Record<string, number>>({});
watch(
  () => ringkasan.value?.tingkat,
  (t) => {
    if (t) poin.value = Object.fromEntries(t.map((x) => [x.kode, x.poin]));
  }
);
const simpanPoin = async () => {
  menyimpan.value = true;
  try {
    await medaliAdminApi.simpanTingkat(TINGKAT_LIST.map((k) => ({ kode: k, poin: Number(poin.value[k]) || 0 })));
    toastSuccess('Poin tingkat disimpan');
    await muatRingkasan();
  } catch (err) {
    toastError(extractErrorMessage(err, 'Gagal menyimpan poin'));
  } finally {
    menyimpan.value = false;
  }
};

// ---- Pemuatan ----
let tunda: ReturnType<typeof setTimeout> | undefined;
watch([pSearch, pMedali, pStatus, pSize], () => {
  clearTimeout(tunda);
  tunda = setTimeout(() => (pPage.value === 1 ? muatPerolehan() : (pPage.value = 1)), 300);
});
watch(pPage, muatPerolehan);
watch([lSearch, lSize], () => {
  clearTimeout(tunda);
  tunda = setTimeout(() => (lPage.value === 1 ? muatLog() : (lPage.value = 1)), 300);
});
watch(lPage, muatLog);
watch(tab, (t) => {
  if (t === 'perolehan' && !perolehan.value.length) muatPerolehan();
  if (t === 'log' && !logs.value.length) muatLog();
});
onMounted(muatRingkasan);
</script>

<template>
  <div>
    <PageHeader title="Medali Mahasiswa" subtitle="Medali & badge otomatis dari IPK, konsistensi nilai, tugas e-learning, kehadiran, dan kelulusan.">
      <template #actions>
        <AppButton v-if="canUpdate" icon="sync" :disabled="menyinkron" @click="sinkronSekarang">{{ menyinkron ? 'Menyinkron...' : 'Sinkron sekarang' }}</AppButton>
      </template>
    </PageHeader>

    <div class="mb-4 rounded-lg border border-outline-variant bg-surface-container-lowest px-4 py-3 text-body-sm text-on-surface-variant flex flex-wrap items-center gap-x-4 gap-y-1">
      <span class="inline-flex items-center gap-1">
        <span class="material-symbols-outlined text-primary" style="font-size: 18px">schedule</span>
        Scheduler menghitung ulang medali dari data nilai, presensi & tugas <b class="text-on-surface">tiap 1 jam</b>.
      </span>
      <span v-if="sinkronTerakhir">
        Terakhir: {{ formatDateTime(sinkronTerakhir.mulai) }} ({{ sinkronTerakhir.pemicu === 'MANUAL' ? `manual${sinkronTerakhir.oleh ? ` · ${sinkronTerakhir.oleh}` : ''}` : 'terjadwal' }})
        · {{ sinkronTerakhir.jumlahMahasiswa }} mahasiswa · {{ sinkronTerakhir.jumlahBaru }} medali baru
        <span v-if="sinkronTerakhir.galat" class="text-error"> · gagal: {{ sinkronTerakhir.galat }}</span>
        <span v-else-if="!sinkronTerakhir.selesai" class="text-primary"> · sedang berjalan</span>
      </span>
      <span v-else>Belum pernah dijalankan.</span>
    </div>

    <div class="flex flex-wrap gap-2 mb-4">
      <button
        v-for="t in TABS"
        :key="t.key"
        type="button"
        class="inline-flex items-center gap-2 px-4 py-2 rounded-md border text-label-md font-medium transition-colors"
        :class="tab === t.key ? 'bg-primary text-on-primary border-primary' : 'bg-surface-container-lowest text-on-surface border-outline-variant hover:bg-surface-container'"
        @click="tab = t.key"
      >
        <span class="material-symbols-outlined" style="font-size: 18px">{{ t.icon }}</span>
        {{ t.label }}
      </button>
    </div>

    <div v-if="error" class="mb-4 px-4 py-3 rounded-md bg-error-container text-on-error-container text-body-sm">{{ error }}</div>

    <!-- Daftar medali -->
    <section v-if="tab === 'medali'" class="space-y-6">
      <div v-if="canCreate" class="flex justify-end">
        <AppButton icon="add" @click="bukaForm()">Tambah Medali</AppButton>
      </div>
      <p v-if="loading && !ringkasan" class="p-6 text-center text-body-sm text-on-surface-variant">Memuat...</p>
      <template v-for="(label, kat) in KATEGORI_LABEL" :key="kat">
        <div v-if="ringkasan?.medali.some((m) => m.kategori === kat)">
          <h3 class="text-label-md font-semibold text-on-surface-variant uppercase tracking-wide mb-2">{{ label }}</h3>
          <div class="rounded-xl border border-outline-variant bg-surface-container-lowest divide-y divide-outline-variant/60">
            <div v-for="m in ringkasan!.medali.filter((x) => x.kategori === kat)" :key="m.id" class="flex flex-wrap sm:flex-nowrap items-center gap-3 px-4 py-3">
              <MedaliIkon :ikon="m.ikon" :warna-pita="m.warnaPita" :tingkat="m.bertingkat ? 'EMAS' : m.tingkat" :abu="!m.isActive" :ukuran="40" />
              <div class="min-w-0 flex-1">
                <p class="font-semibold text-body-sm text-on-surface">
                  <span class="text-on-surface-variant font-normal">{{ m.kode }}</span> · {{ m.nama }}
                </p>
                <p class="text-label-sm text-on-surface-variant">{{ m.kriteria }}</p>
                <p class="text-label-sm text-on-surface-variant">
                  {{ m.bertingkat ? 'Perunggu / Perak / Emas / Berlian: ' : 'Tingkat: ' }}<b class="text-on-surface">{{ ringkasAmbang(m) }}</b>
                  · {{ m.jumlahMahasiswa ?? 0 }} mahasiswa
                </p>
              </div>
              <StatusBadge :variant="m.isActive ? 'success' : 'neutral'" :label="m.isActive ? 'Aktif' : 'Nonaktif'" />
              <div v-if="canUpdate" class="flex gap-1">
                <AppButton variant="secondary" icon="edit" @click="bukaForm(m)">Ubah</AppButton>
                <AppButton variant="ghost" :icon="m.isActive ? 'toggle_on' : 'toggle_off'" @click="toggleAktif(m)">{{ m.isActive ? 'Nonaktifkan' : 'Aktifkan' }}</AppButton>
              </div>
            </div>
          </div>
        </div>
      </template>
    </section>

    <!-- Perolehan -->
    <section v-else-if="tab === 'perolehan'" class="bg-surface-container-lowest border border-outline-variant rounded-lg overflow-hidden">
      <div class="p-4 border-b border-outline-variant flex flex-wrap items-end gap-3">
        <PageSizeSelect v-model="pSize" />
        <div class="w-full sm:w-64"><SelectInput v-model="pMedali" :options="medaliOptions" placeholder="Semua medali" /></div>
        <div class="w-full sm:w-40">
          <SelectInput
            v-model="pStatus"
            :options="[
              { value: 'AKTIF', label: 'Aktif' },
              { value: 'DICABUT', label: 'Dicabut' },
            ]"
            placeholder="Semua status"
          />
        </div>
        <div class="w-full md:w-72 md:ml-auto"><SearchInput v-model="pSearch" placeholder="Cari NIM atau nama..." /></div>
        <AppButton v-if="canCreate" icon="add" @click="bukaBeri">Beri Manual</AppButton>
      </div>
      <DataTable :columns="PEROLEHAN_COL" :items="perolehan" :loading="pLoading" empty-message="Belum ada perolehan medali" :show-actions="canUpdate">
        <template #cell-tanggal="{ item }">{{ formatDateTime(item.tanggal) }}</template>
        <template #cell-mahasiswa="{ item }">
          <span class="block font-medium">{{ item.nama }}</span><span class="text-label-sm text-on-surface-variant">{{ item.nim }}</span>
        </template>
        <template #cell-medali="{ item }">
          <span class="inline-flex items-center gap-2">
            <MedaliIkon :ikon="item.ikon" :warna-pita="item.warnaPita" :tingkat="item.tingkat" :ukuran="24" :abu="!!item.dicabutAt" />
            {{ item.medali }}
          </span>
        </template>
        <template #cell-tingkat="{ item }">{{ namaTingkat(item.tingkat) }}</template>
        <template #cell-semester="{ item }">{{ item.semester || '-' }}</template>
        <template #cell-sumber="{ item }">{{ item.sumber === 'MANUAL' ? `Manual${item.diberiOleh ? ` · ${item.diberiOleh}` : ''}` : 'Otomatis' }}</template>
        <template #cell-keterangan="{ item }"><span class="text-label-sm">{{ item.keterangan || '-' }}</span></template>
        <template #cell-status="{ item }">
          <StatusBadge v-if="!item.dicabutAt" variant="success" label="Aktif" />
          <span v-else class="text-label-sm">
            <StatusBadge variant="danger" label="Dicabut" />
            <span class="block text-on-surface-variant mt-0.5" :title="item.alasanCabut ?? ''">{{ item.alasanCabut }}<template v-if="item.dicabutOleh"> · {{ item.dicabutOleh }}</template></span>
          </span>
        </template>
        <template #actions="{ item }">
          <AppButton v-if="!item.dicabutAt" variant="danger" icon="block" @click="bukaCabut(item)">Cabut</AppButton>
        </template>
      </DataTable>
      <Pagination v-model="pPage" :meta="pMeta" />
    </section>

    <!-- Log -->
    <section v-else-if="tab === 'log'" class="bg-surface-container-lowest border border-outline-variant rounded-lg overflow-hidden">
      <div class="p-4 border-b border-outline-variant flex flex-wrap items-center justify-between gap-3">
        <PageSizeSelect v-model="lSize" />
        <div class="w-full md:w-80"><SearchInput v-model="lSearch" placeholder="Cari NIM, nama, medali..." /></div>
      </div>
      <DataTable :columns="LOG_COL" :items="logs" :loading="lLoading" empty-message="Belum ada log" :show-actions="false">
        <template #cell-waktu="{ item }">{{ formatDateTime(item.waktu) }}</template>
        <template #cell-aksi="{ item }"><StatusBadge :variant="item.aksi === 'BERI' ? 'success' : 'danger'" :label="item.aksi === 'BERI' ? 'Diberi' : 'Dicabut'" /></template>
        <template #cell-mahasiswa="{ item }">{{ item.nim }} · {{ item.nama }}</template>
        <template #cell-medali="{ item }">{{ item.kode }} · {{ item.medali }}</template>
        <template #cell-tingkat="{ item }">{{ namaTingkat(item.tingkat) }}<template v-if="item.semester"> · smt {{ item.semester }}</template></template>
        <template #cell-sumber="{ item }">{{ item.sumber === 'MANUAL' ? `Manual${item.oleh ? ` · ${item.oleh}` : ''}` : 'Otomatis' }}</template>
        <template #cell-alasan="{ item }"><span class="text-label-sm">{{ item.alasan || '-' }}</span></template>
      </DataTable>
      <Pagination v-model="lPage" :meta="lMeta" />
    </section>

    <!-- Tingkat & poin -->
    <section v-else class="max-w-xl rounded-xl border border-outline-variant bg-surface-container-lowest p-4 space-y-3">
      <p class="text-body-sm text-on-surface-variant">Poin dihitung dari tingkat tertinggi tiap medali (medali IPK per semester dijumlah per semester).</p>
      <div v-for="t in ringkasan?.tingkat ?? []" :key="t.kode" class="flex items-center gap-3">
        <MedaliIkon ikon="star" warna-pita="#9aa0a6" :tingkat="t.kode" :ukuran="32" />
        <span class="w-24 font-medium text-body-sm">{{ t.nama }}</span>
        <div class="w-32"><TextInput v-model="poin[t.kode]" type="number" min="0" :disabled="!canUpdate" /></div>
        <span class="text-label-sm text-on-surface-variant">poin</span>
      </div>
      <div v-if="canUpdate" class="flex justify-end"><AppButton icon="save" :disabled="menyimpan" @click="simpanPoin">Simpan Poin</AppButton></div>
    </section>

    <!-- Form medali -->
    <Modal v-model="formOpen" :title="form.id ? `Ubah Medali ${form.kode}` : 'Tambah Medali'" subtitle="Semua angka kriteria bisa diubah tanpa mengubah program." size="lg">
      <form class="space-y-4" @submit.prevent="simpanForm">
        <div class="flex items-start gap-4">
          <MedaliIkon :ikon="form.ikon || 'star'" :warna-pita="form.warnaPita" :tingkat="rumusForm?.bertingkat ? 'EMAS' : (form.tingkat || 'EMAS')" :ukuran="64" />
          <div class="grid sm:grid-cols-2 gap-3 flex-1">
            <TextInput v-if="!form.id" v-model="form.kode" label="Kode" placeholder="mis. TGS-05" required />
            <SelectInput
              v-if="!form.id"
              v-model="form.rumus"
              label="Rumus penghitungan"
              :options="(ringkasan?.rumus ?? []).map((r) => ({ value: r.kode, label: r.label }))"
              required
            />
            <p v-else class="sm:col-span-2 text-label-sm text-on-surface-variant">Rumus: <b class="text-on-surface">{{ rumusForm?.label }}</b></p>
            <TextInput v-model="form.nama" label="Nama medali" required />
            <SelectInput v-model="form.kategori" label="Kategori" :options="Object.entries(KATEGORI_LABEL).map(([value, label]) => ({ value, label }))" :clearable="false" />
          </div>
        </div>
        <TextInput v-model="form.kriteria" label="Kriteria (tampil ke mahasiswa)" required />
        <TextareaInput v-model="form.deskripsi" label="Deskripsi" :rows="2" />

        <div v-if="rumusForm?.bertingkat">
          <p class="font-medium text-label-md mb-2">Ambang per tingkat ({{ rumusForm.satuan }})</p>
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <TextInput v-for="t in TINGKAT_LIST" :key="t" v-model="form.ambang[t]" :label="namaTingkat(t)" type="number" min="1" required />
          </div>
        </div>
        <SelectInput
          v-else-if="rumusForm"
          v-model="form.tingkat"
          label="Tingkat (warna koin)"
          :options="TINGKAT_LIST.map((t) => ({ value: t, label: namaTingkat(t) }))"
          :clearable="false"
        />

        <div v-if="rumusForm?.parameter?.length" class="grid sm:grid-cols-2 gap-3">
          <TextInput
            v-for="k in rumusForm.parameter"
            :key="k"
            v-model="form.parameter[k]"
            :label="LABEL_PARAM[k]?.label ?? k"
            :type="LABEL_PARAM[k]?.type ?? 'text'"
            :step="LABEL_PARAM[k]?.step"
            required
          />
        </div>

        <div class="grid sm:grid-cols-2 gap-3">
          <TextInput v-model="form.ikon" label="Ikon (nama Material Symbol, atau teks:A)" hint="mis. star, schedule, shield, school, teks:A" />
          <label class="block">
            <span class="block font-medium text-label-md text-on-surface mb-2">Warna pita</span>
            <input v-model="form.warnaPita" type="color" class="h-10 w-20 rounded border border-outline-variant bg-transparent" />
          </label>
        </div>
        <label class="inline-flex items-center gap-2 text-body-sm">
          <input v-model="form.isActive" type="checkbox" class="rounded" /> Aktif (dihitung & tampil ke mahasiswa)
        </label>
        <div class="flex justify-end gap-2 pt-2">
          <AppButton variant="secondary" @click="formOpen = false">Batal</AppButton>
          <AppButton type="submit" icon="save" :disabled="menyimpan">{{ menyimpan ? 'Menyimpan...' : 'Simpan' }}</AppButton>
        </div>
      </form>
    </Modal>

    <!-- Beri manual -->
    <Modal v-model="beriOpen" title="Beri Medali Manual" subtitle="Tercatat di log beserta alasan dan nama Anda." size="md">
      <form class="space-y-4" @submit.prevent="simpanBeri">
        <RemoteLookupInput v-model="beri.mahasiswaId" label="Mahasiswa" :search="cariMahasiswa" required placeholder="Ketik NIM atau nama..." />
        <SelectInput v-model="beri.medaliId" label="Medali" :options="medaliOptions" required />
        <SelectInput
          v-if="medaliBeri?.bertingkat"
          v-model="beri.tingkat"
          label="Tingkat"
          :options="TINGKAT_LIST.map((t) => ({ value: t, label: namaTingkat(t) }))"
          required
        />
        <TextInput v-if="medaliBeri?.rumus === 'IPS_SEMESTER'" v-model="beri.semester" label="Semester" type="number" min="1" max="14" />
        <TextareaInput v-model="beri.alasan" label="Alasan" :rows="3" required placeholder="mis. Koreksi data nilai semester 3" />
        <div class="flex justify-end gap-2">
          <AppButton variant="secondary" @click="beriOpen = false">Batal</AppButton>
          <AppButton type="submit" icon="military_tech" :disabled="menyimpan">Beri Medali</AppButton>
        </div>
      </form>
    </Modal>

    <!-- Cabut -->
    <Modal v-model="cabutOpen" title="Cabut Medali" :subtitle="cabutTarget ? `${cabutTarget.medali} (${namaTingkat(cabutTarget.tingkat)}) · ${cabutTarget.nim} ${cabutTarget.nama}` : ''" size="md">
      <form class="space-y-4" @submit.prevent="simpanCabut">
        <p class="text-body-sm text-on-surface-variant">Medali yang dicabut tidak akan diberikan ulang otomatis oleh sistem. Gunakan "Beri Manual" untuk mengembalikannya.</p>
        <TextareaInput v-model="alasanCabut" label="Alasan pencabutan" :rows="3" required placeholder="mis. Kesalahan data nilai / pelanggaran akademik" />
        <div class="flex justify-end gap-2">
          <AppButton variant="secondary" @click="cabutTarget = null">Batal</AppButton>
          <AppButton type="submit" variant="danger" icon="block" :disabled="menyimpan">Cabut Medali</AppButton>
        </div>
      </form>
    </Modal>
  </div>
</template>
