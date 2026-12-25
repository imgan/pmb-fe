<script setup lang="ts">
import PanduanDoc, { type PanduanBagian } from '@/components/PanduanDoc.vue';

/** Panduan Portal Mahasiswa, disusun mengikuti urutan menu di bar navigasi atas. */
const bagian: PanduanBagian[] = [
  {
    id: 'umum',
    judul: 'Umum & Profil',
    icon: 'info',
    pengantar: 'Portal Mahasiswa untuk mengurus perkuliahan secara mandiri: KRS, presensi, nilai, pengajuan, hingga pembayaran.',
    menu: [
      {
        judul: 'Login',
        ringkas: 'Masuk memakai NIM atau email beserta password.',
        catatan: [
          'Password awal mahasiswa baru adalah NIM. Segera ganti setelah login pertama.',
          'Lupa password? Klik Lupa password? di halaman login, isi NIM lalu verifikasi dengan tanggal lahir (atau NIK KTP bila tanggal lahir belum diisi). Password kembali menjadi NIM.',
          'Bila verifikasi gagal, minta BAAK/Prodi untuk mereset password Anda.',
        ],
      },
      {
        judul: 'Profil Saya',
        ringkas: 'Klik nama/foto di pojok kanan atas untuk mengganti foto profil dan password.',
      },
      {
        judul: 'Dashboard',
        to: 'mahasiswa-dashboard',
        ringkas: 'Ringkasan profil akademik Anda: biodata singkat (NIM, prodi, kelas, tahun masuk, status) dan daftar matakuliah beserta nilainya.',
      },
      {
        judul: 'Biodata',
        to: 'mahasiswa-biodata',
        ringkas: 'Lengkapi dan perbarui biodata (data pribadi, alamat, kontak, orang tua/wali), lalu klik Simpan.',
        catatan: ['Biodata dipakai untuk pelaporan PDDIKTI dan surat-menyurat, pastikan sesuai KTP/KK.'],
      },
    ],
  },
  {
    id: 'jadwal',
    judul: 'Jadwal',
    icon: 'event_note',
    menu: [
      {
        judul: 'Pengumuman',
        to: 'mahasiswa-pengumuman',
        ringkas: 'Informasi perkuliahan dari BAAK untuk mahasiswa (semua prodi atau prodi Anda). Pengumuman penting tampil paling atas.',
      },
      {
        judul: 'Kalender Akademik',
        to: 'mahasiswa-kalender-akademik',
        ringkas: 'Jadwal kegiatan akademik dari BAAK (perkuliahan, KRS, ujian, libur, wisuda, dll.) dalam tampilan kalender bulanan atau daftar.',
        langkah: ['Pilih tahun akademik (default tahun aktif).', 'Klik kegiatan pada kalender untuk melihat tanggal & keterangannya; warna menunjukkan kategori kegiatan.'],
      },
      {
        judul: 'Jadwal Kuliah & Presensi',
        to: 'mahasiswa-jadwal',
        ringkas: 'Jadwal kelas sesuai KRS yang disetujui, sekaligus tempat mengisi presensi mandiri.',
        langkah: [
          'Klik Detail pada matakuliah untuk melihat realisasi mengajar dosen per pertemuan.',
          'Saat dosen sudah memulai kelas, klik tombol Hadir pada pertemuan tersebut.',
        ],
        catatan: ['Presensi baru bisa diisi setelah KRS Anda disetujui dosen PA/BAAK.'],
      },
    ],
  },
  {
    id: 'akademik',
    judul: 'Akademik',
    icon: 'school',
    menu: [
      {
        judul: 'KRS',
        to: 'mahasiswa-krs',
        ringkas: 'Kartu Rencana Studi — pilih matakuliah semester berjalan, atau matakuliah semester lain yang belum diambil / perlu diulang.',
        langkah: [
          'Centang matakuliah (gunakan filter semester untuk melihat semester lain).',
          'Perhatikan total SKS terhadap batas maksimal: semester 1–2 = 20 SKS, semester 3 ke atas = 24 SKS.',
          'Klik Ajukan. Status menjadi Diajukan sampai disetujui dosen PA/BAAK.',
        ],
        catatan: [
          'Matakuliah dengan nilai di bawah C wajib diulang dan bisa diambil kembali di KRS. Matakuliah mengulang boleh bentrok jadwal.',
          'Satu periode hanya punya satu KRS; matakuliah mengulang masuk ke KRS yang sama.',
          'KRS bisa terhambat bila masih ada tunggakan tagihan melewati batas yang ditentukan keuangan. Tagihan TA/Skripsi dan wisuda tidak ikut dihitung.',
        ],
      },
      {
        judul: 'Kontrak Kuliah',
        to: 'mahasiswa-kontrak-kuliah',
        ringkas: 'Kontrak perkuliahan setiap matakuliah di KRS Anda, dikelompokkan per tahun akademik, yang diunggah oleh dosen pengampu.',
        langkah: ['Klik Lihat Kontrak pada matakuliah untuk membuka kontraknya di popup (bisa di-scroll).', 'Klik Unduh di popup bila ingin menyimpan filenya.'],
        catatan: ['Matakuliah bertanda Belum diunggah dosen berarti dosen pengampu belum mengunggah kontraknya.'],
      },
      {
        judul: 'E-learning',
        to: 'mahasiswa-elearning',
        ringkas: 'Materi, video, kuis, dan tugas dari dosen di kelas Anda.',
        langkah: ['Buka My Class dan pilih kelas.', 'Pelajari materi, kerjakan kuis, atau kumpulkan tugas. Jawaban kuis bisa disimpan sebagai draf sebelum dikirim.'],
        catatan: [
          'Tersedia juga My Team untuk tugas kelompok, Timeline, Learning History, Obrolan, dan Jelajah materi kelas lain.',
          'My Class, Beranda, dan Timeline hanya menampilkan kelas dari KRS semester aktif. Setelah pergantian semester, kelas lama beserta nilai dan progresnya ada di Learning History.',
          'Di kolom komentar, medali tertinggi setiap mahasiswa tampil di samping namanya.',
          'Tautan (http/https/www) di komentar bisa diklik dan otomatis terbuka di tab baru.',
        ],
      },
      {
        judul: 'Cuti',
        to: 'mahasiswa-pengajuan-cuti',
        ringkas: 'Ajukan cuti akademik. Pengajuan diproses prodi (disetujui/ditolak); selama belum diproses masih bisa dibatalkan.',
      },
      {
        judul: 'Kurikulum',
        to: 'mahasiswa-kurikulum',
        ringkas: 'Daftar matakuliah kurikulum prodi per semester beserta status kelulusan Anda di tiap matakuliah.',
      },
      {
        judul: 'Kehadiran',
        to: 'mahasiswa-kehadiran',
        ringkas: 'Rekap kehadiran Anda per matakuliah yang diambil di KRS: jumlah hadir, izin, sakit, alpa dan persentasenya.',
      },
      {
        judul: 'Angket Dosen',
        to: 'mahasiswa-angket-dosen',
        ringkas: 'Penilaian setiap dosen pengajar pada mata kuliah di KRS Anda yang sudah disetujui (tahun akademik aktif).',
        langkah: [
          'Buka Akademik → Angket Dosen; setiap mata kuliah menampilkan dosen pengajarnya dan kehadiran Anda.',
          'Klik Isi Angket pada dosen, pilih jawaban untuk setiap pertanyaan (pertanyaan isian boleh dikosongkan), tambahkan saran bila ada.',
          'Klik Kirim Angket. Status dosen berubah menjadi Sudah dinilai.',
        ],
        catatan: ['Satu angket per dosen per mata kuliah dan tidak bisa diubah setelah dikirim. Jawaban bersifat rahasia.'],
      },
      {
        judul: 'Bimbingan DPA',
        to: 'mahasiswa-bimbingan',
        ringkas: 'Catatan konsultasi bimbingan TA/Skripsi yang diinput dosen pembimbing Anda. Hanya bisa dilihat.',
      },
      {
        judul: 'Cetak Surat',
        to: 'mahasiswa-surat-keterangan',
        ringkas: 'Ajukan surat keterangan (mis. aktif kuliah, izin penelitian) dan pantau statusnya.',
        langkah: ['Klik Ajukan Surat, pilih jenis surat dan isi keperluannya.', 'Pantau statusnya di daftar pengajuan sampai diproses BAAK.'],
      },
    ],
  },
  {
    id: 'tingkat-akhir',
    judul: 'Tingkat Akhir',
    icon: 'workspace_premium',
    menu: [
      {
        judul: 'Informasi Dosen',
        to: 'mahasiswa-informasi-dosen',
        ringkas: 'Daftar dosen beserta kontak (No Telp & WhatsApp) untuk keperluan bimbingan. Klik nomor WhatsApp untuk langsung chat.',
      },
    ],
  },
  {
    id: 'hasil-studi',
    judul: 'Hasil Studi',
    icon: 'grading',
    menu: [
      {
        judul: 'Nilai (KHS)',
        to: 'mahasiswa-nilai',
        ringkas: 'Kartu Hasil Studi per semester: nilai angka, huruf, IP semester. Pilih semester lalu Cetak KHS bila perlu.',
        catatan: ['Skala: A ≥ 85, A- ≥ 80, B+ ≥ 75, B ≥ 70, B- ≥ 65, C+ ≥ 60, C ≥ 55, D ≥ 45, E di bawahnya.'],
      },
      {
        judul: 'Transkrip',
        to: 'mahasiswa-transkrip',
        ringkas: 'Rekap seluruh nilai dari semester pertama hingga saat ini beserta total SKS lulus dan IPK.',
      },
      {
        judul: 'Pendaftaran Judul TA',
        to: 'mahasiswa-pengajuan-judul',
        ringkas: 'Ajukan judul TA/Skripsi dan usulan dosen pembimbing.',
        langkah: [
          'Form hanya bisa diisi selama periode pengajuan yang dibuka prodi.',
          'Pengajuan yang masih menunggu verifikasi bisa diubah atau dibatalkan.',
        ],
      },
      {
        judul: 'KKP',
        to: 'mahasiswa-pengajuan-kkp',
        ringkas: 'Pendaftaran Kuliah Kerja Praktek: satu pendaftaran per tahun ajaran aktif; bisa diubah selama nilai belum diisi.',
      },
      {
        judul: 'Sidang',
        to: 'mahasiswa-pengajuan-sidang',
        ringkas: 'Pengajuan sidang TA/Skripsi setelah judul disetujui.',
        langkah: [
          'Pilih jadwal sidang yang dibuka prodi lalu ajukan.',
          'Pantau jadwal, nilai sidang, dan lembar koreksi/revisi dari dosen penguji di halaman yang sama.',
        ],
      },
    ],
  },
  {
    id: 'keuangan',
    judul: 'Pembayaran & KTM',
    icon: 'payments',
    menu: [
      {
        judul: 'Pembayaran',
        to: 'mahasiswa-pembayaran',
        ringkas: 'Riwayat tagihan dan pembayaran kuliah per semester serta nomor Virtual Account (VA) Anda, ditambah tagihan TA/Skripsi dan wisuda beserta jadwal cicilan dan riwayat pembayarannya.',
        langkah: [
          'Salin nomor VA (tombol salin) lalu bayar melalui bank/aplikasi sesuai instruksi keuangan.',
          'Setelah pembayaran tercatat, cetak kwitansi dari baris pembayaran.',
        ],
        catatan: ['Bila nomor VA belum tersedia, hubungi bagian keuangan.', 'Kwitansi dicetak di setengah atas kertas A4.', 'Tagihan TA/Skripsi dan wisuda boleh dicicil; pembayaran otomatis melunasi cicilan paling awal lebih dulu.'],
      },
      {
        judul: 'Cetak KTM',
        to: 'mahasiswa-ktm',
        ringkas: 'Cetak Kartu Tanda Mahasiswa. Bila ada data yang kurang (mis. foto), halaman menampilkan daftarnya — foto diatur lewat menu profil di pojok kanan atas.',
      },
    ],
  },
  {
    id: 'mobile',
    judul: 'Aplikasi Mobile SMART Mahasiswa',
    icon: 'smartphone',
    pengantar:
      'Aplikasi Android SMART Mahasiswa memakai akun dan data yang sama dengan portal web ini. Panduan lengkap bergambar tersedia di dokumen "Panduan SMART - Aplikasi Mobile".',
    menu: [
      {
        judul: 'Pasang & Masuk',
        ringkas: 'Pasang aplikasi SMART Mahasiswa di HP Android, lalu masuk dengan NIM/email dan password portal mahasiswa.',
        langkah: [
          'Unduh berkas APK SMART Mahasiswa dari tautan resmi yang dibagikan kampus, lalu buka berkasnya dan pilih Pasang. Bila diminta, izinkan pemasangan dari sumber tersebut.',
          'Buka aplikasi, isi NIM / Email dan Kata Sandi, centang Ingat saya bila perlu, lalu ketuk Masuk ke Akun.',
          'Setelah berhasil masuk, aplikasi menawarkan Login Biometrik. Pilih Aktifkan agar selanjutnya cukup masuk dengan sidik jari / wajah.',
        ],
        catatan: [
          'Sesi di aplikasi berlaku hingga 30 hari. Bila password diganti atau direset, Anda otomatis diminta masuk ulang.',
          'Lupa sandi? Ketuk Lupa sandi? di halaman masuk, isi NIM, lalu verifikasi dengan tanggal lahir atau NIK KTP. Password kembali menjadi NIM.',
          'Saat ini aplikasi tersedia untuk Android. Pengguna iPhone memakai portal web.',
        ],
      },
      {
        judul: 'Navigasi Aplikasi',
        ringkas:
          'Bar bawah berisi Jadwal, Tugas LMS, Beranda (tombol bulat di tengah), Nilai KHS, dan Profil. Ikon Obrolan dan Notifikasi ada di pojok kanan atas.',
      },
      {
        judul: 'Beranda',
        ringkas:
          'Ringkasan IPK, persentase presensi, status UKT, kuliah hari ini, tenggat tugas/kuis terdekat, pengumuman kampus, dan menu cepat (Presensi, KRS Online, Kalender, UKT, Surat, Kartu Ujian, Kehadiran, E-learning).',
      },
      {
        judul: 'Jadwal & Presensi Mandiri',
        ringkas: 'Jadwal kuliah harian/mingguan dari KRS yang disetujui. Saat dosen menekan Mulai di kelas, tombol Presensi Sekarang / Saya Hadir aktif.',
        langkah: ['Buka tab Jadwal, pilih hari.', 'Saat sesi berlangsung, ketuk Presensi Sekarang. Status berubah menjadi Hadir.'],
        catatan: ['Minimal kehadiran untuk mengikuti UAS adalah 75%. Rekap per mata kuliah ada di menu Kehadiran.'],
      },
      {
        judul: 'Tugas LMS & E-learning',
        ringkas:
          'Tab Tugas LMS menampilkan tugas dan kuis yang perlu dikerjakan, mendekati tenggat, dan yang sudah dikumpulkan beserta nilai & catatan dosen. Menu E-learning berisi Timeline (suka, komentar, bagikan) dan My Class.',
        catatan: ['Mengerjakan kuis, mengunggah tugas, dan mengunduh lampiran masih dilakukan di portal web. Aplikasi menyediakan tombol untuk langsung membukanya.'],
      },
      {
        judul: 'Nilai KHS & Transkrip',
        ringkas: 'Pilih semester untuk melihat daftar nilai, IPS, IPK kumulatif, dan grafik tren IP. Nilai yang terkunci terbuka setelah angket dosen diisi (ketuk untuk mengisi angket).',
      },
      {
        judul: 'Obrolan & Notifikasi',
        ringkas: 'Obrolan grup kelas dan chat pribadi dengan dosen, teman, atau admin. Pesan bisa dibalas, disalin, atau ditarik. Notifikasi berisi info tugas, konten, nilai, komentar, dan medali baru.',
      },
      {
        judul: 'Layanan Lain',
        ringkas:
          'Pembayaran (tagihan, sisa kewajiban, nomor Virtual Account), KTM digital, Kartu Ujian UTS/UAS (unduh/bagikan PDF), pengajuan Surat, Kalender Akademik, Pengumuman, Angket Dosen, dan Medali Saya.',
      },
      {
        judul: 'Profil',
        ringkas: 'Lihat biodata, ganti foto profil (kamera/galeri), ganti password, atur login biometrik, buka KTM, medali, angket dosen, dan Keluar.',
        catatan: ['Mengubah biodata dilakukan di portal web (tombol Ubah biodata (portal web)).'],
      },
    ],
  },
];
</script>

<template>
  <div>
    <header class="mb-8">
      <h1 class="font-semibold text-headline-lg-mobile md:text-headline-lg text-primary">Panduan</h1>
      <p class="text-body-md text-on-surface-variant mt-1">Panduan penggunaan Portal Mahasiswa, mengikuti urutan menu.</p>
    </header>
    <PanduanDoc :bagian="bagian" />
  </div>
</template>
