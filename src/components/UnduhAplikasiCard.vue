<script setup lang="ts">
import { useKampusStore } from '@/stores/kampus';

/**
 * Kartu unduh aplikasi mobile SMART Mahasiswa (APK disajikan pmb-be di /download).
 * Dipakai di halaman login LMS & sidebar E-learning mahasiswa. `ringkas` = tata letak sempit (sidebar).
 */
withDefaults(defineProps<{ ringkas?: boolean }>(), { ringkas: false });

const kampusStore = useKampusStore();
kampusStore.load();

// Asal server backend (tanpa /api).
const unduhBase = String(import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/api\/?$/, '');
const APK_ARM64 = `${unduhBase}/download/smart-mahasiswa-arm64.apk`;
const APK_UNIVERSAL = `${unduhBase}/download/smart-mahasiswa-universal.apk`;
</script>

<template>
  <div class="rounded-2xl border border-outline-variant bg-gradient-to-br from-primary-container/70 to-surface-container-lowest p-4 shadow-sm">
    <div class="flex items-center gap-3">
      <img
        v-if="kampusStore.kampus?.faviconUrl"
        :src="kampusStore.kampus.faviconUrl"
        alt="Lambang Politeknik"
        class="object-contain shrink-0 rounded-xl bg-white shadow-sm"
        :class="ringkas ? 'w-10 h-10' : 'w-12 h-12'"
      />
      <span v-else class="material-symbols-outlined text-primary shrink-0" style="font-size: 36px">phone_android</span>
      <div class="min-w-0">
        <p class="text-label-md font-semibold text-on-surface leading-tight">{{ ringkas ? 'Aplikasi Mobile' : 'Aplikasi SMART Mahasiswa' }}</p>
        <p class="text-label-sm text-on-surface-variant leading-snug mt-0.5">
          {{ ringkas ? 'Belajar & presensi dari HP Android.' : 'Jadwal, presensi, tugas LMS & nilai langsung di HP Android.' }}
        </p>
      </div>
    </div>
    <!-- ringkas: 2 kolom di HP (lebar penuh), 1 kolom di sidebar desktop yang sempit. -->
    <div class="mt-3 grid gap-2" :class="ringkas ? 'grid-cols-2 lg:grid-cols-1' : 'grid-cols-2'">
      <a :href="APK_ARM64" download class="flex flex-col items-center justify-center rounded-lg bg-primary text-on-primary px-2 py-2 hover:opacity-90">
        <span class="flex items-center gap-1 text-label-md font-semibold">
          <span class="material-symbols-outlined" style="font-size: 18px">download</span>Unduh APK
        </span>
        <span class="text-[11px] opacity-80">Android 64-bit · 20 MB</span>
      </a>
      <a
        :href="APK_UNIVERSAL"
        download
        class="flex flex-col items-center justify-center rounded-lg border border-primary text-primary px-2 py-2 hover:bg-primary-container/50"
      >
        <span class="flex items-center gap-1 text-label-md font-semibold">
          <span class="material-symbols-outlined" style="font-size: 18px">download</span>Versi Universal
        </span>
        <span class="text-[11px] opacity-80">Semua HP · 56 MB</span>
      </a>
    </div>
  </div>
</template>
