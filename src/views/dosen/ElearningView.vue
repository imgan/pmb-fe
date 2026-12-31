<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import PageHeader from '@/components/layout/PageHeader.vue';
import ElearningShell from '@/components/elearning/ElearningShell.vue';
import KontenCard from '@/components/elearning/KontenCard.vue';
import KontenCarousel from '@/components/elearning/KontenCarousel.vue';
import KontenPreviewModal from '@/components/elearning/KontenPreviewModal.vue';
import KontenFormModal from '@/components/elearning/KontenFormModal.vue';
import BagikanPanel from '@/components/elearning/BagikanPanel.vue';
import TimelinePost from '@/components/elearning/TimelinePost.vue';
import Modal from '@/components/ui/Modal.vue';
import { dosenElearningApi, type ElearningKelas, type JenisKonten, type KontenRingkas, type PesertaKelas } from '@/api/elearning';
import { extractErrorMessage } from '@/api/http';
import { dosenTahunAkademikStorage } from '@/api/dosenHttp';
import MataKuliahIlustrasi from '@/components/elearning/MataKuliahIlustrasi.vue';
import { toastError } from '@/utils/swal';

/**
 * Portal Dosen → Perkuliahan → E-learning: kartu kelas yang diampu (tahun akademik terpilih) dan katalog konten
 * — satu baris kartu (bisa digeser) per kelas, bergaya katalog kursus. Klik kartu = pratinjau; Ubah = form konten.
 */
const router = useRouter();
const kelas = ref<ElearningKelas[]>([]);
const katalog = ref<{ kelas: Omit<ElearningKelas, 'semester' | 'jumlah'>; konten: KontenRingkas[] }[]>([]);
const loading = ref(false);
const error = ref<string | null>(null);
const tahunAkademik = dosenTahunAkademikStorage.get();

const load = async () => {
  loading.value = true;
  try {
    [kelas.value, katalog.value] = await Promise.all([dosenElearningApi.kelas(), dosenElearningApi.kontenSaya()]);
  } catch (err) {
    error.value = extractErrorMessage(err, 'Gagal memuat e-learning');
  } finally {
    loading.value = false;
  }
};
onMounted(load);

// ---- Timeline beranda: konten kelas, terbaru di atas ----
// Tampil 15 dulu; "Tampilkan lebih banyak" menambah 15 lagi sampai postingan pertama (lengkap dengan komentar).
const PER_HALAMAN_TIMELINE = 15;
const batasTimeline = ref(PER_HALAMAN_TIMELINE);
const semuaTimeline = computed(() =>
  katalog.value
    .flatMap((g) => g.konten.map((k) => ({ key: `k${k.id}`, waktu: k.createdAt, konten: k, mataKuliah: g.kelas.namaMataKuliah, kelasNama: g.kelas.kelas })))
    .sort((a, b) => new Date(b.waktu).getTime() - new Date(a.waktu).getTime()),
);
const timeline = computed(() => semuaTimeline.value.slice(0, batasTimeline.value));
const sisaTimeline = computed(() => Math.max(0, semuaTimeline.value.length - timeline.value.length));

// ---- Bagikan: pilih kelas lalu buka form konten baru ----
const pilihKelasOpen = ref(false);
const jenisBaru = ref<JenisKonten>('MATERI');
const buatBaru = ref<{ jadwalKuliahId: number; peserta: PesertaKelas[] } | null>(null);
const formBaruOpen = ref(false);
const mulaiBuat = (jenis: JenisKonten) => {
  jenisBaru.value = jenis;
  if (kelas.value.length === 1) return pilihKelas(kelas.value[0].id);
  pilihKelasOpen.value = true;
};
const pilihKelas = async (jadwalKuliahId: number) => {
  pilihKelasOpen.value = false;
  try {
    buatBaru.value = { jadwalKuliahId, peserta: (await dosenElearningApi.detailKelas(jadwalKuliahId)).peserta };
    formBaruOpen.value = true;
  } catch (err) {
    toastError(extractErrorMessage(err, 'Gagal memuat peserta kelas'));
  }
};
const kontenKelasBaru = computed(() => katalog.value.find((g) => g.kelas.id === buatBaru.value?.jadwalKuliahId)?.konten ?? []);
const LABEL_JENIS: Record<JenisKonten, string> = { MATERI: 'materi', VIDEO: 'video', KUIS: 'kuis', TUGAS: 'tugas' };

