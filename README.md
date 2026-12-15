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
GitHub Pages atau Firebase Hosting. Mode produksi dijalankan melalui hosting
statis, bukan `next start`, karena aplikasi menggunakan static export.

## Deploy ke GitHub Pages

Workflow `.github/workflows/deploy-pages.yml` membangun dan menerbitkan branch
`main` ke GitHub Pages. Aktifkan **Settings → Pages → Build and deployment →
Source: GitHub Actions**. Tambahkan repository variables berikut di **Settings
→ Secrets and variables → Actions → Variables** berdasarkan konfigurasi Web
App di Firebase Console:

- `NEXT_PUBLIC_FIREBASE_API_KEY`
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
- `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
- `NEXT_PUBLIC_FIREBASE_APP_ID`

Variabel tersebut adalah konfigurasi Firebase Web yang memang dikirim ke
browser; jangan pernah menaruh service-account key atau kredensial Admin SDK di
Pages. Workflow menerima konfigurasi tersebut sebagai Actions variables atau
secrets. Workflow memakai base path `/KarsaBeasiswa` untuk URL project Pages.
Tambahkan domain `falygy-design.github.io` ke **Firebase Authentication →
Settings → Authorized domains** agar masuk dan tautan verifikasi bisa digunakan.
Setelah workflow selesai, situs tersedia di
`https://falygy-design.github.io/KarsaBeasiswa/`.

Firebase tetap menjadi backend untuk Auth dan Firestore. Pastikan domain Pages
diizinkan dan Firestore Rules yang sesuai sudah diterbitkan sebelum memakai
fitur akun.

## Mengakses area admin

1. Daftarkan akun biasa di situs dan verifikasi emailnya.
2. Di Firebase Console, buka **Authentication → Users**, salin UID akun
   tersebut, lalu buka **Firestore Database → `users` → dokumen dengan UID itu**.
3. Ubah field `role` dari `student` menjadi string `super_admin` untuk akun
   Admin Utama pertama. Lakukan ini hanya dari Firebase Console sebagai pemilik
   proyek; aplikasi sengaja tidak menyediakan promosi diri ke Admin Utama.
4. Keluar lalu masuk kembali, kemudian buka
   `https://falygy-design.github.io/KarsaBeasiswa/admin/beasiswa/`.
   Admin Utama dapat memberi role `scholarship_editor` kepada akun lain dari
   menu **Pengguna**. Admin pengelola masuk ke URL yang sama tetapi tidak dapat
   mengakses tinjauan atau pengaturan pengguna.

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
Utama. GitHub Pages menerbitkan aplikasi dari branch `main` di
`https://falygy-design.github.io/KarsaBeasiswa/`. Halaman publik tidak
menampilkan katalog atau data beasiswa contoh.

URL sumber resmi, tautan pendaftaran, dan logo boleh dikosongkan saat mengajukan
beasiswa. Jika tautan sumber atau pendaftaran diisi, aplikasi hanya menerima
URL HTTPS; detail beasiswa akan memberi tahu mahasiswa jika tautan belum tersedia.

## Pemeriksaan Firestore Rules

Jalankan `npm run test:rules` untuk menguji Firestore Rules di Firebase
Emulator. Setelah tes lulus, publikasikan Rules dari `firestore.rules` ke
Firebase Console sebelum mengaktifkan Email/Password. Jangan gunakan Test mode
atau aturan `allow read, write: if true`.
