<script setup lang="ts">
import { computed } from 'vue';

/**
 * Teks biasa dengan URL (http/https/www.) yang bisa diklik dan terbuka di tab baru. Tanpa v-html: teks dipecah jadi
 * potongan teks & tautan, jadi isi komentar tidak bisa menyisipkan HTML.
 */
const props = defineProps<{ teks: string | null | undefined }>();

const POLA = /((?:https?:\/\/|www\.)[^\s<>"']+)/gi;
// Tanda baca penutup kalimat di ujung URL bukan bagian tautan.
const EKOR = /[.,;:!?)\]}'"]+$/;

const bagian = computed(() => {
  const teks = props.teks ?? '';
  const hasil: { teks: string; href?: string }[] = [];
  let akhir = 0;
  for (const m of teks.matchAll(POLA)) {
    const mulai = m.index ?? 0;
    let url = m[0];
    const ekor = url.match(EKOR)?.[0] ?? '';
    if (ekor) url = url.slice(0, -ekor.length);
    if (mulai > akhir) hasil.push({ teks: teks.slice(akhir, mulai) });
    hasil.push({ teks: url, href: /^https?:\/\//i.test(url) ? url : `https://${url}` });
    akhir = mulai + url.length;
  }
  if (akhir < teks.length) hasil.push({ teks: teks.slice(akhir) });
  return hasil;
});
</script>

<template>
  <span
    ><template v-for="(b, i) in bagian" :key="i"
      ><a
        v-if="b.href"
        :href="b.href"
        target="_blank"
        rel="noopener noreferrer"
        class="text-primary underline break-all hover:opacity-80"
        @click.stop
        >{{ b.teks }}</a
      ><template v-else>{{ b.teks }}</template></template
    ></span
  >
</template>
