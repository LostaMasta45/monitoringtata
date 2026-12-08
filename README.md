# AJM Executive PO & Project Tracker

Aplikasi internal untuk memantau PO, progres, BAP, invoice, pembayaran, dan empat jenis dokumen. Admin mengelola data dan anggota. Viewer berizin membaca, mengunduh dokumen, serta mengekspor PO dalam workspace-nya.

## Pengembangan

Gunakan Node.js 22.18+ dan pnpm 10.32.1. Jalankan perintah dari direktori aplikasi.

~~~powershell
pnpm install --frozen-lockfile
Copy-Item .env.example .env.local
pnpm dev
~~~

Perintah pengembangan menerima header HTTP hingga 64 KiB untuk mengurangi HTTP 431 saat beberapa aplikasi di localhost menyimpan cookie.

Isi `.env.local` dari Supabase staging AJM atau instansi dev lokal yang terisolasi. Variabel publik hanya memuat URL dan publishable key. Simpan `SUPABASE_SECRET_KEY` di server. Tetapkan `APP_URL` ke origin aplikasi agar callback dan mutasi dokumen memeriksa origin dengan benar.

Untuk QA lokal, gunakan Docker dan `pnpm exec supabase start`. Konfigurasi AJM memakai port 5532x dan menonaktifkan pendaftaran publik. Gunakan akun undangan atau akun uji khusus lingkungan lokal. Untuk remote, pilih proyek AJM secara eksplisit dan terapkan migrasi dari `supabase/migrations` melalui Supabase MCP setelah membaca skema serta riwayat. Periksa hasil dan perbarui tipe dari skema fisik. Workspace awal bernama `ajm` dan migrasi hanya mengisi empat plant master. Buat akun Admin awal melalui mekanisme Supabase Auth terkontrol, lalu pasangkan UUID pengguna sebagai Admin workspace melalui operator database. Undangan berikutnya dilakukan di Pengaturan.

## Pemeriksaan

- `pnpm run typecheck` menghasilkan tipe route dan memeriksa TypeScript.
- `pnpm test` menjalankan fixture domain dan pengaman ekspor/file.
- `supabase/tests/acceptance.sql` adalah skenario regresi RLS, versi, audit, dan agregat. Gunakan hanya database QA yang terisolasi. Seluruh fixture transaksi di-rollback.
- `node scripts/verify-local.mjs` memeriksa Auth, RLS, Realtime, dokumen, ekspor, halaman server, dan impor pada workspace uji sementara. Skrip hanya menerima URL lokal dan menghapus fixture setelah selesai.
- `pnpm run build` menghasilkan aplikasi Next standalone untuk lingkungan Node. Host harus menerima multipart sebesar 10 MiB plus overhead. Sajikan `.next/static` dan `public` bersama output standalone.
- Checklist UAT, status pengujian, dan catatan migrasi ada di [Roadmap dan rilis](docs/ROADMAP.md).

## Migrasi legacy

Dry run menghasilkan laporan privat tanpa koneksi database.

~~~powershell
pnpm run import:legacy --input C:/private/approved-export.json --attachments C:/private/attachments --report C:/private/ajm-dry-run.json
~~~

`--attachments` opsional jika file sudah ada sebagai data URL yang valid. Input menerima array atau objek dengan array `projects`. Untuk lampiran terpisah gunakan objek dengan `name`, `type`, dan `path` relatif ke direktori lampiran, dengan `sha256`, `size`, dan `uploadedAt` opsional. Laporan berisi nilai PO serta identitas sumber. Simpan di lokasi akses terbatas di luar repo.

Setelah karantina diselesaikan dan pemilik mengotorisasi impor staging, jalankan dengan `--apply-staging`, `AJM_STAGING_PROJECT_REF`, `AJM_IMPORT_ADMIN_ID`, dan secret server dari staging. Skrip memeriksa URL target terhadap ref staging dan menggunakan mapping stabil. Lampiran yang sudah aktif diverifikasi dengan checksum. Hasil yang bertentangan masuk laporan. Untuk data asli, lanjutkan dengan rekonsiliasi dan UAT sebelum cutover.

## Referensi aplikasi

[Keputusan teknis](DECISIONS.md) · [Roadmap dan rilis](docs/ROADMAP.md) · [Lisensi dan atribusi](NOTICE.md)
