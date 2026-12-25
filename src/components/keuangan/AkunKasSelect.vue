<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import SearchableSelect from '@/components/ui/SearchableSelect.vue';
import { akunKasBankApi, type AkunKasBank } from '@/api/akunKasBank';
import { extractErrorMessage } from '@/api/http';

/**
 * Pilihan akun COA kas/bank tujuan pembayaran (Kas Kecil, Kas Besar, Bank Mandiri, Bank BTN, ...), diambil dari COA Finance.
 * Akun ini dipakai Finance sebagai sisi debit jurnal penerimaan mahasiswa.
 */
withDefaults(defineProps<{ label?: string; required?: boolean; error?: string | null }>(), {
  label: 'Masuk ke Akun (Kas/Bank)',
  required: true,
  error: null,
});
const model = defineModel<number | null>({ default: null });

const akunList = ref<AkunKasBank[]>([]);
const gagal = ref<string | null>(null);
onMounted(async () => {
  try {
    akunList.value = await akunKasBankApi.list();
  } catch (err) {
    gagal.value = extractErrorMessage(err, 'Gagal memuat akun kas/bank');
  }
});

const options = computed(() =>
  akunList.value.map((a) => ({ value: a.id, label: `${a.kode} - ${a.nama}${a.noRekening ? ` (${a.noRekening})` : ''}` }))
);
const nilai = computed<string | number | null>({
  get: () => model.value ?? '',
  set: (v) => (model.value = v === '' || v === null ? null : Number(v)),
});
</script>

<template>
  <SearchableSelect
    v-model="nilai"
    :label="label"
    :options="options"
    :required="required"
    :error="error || gagal"
    placeholder="Pilih akun kas/bank..."
  />
</template>
