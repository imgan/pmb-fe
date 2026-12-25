<script setup lang="ts">
import PasswordInput from '@/components/ui/PasswordInput.vue';
import { ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useMahasiswaAuthStore } from '@/stores/mahasiswaAuth';
import { mahasiswaAuthApi } from '@/api/mahasiswaAuth';
import { extractErrorMessage } from '@/api/http';

const identifier = ref('');
const password = ref('');
const loading = ref(false);
const error = ref<string | null>(null);
const sukses = ref<string | null>(null);

const mahasiswaAuthStore = useMahasiswaAuthStore();
const router = useRouter();
const route = useRoute();

const handleSubmit = async () => {
  loading.value = true;
  error.value = null;
  sukses.value = null;
  try {
    const trimmed = identifier.value.trim();
    const isEmail = trimmed.includes('@');
    await mahasiswaAuthStore.login({
      ...(isEmail ? { email: trimmed } : { nim: trimmed }),
      password: password.value,
    });
    const redirect = (route.query.redirect as string) || '/mahasiswa/dashboard';
    router.push(redirect);
  } catch (err) {
    error.value = extractErrorMessage(err, 'NIM/email atau password salah');
  } finally {
    loading.value = false;
  }
};

// Lupa password: verifikasi NIM + tanggal lahir (atau NIK KTP bila tanggal lahir belum diinput).
const modeReset = ref(false);
const resetNim = ref('');
const metode = ref<'tanggal' | 'nik'>('tanggal');
const resetTanggal = ref('');
const resetNik = ref('');
const resetLoading = ref(false);
const resetError = ref<string | null>(null);

const bukaReset = () => {
  modeReset.value = true;
  resetError.value = null;
  sukses.value = null;
  if (!resetNim.value && !identifier.value.includes('@')) resetNim.value = identifier.value.trim();
};
const tutupReset = () => {
  modeReset.value = false;
  resetError.value = null;
};
const pilihMetode = (m: 'tanggal' | 'nik') => {
  metode.value = m;
  resetError.value = null;
};

const handleReset = async () => {
  resetLoading.value = true;
  resetError.value = null;
  try {
    const nim = resetNim.value.trim();
    const pesan = await mahasiswaAuthApi.resetPassword(
      metode.value === 'tanggal' ? { nim, tanggalLahir: resetTanggal.value } : { nim, nik: resetNik.value.trim() }
    );
    identifier.value = nim;
    password.value = '';
    resetTanggal.value = '';
    resetNik.value = '';
    sukses.value = pesan;
    modeReset.value = false;
  } catch (err) {
    resetError.value = extractErrorMessage(err, 'Reset password gagal');
    // Tanggal lahir belum tercatat → arahkan langsung ke verifikasi NIK.
    if (metode.value === 'tanggal' && /NIK KTP/i.test(resetError.value ?? '') && /belum tercatat/i.test(resetError.value ?? '')) metode.value = 'nik';
  } finally {
    resetLoading.value = false;
  }
};

const inputClass =
  'w-full px-3 py-2 border border-outline-variant rounded-md bg-surface-container-lowest text-body-md text-on-surface outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors';
</script>

