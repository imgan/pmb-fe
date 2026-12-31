<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import TimelinePost from './TimelinePost.vue';
import { mahasiswaElearningApi, type KontenMahasiswa } from '@/api/elearning';
import { extractErrorMessage } from '@/api/http';
import { useMahasiswaAuthStore } from '@/stores/mahasiswaAuth';

/**
 * Beranda / Timeline E-learning mahasiswa — sama dengan beranda dosen tanpa panel "Bagikan": timeline konten kelas
 * yang diikuti, suka & komentar. Klik postingan → halaman kelas yang langsung membuka konten tsb.
 * `batas` = jumlah item (null = semua).
 */
const props = withDefaults(defineProps<{ batas?: number | null }>(), { batas: 15 });
const router = useRouter();
const authStore = useMahasiswaAuthStore();

const konten = ref<KontenMahasiswa[]>([]);
const loading = ref(false);
const error = ref<string | null>(null);
onMounted(async () => {
  loading.value = true;
  try {
    konten.value = await mahasiswaElearningApi.list();
  } catch (err) {
    error.value = extractErrorMessage(err, 'Gagal memuat e-learning');
  } finally {
    loading.value = false;
  }
});

// Tampil `batas` dulu; "Tampilkan lebih banyak" menambah `batas` lagi sampai postingan pertama.
const tambahan = ref(0);
const urut = computed(() => [...konten.value].sort((a, c) => new Date(c.createdAt).getTime() - new Date(a.createdAt).getTime()));
const timeline = computed(() => (props.batas ? urut.value.slice(0, props.batas + tambahan.value) : urut.value));
const sisa = computed(() => urut.value.length - timeline.value.length);
const tampilkanLagi = () => {
  tambahan.value += props.batas ?? 0;
};

const bukaKonten = (k: KontenMahasiswa) => router.push({ name: 'mahasiswa-elearning-kelas', params: { id: k.jadwalKuliahId }, query: { konten: k.id } });
const inisialSaya = computed(() => authStore.mahasiswa?.namaLengkap ?? null);
</script>

<template>
  <div>
    <div v-if="error" class="mb-4 px-3 py-2 rounded-md bg-error-container text-on-error-container text-body-sm">{{ error }}</div>
    <div v-if="loading" class="p-8 text-center text-body-sm text-on-surface-variant">Memuat...</div>

    <div v-else class="space-y-5 min-w-0">
      <h2 class="flex items-center gap-2 text-headline-sm font-semibold text-on-surface">
        <span class="material-symbols-outlined" style="font-size: 22px">segment</span>Timeline
      </h2>

      <div v-if="!timeline.length" class="p-8 text-center text-body-sm text-on-surface-variant bg-surface-container-lowest border border-outline-variant rounded-xl">
        Belum ada materi, video, kuis, atau tugas dari dosen di kelas Anda.
      </div>
      <TimelinePost
        v-for="k in timeline"
        :key="k.id"
        portal="mahasiswa"
        :konten="k"
        :mata-kuliah="k.kelas.namaMataKuliah"
        :kelas-nama="k.kelas.kelas"
        :inisial-saya="inisialSaya"
        @buka="bukaKonten(k)"
      />
      <div v-if="sisa > 0" class="text-center">
        <button
          type="button"
          class="px-4 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-label-md font-semibold text-primary hover:border-primary transition"
          @click="tampilkanLagi"
        >
          Tampilkan lebih banyak ({{ sisa }} lagi)
        </button>
      </div>
      <div v-else-if="batas && urut.length > batas" class="text-center text-label-sm text-on-surface-variant">Sudah sampai postingan pertama.</div>
    </div>
  </div>
</template>
