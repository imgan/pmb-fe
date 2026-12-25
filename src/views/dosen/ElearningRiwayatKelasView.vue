<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import PageHeader from '@/components/layout/PageHeader.vue';
import ElearningShell from '@/components/elearning/ElearningShell.vue';
import MataKuliahIlustrasi from '@/components/elearning/MataKuliahIlustrasi.vue';
import { dosenElearningApi, type RiwayatKelasPeriode } from '@/api/elearning';
import { extractErrorMessage } from '@/api/http';
import { formatDateTime } from '@/utils/format';

/**
 * E-learning → Riwayat Kelas (dosen): kelas yang diampu pada semester yang sudah tidak aktif, per tahun ajaran.
 * Saat pergantian semester, kelas lama pindah ke sini; kelas semester baru tampil di My Class.
 */
const periode = ref<RiwayatKelasPeriode[]>([]);
const loading = ref(false);
const error = ref<string | null>(null);
const cari = ref('');
const terbuka = ref<number | null>(null);

onMounted(async () => {
  loading.value = true;
  try {
    periode.value = await dosenElearningApi.riwayatKelas();
    terbuka.value = periode.value[0]?.id ?? null;
  } catch (err) {
    error.value = extractErrorMessage(err, 'Gagal memuat riwayat kelas');
  } finally {
    loading.value = false;
  }
});

const totalKelas = computed(() => periode.value.reduce((n, p) => n + p.kelas.length, 0));
const tampil = computed(() => {
  const q = cari.value.trim().toLowerCase();
  if (!q) return periode.value;
  return periode.value
    .map((p) => ({ ...p, kelas: p.kelas.filter((k) => [k.namaMataKuliah, k.kodeMataKuliah, k.kelas].some((v) => v.toLowerCase().includes(q))) }))
    .filter((p) => p.kelas.length);
});
const dibuka = (id: number) => !!cari.value.trim() || terbuka.value === id;
const toggle = (id: number) => (terbuka.value = terbuka.value === id ? null : id);
</script>

<template>
  <div>
    <PageHeader title="Riwayat Kelas" subtitle="Kelas yang Anda ampu pada semester sebelumnya. Materi, nilai, dan laporan tugasnya tetap bisa dibuka." />
    <ElearningShell>
      <div v-if="error" class="mb-4 px-3 py-2 rounded-md bg-error-container text-on-error-container text-body-sm">{{ error }}</div>
      <div v-if="loading" class="p-8 text-center text-body-sm text-on-surface-variant">Memuat riwayat kelas...</div>
      <div v-else-if="!periode.length" class="p-8 text-center text-body-sm text-on-surface-variant bg-surface-container-lowest border border-outline-variant rounded-lg">
        Belum ada kelas dari semester sebelumnya. Setelah pergantian semester, kelas lama otomatis pindah ke sini.
      </div>
      <template v-else>
        <div class="mb-4 flex flex-col sm:flex-row sm:items-center gap-3">
          <p class="text-body-sm text-on-surface-variant">{{ totalKelas }} kelas di {{ periode.length }} semester</p>
          <input
            v-model="cari"
            class="sm:ml-auto w-full sm:w-80 px-3 py-2 border border-outline-variant rounded-md bg-surface-container-lowest text-body-sm"
            placeholder="Cari mata kuliah, kode, atau kelas..."
          />
        </div>
        <p v-if="!tampil.length" class="p-6 text-center text-body-sm text-on-surface-variant">Tidak ada kelas yang cocok.</p>

        <section v-for="p in tampil" :key="p.id" class="mb-4 rounded-lg border border-outline-variant bg-surface-container-lowest">
          <button type="button" class="w-full flex items-center gap-3 px-4 py-3 text-left" @click="toggle(p.id)">
            <span class="material-symbols-outlined text-primary">history_edu</span>
            <span class="font-semibold text-on-surface">TA {{ p.nama ?? '-' }}</span>
            <span class="text-label-sm text-on-surface-variant">{{ p.kelas.length }} kelas</span>
            <span class="ml-auto material-symbols-outlined text-on-surface-variant">{{ dibuka(p.id) ? 'expand_less' : 'expand_more' }}</span>
          </button>
          <div v-if="dibuka(p.id)" class="border-t border-outline-variant p-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            <div v-for="k in p.kelas" :key="k.id" class="rounded-lg border border-outline-variant p-4 flex flex-col">
              <div class="flex items-start gap-3">
                <MataKuliahIlustrasi :nama="k.namaMataKuliah" :kode="k.kodeMataKuliah" :ikon="k.ikon" ukuran="sm" />
                <div class="min-w-0 flex-1">
                  <p class="font-semibold text-on-surface">{{ k.namaMataKuliah }}</p>
                  <p class="text-label-sm text-on-surface-variant">{{ k.kodeMataKuliah }} · Kelas {{ k.kelas }} · {{ k.sks ?? '-' }} SKS · {{ k.peserta }} mahasiswa</p>
                  <p class="mt-1 text-label-sm text-on-surface-variant">
                    {{ k.peran === 'KOORDINATOR' ? 'Koordinator' : 'Pengampu' }} · {{ k.pertemuan ?? 0 }} pertemuan ·
                    {{ k.kontenTerakhir ? `konten terakhir ${formatDateTime(k.kontenTerakhir)}` : 'tanpa konten' }}
                  </p>
                </div>
              </div>
              <p class="mt-3 text-label-sm text-on-surface-variant">
                {{ k.jumlah.materi }} materi · {{ k.jumlah.video }} video · {{ k.jumlah.kuis }} kuis · {{ k.jumlah.tugas ?? 0 }} tugas
                <span v-if="k.tugasBelumDinilai" class="font-medium text-[#7a5200]"> · {{ k.tugasBelumDinilai }} belum dinilai</span>
              </p>
              <div class="mt-3 pt-3 border-t border-outline-variant flex flex-wrap gap-2 text-label-md">
                <RouterLink :to="{ name: 'dosen-elearning-kelas', params: { id: k.id } }" class="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-primary text-on-primary hover:opacity-90">
                  <span class="material-symbols-outlined" style="font-size: 18px">open_in_new</span>Buka Kelas
                </RouterLink>
                <RouterLink
                  :to="{ name: 'dosen-elearning-laporan-tugas', query: { kelas: String(k.id) } }"
                  class="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-outline-variant text-on-surface hover:border-primary hover:text-primary"
                >
                  <span class="material-symbols-outlined" style="font-size: 18px">download</span>Laporan Tugas
                </RouterLink>
                <RouterLink
                  :to="{ name: 'dosen-laporan-elearning', query: { kelas: String(k.id) } }"
                  class="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-outline-variant text-on-surface hover:border-primary hover:text-primary"
                >
                  <span class="material-symbols-outlined" style="font-size: 18px">monitoring</span>Nilai Kuis
                </RouterLink>
              </div>
            </div>
          </div>
        </section>
      </template>
    </ElearningShell>
  </div>
</template>
