<script setup lang="ts">
import { onMounted, ref } from 'vue';
import PageHeader from '@/components/layout/PageHeader.vue';
import StatusBadge from '@/components/ui/StatusBadge.vue';
import { pengaturanFiturApi, type PengaturanFitur } from '@/api/pengaturanFitur';
import { extractErrorMessage } from '@/api/http';
import { usePermission } from '@/composables/usePermission';
import { MENU } from '@/constants/menuCodes';
import { confirmAction, toastError, toastSuccess } from '@/utils/swal';
import { formatDateTime } from '@/utils/format';

/** Modul Admin → Pengaturan Fitur: nyalakan / matikan fitur opsional aplikasi (mis. Buat soal kuis dengan AI). */
const { canUpdate } = usePermission(MENU.ADMIN_PENGATURAN_FITUR_MANAGEMENT);
const rows = ref<PengaturanFitur[]>([]);
const loading = ref(false);
const error = ref<string | null>(null);
const menyimpan = ref<string | null>(null);

const load = async () => {
  loading.value = true;
  error.value = null;
  try {
    rows.value = await pengaturanFiturApi.list();
  } catch (err) {
    error.value = extractErrorMessage(err, 'Gagal memuat pengaturan fitur');
  } finally {
    loading.value = false;
  }
};

const ubah = async (f: PengaturanFitur) => {
  const aktif = !f.aktif;
  const ok = await confirmAction({
    title: `${aktif ? 'Aktifkan' : 'Nonaktifkan'} fitur?`,
    text: aktif ? `"${f.nama}" akan bisa dipakai kembali.` : `"${f.nama}" tidak akan bisa dipakai sampai diaktifkan lagi.`,
    confirmLabel: aktif ? 'Ya, aktifkan' : 'Ya, nonaktifkan',
  });
  if (!ok) return;
  menyimpan.value = f.kode;
  try {
    const r = await pengaturanFiturApi.setAktif(f.kode, aktif);
    Object.assign(f, r.data);
    toastSuccess(r.message);
    await load();
  } catch (err) {
    toastError(extractErrorMessage(err, 'Gagal menyimpan pengaturan'));
  } finally {
    menyimpan.value = null;
  }
};

onMounted(load);
</script>

<template>
  <div>
    <PageHeader title="Pengaturan Fitur" subtitle="Nyalakan atau matikan fitur opsional aplikasi. Perubahan berlaku untuk semua pengguna dalam ±30 detik." />

    <div v-if="error" class="mb-4 px-4 py-3 rounded-md bg-error-container text-on-error-container text-body-sm">{{ error }}</div>
    <div v-if="loading && !rows.length" class="p-6 text-center text-body-sm text-on-surface-variant">Memuat...</div>
    <div v-else-if="!rows.length && !error" class="p-6 text-center text-body-sm text-on-surface-variant">Belum ada fitur yang bisa diatur.</div>

    <div class="space-y-3">
      <section v-for="f in rows" :key="f.kode" class="rounded-xl border border-outline-variant bg-surface-container-lowest p-4 sm:p-5">
        <div class="flex flex-col sm:flex-row sm:items-start gap-4">
          <div class="flex-1 min-w-0">
            <div class="flex flex-wrap items-center gap-2 mb-1">
              <h3 class="font-semibold text-title-sm text-on-surface">{{ f.nama }}</h3>
              <span v-if="f.modul" class="px-2 py-0.5 rounded-full bg-surface-container text-label-sm text-on-surface-variant">{{ f.modul }}</span>
              <StatusBadge :variant="f.aktif ? 'success' : 'neutral'" :label="f.aktif ? 'Aktif' : 'Nonaktif'" />
            </div>
            <p v-if="f.keterangan" class="text-body-sm text-on-surface-variant">{{ f.keterangan }}</p>
            <p class="mt-2 text-label-sm text-on-surface-variant">
              Terakhir diubah {{ formatDateTime(f.updatedAt) }}<template v-if="f.updater"> oleh {{ f.updater.name }}</template>
            </p>
          </div>
          <button
            type="button"
            role="switch"
            :aria-checked="f.aktif"
            :disabled="!canUpdate || menyimpan === f.kode"
            :title="canUpdate ? (f.aktif ? 'Nonaktifkan' : 'Aktifkan') : 'Anda tidak punya akses mengubah'"
            class="relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            :class="f.aktif ? 'bg-primary' : 'bg-outline-variant'"
            @click="ubah(f)"
          >
            <span class="inline-block h-5 w-5 rounded-full bg-white shadow transition-transform" :class="f.aktif ? 'translate-x-6' : 'translate-x-1'" />
          </button>
        </div>
      </section>
    </div>
  </div>
</template>