<template>
  <div class="min-h-screen flex items-center justify-center bg-surface px-4 py-16">
    <div class="w-full max-w-sm">
      <div class="text-center mb-8">
        <div class="w-14 h-14 rounded-xl bg-primary text-on-primary flex items-center justify-center mx-auto mb-4">
          <span class="material-symbols-outlined" style="font-size: 28px">{{ modeReset ? 'lock_reset' : 'group' }}</span>
        </div>
        <h1 class="font-semibold text-headline-lg text-primary">{{ modeReset ? 'Reset Password' : 'Portal Mahasiswa' }}</h1>
        <p class="text-body-md text-on-surface-variant mt-1">
          {{ modeReset ? 'Verifikasi data Anda, password akan dikembalikan ke NIM.' : 'Masuk menggunakan NIM/email & password Anda.' }}
        </p>
      </div>

      <!-- Form login -->
      <form
        v-if="!modeReset"
        class="bg-surface-container-lowest border border-outline-variant rounded-lg shadow-sm p-6 space-y-4"
        @submit.prevent="handleSubmit"
      >
        <div v-if="sukses" class="px-3 py-2 rounded-md bg-[#e6f4ea] text-[#1e6b34] text-body-sm">{{ sukses }}</div>
        <div v-if="error" class="px-3 py-2 rounded-md bg-error-container text-on-error-container text-body-sm">
          {{ error }}
        </div>

        <label class="block">
          <span class="block font-medium text-label-md text-on-surface mb-2">NIM / Email</span>
          <input v-model="identifier" type="text" required autocomplete="username" :class="inputClass" />
        </label>

        <label class="block">
          <span class="flex items-center justify-between mb-2">
            <span class="font-medium text-label-md text-on-surface">Password</span>
            <button type="button" class="text-label-sm text-primary hover:underline" @click="bukaReset">Lupa password?</button>
          </span>
          <PasswordInput v-model="password" required autocomplete="current-password" />
        </label>

        <button
          type="submit"
          :disabled="loading"
          class="w-full py-2.5 rounded-md bg-primary text-on-primary font-medium text-label-md hover:opacity-90 transition-opacity disabled:opacity-60"
        >
          {{ loading ? 'Memproses...' : 'Masuk' }}
        </button>
      </form>

      <!-- Form reset password -->
      <form
        v-else
        class="bg-surface-container-lowest border border-outline-variant rounded-lg shadow-sm p-6 space-y-4"
        @submit.prevent="handleReset"
      >
        <div v-if="resetError" class="px-3 py-2 rounded-md bg-error-container text-on-error-container text-body-sm">
          {{ resetError }}
        </div>

        <label class="block">
          <span class="block font-medium text-label-md text-on-surface mb-2">NIM</span>
          <input v-model="resetNim" type="text" required inputmode="numeric" autocomplete="username" :class="inputClass" />
        </label>

        <div>
          <span class="block font-medium text-label-md text-on-surface mb-2">Verifikasi dengan</span>
          <div class="grid grid-cols-2 gap-1 p-1 rounded-md bg-surface-container">
            <button
              type="button"
              class="py-1.5 rounded text-label-md transition-colors"
              :class="metode === 'tanggal' ? 'bg-surface-container-lowest text-primary font-semibold shadow-sm' : 'text-on-surface-variant'"
              @click="pilihMetode('tanggal')"
            >
              Tanggal Lahir
            </button>
            <button
              type="button"
              class="py-1.5 rounded text-label-md transition-colors"
              :class="metode === 'nik' ? 'bg-surface-container-lowest text-primary font-semibold shadow-sm' : 'text-on-surface-variant'"
              @click="pilihMetode('nik')"
            >
              NIK KTP
            </button>
          </div>
        </div>

        <label v-if="metode === 'tanggal'" class="block">
          <span class="block font-medium text-label-md text-on-surface mb-2">Tanggal Lahir</span>
          <input v-model="resetTanggal" type="date" required :class="inputClass" />
          <span class="block mt-1 text-label-sm text-on-surface-variant">Belum pernah mengisi tanggal lahir? Pilih verifikasi NIK KTP.</span>
        </label>
        <label v-else class="block">
          <span class="block font-medium text-label-md text-on-surface mb-2">NIK KTP</span>
          <input
            v-model="resetNik"
            type="text"
            required
            inputmode="numeric"
            maxlength="16"
            pattern="\d{16}"
            title="NIK KTP 16 digit angka"
            placeholder="16 digit NIK"
            :class="inputClass"
          />
        </label>

        <button
          type="submit"
          :disabled="resetLoading"
          class="w-full py-2.5 rounded-md bg-primary text-on-primary font-medium text-label-md hover:opacity-90 transition-opacity disabled:opacity-60"
        >
          {{ resetLoading ? 'Memproses...' : 'Reset Password' }}
        </button>
        <button type="button" class="w-full text-label-md text-primary hover:underline" @click="tutupReset">Kembali ke login</button>
      </form>
    </div>
  </div>
</template>
