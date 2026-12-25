<script setup lang="ts">
import { computed } from 'vue';
import MedaliIkon from './MedaliIkon.vue';
import type { BadgeMedali } from '@/api/medali';

/** Deretan kecil badge medali di samping nama (mis. komentar e-learning); urutan dari tingkat tertinggi. */
const props = withDefaults(defineProps<{ medali?: BadgeMedali[] | null; maks?: number; ukuran?: number }>(), { medali: () => [], maks: 4, ukuran: 16 });
const tampil = computed(() => (props.medali ?? []).slice(0, props.maks));
const sisa = computed(() => Math.max((props.medali ?? []).length - props.maks, 0));
const semua = computed(() => (props.medali ?? []).map((m) => `${m.nama} (${m.namaTingkat})`).join(', '));
</script>

<template>
  <span v-if="tampil.length" class="inline-flex items-center gap-0.5 align-middle" :title="semua">
    <MedaliIkon v-for="m in tampil" :key="m.nama" :ikon="m.ikon" :warna-pita="m.warnaPita" :tingkat="m.tingkat" :ukuran="ukuran" />
    <span v-if="sisa" class="text-[10px] font-semibold text-on-surface-variant ml-0.5">+{{ sisa }}</span>
  </span>
</template>
