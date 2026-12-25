<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue';

/**
 * Tombol + panel pemilih emoji standar (Unicode, gaya WhatsApp) untuk kotak ketik obrolan / komentar.
 * - Kategori: Terakhir dipakai, Senyum & Emosi, Gestur & Orang, Hati & Simbol, Hewan & Alam, Makanan, Aktivitas, Benda.
 * - Klik emoji → emit('pilih', emoji); penyisipan di posisi kursor dilakukan pemanggil (lihat sisipkanEmoji di bawah).
 * - "Terakhir dipakai" disimpan di localStorage per browser (opsional; gagal disimpan tidak masalah).
 * posisi: 'atas' (panel muncul di atas tombol — untuk kotak ketik di bawah layar) atau 'bawah'.
 */
const props = withDefaults(defineProps<{ posisi?: 'atas' | 'bawah'; ukuranTombol?: number }>(), { posisi: 'atas', ukuranTombol: 40 });
const emit = defineEmits<{ pilih: [emoji: string] }>();

const KATEGORI: { kunci: string; ikon: string; label: string; emoji: string }[] = [
  {
    kunci: 'senyum',
    ikon: '😀',
    label: 'Senyum & Emosi',
    emoji:
      '😀 😃 😄 😁 😆 😅 🤣 😂 🙂 🙃 😉 😊 😇 🥰 😍 🤩 😘 😗 😚 😙 😋 😛 😜 🤪 😝 🤑 🤗 🤭 🤫 🤔 🤐 🤨 😐 😑 😶 😏 😒 🙄 😬 😌 😔 😪 🤤 😴 😷 🤒 🤕 🤢 🤮 🥵 🥶 🥴 😵 🤯 🤠 🥳 😎 🤓 🧐 😕 😟 🙁 😮 😯 😲 😳 🥺 😦 😧 😨 😰 😥 😢 😭 😱 😖 😣 😞 😓 😩 😫 🥱 😤 😡 😠 🤬 😈 👿 💀 💩 🤡 👻 👽 🤖 😺 😸 😹 😻 😼 😽 🙀 😿 😾',
  },
  {
    kunci: 'gestur',
    ikon: '👍',
    label: 'Gestur & Orang',
    emoji:
      '👋 🤚 🖐️ ✋ 🖖 👌 🤌 🤏 ✌️ 🤞 🤟 🤘 🤙 👈 👉 👆 👇 ☝️ 👍 👎 ✊ 👊 🤛 🤜 👏 🙌 👐 🤲 🤝 🙏 ✍️ 💪 🦾 👀 👁️ 👂 👃 🧠 👄 👶 🧒 👦 👧 🧑 👨 👩 🧓 👴 👵 🙍 🙎 🙅 🙆 💁 🙋 🙇 🤦 🤷 👨‍🎓 👩‍🎓 👨‍🏫 👩‍🏫 👨‍💻 👩‍💻 👨‍⚕️ 👩‍⚕️ 🧕 👮 🕵️ 💂 👷 🤴 👸 🦸 🦹 🧙 🏃 🚶 💃 🕺 👯 🧘',
  },
  {
    kunci: 'hati',
    ikon: '❤️',
    label: 'Hati & Simbol',
    emoji:
      '❤️ 🧡 💛 💚 💙 💜 🖤 🤍 🤎 💔 ❣️ 💕 💞 💓 💗 💖 💘 💝 💟 ☮️ ✝️ ☪️ 🕉️ ☯️ 🔯 🕎 ✡️ ♈ 💯 ✅ ☑️ ✔️ ❌ ❎ ➕ ➖ ➗ ✖️ ❓ ❔ ❕ ❗ ‼️ ⁉️ 💤 💢 💬 💭 🗯️ ♻️ ⚠️ 🚫 ⛔ 🔞 📵 🆗 🆕 🆒 🆙 🆓 🔴 🟠 🟡 🟢 🔵 🟣 ⚫ ⚪ 🟤 ⭐ 🌟 ✨ ⚡ 🔥 💥 🎵 🎶 ➡️ ⬅️ ⬆️ ⬇️ 🔝 🔙',
  },
  {
    kunci: 'alam',
    ikon: '🐱',
    label: 'Hewan & Alam',
    emoji:
      '🐶 🐱 🐭 🐹 🐰 🦊 🐻 🐼 🐨 🐯 🦁 🐮 🐷 🐸 🐵 🙈 🙉 🙊 🐔 🐧 🐦 🐤 🦆 🦅 🦉 🦇 🐺 🐗 🐴 🦄 🐝 🐛 🦋 🐌 🐞 🐜 🐢 🐍 🦎 🐙 🦑 🦐 🐠 🐟 🐬 🐳 🐋 🦈 🐊 🐘 🦒 🐪 🐄 🐑 🐐 🐈 🐓 🌵 🎄 🌲 🌳 🌴 🌱 🌿 ☘️ 🍀 🍁 🍂 🍃 🌷 🌹 🥀 🌺 🌸 🌼 🌻 🌞 🌝 🌛 🌙 🌎 🪐 ⭐ ☀️ 🌤️ ⛅ 🌥️ 🌧️ ⛈️ 🌩️ ❄️ ☃️ 🌈 ☔ 💧 🌊',
  },
  {
    kunci: 'makanan',
    ikon: '🍔',
    label: 'Makanan & Minuman',
    emoji:
      '🍏 🍎 🍐 🍊 🍋 🍌 🍉 🍇 🍓 🍈 🍒 🍑 🥭 🍍 🥥 🥝 🍅 🍆 🥑 🥦 🥬 🥒 🌶️ 🌽 🥕 🥔 🍠 🥐 🍞 🥖 🧀 🥚 🍳 🥞 🥓 🥩 🍗 🍖 🌭 🍔 🍟 🍕 🥪 🌮 🌯 🥗 🍝 🍜 🍲 🍛 🍣 🍱 🥟 🍤 🍙 🍚 🍘 🍢 🍡 🍧 🍨 🍦 🥧 🧁 🍰 🎂 🍮 🍭 🍬 🍫 🍿 🍩 🍪 🥛 🍼 ☕ 🍵 🧃 🥤 🧋 🍶 🧉',
  },
  {
    kunci: 'aktivitas',
    ikon: '⚽',
    label: 'Aktivitas',
    emoji:
      '⚽ 🏀 🏈 ⚾ 🎾 🏐 🏉 🎱 🏓 🏸 🥅 🏒 🏏 ⛳ 🏹 🎣 🥊 🥋 🎽 🛹 ⛸️ 🎿 🏆 🥇 🥈 🥉 🏅 🎖️ 🎗️ 🎫 🎟️ 🎪 🎭 🎨 🎬 🎤 🎧 🎼 🎹 🥁 🎷 🎺 🎸 🎻 🎲 ♟️ 🎯 🎳 🎮 🧩 🎉 🎊 🎈 🎁 🎀 🎃 🎄 🎆 🎇 🧨 ✨ 🎐 🎑 🧧',
  },
  {
    kunci: 'benda',
    ikon: '💡',
    label: 'Benda & Sekolah',
    emoji:
      '📚 📖 📕 📗 📘 📙 📓 📔 📒 📝 ✏️ ✒️ 🖊️ 🖋️ 🖍️ 📌 📍 📎 🖇️ 📏 📐 ✂️ 🗂️ 📁 📂 📅 📆 🗓️ 📇 📈 📉 📊 📋 🗒️ 🎓 🏫 💻 🖥️ ⌨️ 🖱️ 🖨️ 📱 ☎️ 📞 📠 📺 📷 📸 📹 🎥 💡 🔦 🕯️ 🔋 🔌 💾 💿 📀 ⏰ ⏱️ ⏳ ⌛ 📡 🔔 🔕 📢 📣 ✉️ 📧 📨 📩 📤 📥 📦 🔑 🗝️ 🔒 🔓 🔨 🛠️ 🔧 🔩 ⚙️ 🧪 🔬 🔭 💊 💉 🩺 💰 💳 🧾 🚗 🚌 🏍️ 🚲 ✈️ 🚀 🏠 🏢 🕌 ⛪',
  },
];
const daftar = KATEGORI.map((k) => ({ ...k, list: k.emoji.split(' ').filter(Boolean) }));

