<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue';
import VuePdfEmbed from 'vue-pdf-embed';
import 'vue-pdf-embed/dist/styles/textLayer.css';
import 'vue-pdf-embed/dist/styles/annotationLayer.css';
import Modal from '@/components/ui/Modal.vue';
import AppButton from '@/components/ui/AppButton.vue';
import { downloadBlob } from '@/utils/download';

/**
 * Popup pratinjau dokumen yang bisa di-scroll: PDF dirender per halaman (vue-pdf-embed), Word .docx lewat docx-preview.
 * Format lain (mis. .doc lama) tidak bisa ditampilkan di browser → cukup tombol Unduh.
 */
const props = defineProps<{ modelValue: boolean; title: string; subtitle?: string; blob: Blob | null; filename: string }>();
const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>();

const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const jenis = computed(() => {
  const nama = props.filename.toLowerCase();
  if (props.blob?.type === 'application/pdf' || nama.endsWith('.pdf')) return 'pdf';
  if (props.blob?.type === DOCX || nama.endsWith('.docx')) return 'docx';
  return 'lain';
});

const pdfUrl = ref<string | null>(null);
const docxEl = ref<HTMLElement | null>(null);
const memuat = ref(false);
const gagal = ref(false);

const bersihkan = () => {
  if (pdfUrl.value) URL.revokeObjectURL(pdfUrl.value);
  pdfUrl.value = null;
  if (docxEl.value) docxEl.value.innerHTML = '';
};

watch(
  () => [props.modelValue, props.blob] as const,
  async ([buka, blob]) => {
    bersihkan();
    gagal.value = false;
    if (!buka || !blob) return;
    if (jenis.value === 'pdf') {
      pdfUrl.value = URL.createObjectURL(blob);
    } else if (jenis.value === 'docx') {
      memuat.value = true;
      await nextTick();
      try {
        const { renderAsync } = await import('docx-preview');
        if (docxEl.value) await renderAsync(blob, docxEl.value, undefined, { inWrapper: true, ignoreLastRenderedPageBreak: false });
      } catch {
        gagal.value = true;
      } finally {
        memuat.value = false;
      }
    }
  },
  { immediate: true }
);
onBeforeUnmount(bersihkan);

const tutup = () => emit('update:modelValue', false);
const unduh = () => props.blob && downloadBlob(props.blob, props.filename);
</script>

<template>
  <Modal :model-value="modelValue" :title="title" :subtitle="subtitle" size="xl" @update:model-value="tutup">
    <div class="bg-surface-container-low rounded-lg max-h-[70vh] overflow-auto">
      <div v-if="jenis === 'pdf' && pdfUrl" class="p-2 space-y-2">
        <VuePdfEmbed :source="{ url: pdfUrl }" class="w-full" />
      </div>
      <div v-else-if="jenis === 'docx'" class="relative">
        <p v-if="memuat" class="p-8 text-center text-body-sm text-on-surface-variant">Memuat dokumen...</p>
        <p v-if="gagal" class="p-8 text-center text-body-sm text-error">Dokumen tidak dapat ditampilkan. Silakan unduh untuk membukanya.</p>
        <div ref="docxEl" class="dokumen-docx" />
      </div>
      <div v-else class="p-10 text-center text-body-sm text-on-surface-variant">
        Pratinjau tidak tersedia untuk format ini. Silakan unduh untuk membukanya.
      </div>
    </div>
    <template #footer>
      <AppButton variant="secondary" icon="download" :disabled="!blob" @click="unduh">Unduh</AppButton>
      <AppButton @click="tutup">Tutup</AppButton>
    </template>
  </Modal>
</template>

<style scoped>
/* Halaman Word dibuat menyesuaikan lebar popup. */
.dokumen-docx :deep(.docx-wrapper) {
  background: transparent;
  padding: 12px;
}
.dokumen-docx :deep(.docx-wrapper > section.docx) {
  margin-bottom: 12px;
  max-width: 100%;
  box-shadow: 0 1px 4px rgb(0 0 0 / 0.15);
}
</style>