// Filter katalog per jenis.
const filter = ref<'' | JenisKonten>('');
const katalogTampil = computed(() =>
  katalog.value.map((g) => ({ ...g, konten: g.konten.filter((k) => !filter.value || k.jenis === filter.value) })).filter((g) => g.konten.length),
);
const totalKonten = computed(() => katalog.value.reduce((s, g) => s + g.konten.length, 0));

// ---- Pratinjau & ubah ----
const previewOpen = ref(false);
const pilihan = ref<{ konten: KontenRingkas; mataKuliah: string } | null>(null);
const buka = (k: KontenRingkas, mataKuliah: string) => {
  pilihan.value = { konten: k, mataKuliah };
  previewOpen.value = true;
};
// Pilihan prasyarat di form: konten lain di kelas yang sama dengan konten yang diubah.
const kontenSekelas = computed(() => katalog.value.find((g) => g.kelas.id === pilihan.value?.konten.jadwalKuliahId)?.konten ?? []);
const formOpen = ref(false);
const pesertaForm = ref<PesertaKelas[]>([]);
const ubah = async (k: KontenRingkas) => {
  try {
    pesertaForm.value = (await dosenElearningApi.detailKelas(k.jadwalKuliahId)).peserta;
    pilihan.value = { konten: k, mataKuliah: pilihan.value?.mataKuliah ?? '' };
    formOpen.value = true;
  } catch (err) {
    toastError(extractErrorMessage(err, 'Gagal memuat peserta kelas'));
  }
};
</script>

