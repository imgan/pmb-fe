<script setup lang="ts">
import { onMounted, ref } from 'vue';
import PageHeader from '@/components/layout/PageHeader.vue';
import AppButton from '@/components/ui/AppButton.vue';
import { apkUnduhanApi, type ApkUnduhanStat } from '@/api/apkUnduhan';
import { extractErrorMessage } from '@/api/http';

/** Modul Admin → Unduhan Aplikasi: berapa kali APK SMART Mahasiswa diunduh (per berkas & total). */
const stat = ref<ApkUnduhanStat | null>(null);
const loading = ref(true);
const error = ref<string | null>(null);

const unduhBase = String(import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/api\/?$/, '');

const muat = async () => {
  loading.value = true;
  error.value = null;
  try {
    stat.value = await apkUnduhanApi.stat();
  } catch (err) {
    error.value = extractErrorMessage(err, 'Gagal memuat statistik unduhan');
  } finally {
    loading.value = false;
  }
};
onMounted(muat);

const ukuranMB = (b: number | null) => (b == null ? '-' : `${(b / 1024 / 1024).toFixed(1)} MB`);
const waktu = (iso: string | null) =>
  iso == null ? 'Belum pernah' : new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
</script>

<template>
  <div>
    <PageHeader title="Unduhan Aplikasi" subtitle="Statistik berapa kali APK SMART Mahasiswa diunduh (dari login LMS, dashboard, & e-learning)." />

    <div class="flex justify-end mb-4">
      <AppButton variant="secondary" icon="refresh" :disabled="loading" @click="muat">{{ loading ? 'Memuat...' : 'Muat ulang' }}</AppButton>
    </div>

    <div v-if="error" class="mb-4 px-3 py-2 rounded-md bg-error-container text-on-error-container text-body-sm">{{ error }}</div>
    <div v-if="loading && !stat" class="text-body-sm text-on-surface-variant">Memuat data...</div>

    <template v-else-if="stat">
      <!-- Total -->
      <section class="rounded-xl border border-outline-variant bg-gradient-to-br from-primary-container/60 to-surface-container-lowest p-5 mb-5 flex items-center gap-4">
        <span class="material-symbols-outlined text-primary bg-surface-container-lowest rounded-full p-3" style="font-size: 30px">download_for_offline</span>
        <div>
          <p class="text-[2.5rem] md:text-display-lg font-bold text-primary leading-none">{{ stat.total.toLocaleString('id-ID') }}</p>
          <p class="text-body-md text-on-surface-variant mt-1">total unduhan APK</p>
        </div>
      </section>

      <!-- Per berkas -->
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <section v-for="b in stat.berkas" :key="b.berkas" class="rounded-xl border border-outline-variant bg-surface-container-lowest overflow-hidden">
          <div class="px-4 py-3 bg-primary text-on-primary flex items-center gap-2">
            <span class="material-symbols-outlined" style="font-size: 20px">android</span>
            <span class="text-label-md font-medium">{{ b.label }}</span>
            <span v-if="!b.tersedia" class="ml-auto text-label-sm bg-error text-on-error px-2 py-0.5 rounded-full">file belum ada</span>
          </div>
          <div class="p-5">
            <p class="text-headline-lg font-bold text-on-surface leading-none">{{ b.jumlah.toLocaleString('id-ID') }}<span class="text-body-md font-normal text-on-surface-variant"> kali diunduh</span></p>
            <dl class="mt-4 space-y-1.5 text-body-sm">
              <div class="flex gap-2"><dt class="w-28 shrink-0 text-on-surface-variant">Ukuran</dt><dd>: {{ ukuranMB(b.ukuran) }}</dd></div>
              <div class="flex gap-2"><dt class="w-28 shrink-0 text-on-surface-variant">Unduhan terakhir</dt><dd>: {{ waktu(b.terakhirAt) }}</dd></div>
              <div class="flex gap-2"><dt class="w-28 shrink-0 text-on-surface-variant">Nama berkas</dt><dd class="break-all">: {{ b.berkas }}</dd></div>
            </dl>
            <a
              :href="`${unduhBase}/download/${b.berkas}`"
              download
              class="mt-4 inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-primary text-primary text-label-md font-semibold hover:bg-primary-container/50"
            >
              <span class="material-symbols-outlined" style="font-size: 18px">download</span>Unduh berkas ini
            </a>
          </div>
        </section>
      </div>

      <p class="mt-5 text-label-sm text-on-surface-variant">
        Angka dihitung setiap berkas APK diunduh dari server. Membangun ulang (mengganti) file APK tidak mengatur ulang angka ini.
      </p>
    </template>
  </div>
</template>
