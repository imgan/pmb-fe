<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import PageHeader from '@/components/layout/PageHeader.vue';
import AppButton from '@/components/ui/AppButton.vue';
import Modal from '@/components/ui/Modal.vue';
import StatusBadge from '@/components/ui/StatusBadge.vue';
import TextInput from '@/components/ui/TextInput.vue';
import TextareaInput from '@/components/ui/TextareaInput.vue';
import CheckboxToggle from '@/components/ui/CheckboxToggle.vue';
import RowActions from '@/components/ui/RowActions.vue';
import { panduanDosenApi, type PanduanDosen } from '@/api/panduanDosen';
import { extractErrorMessage } from '@/api/http';
import { usePermission } from '@/composables/usePermission';
import { MENU } from '@/constants/menuCodes';
import { confirmAction, toastError, toastSuccess } from '@/utils/swal';

/**
 * Modul Admin → Panduan Dosen: kelola popup panduan yang muncul saat dosen login
 * (cara input nilai, isi kehadiran & mulai kelas, buat materi/tugas). Bisa dinyalakan/dimatikan & diurutkan.
 */
const { canCreate, canUpdate, canDelete } = usePermission(MENU.ADMIN_PANDUAN_DOSEN_MANAGEMENT);
const rows = ref<PanduanDosen[]>([]);
const loading = ref(false);
const error = ref<string | null>(null);
const menyimpan = ref<number | null>(null);

const load = async () => {
  loading.value = true;
  error.value = null;
  try {
    rows.value = await panduanDosenApi.list();
  } catch (err) {
    error.value = extractErrorMessage(err, 'Gagal memuat panduan dosen');
  } finally {
    loading.value = false;
  }
};
onMounted(load);

const toggleAktif = async (p: PanduanDosen) => {
  const aktif = !p.aktif;
  menyimpan.value = p.id;
  try {
    await panduanDosenApi.update(p.id, { aktif });
    p.aktif = aktif;
    toastSuccess(aktif ? 'Panduan diaktifkan' : 'Panduan dinonaktifkan');
  } catch (err) {
    toastError(extractErrorMessage(err, 'Gagal mengubah status'));
  } finally {
    menyimpan.value = null;
  }
};

// Ubah urutan (naik/turun) dengan menukar nilai urutan antar baris bersebelahan.
const pindah = async (i: number, arah: -1 | 1) => {
  const a = rows.value[i];
  const b = rows.value[i + arah];
  if (!a || !b) return;
  menyimpan.value = a.id;
  try {
    await Promise.all([panduanDosenApi.update(a.id, { urutan: b.urutan }), panduanDosenApi.update(b.id, { urutan: a.urutan })]);
    await load();
  } catch (err) {
    toastError(extractErrorMessage(err, 'Gagal mengubah urutan'));
  } finally {
    menyimpan.value = null;
  }
};

// ---- Form tambah / ubah ----
const formOpen = ref(false);
const editId = ref<number | null>(null);
const form = reactive({ kode: '', judul: '', ikon: '', konten: '', urutan: 0, aktif: true });
const formError = ref<string | null>(null);
const submitting = ref(false);

const openCreate = () => {
  editId.value = null;
  Object.assign(form, { kode: '', judul: '', ikon: 'help', konten: '', urutan: (rows.value.at(-1)?.urutan ?? 0) + 1, aktif: true });
  formError.value = null;
  formOpen.value = true;
};
const openEdit = (p: PanduanDosen) => {
  editId.value = p.id;
  Object.assign(form, { kode: p.kode, judul: p.judul, ikon: p.ikon ?? '', konten: p.konten, urutan: p.urutan, aktif: p.aktif });
  formError.value = null;
  formOpen.value = true;
};

const submit = async () => {
  if (!form.judul.trim() || !form.konten.trim()) {
    formError.value = 'Judul dan isi panduan wajib diisi.';
    return;
  }
  submitting.value = true;
  formError.value = null;
  try {
    if (editId.value) {
      await panduanDosenApi.update(editId.value, { judul: form.judul, ikon: form.ikon || null, konten: form.konten, urutan: form.urutan, aktif: form.aktif });
      toastSuccess('Panduan diperbarui');
    } else {
      await panduanDosenApi.create({ kode: form.kode, judul: form.judul, ikon: form.ikon || null, konten: form.konten, urutan: form.urutan, aktif: form.aktif });
      toastSuccess('Panduan dibuat');
    }
    formOpen.value = false;
    await load();
  } catch (err) {
    formError.value = extractErrorMessage(err, 'Gagal menyimpan panduan');
  } finally {
    submitting.value = false;
  }
};

const hapus = async (p: PanduanDosen) => {
  const ok = await confirmAction({ title: 'Hapus panduan?', text: `"${p.judul}" akan dihapus permanen.`, confirmLabel: 'Ya, hapus' });
  if (!ok) return;
  try {
    await panduanDosenApi.remove(p.id);
    toastSuccess('Panduan dihapus');
    await load();
  } catch (err) {
    toastError(extractErrorMessage(err, 'Gagal menghapus panduan'));
  }
};

const jumlahLangkah = (konten: string) => konten.split('\n').map((s) => s.trim()).filter(Boolean).length;
</script>

