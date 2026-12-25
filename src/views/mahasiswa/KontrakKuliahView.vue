<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import StatusBadge from '@/components/ui/StatusBadge.vue';
import DokumenPreviewModal from '@/components/ui/DokumenPreviewModal.vue';
import { mahasiswaKontrakKuliahApi, type KontrakKuliahKelas } from '@/api/kontrakKuliah';
import { extractErrorMessage } from '@/api/http';
import type { NamedBlob } from '@/utils/download';
import { toastError } from '@/utils/swal';

/** Kontrak Kuliah (portal mahasiswa): mata kuliah di KRS per tahun akademik + kontrak perkuliahan dari dosennya. */
const items = ref<KontrakKuliahKelas[]>([]);
const loading = ref(true);
const error = ref<string | null>(null);
const membuka = ref<number | null>(null);

onMounted(async () => {
  try {
    items.value = await mahasiswaKontrakKuliahApi.list();
  } catch (err) {
    error.value = extractErrorMessage(err, 'Gagal memuat kontrak kuliah');
  } finally {
    loading.value = false;
  }
});

// Data sudah terurut terbaru dulu dari server; kelompokkan per tahun akademik.
const grup = computed(() => {
  const map = new Map<string, KontrakKuliahKelas[]>();
  items.value.forEach((k) => {
    const kunci = k.tahunAjaran ?? 'Tanpa Tahun Akademik';
    map.set(kunci, [...(map.get(kunci) ?? []), k]);
  });
  return [...map.entries()].map(([tahun, list]) => ({ tahun, list, tersedia: list.filter((k) => k.kontrak).length }));
});

// Lihat = popup pratinjau yang bisa di-scroll (PDF / Word).
const pratinjau = ref<(NamedBlob & { kelas: KontrakKuliahKelas }) | null>(null);
const pratinjauBuka = ref(false);
const lihat = async (k: KontrakKuliahKelas) => {
  membuka.value = k.jadwalKuliahId;
  try {
    pratinjau.value = { ...(await mahasiswaKontrakKuliahApi.file(k.jadwalKuliahId)), kelas: k };
    pratinjauBuka.value = true;
  } catch (err) {
    toastError(extractErrorMessage(err, 'Gagal membuka kontrak kuliah'));
  } finally {
    membuka.value = null;
  }
};
</script>

<template>
  <div>
    <header class="mb-6">
      <h1 class="font-semibold text-headline-lg-mobile md:text-headline-lg text-primary">Kontrak Kuliah</h1>
      <p class="text-body-md text-on-surface-variant mt-1">Kontrak perkuliahan setiap mata kuliah di KRS Anda, diunggah oleh dosen pengampu.</p>
    </header>

    <div v-if="loading" class="py-16 text-center text-on-surface-variant">Memuat data...</div>
    <div v-else-if="error" class="px-3 py-2 rounded-md bg-error-container text-on-error-container text-body-sm">{{ error }}</div>
    <div v-else-if="!items.length" class="py-16 text-center text-on-surface-variant">Belum ada mata kuliah di KRS Anda.</div>

    <section v-for="g in grup" :key="g.tahun" class="mb-6 bg-surface-container-lowest border border-outline-variant rounded-lg overflow-hidden">
      <div class="px-4 py-3 bg-primary text-on-primary flex items-center justify-between gap-3">
        <span class="text-label-md font-medium">Tahun Akademik {{ g.tahun }}</span>
        <span class="text-label-sm">{{ g.tersedia }} dari {{ g.list.length }} kontrak tersedia</span>
      </div>
      <ul class="divide-y divide-outline-variant">
        <li v-for="k in g.list" :key="k.jadwalKuliahId" class="px-4 py-3 flex flex-col md:flex-row md:items-center gap-3">
          <div class="flex-1 min-w-0">
            <p class="font-medium text-on-surface">{{ k.namaMataKuliah }}</p>
            <p class="text-body-sm text-on-surface-variant">
              {{ k.kodeMataKuliah }} · Kelas {{ k.kelas }}<template v-if="k.sks"> · {{ k.sks }} SKS</template> · {{ k.dosen }}
            </p>
          </div>
          <button
            v-if="k.kontrak"
            type="button"
            :disabled="membuka === k.jadwalKuliahId"
            class="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md bg-primary text-on-primary text-label-md hover:opacity-90 disabled:opacity-60"
            @click="lihat(k)"
          >
            <span class="material-symbols-outlined" style="font-size: 18px">description</span>
            {{ membuka === k.jadwalKuliahId ? 'Membuka...' : 'Lihat Kontrak' }}
          </button>
          <StatusBadge v-else variant="neutral" label="Belum diunggah dosen" />
        </li>
      </ul>
    </section>

    <DokumenPreviewModal
      v-model="pratinjauBuka"
      title="Kontrak Kuliah"
      :subtitle="pratinjau ? `${pratinjau.kelas.namaMataKuliah} · Kelas ${pratinjau.kelas.kelas} · ${pratinjau.kelas.dosen}` : ''"
      :blob="pratinjau?.blob ?? null"
      :filename="pratinjau?.kelas.kontrak?.fileName ?? pratinjau?.filename ?? 'kontrak-kuliah'"
    />
  </div>
</template>
