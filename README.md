# KarsaBeasiswa

Web app responsif untuk membantu mahasiswa menemukan informasi beasiswa resmi
dan memantau persiapannya. Implementasi mengikuti spesifikasi di
`../web-plan-main/projects/karsa-beasiswa/`.

## Teknologi

- Next.js App Router dengan static export
- Firebase Web SDK terkonfigurasi lokal; Firestore produksi di Jakarta dan Email/Password aktif
- CSS berbasis design tokens KarsaBeasiswa

## Menjalankan secara lokal

1. Pasang Node.js 24 LTS versi 24.12 atau lebih baru.
2. Jalankan `npm install`.
3. Jika `.env.local` belum ada, salin `.env.example` lalu isi konfigurasi Web App
   Firebase melalui Firebase Console. File `.env.local` diabaikan Git. Jangan
   masukkan service-account key atau kredensial server ke aplikasi. Opsi Google
   tetap tersembunyi sampai provider OAuth di Firebase disiapkan lalu
   `NEXT_PUBLIC_FIREBASE_GOOGLE_AUTH_ENABLED=true` ditetapkan sebelum build.
4. Jalankan `npm run dev`.

Build statis tersedia lewat `npm run build`; hasilnya berada di `out/` untuk
Firebase Hosting. Mode produksi dijalankan melalui Firebase Hosting, bukan
`next start`, karena aplikasi menggunakan static export.

## Status implementasi

Landing, pemberitahuan privasi, dan alur autentikasi dasar telah dibuat. Web App
Firebase terdaftar dan konfigurasi SDK hanya tersimpan lokal di `.env.local`.
Firestore produksi berada di `asia-southeast2` (Jakarta). Pemberitahuan privasi
versi `2026-12-v1` telah disetujui dan Rules versi tersebut telah dipublikasikan.
Provider Email/Password aktif; Google tetap nonaktif sampai konfigurasi OAuth
tersendiri selesai. Penghapusan akun mendukung konfirmasi ulang melalui kata
sandi atau akun Google yang sama. Halaman profil dasar dan alur penghapusan akun telah dibuat;
Rules lokal terbaru belum dipublikasikan ke Firebase Console dan harus disinkronkan
sebelum alur tersebut dipakai di produksi. Area mahasiswa kini memiliki katalog,
pencarian/filter, detail, favorit, deadline, arsip, dan checklist yang membaca
data Firestore; belum ada data contoh atau data beasiswa resmi yang dimasukkan.
Dokumen beasiswa menyimpan `requirementIds` sebagai indeks turunan agar Rules
dapat membatasi ID checklist. Admin dapat mengajukan beasiswa baru, perubahan,
dan penarikan; perubahan/penghapusan baru berlaku setelah disetujui Admin
Utama. Hosting site sudah tersedia tetapi aplikasi belum di-deploy. Halaman
publik tidak menampilkan katalog atau data beasiswa contoh.

## Pemeriksaan Firestore Rules

Jalankan `npm run test:rules` untuk menguji Firestore Rules di Firebase
Emulator. Setelah tes lulus, publikasikan Rules dari `firestore.rules` ke
Firebase Console sebelum mengaktifkan Email/Password. Jangan gunakan Test mode
atau aturan `allow read, write: if true`.
