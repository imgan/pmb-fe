export const downloadBlob = (blob: Blob, filename: string) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

/**
 * Perangkat layar kecil (HP): membuka blob di tab baru sering gagal (tab kosong / diblokir browser),
 * jadi dideteksi dari lebar layar / pointer kasar supaya PDF bisa langsung diunduh.
 */
export const isLayarKecil = (): boolean => {
  if (typeof window === 'undefined') return false;
  try {
    const sempit = window.matchMedia('(max-width: 768px)').matches;
    // Pointer kasar tanpa pointer halus = HP/tablet sentuh (bukan laptop layar sentuh ber-mouse).
    const sentuh = window.matchMedia('(pointer: coarse)').matches && !window.matchMedia('(pointer: fine)').matches;
    return sempit || sentuh;
  } catch {
    return window.innerWidth <= 768;
  }
};

/**
 * Menampilkan blob (mis. PDF). Di desktop dibuka inline di tab baru (pratinjau native browser);
 * di HP (layar kecil) langsung diunduh karena blob di tab baru sering gagal dibuka.
 */
export const openBlob = (blob: Blob, filename = 'dokumen.pdf') => {
  if (isLayarKecil()) {
    downloadBlob(blob, filename);
    return;
  }
  const url = URL.createObjectURL(blob);
  const win = window.open(url, '_blank');
  // Popup diblokir (umum di HP) → fallback ke unduh supaya dokumen tetap bisa diakses.
  if (!win) {
    downloadBlob(blob, filename);
    setTimeout(() => URL.revokeObjectURL(url), 1_000);
    return;
  }
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
};

/**
 * Converts a `data:...;base64,...` URI into a Blob. Browsers block navigating/embedding `data:` URLs
 * directly (e.g. iframe src or a new-tab link), so anything stored as a data URI must be converted to
 * a `blob:` object URL (via URL.createObjectURL) before it can be opened or previewed.
 */
export const dataUrlToBlob = (dataUrl: string): Blob => {
  const [header, base64] = dataUrl.split(',');
  const mimeMatch = header.match(/data:(.*?);base64/);
  const mime = mimeMatch?.[1] ?? 'application/octet-stream';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
};

/** Ambil nama file dari header Content-Disposition (`filename="..."`); fallback bila tidak ada. */
export const filenameFromDisposition = (disposition: string | undefined | null, fallback: string): string => {
  const match = disposition?.match(/filename="?([^";]+)"?/i);
  return match?.[1] ?? fallback;
};

export interface NamedBlob {
  blob: Blob;
  filename: string;
}
