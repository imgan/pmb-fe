<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import PageHeader from '@/components/layout/PageHeader.vue';
import Pagination from '@/components/ui/Pagination.vue';
import MataKuliahIlustrasi from '@/components/elearning/MataKuliahIlustrasi.vue';
import ObrolanLampiran from '@/components/elearning/ObrolanLampiran.vue';
import Modal from '@/components/ui/Modal.vue';
import EmojiPicker from '@/components/ui/EmojiPicker.vue';
import { sisipkanDiKursor } from '@/utils/emoji';
import { lmsObrolanApi, type LmsObrolan } from '@/api/lmsConsole';
import type { PesanObrolan } from '@/api/elearningSosial';
import type { PagingMeta } from '@/types/common';
import { extractErrorMessage } from '@/api/http';
import { confirmAction, toastError } from '@/utils/swal';
import { usePermission } from '@/composables/usePermission';
import { MENU } from '@/constants/menuCodes';

/**
 * LMS → Obrolan: pantau obrolan e-learning — grup kelas & chat pribadi (mahasiswa–mahasiswa, dosen–mahasiswa).
 * Admin dengan hak tambah (SUPERADMIN) bisa ikut mengirim pesan dengan badge "Superadmin" / "Developer", membalas, dan menarik
 * pesannya sendiri; pesan baru diambil berkala selama obrolan terbuka.
 * Kiri: daftar obrolan yang sudah ada pesannya (filter jenis & cari nama / NIM / mata kuliah / isi pesan).
 * Kanan: isi pesan seperti tampilan aplikasi, termasuk pesan yang ditarik, balasan, dan lampiran. Membuka obrolan di sini
 * tidak menandai pesan sudah dibaca bagi anggotanya.
 */
const daftar = ref<LmsObrolan[]>([]);
const meta = ref<PagingMeta>({ total: 0, page: 1, limit: 20, totalPages: 1 });
const page = ref(1);
const jenis = ref<'' | 'KELAS' | 'PRIBADI'>('');
const search = ref('');
const loadingDaftar = ref(false);
const errorDaftar = ref<string | null>(null);

const muatDaftar = async () => {
  loadingDaftar.value = true;
  try {
    const r = await lmsObrolanApi.daftar({ jenis: jenis.value, search: search.value.trim(), page: page.value, limit: 20 });
    daftar.value = r.data;
    meta.value = r.meta;
    errorDaftar.value = null;
    muatFoto(r.data.flatMap((o) => o.anggota.map((a) => `${a.tipe}${a.id}`)));
  } catch (err) {
    errorDaftar.value = extractErrorMessage(err, 'Gagal memuat obrolan');
  } finally {
    loadingDaftar.value = false;
  }
};
let tunda: ReturnType<typeof setTimeout> | undefined;
watch([search, jenis], () => {
  clearTimeout(tunda);
  tunda = setTimeout(() => (page.value === 1 ? muatDaftar() : (page.value = 1)), 300);
});
watch(page, muatDaftar);
onMounted(muatDaftar);

// ---- Foto anggota ----
const foto = ref<Record<string, string | null>>({});
const muatFoto = async (kunci: string[]) => {
  const baru = [...new Set(kunci)].filter((k) => !(k in foto.value));
  if (!baru.length) return;
  baru.forEach((k) => (foto.value[k] = null));
  try {
    Object.assign(foto.value, await lmsObrolanApi.foto(baru));
  } catch {
    /* avatar opsional */
  }
};
const fotoDari = (tipe: string, id: number) => foto.value[`${tipe}${id}`] ?? null;

// ---- Isi obrolan ----
const aktif = ref<LmsObrolan | null>(null);
const pesan = ref<PesanObrolan[]>([]);
const adaLebihLama = ref(false);
const loadingPesan = ref(false);
const loadingLama = ref(false);
const areaPesan = ref<HTMLElement | null>(null);
const sorot = ref<number | null>(null);