const KUNCI_SIMPAN = 'emoji-terakhir';
const MAKS_TERAKHIR = 24;
const bacaTerakhir = (): string[] => {
  try {
    const v = JSON.parse(localStorage.getItem(KUNCI_SIMPAN) ?? '[]');
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string').slice(0, MAKS_TERAKHIR) : [];
  } catch {
    return [];
  }
};
const terakhir = ref<string[]>(bacaTerakhir());

const buka = ref(false);
const aktif = ref(terakhir.value.length ? 'terakhir' : 'senyum');
const tampil = computed(() => (aktif.value === 'terakhir' ? terakhir.value : (daftar.find((k) => k.kunci === aktif.value)?.list ?? [])));
const judul = computed(() => (aktif.value === 'terakhir' ? 'Terakhir dipakai' : (daftar.find((k) => k.kunci === aktif.value)?.label ?? '')));

const pilih = (e: string) => {
  emit('pilih', e);
  terakhir.value = [e, ...terakhir.value.filter((x) => x !== e)].slice(0, MAKS_TERAKHIR);
  try {
    localStorage.setItem(KUNCI_SIMPAN, JSON.stringify(terakhir.value));
  } catch {
    /* penyimpanan opsional */
  }
};

// Tutup saat klik di luar panel / tekan Esc.
const akar = ref<HTMLElement | null>(null);
const klikLuar = (e: MouseEvent) => {
  if (akar.value && !akar.value.contains(e.target as Node)) buka.value = false;
};
const tombolEsc = (e: KeyboardEvent) => {
  if (e.key === 'Escape') buka.value = false;
};
const toggle = () => {
  buka.value = !buka.value;
  if (buka.value) {
    document.addEventListener('mousedown', klikLuar);
    document.addEventListener('keydown', tombolEsc);
  } else {
    document.removeEventListener('mousedown', klikLuar);
    document.removeEventListener('keydown', tombolEsc);
  }
};
onBeforeUnmount(() => {
  document.removeEventListener('mousedown', klikLuar);
  document.removeEventListener('keydown', tombolEsc);
});
</script>