<template>
  <div>
    <PageHeader
      title="Panduan Dosen"
      subtitle="Popup panduan yang muncul saat dosen login (cara input nilai, isi kehadiran & mulai kelas, buat materi/tugas). Nyalakan/matikan & atur urutannya."
    >
      <template #actions>
        <AppButton v-if="canCreate" icon="add" @click="openCreate">Tambah Panduan</AppButton>
      </template>
    </PageHeader>

    <div v-if="error" class="mb-4 px-4 py-3 rounded-md bg-error-container text-on-error-container text-body-sm">{{ error }}</div>
    <div v-if="loading && !rows.length" class="p-6 text-center text-body-sm text-on-surface-variant">Memuat...</div>

    <div v-else class="space-y-3">
      <div v-if="!rows.length" class="p-6 text-center text-body-sm text-on-surface-variant bg-surface-container-lowest border border-outline-variant rounded-lg">
        Belum ada panduan.
      </div>
      <section
        v-for="(p, i) in rows"
        :key="p.id"
        class="rounded-xl border border-outline-variant bg-surface-container-lowest p-4 flex items-start gap-3"
        :class="{ 'opacity-60': !p.aktif }"
      >
        <!-- Urutan + tombol naik/turun -->
        <div class="flex flex-col items-center gap-1 pt-1">
          <button type="button" class="text-on-surface-variant hover:text-primary disabled:opacity-30" :disabled="i === 0 || !canUpdate || menyimpan === p.id" title="Naikkan" @click="pindah(i, -1)">
            <span class="material-symbols-outlined" style="font-size: 20px">keyboard_arrow_up</span>
          </button>
          <span class="w-7 h-7 rounded-full bg-primary-container text-on-primary-container text-label-md font-bold flex items-center justify-center">{{ i + 1 }}</span>
          <button type="button" class="text-on-surface-variant hover:text-primary disabled:opacity-30" :disabled="i === rows.length - 1 || !canUpdate || menyimpan === p.id" title="Turunkan" @click="pindah(i, 1)">
            <span class="material-symbols-outlined" style="font-size: 20px">keyboard_arrow_down</span>
          </button>
        </div>

        <span class="material-symbols-outlined text-primary bg-primary-container/50 rounded-lg p-2 shrink-0" style="font-size: 24px">{{ p.ikon || 'help' }}</span>

        <div class="min-w-0 flex-1">
          <div class="flex items-center gap-2 flex-wrap">
            <h3 class="font-semibold text-on-surface">{{ p.judul }}</h3>
            <StatusBadge :label="p.aktif ? 'Tampil' : 'Disembunyikan'" :variant="p.aktif ? 'success' : 'neutral'" />
            <span class="text-label-sm text-on-surface-variant">{{ jumlahLangkah(p.konten) }} langkah · kode {{ p.kode }}</span>
          </div>
          <ol class="mt-2 ml-5 list-decimal text-body-sm text-on-surface-variant space-y-0.5">
            <li v-for="(l, k) in p.konten.split('\n').map((s) => s.trim()).filter(Boolean)" :key="k">{{ l }}</li>
          </ol>
        </div>

        <div class="flex items-center gap-2 shrink-0">
          <button
            v-if="canUpdate"
            type="button"
            class="text-on-surface-variant hover:text-primary transition-colors"
            :title="p.aktif ? 'Sembunyikan dari dosen' : 'Tampilkan ke dosen'"
            :disabled="menyimpan === p.id"
            @click="toggleAktif(p)"
          >
            <span class="material-symbols-outlined" style="font-size: 22px">{{ p.aktif ? 'visibility' : 'visibility_off' }}</span>
          </button>
          <RowActions :can-update="canUpdate" :can-delete="canDelete" @edit="openEdit(p)" @delete="hapus(p)" />
        </div>
      </section>
    </div>

    <Modal v-model="formOpen" :title="editId ? 'Ubah Panduan' : 'Tambah Panduan'" size="lg">
      <form class="space-y-4" @submit.prevent="submit">
        <div v-if="formError" class="px-3 py-2 rounded-md bg-error-container text-on-error-container text-body-sm">{{ formError }}</div>
        <TextInput v-if="!editId" v-model="form.kode" label="Kode" required placeholder="mis. INPUT_NILAI" hint="Pengenal unik, huruf besar tanpa spasi." />
        <TextInput v-model="form.judul" label="Judul" required placeholder="mis. Cara Input Nilai UTS / Tugas / UAS" />
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <TextInput v-model="form.ikon" label="Ikon (Material Symbol)" placeholder="mis. grading" hint="Nama ikon Material Symbols." />
          <TextInput v-model.number="form.urutan" label="Urutan" type="number" />
        </div>
        <TextareaInput v-model="form.konten" label="Isi panduan (satu langkah per baris)" :rows="7" required placeholder="Langkah 1&#10;Langkah 2&#10;Langkah 3" />
        <CheckboxToggle v-model="form.aktif" label="Tampilkan ke dosen" description="Jika mati, popup ini tidak muncul saat dosen login." />
      </form>
      <template #footer>
        <AppButton variant="secondary" @click="formOpen = false">Batal</AppButton>
        <AppButton :disabled="submitting" @click="submit">{{ submitting ? 'Menyimpan...' : 'Simpan' }}</AppButton>
      </template>
    </Modal>
  </div>
</template>