const pilih = async (o: LmsObrolan) => {
  aktif.value = o;
  pesan.value = [];
  balasKe.value = null;
  loadingPesan.value = true;
  try {
    const r = await lmsObrolanApi.pesan(o.id);
    if (aktif.value?.id !== o.id) return;
    pesan.value = r.pesan;
    adaLebihLama.value = r.adaLebihLama;
    muatFoto(r.pesan.map((p) => `${p.pengirim.tipe}${p.pengirim.id}`));
    await nextTick();
    areaPesan.value?.scrollTo({ top: areaPesan.value.scrollHeight });
  } catch (err) {
    toastError(extractErrorMessage(err, 'Gagal memuat pesan'));
  } finally {
    loadingPesan.value = false;
  }
};
const muatLebihLama = async () => {
  if (!aktif.value || !pesan.value.length) return;
  loadingLama.value = true;
  const el = areaPesan.value;
  const tinggi = el?.scrollHeight ?? 0;
  try {
    const r = await lmsObrolanApi.pesan(aktif.value.id, { sebelum: pesan.value[0]!.id });
    pesan.value = [...r.pesan, ...pesan.value];
    adaLebihLama.value = r.adaLebihLama;
    muatFoto(r.pesan.map((p) => `${p.pengirim.tipe}${p.pengirim.id}`));
    await nextTick();
    if (el) el.scrollTop = el.scrollHeight - tinggi;
  } catch (err) {
    toastError(extractErrorMessage(err, 'Gagal memuat pesan sebelumnya'));
  } finally {
    loadingLama.value = false;
  }
};
const lompatKe = (id: number) => {
  const el = document.getElementById(`lms-pesan-${id}`);
  if (!el) return toastError('Pesan yang dibalas belum dimuat — klik "Muat pesan sebelumnya"');
  el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  sorot.value = id;
  setTimeout(() => (sorot.value = null), 1500);
};

// ---- Ikut mengirim pesan (admin) ----
const { canCreate } = usePermission(MENU.LMS_OBROLAN_MANAGEMENT);
const LABEL = ['Superadmin', 'Developer'] as const;
const label = ref<(typeof LABEL)[number]>('Superadmin');
const draf = ref('');
const mengirim = ref(false);
const balasKe = ref<PesanObrolan | null>(null);
const inputPesan = ref<HTMLTextAreaElement | null>(null);
const keBawah = async () => {
  await nextTick();
  areaPesan.value?.scrollTo({ top: areaPesan.value.scrollHeight, behavior: 'smooth' });
};
/** Ambil pesan yang lebih baru dari pesan terakhir di layar (polling & setelah kirim). */
const ambilBaru = async () => {
  const o = aktif.value;
  if (!o || loadingPesan.value) return;
  try {
    const r = await lmsObrolanApi.pesan(o.id, { setelah: pesan.value[pesan.value.length - 1]?.id ?? 0, dari: pesan.value[0]?.id });
    if (aktif.value?.id !== o.id) return;
    const ditarik = new Set(r.ditarik ?? []);
    pesan.value.forEach((p) => {
      if (ditarik.has(p.id)) Object.assign(p, { ditarik: true, isi: '', lampiran: null });
    });
    if (!r.pesan.length) return;
    const ada = new Set(pesan.value.map((p) => p.id));
    const el = areaPesan.value;
    const dekatBawah = !el || el.scrollHeight - el.scrollTop - el.clientHeight < 160;
    pesan.value = [...pesan.value, ...r.pesan.filter((p) => !ada.has(p.id))];
    muatFoto(r.pesan.map((p) => `${p.pengirim.tipe}${p.pengirim.id}`));
    if (dekatBawah) keBawah();
  } catch {
    /* polling: abaikan galat sesaat */
  }
};
const kirim = async () => {
  const isi = draf.value.trim();
  if (!isi || !aktif.value || mengirim.value) return;
  mengirim.value = true;
  try {
    await lmsObrolanApi.kirim(aktif.value.id, { isi, balasId: balasKe.value?.id ?? null, label: label.value });
    draf.value = '';
    balasKe.value = null;
    await ambilBaru();
    keBawah();
  } catch (err) {
    toastError(extractErrorMessage(err, 'Gagal mengirim pesan'));
  } finally {
    mengirim.value = false;
    inputPesan.value?.focus();
  }
};
const saatTombol = (e: KeyboardEvent) => {
  if (e.key === 'Escape' && balasKe.value) return void (balasKe.value = null);
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
    e.preventDefault();
    kirim();
  }
};
const tarik = async (p: PesanObrolan) => {
  if (!aktif.value || p.ditarik) return;
  if (!(await confirmAction({ title: 'Tarik pesan ini?', text: 'Pesan dihapus untuk semua anggota obrolan.', confirmLabel: 'Tarik' }))) return;
  try {
    await lmsObrolanApi.tarik(aktif.value.id, p.id);
    Object.assign(p, { ditarik: true, isi: '', lampiran: null });
  } catch (err) {
    toastError(extractErrorMessage(err, 'Gagal menarik pesan'));
  }
};
let timer: ReturnType<typeof setInterval> | undefined;
onMounted(() => {
  timer = setInterval(() => document.visibilityState === 'visible' && ambilBaru(), 5000);
});
onBeforeUnmount(() => clearInterval(timer));

