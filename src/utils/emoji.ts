/**
 * Sisipkan teks (mis. emoji) di posisi kursor sebuah input / textarea, lalu kembalikan nilai baru.
 * Kursor dipindah ke setelah teks yang disisipkan (dilakukan setelah Vue memperbarui DOM).
 */
export const sisipkanDiKursor = (el: HTMLInputElement | HTMLTextAreaElement | null, nilai: string, teks: string): string => {
  if (!el) return nilai + teks;
  const awal = el.selectionStart ?? nilai.length;
  const akhir = el.selectionEnd ?? nilai.length;
  const baru = nilai.slice(0, awal) + teks + nilai.slice(akhir);
  const posisi = awal + teks.length;
  requestAnimationFrame(() => {
    el.focus();
    el.setSelectionRange(posisi, posisi);
  });
  return baru;
};