<template>
  <div>
    <PageHeader
      title="E-learning"
      :subtitle="`Bagikan materi, video, dan kuis ke mahasiswa kelas Anda${tahunAkademik ? ` — TA ${tahunAkademik.label}` : ''}.`"
    />
    <ElearningShell>
      <div v-if="error" class="mb-4 px-3 py-2 rounded-md bg-error-container text-on-error-container text-body-sm">{{ error }}</div>
      <div v-if="loading" class="p-8 text-center text-body-sm text-on-surface-variant">Memuat...</div>
      <div v-else-if="!kelas.length" class="p-8 text-center text-body-sm text-on-surface-variant bg-surface-container-lowest border border-outline-variant rounded-lg">
        Anda belum mengampu kelas pada tahun akademik ini.
      </div>

      <template v-else>
        <!-- Beranda: bagikan + timeline -->
        <div class="space-y-5 min-w-0 mb-10">
          <BagikanPanel @buat="mulaiBuat" />

          <h2 class="flex items-center gap-2 text-headline-sm font-semibold text-on-surface">
            <span class="material-symbols-outlined" style="font-size: 22px">segment</span>Timeline
          </h2>

          <div v-if="!timeline.length" class="p-8 text-center text-body-sm text-on-surface-variant bg-surface-container-lowest border border-outline-variant rounded-xl">
            Belum ada aktivitas. Bagikan materi, video, atau kuis pertama Anda di atas.
          </div>
          <TimelinePost
            v-for="it in timeline"
            :key="it.key"
            :konten="it.konten"
            :mata-kuliah="it.mataKuliah"
            :kelas-nama="it.kelasNama"
            @buka="buka(it.konten, `${it.mataKuliah} · Kelas ${it.kelasNama}`)"
          />
          <div v-if="sisaTimeline" class="text-center">
            <button
              type="button"
              class="px-4 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-label-md font-semibold text-primary hover:border-primary transition"
              @click="batasTimeline += PER_HALAMAN_TIMELINE"
            >
              Tampilkan lebih banyak ({{ sisaTimeline }} lagi)
            </button>
          </div>
          <div v-else-if="semuaTimeline.length > PER_HALAMAN_TIMELINE" class="text-center text-label-sm text-on-surface-variant">Sudah sampai postingan pertama.</div>
        </div>

        <!-- Katalog konten per kelas -->
        <div class="flex flex-col sm:flex-row sm:items-end gap-3 mb-1">
          <div>
            <h2 class="text-headline-md font-semibold text-on-surface">Materi & Video Saya</h2>
            <p class="text-body-sm text-on-surface-variant">{{ totalKonten }} konten di {{ katalog.length }} kelas — klik kartu untuk melihat pratinjau.</p>
          </div>
          <div class="sm:ml-auto inline-flex rounded-md border border-outline-variant overflow-hidden text-label-md self-start">
            <button
              v-for="f in [
                { key: '', label: 'Semua' },
                { key: 'MATERI', label: 'Materi' },
                { key: 'VIDEO', label: 'Video' },
                { key: 'KUIS', label: 'Kuis' },
                { key: 'TUGAS', label: 'Tugas' },
              ] as const"
              :key="f.key"
              type="button"
              class="px-3 py-1.5 border-l border-outline-variant first:border-l-0 transition-colors"
              :class="filter === f.key ? 'bg-primary text-on-primary' : 'text-on-surface-variant hover:bg-surface-container'"
              @click="filter = f.key"
            >
              {{ f.label }}
            </button>
          </div>
        </div>

        <div v-if="!katalogTampil.length" class="mt-4 p-8 text-center text-body-sm text-on-surface-variant bg-surface-container-lowest border border-outline-variant rounded-lg">
          Belum ada konten{{ filter ? ' jenis ini' : '' }}. Gunakan panel <strong>Bagikan</strong> di atas atau buka kelas di menu <RouterLink :to="{ name: 'dosen-elearning-myclass' }" class="text-primary font-semibold hover:underline">My Class</RouterLink>.
        </div>
        <section v-for="g in katalogTampil" :key="g.kelas.id" class="mt-8">
          <h3 class="text-headline-sm font-semibold text-on-surface mb-3">
            Kelas {{ g.kelas.kelas }} —
            <RouterLink :to="{ name: 'dosen-elearning-kelas', params: { id: g.kelas.id } }" class="text-primary underline underline-offset-4 hover:opacity-80">
              {{ g.kelas.namaMataKuliah }}
            </RouterLink>
          </h3>
          <KontenCarousel>
            <KontenCard
              v-for="k in g.konten"
              :key="k.id"
              :konten="k"
              :mata-kuliah="`${g.kelas.kodeMataKuliah} · Kelas ${g.kelas.kelas}`"
              :prasyarat-judul="g.konten.find((x) => x.id === k.prasyaratId)?.judul ?? null"
              @buka="buka(k, `${g.kelas.kodeMataKuliah} — ${g.kelas.namaMataKuliah} · Kelas ${g.kelas.kelas}`)"
              @ubah="ubah(k)"
              @hasil="router.push({ name: 'dosen-elearning-kelas', params: { id: k.jadwalKuliahId } })"
            />
          </KontenCarousel>
        </section>
      </template>
    </ElearningShell>

    <!-- Bagikan: pilih kelas -->
    <Modal v-model="pilihKelasOpen" :title="`Bagikan ${LABEL_JENIS[jenisBaru]} ke kelas`" size="md">
      <div class="space-y-2">
        <button
          v-for="k in kelas"
          :key="k.id"
          type="button"
          class="w-full text-left rounded-lg border border-outline-variant p-3 hover:border-primary hover:bg-surface-container-low flex items-center gap-3"
          @click="pilihKelas(k.id)"
        >
          <MataKuliahIlustrasi :nama="k.namaMataKuliah" :kode="k.kodeMataKuliah" :ikon="k.ikon" ukuran="sm" />
          <span class="min-w-0">
            <span class="block font-semibold text-on-surface">{{ k.namaMataKuliah }}</span>
            <span class="block text-label-sm text-on-surface-variant">{{ k.kodeMataKuliah }} · Kelas {{ k.kelas }} · {{ k.peserta }} mahasiswa</span>
          </span>
        </button>
      </div>
    </Modal>
    <KontenFormModal
      v-if="buatBaru"
      v-model="formBaruOpen"
      :jadwal-kuliah-id="buatBaru.jadwalKuliahId"
      :jenis="jenisBaru"
      :konten-id="null"
      :peserta="buatBaru.peserta"
      :pilihan-prasyarat="kontenKelasBaru"
      @saved="load"
    />
    <KontenPreviewModal v-model="previewOpen" :konten-id="pilihan?.konten.id ?? null" :subtitle="pilihan?.mataKuliah" @ubah="pilihan && ubah(pilihan.konten)" />
    <KontenFormModal
      v-if="pilihan"
      v-model="formOpen"
      :jadwal-kuliah-id="pilihan.konten.jadwalKuliahId"
      :jenis="pilihan.konten.jenis"
      :konten-id="pilihan.konten.id"
      :peserta="pesertaForm"
      :pilihan-prasyarat="kontenSekelas"
      @saved="load"
    />
  </div>
</template>

