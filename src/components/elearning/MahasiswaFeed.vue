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

const timeline = computed(() => {
  const urut = [...konten.value].sort((a, c) => new Date(c.createdAt).getTime() - new Date(a.createdAt).getTime());
  return props.batas ? urut.slice(0, props.batas) : urut;
});
const terpotong = computed(() => !!props.batas && konten.value.length > props.batas);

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
      <div v-if="terpotong" class="text-center">
        <RouterLink :to="{ name: 'mahasiswa-elearning-timeline' }" class="text-label-md font-semibold text-primary hover:underline">Lihat timeline lengkap →</RouterLink>
      </div>
    </div>
  </div>
</template>
