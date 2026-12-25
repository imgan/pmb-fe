<script setup lang="ts">
import { onMounted, ref } from 'vue';
import PageHeader from '@/components/layout/PageHeader.vue';
import JadwalUjianPanel from '@/components/jadwal/JadwalUjianPanel.vue';
import { jadwalUjianApi } from '@/api/jadwalUjian';
import { tahunAjaranApi } from '@/api/tahunAjaran';
import { jurusanApi } from '@/api/jurusan';
import { usePermission } from '@/composables/usePermission';
import { MENU } from '@/constants/menuCodes';
import { formatTahunAjaran } from '@/utils/tahunAjaranOptions';

/**
 * BAAK → Jadwal Ujian: Master Jadwal Ujian UTS/UAS semua prodi (data & tampilan sama dengan Prodi → Jadwal Ujian).
 * BAAK bisa mengisi / mengedit Status, Sifat, Tanggal & Ruangan ujian; filter prodi bebas (tidak dikunci).
 */
const { canUpdate } = usePermission(MENU.BAAK_JADWAL_UJIAN_MANAGEMENT);
const prodiOptions = ref<{ value: number; label: string }[]>([]);
const tahunAjaranOptions = ref<{ value: number; label: string }[]>([]);
const defaultTahunAjaranId = ref<number | ''>('');

onMounted(async () => {
  jurusanApi
    .listProdi()
    .then(({ data }) => (prodiOptions.value = data.map((j) => ({ value: j.id, label: j.namaJurusan }))))
    .catch(() => (prodiOptions.value = []));
  try {
    const { data } = await tahunAjaranApi.list({ limit: 100 });
    tahunAjaranOptions.value = data
      .slice()
      .sort((a, b) => b.tahunMulai - a.tahunMulai || b.jenisSemester.localeCompare(a.jenisSemester))
      .map((t) => ({ value: t.id, label: `${formatTahunAjaran(t)}${t.isActive ? ' (aktif)' : ''}` }));
    defaultTahunAjaranId.value = data.find((t) => t.isActive)?.id ?? '';
  } catch {
    tahunAjaranOptions.value = [];
  }
});
</script>

<template>
  <div>
    <PageHeader title="Master Jadwal Ujian" subtitle="Jadwal UTS/UAS semua prodi dari jadwal kuliah; isi status, sifat, tanggal & ruangan ujian." />
    <JadwalUjianPanel
      :api="jadwalUjianApi"
      :can-update="canUpdate"
      :tahun-ajaran-options="tahunAjaranOptions"
      :default-tahun-ajaran-id="defaultTahunAjaranId"
      :prodi-options="prodiOptions"
      ubah-ruangan
    />
  </div>
</template>
