<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import MedaliIkon from './MedaliIkon.vue';
import MedaliMahasiswaModal from './MedaliMahasiswaModal.vue';
import { medaliMahasiswaApi, type MedaliSaya, type TingkatMedali } from '@/api/medali';
import { useMahasiswaAuthStore } from '@/stores/mahasiswaAuth';

/**
 * Kartu profil mahasiswa di menu samping e-learning: foto (atau inisial), nama, NIM, lalu badge semua medali yang
 * dimiliki (tingkat tertinggi) di bawah foto. Klik → popup Medali Saya (progres & medali yang belum diperoleh).
 * ?medali=1 di URL (dari notifikasi) langsung membuka popup.
 */
const auth = useMahasiswaAuthStore();
const route = useRoute();
const router = useRouter();
const medali = ref<MedaliSaya[]>([]);
const tingkat = ref<TingkatMedali[]>([]);
const poin = ref(0);
const bukaModal = ref(false);
const MAKS_TAMPIL = 12;

const mhs = computed(() => auth.mahasiswa);
const inisial = computed(() =>
  (mhs.value?.namaLengkap ?? '?')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]!.toUpperCase())
    .join('')
);
const dimiliki = computed(() => medali.value.filter((m) => m.dimiliki));
// Badge di bawah foto: satu per medali (tingkat tertinggi); kelompok medali IPK per semester (Cendekia … Istimewa)
// hanya diwakili yang tingkatnya paling tinggi.
const URUT = ['PERUNGGU', 'PERAK', 'EMAS', 'BERLIAN'];
const tampil = computed(() => {
  const ips = dimiliki.value.filter((m) => m.perSemester);
  const wakil = ips.reduce<MedaliSaya | null>((a, m) => (!a || URUT.indexOf(m.tingkat ?? '') > URUT.indexOf(a.tingkat ?? '') ? m : a), null);
  return dimiliki.value.filter((m) => !m.perSemester || m === wakil);
});
const namaTingkat = (kode: string | null) => tingkat.value.find((t) => t.kode === kode)?.nama ?? '';

const muat = async () => {
  try {
    const r = await medaliMahasiswaApi.saya();
    medali.value = r.medali;
    tingkat.value = r.tingkat;
    poin.value = r.poin;
  } catch {
    /* badge opsional: abaikan galat */
  }
};
const buka = () => (bukaModal.value = true);
watch(
  () => route.query.medali,
  (v) => {
    if (v) bukaModal.value = true;
  },
  { immediate: true }
);
watch(bukaModal, (v) => {
  if (!v && route.query.medali) router.replace({ query: { ...route.query, medali: undefined } });
});
onMounted(muat);
</script>

<template>
  <div class="rounded-xl border border-outline-variant bg-surface-container-lowest p-3 mb-2">
    <div class="flex lg:flex-col items-center gap-3 lg:text-center">
      <span class="w-14 h-14 lg:w-20 lg:h-20 rounded-full overflow-hidden bg-primary-container text-on-primary-container flex items-center justify-center font-bold text-title-md shrink-0">
        <img v-if="mhs?.photo" :src="mhs.photo" :alt="mhs.namaLengkap" class="w-full h-full object-cover" />
        <template v-else>{{ inisial }}</template>
      </span>
      <div class="min-w-0 lg:w-full">
        <p class="font-semibold text-body-sm text-on-surface truncate" :title="mhs?.namaLengkap">{{ mhs?.namaLengkap }}</p>
        <p class="text-label-sm text-on-surface-variant">{{ mhs?.nim }} · {{ poin }} poin</p>
      </div>
    </div>

    <!-- Badge medali di bawah foto -->
    <button type="button" class="mt-2 w-full rounded-lg hover:bg-surface-container p-1 text-left lg:text-center" title="Lihat semua medali" @click="buka">
      <div v-if="tampil.length" class="flex flex-wrap gap-1 lg:justify-center">
        <span v-for="m in tampil.slice(0, MAKS_TAMPIL)" :key="m.id" :title="`${m.nama} · ${namaTingkat(m.tingkat)}${m.perSemester && m.jumlah > 1 ? ` · ${m.jumlah}×` : ''}`">
          <MedaliIkon :ikon="m.ikon" :warna-pita="m.warnaPita" :tingkat="m.tingkat" :ukuran="26" />
        </span>
        <span v-if="tampil.length > MAKS_TAMPIL" class="self-center text-label-sm text-on-surface-variant">+{{ tampil.length - MAKS_TAMPIL }}</span>
      </div>
      <p v-else class="text-label-sm text-on-surface-variant">Belum ada medali — lihat cara mendapatkannya</p>
      <p class="mt-1 text-[11px] text-primary font-medium inline-flex items-center gap-0.5">
        <span class="material-symbols-outlined" style="font-size: 14px">military_tech</span>
        {{ dimiliki.length }}/{{ medali.length }} medali · lihat semua
      </p>
    </button>

    <MedaliMahasiswaModal v-model="bukaModal" :medali="medali" :tingkat="tingkat" :poin="poin" />
  </div>
</template>
