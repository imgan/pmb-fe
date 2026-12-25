<script setup lang="ts">
import { computed } from 'vue';
import Modal from '@/components/ui/Modal.vue';
import MedaliIkon from './MedaliIkon.vue';
import { KATEGORI_LABEL, TINGKAT_LIST, type KategoriMedali, type MedaliSaya, type TingkatMedali } from '@/api/medali';
import { formatDate } from '@/utils/format';

/**
 * Popup "Medali Saya" (e-learning mahasiswa): semua medali aktif per kategori. Yang dimiliki berwarna sesuai tingkat
 * tertinggi + tanggal perolehan; yang belum abu-abu beserta kriterianya; medali bertingkat menampilkan progres ke
 * tingkat berikutnya (mis. 42/50 tugas menuju Perak).
 */
const props = defineProps<{ medali: MedaliSaya[]; tingkat: TingkatMedali[]; poin: number }>();
const open = defineModel<boolean>({ default: false });

const namaTingkat = (kode: string | null) => props.tingkat.find((t) => t.kode === kode)?.nama ?? kode ?? '';
const grup = computed(() =>
  (Object.keys(KATEGORI_LABEL) as KategoriMedali[])
    .map((k) => ({ kategori: k, label: KATEGORI_LABEL[k], list: props.medali.filter((m) => m.kategori === k) }))
    .filter((g) => g.list.length)
);
const jumlahDimiliki = computed(() => props.medali.filter((m) => m.dimiliki).length);
const persen = (m: MedaliSaya) => (m.progres.target ? Math.min(100, Math.round((m.progres.nilai / m.progres.target) * 100)) : 100);
const angka = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2));
const semesterList = (m: MedaliSaya) => [...new Set(m.riwayat.map((r) => r.semester).filter(Boolean))].sort((a, b) => a - b);
</script>

<template>
  <Modal v-model="open" title="Medali Saya" :subtitle="`${jumlahDimiliki} dari ${medali.length} medali diperoleh · ${poin} poin`" size="xl">
    <div class="space-y-6">
      <section v-for="g in grup" :key="g.kategori">
        <h3 class="text-label-md font-semibold text-on-surface-variant uppercase tracking-wide mb-2">{{ g.label }}</h3>
        <div class="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <article
            v-for="m in g.list"
            :key="m.id"
            class="flex gap-3 rounded-xl border p-3"
            :class="m.dimiliki ? 'border-outline-variant bg-surface-container-lowest' : 'border-dashed border-outline-variant bg-surface-container-low/60'"
          >
            <MedaliIkon :ikon="m.ikon" :warna-pita="m.warnaPita" :tingkat="m.tingkat ?? m.tingkatTetap" :abu="!m.dimiliki" :ukuran="52" />
            <div class="min-w-0 flex-1">
              <p class="font-semibold text-body-sm" :class="m.dimiliki ? 'text-on-surface' : 'text-on-surface-variant'">{{ m.nama }}</p>
              <p v-if="m.dimiliki" class="text-label-sm text-primary font-medium">
                {{ namaTingkat(m.tingkat) }}<template v-if="m.perSemester && m.jumlah > 1"> · {{ m.jumlah }}×</template>
                <template v-if="m.tanggal"> · {{ formatDate(m.tanggal) }}</template>
              </p>
              <p v-else class="text-label-sm text-on-surface-variant">Belum diperoleh</p>
              <p class="text-label-sm text-on-surface-variant mt-0.5">{{ m.kriteria }}</p>
              <p v-if="m.perSemester && semesterList(m).length" class="text-label-sm text-on-surface-variant mt-0.5">
                Semester {{ semesterList(m).join(', ') }}
              </p>

              <!-- Bertingkat: tangga tingkat + progres ke tingkat berikutnya -->
              <template v-if="m.bertingkat && m.ambang">
                <div class="flex gap-1 mt-2">
                  <span
                    v-for="t in TINGKAT_LIST"
                    :key="t"
                    class="flex-1 text-center rounded px-1 py-0.5 text-[10px] font-medium"
                    :class="m.riwayat.some((r) => r.tingkat === t) ? 'bg-primary text-on-primary' : 'bg-surface-container text-on-surface-variant'"
                    :title="`${namaTingkat(t)}: ${m.ambang[t]} ${m.satuan}`"
                  >
                    {{ m.ambang[t] }}
                  </span>
                </div>
                <div v-if="m.progres.berikut" class="mt-1.5">
                  <div class="h-1.5 rounded-full bg-surface-container overflow-hidden">
                    <div class="h-full bg-primary rounded-full" :style="{ width: `${persen(m)}%` }" />
                  </div>
                  <p class="text-[11px] text-on-surface-variant mt-0.5">
                    {{ angka(m.progres.nilai) }}/{{ m.progres.target }} {{ m.satuan }} menuju {{ namaTingkat(m.progres.berikut) }}
                  </p>
                </div>
                <p v-else class="text-[11px] text-primary font-medium mt-1">Tingkat tertinggi tercapai 🎉</p>
              </template>
            </div>
          </article>
        </div>
      </section>
      <p class="text-label-sm text-on-surface-variant">
        Medali diperbarui otomatis tiap jam dari nilai, presensi, dan tugas e-learning. Poin: {{ tingkat.map((t) => `${t.nama} ${t.poin}`).join(' · ') }}.
      </p>
    </div>
  </Modal>
</template>