// ---- Chat pribadi baru (admin → dosen / mahasiswa) ----
type Kontak = Awaited<ReturnType<typeof lmsObrolanApi.kontak>>[number];
const kontakOpen = ref(false);
const cariKontak = ref('');
const kontak = ref<Kontak[]>([]);
const loadingKontak = ref(false);
const muatKontak = async () => {
  loadingKontak.value = true;
  try {
    kontak.value = await lmsObrolanApi.kontak(cariKontak.value.trim());
  } catch (err) {
    toastError(extractErrorMessage(err, 'Gagal memuat kontak'));
  } finally {
    loadingKontak.value = false;
  }
};
let tundaKontak: ReturnType<typeof setTimeout> | undefined;
watch(cariKontak, () => {
  clearTimeout(tundaKontak);
  tundaKontak = setTimeout(muatKontak, 300);
});
const bukaKontak = () => {
  kontakOpen.value = true;
  cariKontak.value = '';
  muatKontak();
};
const mulaiChat = async (k: Kontak) => {
  try {
    const id = await lmsObrolanApi.mulaiPribadi({ tipe: k.tipe, id: k.id });
    kontakOpen.value = false;
    const o = daftar.value.find((x) => x.id === id) ?? (await lmsObrolanApi.satu(id));
    if (!o) return;
    if (!daftar.value.some((x) => x.id === id)) daftar.value = [o, ...daftar.value];
    muatFoto(o.anggota.map((a) => `${a.tipe}${a.id}`));
    await pilih(o);
    inputPesan.value?.focus();
  } catch (err) {
    toastError(extractErrorMessage(err, 'Gagal memulai obrolan'));
  }
};

// ---- Format ----
const inisial = (nama: string) =>
  nama
    .replace(/,.*$/, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]!.toUpperCase())
    .join('');
