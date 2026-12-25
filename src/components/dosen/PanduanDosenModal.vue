<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import Modal from '@/components/ui/Modal.vue';
import { dosenPanduanApi, type PanduanDosenItem } from '@/api/dosenPanduan';

/**
 * Popup panduan dosen (cara input nilai, isi kehadiran & mulai kelas, buat materi/tugas).
 * Muncul otomatis saat login kecuali dosen mencentang "Jangan tampilkan lagi hari ini".
 * Daftar & urutan panduan diatur admin (Modul Admin → Panduan Dosen).
 */
const DISMISS_KEY = 'panduan_dosen_dismiss';
const hariIni = () => new Date().toISOString().slice(0, 10);

const panduan = ref<PanduanDosenItem[]>([]);
const open = ref(false);
const indeks = ref(0);
const janganTampil = ref(false);

const aktif = computed(() => panduan.value[indeks.value] ?? null);
const langkah = computed(() =>
  (aktif.value?.konten ?? '')
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean)
);
const terakhir = computed(() => indeks.value >= panduan.value.length - 1);

const buka = (paksa = true) => {
  if (!panduan.value.length) return;
  if (!paksa && localStorage.getItem(DISMISS_KEY) === hariIni()) return;
  indeks.value = 0;
  janganTampil.value = false;
  open.value = true;
};

const tutup = () => {
  if (janganTampil.value) {
    try {
      localStorage.setItem(DISMISS_KEY, hariIni());
    } catch {
      /* localStorage mungkin tidak tersedia */
    }
  }
  open.value = false;
};

const berikutnya = () => {
  if (terakhir.value) tutup();
  else indeks.value += 1;
};
const sebelumnya = () => {
  if (indeks.value > 0) indeks.value -= 1;
};

onMounted(async () => {
  try {
    panduan.value = await dosenPanduanApi.list();
    buka(false);
  } catch {
    /* panduan gagal dimuat — abaikan, tidak mengganggu dosen */
  }
});

defineExpose({ buka: () => buka(true), adaPanduan: computed(() => panduan.value.length > 0) });
</script>

<template>
  <Modal v-model="open" :title="aktif?.judul ?? 'Panduan'" size="md" @update:model-value="(v) => !v && tutup()">
    <div v-if="aktif" class="space-y-4">
      <div class="flex items-center gap-3">
        <span class="material-symbols-outlined text-primary bg-primary-container/50 rounded-xl p-2.5 shrink-0" style="font-size: 28px">{{ aktif.ikon || 'help' }}</span>
        <p class="text-label-md text-on-surface-variant">Panduan {{ indeks + 1 }} dari {{ panduan.length }}</p>
      </div>

      <ol class="ml-1 space-y-2">
        <li v-for="(l, i) in langkah" :key="i" class="flex gap-3">
          <span class="w-6 h-6 shrink-0 rounded-full bg-primary text-on-primary text-label-sm font-bold flex items-center justify-center">{{ i + 1 }}</span>
          <span class="text-body-md text-on-surface pt-0.5">{{ l }}</span>
        </li>
      </ol>

      <!-- Indikator titik -->
      <div class="flex items-center justify-center gap-1.5 pt-1">
        <button
          v-for="(p, i) in panduan"
          :key="p.id"
          type="button"
          class="h-2 rounded-full transition-all"
          :class="i === indeks ? 'w-5 bg-primary' : 'w-2 bg-outline-variant'"
          :title="p.judul"
          @click="indeks = i"
        />
      </div>
    </div>

    <template #footer>
      <label class="flex items-center gap-2 mr-auto text-label-md text-on-surface-variant cursor-pointer select-none">
        <input v-model="janganTampil" type="checkbox" class="w-4 h-4 accent-primary" />
        Jangan tampilkan lagi hari ini
      </label>
      <button
        v-if="indeks > 0"
        type="button"
        class="px-4 py-2 rounded-lg border border-outline-variant text-label-md font-semibold hover:bg-surface-container"
        @click="sebelumnya"
      >
        Kembali
      </button>
      <button type="button" class="px-4 py-2 rounded-lg bg-primary text-on-primary text-label-md font-semibold hover:opacity-90" @click="berikutnya">
        {{ terakhir ? 'Selesai' : 'Lanjut' }}
      </button>
    </template>
  </Modal>
</template>