<template>
  <div ref="akar" class="relative shrink-0">
    <button
      type="button"
      class="rounded-full text-on-surface-variant hover:bg-surface-container flex items-center justify-center"
      :class="buka ? 'text-primary bg-surface-container' : ''"
      :style="{ width: `${props.ukuranTombol}px`, height: `${props.ukuranTombol}px` }"
      title="Emoji"
      aria-label="Pilih emoji"
      @click="toggle"
    >
      <span class="material-symbols-outlined" style="font-size: 22px">sentiment_satisfied</span>
    </button>
    <div
      v-if="buka"
      class="absolute left-0 z-40 w-[19.5rem] max-w-[calc(100vw-2rem)] rounded-xl border border-outline-variant bg-surface-container-lowest shadow-lg"
      :class="props.posisi === 'atas' ? 'bottom-full mb-2' : 'top-full mt-2'"
    >
      <div class="flex border-b border-outline-variant px-1">
        <button
          v-if="terakhir.length"
          type="button"
          class="flex-1 py-1.5 text-[18px] leading-none border-b-2"
          :class="aktif === 'terakhir' ? 'border-primary' : 'border-transparent opacity-60 hover:opacity-100'"
          title="Terakhir dipakai"
          @click="aktif = 'terakhir'"
        >
          🕘
        </button>
        <button
          v-for="k in daftar"
          :key="k.kunci"
          type="button"
          class="flex-1 py-1.5 text-[18px] leading-none border-b-2"
          :class="aktif === k.kunci ? 'border-primary' : 'border-transparent opacity-60 hover:opacity-100'"
          :title="k.label"
          @click="aktif = k.kunci"
        >
          {{ k.ikon }}
        </button>
      </div>
      <p class="px-3 pt-2 text-label-sm font-semibold text-on-surface-variant">{{ judul }}</p>
      <div class="grid grid-cols-8 gap-0.5 p-2 max-h-56 overflow-y-auto">
        <button
          v-for="e in tampil"
          :key="e"
          type="button"
          class="h-9 rounded-md text-[22px] leading-none hover:bg-surface-container flex items-center justify-center"
          @click="pilih(e)"
        >
          {{ e }}
        </button>
      </div>
    </div>
  </div>
</template>