const WARNA = ['#16a34a', '#2563eb', '#db2777', '#7c3aed', '#ea580c', '#0891b2', '#b45309'];
const warna = (teks: string) => WARNA[[...String(teks)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % WARNA.length];
const jam = (w: string) => new Date(w).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
const tanggalKey = (w: string) => new Date(w).toDateString();
const labelTanggal = (w: string) => new Date(w).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const waktuDaftar = (w: string) =>
  new Date(w).toDateString() === new Date().toDateString() ? jam(w) : new Date(w).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
const kunciPengirim = (p: PesanObrolan) => `${p.pengirim.tipe}${p.pengirim.id}`;
/** Nama pengirim tampil bila berbeda dari pesan sebelumnya atau ganti hari. */
const tampilNama = (i: number) => {
  const p = pesan.value[i]!;
  const s = pesan.value[i - 1];
  return !s || kunciPengirim(s) !== kunciPengirim(p) || tanggalKey(s.waktu) !== tanggalKey(p.waktu);
};
/** Warna nama & avatar: dosen cokelat, admin ungu, mahasiswa sesuai NIM. */
const warnaPengirim = (p: PesanObrolan) => (p.pengirim.tipe === 'D' ? '#8a6d2b' : p.pengirim.tipe === 'A' ? '#6d4bd1' : warna(p.pengirim.nomor ?? String(p.pengirim.id)));
const ringkasan = computed(() => `${meta.value.total} obrolan`);
</script>

<template>
  <div>
    <PageHeader title="Obrolan" subtitle="Pantau obrolan e-learning — grup kelas dan chat pribadi dosen & mahasiswa." />

    <div class="grid md:grid-cols-[22rem_minmax(0,1fr)] rounded-xl border border-outline-variant bg-surface-container-lowest overflow-hidden h-[calc(100vh-13rem)] min-h-[32rem]">
      <!-- Daftar obrolan -->
      <aside class="flex-col min-h-0 border-r border-outline-variant" :class="aktif ? 'hidden md:flex' : 'flex'">
        <div class="p-3 border-b border-outline-variant space-y-2">
          <div class="flex items-center gap-2">
          <div class="relative flex-1">
            <span class="material-symbols-outlined absolute left-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant" style="font-size: 18px">search</span>
            <input
              v-model="search"
              type="search"
              class="w-full pl-9 pr-3 py-1.5 border border-outline-variant rounded-md text-body-sm bg-surface-container-lowest outline-none focus:border-primary focus:ring-1 focus:ring-primary"
              placeholder="Cari nama, NIM, mata kuliah, isi pesan..."
            />
          </div>
            <button
              v-if="canCreate"
              type="button"
              class="p-1.5 rounded-md bg-primary text-on-primary hover:opacity-90 shrink-0"
              title="Chat pribadi baru ke dosen / mahasiswa"
              @click="bukaKontak"
            >
              <span class="material-symbols-outlined" style="font-size: 20px">edit_square</span>
            </button>
          </div>
          <div class="flex items-center gap-1 text-label-md">
            <button
              v-for="t in [
                { key: '', label: 'Semua' },
                { key: 'KELAS', label: 'Grup Kelas' },
                { key: 'PRIBADI', label: 'Pribadi' },
              ] as const"
              :key="t.key"
              type="button"
              class="px-2.5 py-1 rounded-full"
              :class="jenis === t.key ? 'bg-primary text-on-primary' : 'text-on-surface-variant hover:bg-surface-container'"
              @click="jenis = t.key"
            >
              {{ t.label }}
            </button>
            <span class="ml-auto text-label-sm text-on-surface-variant">{{ ringkasan }}</span>
          </div>
        </div>
        <div class="flex-1 overflow-y-auto">
          <p v-if="loadingDaftar && !daftar.length" class="p-6 text-center text-body-sm text-on-surface-variant">Memuat...</p>
          <p v-else-if="errorDaftar" class="p-4 text-body-sm text-error">{{ errorDaftar }}</p>
          <p v-else-if="!daftar.length" class="p-6 text-center text-body-sm text-on-surface-variant">Belum ada obrolan{{ search ? ' yang cocok' : '' }}.</p>
          <button
            v-for="o in daftar"
            :key="o.id"
            type="button"
            class="w-full flex items-center gap-3 px-3 py-2.5 text-left border-b border-outline-variant/60 transition-colors"
            :class="o.id === aktif?.id ? 'bg-primary-container/50' : 'hover:bg-surface-container'"
            @click="pilih(o)"
          >
            <MataKuliahIlustrasi v-if="o.jenis === 'KELAS'" :nama="o.nama" :kode="o.kodeMataKuliah ?? ''" :ikon="o.ikon" ukuran="sm" />
            <!-- Chat pribadi: foto orang pertama, foto kecil orang kedua di pojok kanan bawah -->
            <span v-else class="relative w-11 h-11 shrink-0">
              <template v-for="(a, i) in o.anggota.slice(0, 2)" :key="`${a.tipe}${a.id}`">
                <span
                  class="absolute rounded-full flex items-center justify-center text-white font-bold overflow-hidden"
                  :class="i === 0 ? 'inset-0 text-label-sm' : '-right-1 -bottom-1 w-6 h-6 text-[8px] ring-2 ring-surface-container-lowest'"
                  :style="{ background: a.tipe === 'D' ? '#8a6d2b' : a.tipe === 'A' ? '#6d4bd1' : warna(a.nomor) }"
                  :title="a.nama"
                >
                  <img v-if="fotoDari(a.tipe, a.id)" :src="fotoDari(a.tipe, a.id)!" :alt="a.nama" class="w-full h-full object-cover" />
                  <template v-else>{{ inisial(a.nama) }}</template>
                </span>
              </template>
            </span>
            <span class="min-w-0 flex-1">
              <span class="flex items-baseline gap-2">
                <span class="font-semibold text-on-surface truncate flex-1" :title="o.nama">{{ o.nama }}</span>
                <span v-if="o.terakhir" class="text-[11px] shrink-0 text-on-surface-variant">{{ waktuDaftar(o.terakhir.waktu) }}</span>
              </span>
              <span class="block text-label-sm text-on-surface-variant truncate">{{ o.keterangan }}</span>
              <span v-if="o.terakhir" class="block text-label-sm text-on-surface-variant truncate">{{ o.terakhir.pengirim }}: {{ o.terakhir.isi }}</span>
            </span>
            <span class="shrink-0 text-[10px] px-1.5 py-0.5 rounded-full bg-surface-container text-on-surface-variant" :title="`${o.jumlahPesan} pesan`">{{ o.jumlahPesan }}</span>
          </button>
        </div>
        <Pagination v-if="meta.totalPages > 1" v-model="page" :meta="meta" />
      </aside>

      <!-- Isi obrolan -->
      <section class="flex-col min-h-0" :class="aktif ? 'flex' : 'hidden md:flex'">
        <div v-if="!aktif" class="flex-1 flex flex-col items-center justify-center gap-2 p-6 text-center text-on-surface-variant">
          <span class="material-symbols-outlined text-primary" style="font-size: 48px">forum</span>
          <p class="text-body-md font-medium text-on-surface">Pilih obrolan</p>
          <p class="text-body-sm">Klik grup kelas atau chat pribadi di sebelah kiri untuk melihat isinya.</p>
        </div>
        <template v-else>
          <header class="flex items-center gap-3 px-4 py-2.5 border-b border-outline-variant">
            <button type="button" class="md:hidden text-on-surface-variant" aria-label="Kembali" @click="aktif = null">
              <span class="material-symbols-outlined">arrow_back</span>
            </button>
            <MataKuliahIlustrasi v-if="aktif.jenis === 'KELAS'" :nama="aktif.nama" :kode="aktif.kodeMataKuliah ?? ''" :ikon="aktif.ikon" ukuran="sm" />
            <span v-else class="material-symbols-outlined text-primary" style="font-size: 28px">lock_person</span>
            <div class="min-w-0 flex-1">
              <p class="font-semibold text-on-surface truncate">{{ aktif.nama }}</p>
              <p class="text-label-sm text-on-surface-variant truncate">{{ aktif.jenis === 'KELAS' ? 'Grup kelas' : 'Chat pribadi' }} · {{ aktif.keterangan }} · {{ aktif.jumlahPesan }} pesan</p>
            </div>
            <span v-if="!canCreate" class="hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded-full bg-surface-container text-label-sm text-on-surface-variant">
              <span class="material-symbols-outlined" style="font-size: 14px">visibility</span>Hanya-baca
            </span>
          </header>

          <div ref="areaPesan" class="flex-1 overflow-y-auto px-4 py-3 bg-surface-container-low/60 space-y-1">
            <p v-if="loadingPesan" class="p-6 text-center text-body-sm text-on-surface-variant">Memuat pesan...</p>
            <template v-else>
              <div v-if="adaLebihLama" class="text-center pb-2">
                <button type="button" class="text-label-md text-primary hover:underline" :disabled="loadingLama" @click="muatLebihLama">
                  {{ loadingLama ? 'Memuat...' : 'Muat pesan sebelumnya' }}
                </button>
              </div>
              <template v-for="(p, i) in pesan" :key="p.id">
                <div v-if="i === 0 || tanggalKey(pesan[i - 1]!.waktu) !== tanggalKey(p.waktu)" class="flex justify-center py-2">
                  <span class="px-3 py-0.5 rounded-full bg-surface-container text-label-sm text-on-surface-variant">{{ labelTanggal(p.waktu) }}</span>
                </div>
                <div
                  :id="`lms-pesan-${p.id}`"
                  class="group flex items-start gap-2 rounded-xl transition-colors duration-700"
                  :class="[p.saya ? 'flex-row-reverse' : '', sorot === p.id ? 'bg-primary-container/60' : '']"
                >
                  <span
                    class="w-10 h-10 shrink-0 rounded-full flex items-center justify-center text-white text-label-sm font-bold overflow-hidden"
                    :class="tampilNama(i) ? '' : 'invisible'"
                    :style="{ background: warnaPengirim(p) }"
                  >
                    <img v-if="fotoDari(p.pengirim.tipe, p.pengirim.id)" :src="fotoDari(p.pengirim.tipe, p.pengirim.id)!" :alt="p.pengirim.nama" class="w-full h-full object-cover" />
                    <template v-else>{{ inisial(p.pengirim.nama) }}</template>
                  </span>
                  <div
                    class="max-w-[75%] rounded-2xl px-3 py-1.5 shadow-sm"
                    :class="
                      p.pengirim.tipe === 'A'
                        ? 'bg-[#f3eefe] text-on-surface border border-[#b9a3f0]'
                        : p.pengirim.tipe === 'D'
                          ? 'bg-[#fdf6e3] text-on-surface border border-[#e9c97a]'
                          : 'bg-surface-container-lowest text-on-surface border border-outline-variant/60'
                    "
                  >
                    <p v-if="tampilNama(i)" class="text-label-sm font-semibold mb-0.5 flex items-center gap-1" :style="{ color: warnaPengirim(p) }">
                      {{ p.saya ? 'Anda' : p.pengirim.nama }}
                      <span v-if="p.pengirim.tipe === 'D'" class="px-1.5 rounded bg-[#8a6d2b] text-white text-[10px] font-medium">Dosen</span>
                      <span v-if="p.pengirim.tipe === 'A'" class="inline-flex items-center gap-0.5 px-1.5 rounded bg-[#6d4bd1] text-white text-[10px] font-medium">
                        <span class="material-symbols-outlined" style="font-size: 11px">verified</span>{{ p.pengirim.label || 'Admin' }}
                      </span>
                      <span v-if="p.pengirim.nomor" class="font-normal text-on-surface-variant">· {{ p.pengirim.nomor }}</span>
                    </p>
                    <button
                      v-if="p.balas && !p.ditarik"
                      type="button"
                      class="block w-full text-left mb-1 mt-0.5 rounded-lg border-l-4 border-primary bg-surface-container px-2 py-1 text-label-sm"
                      @click="lompatKe(p.balas.id)"
                    >
                      <span class="block font-semibold text-primary truncate">{{ p.balas.nama }}</span>
                      <span class="block line-clamp-2 break-words text-on-surface-variant">
                        <template v-if="p.balas.ditarik"><i>Pesan ini telah ditarik</i></template>
                        <template v-else>{{ p.balas.isi || (p.balas.lampiranNama ? `📎 ${p.balas.lampiranNama}` : '') }}</template>
                      </span>
                    </button>
                    <p v-if="p.ditarik" class="text-body-sm italic flex items-center gap-1 text-on-surface-variant">
                      <span class="material-symbols-outlined" style="font-size: 16px">block</span>Pesan ini telah ditarik pengirim
                    </p>
                    <ObrolanLampiran v-if="p.lampiran" :api="lmsObrolanApi" :obrolan-id="aktif.id" :pesan-id="p.id" :lampiran="p.lampiran" :saya="false" />
                    <p v-if="p.isi" class="text-body-sm whitespace-pre-wrap break-words">{{ p.isi }}</p>
                    <p class="text-[10px] text-right mt-0.5 text-on-surface-variant">{{ jam(p.waktu) }}</p>
                  </div>
                  <!-- Aksi admin: balas semua pesan, tarik pesan sendiri -->
                  <div v-if="canCreate && !p.ditarik" class="self-center flex gap-0.5 md:opacity-0 md:group-hover:opacity-100 transition">
                    <button type="button" class="w-6 h-6 rounded-full flex items-center justify-center text-on-surface-variant hover:text-primary hover:bg-surface-container" title="Balas" @click="balasKe = p; inputPesan?.focus()">
                      <span class="material-symbols-outlined" style="font-size: 16px">reply</span>
                    </button>
                    <button v-if="p.saya" type="button" class="w-6 h-6 rounded-full flex items-center justify-center text-on-surface-variant hover:text-error hover:bg-error-container" title="Tarik pesan" @click="tarik(p)">
                      <span class="material-symbols-outlined" style="font-size: 16px">close</span>
                    </button>
                  </div>
                </div>
              </template>
            </template>
          </div>

          <!-- Kotak ketik admin -->
          <template v-if="canCreate">
            <div v-if="balasKe" class="flex items-center gap-3 px-3 pt-2 border-t border-outline-variant">
              <span class="material-symbols-outlined text-primary" style="font-size: 20px">reply</span>
              <span class="min-w-0 flex-1 rounded-lg border-l-4 border-primary bg-surface-container px-2 py-1">
                <span class="block text-label-sm font-semibold text-primary truncate">Membalas {{ balasKe.saya ? 'diri sendiri' : balasKe.pengirim.nama }}</span>
                <span class="block text-label-sm text-on-surface-variant truncate">{{ balasKe.isi || (balasKe.lampiran ? `📎 ${balasKe.lampiran.nama}` : '') }}</span>
              </span>
              <button type="button" class="text-on-surface-variant hover:text-error" title="Batal membalas" @click="balasKe = null">
                <span class="material-symbols-outlined">close</span>
              </button>
            </div>
            <form class="flex items-end gap-2 p-3" :class="balasKe ? '' : 'border-t border-outline-variant'" @submit.prevent="kirim">
              <label class="shrink-0 flex flex-col text-[10px] text-on-surface-variant">
                Badge
                <select v-model="label" class="mt-0.5 rounded-md border border-[#b9a3f0] bg-[#f3eefe] text-[#4c2fa8] text-label-sm font-semibold px-2 py-1.5">
                  <option v-for="l in LABEL" :key="l" :value="l">{{ l }}</option>
                </select>
              </label>
              <EmojiPicker @pilih="(e) => (draf = sisipkanDiKursor(inputPesan, draf, e))" />
              <textarea
                ref="inputPesan"
                v-model="draf"
                rows="1"
                maxlength="2000"
                class="flex-1 resize-none max-h-32 px-3 py-2 border border-outline-variant rounded-2xl text-body-sm bg-surface-container-lowest focus:outline-none focus:border-primary"
                :placeholder="`Ikut mengobrol sebagai ${label}... (Enter kirim, Shift+Enter baris baru)`"
                @keydown="saatTombol"
              />
              <button
                type="submit"
                class="w-10 h-10 shrink-0 rounded-full bg-primary text-on-primary flex items-center justify-center disabled:opacity-50"
                :disabled="!draf.trim() || mengirim"
                aria-label="Kirim"
              >
                <span class="material-symbols-outlined" style="font-size: 20px">{{ mengirim ? 'hourglass_top' : 'send' }}</span>
              </button>
            </form>
          </template>
        </template>
      </section>
    </div>

    <!-- Chat pribadi baru -->
    <Modal v-model="kontakOpen" title="Chat Pribadi Baru" subtitle="Cari dosen atau mahasiswa, lalu mulai obrolan sebagai admin." size="md">
      <div class="relative mb-3">
        <span class="material-symbols-outlined absolute left-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant" style="font-size: 18px">search</span>
        <input
          v-model="cariKontak"
          type="search"
          class="w-full pl-9 pr-3 py-2 border border-outline-variant rounded-md text-body-sm bg-surface-container-lowest outline-none focus:border-primary focus:ring-1 focus:ring-primary"
          placeholder="Cari nama, NIM, atau NIDN..."
        />
      </div>
      <div class="max-h-[55vh] overflow-y-auto rounded-lg border border-outline-variant divide-y divide-outline-variant/60">
        <p v-if="loadingKontak && !kontak.length" class="p-6 text-center text-body-sm text-on-surface-variant">Memuat...</p>
        <p v-else-if="!kontak.length" class="p-6 text-center text-body-sm text-on-surface-variant">Tidak ada dosen / mahasiswa yang cocok.</p>
        <button
          v-for="k in kontak"
          :key="`${k.tipe}-${k.id}`"
          type="button"
          class="w-full flex items-center gap-3 px-3 py-2.5 text-left hover:bg-surface-container"
          @click="mulaiChat(k)"
        >
          <span
            class="w-9 h-9 shrink-0 rounded-full flex items-center justify-center text-white text-label-sm font-bold"
            :style="{ background: k.tipe === 'D' ? '#8a6d2b' : warna(k.nomor) }"
          >
            {{ inisial(k.nama) }}
          </span>
          <span class="min-w-0 flex-1">
            <span class="block font-medium text-on-surface truncate">{{ k.nama }}</span>
            <span class="block text-label-sm text-on-surface-variant truncate">{{ k.tipe === 'D' ? 'Dosen · NIDN' : 'NIM' }} {{ k.nomor }}<template v-if="k.tipe === 'M'"> · {{ k.keterangan }}</template></span>
          </span>
          <span v-if="k.tipe === 'D'" class="px-1.5 rounded bg-[#8a6d2b] text-white text-[10px] font-medium">Dosen</span>
        </button>
      </div>
    </Modal>
  </div>
</template>
