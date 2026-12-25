<script setup lang="ts">
import { computed } from 'vue';
import type { KodeTingkat } from '@/api/medali';

/**
 * Ikon medali (desain FSD): pita di atas + koin. Warna koin = tingkat (Perunggu / Perak / Emas / Berlian),
 * simbol di tengah = kategori (Material Symbol, atau 'teks:A' untuk huruf), warna pita membedakan kategori.
 * abu = medali belum diperoleh (ditampilkan abu-abu).
 */
const props = withDefaults(defineProps<{ ikon: string; warnaPita: string; tingkat: KodeTingkat | null; ukuran?: number; abu?: boolean }>(), {
  ukuran: 48,
  abu: false,
});

const KOIN: Record<KodeTingkat, { isi: string; tepi: string; simbol: string }> = {
  PERUNGGU: { isi: '#c97b3a', tepi: '#9c5a24', simbol: '#2b1a0c' },
  PERAK: { isi: '#c3c6ca', tepi: '#8f9399', simbol: '#22262b' },
  EMAS: { isi: '#e6b62c', tepi: '#b48a12', simbol: '#2d2205' },
  BERLIAN: { isi: '#aee6f6', tepi: '#6cbfd8', simbol: '#0f3440' },
};
const ABU = { isi: '#e2e2e2', tepi: '#c4c4c4', simbol: '#9a9a9a' };

const koin = computed(() => (props.abu || !props.tingkat ? ABU : KOIN[props.tingkat]));
const pita = computed(() => (props.abu ? '#c9c9c9' : props.warnaPita || '#2f74d0'));
const teks = computed(() => (props.ikon?.startsWith('teks:') ? props.ikon.slice(5) : null));
// Emas & Berlian: kilatan cahaya menyapu koin + bintang kecil berkedip. Jeda acak per ikon supaya tidak serempak.
const berkilau = computed(() => !props.abu && (props.tingkat === 'EMAS' || props.tingkat === 'BERLIAN'));
const jeda = `${(Math.random() * 2.5).toFixed(2)}s`;
</script>

<template>
  <span class="relative isolate inline-block shrink-0 select-none" :style="{ width: `${ukuran}px`, height: `${ukuran * 1.2}px` }" aria-hidden="true">
    <svg viewBox="0 0 100 120" class="absolute inset-0 w-full h-full">
      <polygon points="28,0 47,0 57,52 38,52" :fill="pita" />
      <polygon points="53,0 72,0 62,52 43,52" :fill="pita" opacity="0.72" />
      <circle cx="50" cy="80" r="37" :fill="koin.isi" :stroke="koin.tepi" stroke-width="4" />
      <circle cx="50" cy="80" r="29" fill="none" :stroke="koin.tepi" stroke-width="1.5" opacity="0.6" />
    </svg>
    <span
      class="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center justify-center"
      :style="{ top: '66.6%', color: koin.simbol }"
    >
      <span v-if="teks" class="font-semibold leading-none" :style="{ fontSize: `${ukuran * 0.36}px` }">{{ teks }}</span>
      <span v-else class="material-symbols-outlined leading-none" :style="{ fontSize: `${ukuran * 0.36}px` }">{{ ikon }}</span>
    </span>
    <!-- Berlian: asap tipis kebiruan naik perlahan dari koin -->
    <template v-if="!abu && tingkat === 'BERLIAN'">
      <span v-for="i in 3" :key="`asap${i}`" class="asap" :class="`asap-${i}`" :style="{ '--jeda': jeda }" />
    </template>
    <template v-if="berkilau">
      <!-- Area koin (lingkaran cx50 cy80 r37 pada viewBox 100×120) -->
      <span class="koin-kilau" :style="{ '--jeda': jeda }" />
      <svg viewBox="0 0 10 10" class="bintang-kilau" :style="{ '--jeda': jeda }">
        <path d="M5 0 L6 4 L10 5 L6 6 L5 10 L4 6 L0 5 L4 4 Z" fill="#fff" />
      </svg>
    </template>
  </span>
</template>

<style scoped>
.koin-kilau {
  position: absolute;
  left: 13%;
  top: 35.8%;
  width: 74%;
  height: 61.7%;
  border-radius: 9999px;
  overflow: hidden;
  pointer-events: none;
}
.koin-kilau::before {
  content: '';
  position: absolute;
  top: -20%;
  left: -60%;
  width: 45%;
  height: 140%;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.85), transparent);
  transform: rotate(25deg);
  animation: sapu-kilau 2.8s ease-in-out infinite;
  animation-delay: var(--jeda);
}
.bintang-kilau {
  position: absolute;
  right: 4%;
  top: 34%;
  width: 34%;
  height: 34%;
  pointer-events: none;
  filter: drop-shadow(0 0 1.5px rgba(255, 255, 255, 0.9));
  animation: kedip-kilau 2.8s ease-in-out infinite;
  animation-delay: var(--jeda);
}
@keyframes sapu-kilau {
  0%,
  55% {
    left: -60%;
  }
  85%,
  100% {
    left: 120%;
  }
}
@keyframes kedip-kilau {
  0%,
  70%,
  100% {
    opacity: 0;
    transform: scale(0.2) rotate(0deg);
  }
  82% {
    opacity: 1;
    transform: scale(1) rotate(45deg);
  }
}
/* Asap Berlian: gumpalan kabur kebiruan muncul di sekitar koin, naik, melebar, lalu memudar. */
.asap {
  position: absolute;
  bottom: 8%;
  width: 46%;
  height: 38%;
  border-radius: 9999px;
  background: radial-gradient(circle, rgba(200, 242, 255, 0.75) 0%, rgba(174, 230, 246, 0.35) 45%, transparent 70%);
  filter: blur(1.5px);
  opacity: 0;
  pointer-events: none;
  z-index: -1;
  animation: asap-naik 3.6s ease-out infinite;
  animation-delay: var(--jeda);
}
.asap-1 {
  left: 4%;
}
.asap-2 {
  left: 27%;
  animation-delay: calc(var(--jeda) + 1.2s);
}
.asap-3 {
  left: 50%;
  animation-delay: calc(var(--jeda) + 2.4s);
}
@keyframes asap-naik {
  0% {
    opacity: 0;
    transform: translateY(0) scale(0.6);
  }
  25% {
    opacity: 0.85;
  }
  100% {
    opacity: 0;
    transform: translateY(-75%) scale(1.5);
  }
}
@media (prefers-reduced-motion: reduce) {
  .asap,
  .koin-kilau::before,
  .bintang-kilau {
    animation: none;
    opacity: 0;
  }
}
</style>
