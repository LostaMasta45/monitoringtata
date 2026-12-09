# Roadmap dan rilis AJM

Gunakan ID acceptance di PRD sebagai acuan. Seluruh implementasi aplikasi berada di repo ini. Blueprint asli tetap berada di folder sejajar.

| Fase | Implementasi | Bukti penerimaan yang dibutuhkan |
|---|---|---|
| Phase 1 | Starter, shell, auth undangan dan recovery, Admin/Viewer, RLS, CRUD versi, histori, arsip dan pulih. | T01–T06, T08, dan T16. Uji role dan opsi undangan pada staging. |
| Phase 2 | Overview, operasi, keuangan, penghitung dan slot dokumen, ekspor, tautan berbagi, dan Realtime. | T07–T11 serta T13. Uji dua akun staging pada koneksi sehat. |
| Phase 3 | Kanban dengan dnd-kit dan menu status, tabel mobile, detail drawer dan form responsif. | T12 dan T14. Tinjau visual serta keyboard di Chrome Reza / Profile 1 dan ukur p95. |
| Phase 4 | Importer dengan dry run, karantina, idempotensi, cek checksum dan runbook cutover. | T15, rekonsiliasi sumber resmi, backup/restore staging dan UAT pemilik. |

## Hasil verifikasi lokal

- Fondasi Supabase terpasang pada instansi AJM lokal yang terisolasi. Supabase MCP mengonfirmasi riwayat migrasi, menjalankan skenario SQL bertransaksi, serta menghasilkan tipe schema untuk aplikasi.
- Uji SQL mencakup izin anon, Viewer, Admin, isolasi workspace, konflik versi, arsip/pulih, Admin terakhir, audit, dan agregat rupiah di atas batas integer aman JavaScript. Empat tes Vitest mencakup alarm WIB, format rupiah, filter, serta validasi file dan formula CSV.
- Pemeriksaan HTTP lokal membuktikan halaman Ringkasan, tabel, dan Kanban dapat dirender untuk Viewer. Pemeriksaan juga mencakup penolakan mutasi Viewer, Admin mencatat BAP, unggah/preview/hapus file privat, CSV/PDF, dan pengiriman event Realtime ke Viewer.
- Dry run fixture menerima satu record dan mengarantina tiga. Uji impor lokal mengonfirmasi retry tanpa duplikasi, pelestarian tanggal unggah sumber, dan perlindungan penghapusan dokumen yang dilakukan sesudah impor.
- Impeccable digunakan untuk tinjauan source. UI/UX Pro Max menjadi referensi untuk fokus, kontrol sentuh, label, dan akses data grafik. Chrome DevTools MCP tersedia dan Playwright terpasang. Verifikasi visual dan keyboard di Chrome Reza menunggu dialog remote debugging.
- Pembaruan lima menu diverifikasi melalui login cloud, render server, dan CSS hasil kompilasi. Pemeriksaan token mencakup 19 pasangan warna di masing-masing tema. Pemeriksaan visual pada perangkat masih menunggu akses Chrome Reza.

## Status Supabase online

- OAuth Supabase MCP terverifikasi untuk proyek `spuqpakabkhektfboxpr`. Tujuh migrasi diterapkan melalui MCP sesuai urutan file sumber dan tercatat di riwayat proyek online. Tipe database dihasilkan ulang dari skema online.
- Workspace AJM dan empat plant terdaftar. Delapan tabel aplikasi memakai RLS, bucket dokumen privat tersedia, dan tiga tabel tercantum di publikasi Realtime. Pengujian SQL cloud selesai dengan rollback fixture. Permintaan anonim ke API PO ditolak.
- Workspace uji online memuat 10 PO contoh atas permintaan pemilik. Data dibaca secara statis dari template HTML lama, lolos dry run, dan dimasukkan lewat MCP dengan label data contoh. Terdapat 8 PO tahun 2026 dan 2 PO tahun 2025. Sumber HTML contoh tersebut tidak memuat lampiran PO.
- Konfigurasi aktif Next.js memakai URL, publishable key, dan secret server proyek online. Akun Admin uji pertama dibuat melalui Supabase Auth. Perannya diberikan dan diaudit melalui MCP. Pengujian formulir login memverifikasi sesi Supabase cloud, akses Ringkasan Eksekutif, akses Pengaturan, dan peran Admin setelah instansi Supabase Docker AJM dihentikan.
- Pengaturan pendaftaran publik perlu dimatikan di Supabase Auth. UAT, pengukuran performa, latihan pemulihan, dan rekonsiliasi ekspor PO resmi masih tertunda.
- Portal Viewer diuji dengan akun sementara di Supabase online. Pemeriksaan membuktikan tujuan login sesuai peran, tamu diarahkan ke login, dan Viewer hanya dapat membuka tampilan serta data yang diizinkan. Akun sementara dibersihkan setelah pengujian.

## Pembaruan UI admin — 8 Desember 2026

- Fondasi tetap shadcn/ui New York + Radix dan Inter Variable yang sudah terpasang. Tidak menambah dependency. Acuan: [Card](https://ui.shadcn.com/docs/components/radix/card), [Sidebar](https://ui.shadcn.com/docs/components/radix/sidebar), dan [lisensi MIT](https://github.com/shadcn-ui/ui/blob/main/LICENSE.md). Kustomisasi memakai komponen lokal; atribusi tetap di `NOTICE.md`.
- Kandidat yang dokumentasinya dibandingkan: shadcn Card/Sidebar, [Mantine AppShell](https://mantine.dev/core/app-shell/), dan [Tremor Card](https://www.tremor.so/docs/ui/card). shadcn dipilih karena sudah menyatu dengan Tailwind, Radix, tema, dan tabel proyek. Mantine membutuhkan fondasi styling/provider lain; Tremor Card menawarkan fungsi yang sudah tersedia. Tidak menyalin source dari kedua alternatif tersebut atau mengklaim pengujian demonya.
- `components/workspace-shell.tsx` dan `app/globals.css`: kartu netral, spacing konsisten, sidebar tanpa scroll internal, adaptasi viewport pendek, serta navigasi cepat dan tambah PO dari header/akun.
- `components/admin-welcome-card.tsx`: sambutan navy, prioritas alarm, aksi utama, ringkasan operasional tanpa kartu bertingkat, dan distribusi nilai PO.
- `components/workspace-page.tsx`, `components/metric-display.tsx`, `components/dashboard-components.tsx`, dan `components/cross-menu-summary.tsx`: header dan kartu terpadu, tipografi angka tetap, serta ringkasan lintas menu dalam dua kolom saat ruang mencukupi.
- `components/project-table.tsx`, `components/scope-filters.tsx`, halaman `finance/page.tsx`, dan `settings/page.tsx`: filter membungkus di HP, kontrol tahun/plant setinggi 44 px, rincian rupiah vertikal pada layar kecil, serta header pengaturan dan grid kartu yang lebih lapang.
- Pemeriksaan aktual: inspeksi source menu admin, form/detail PO, tabel/Kanban, grafik, dan pengaturan; detector statis Impeccable atas 11 file UI yang diubah mengembalikan `[]`. Build, lint, typecheck, suite tes, dan E2E tidak dijalankan sesuai preferensi pengguna.
- Browser terhubung ke Chrome Reza / Profile 1 dan identitas profil dikonfirmasi. URL lokal `/w/ajm/overview` mengarah ke `/login`; tampilan admin, screenshot, dan interaksi pada berbagai ukuran layar belum dapat diverifikasi. Autentikasi dan data tidak diubah untuk melewati login.
- Skill yang sudah dibaca: komponen (visual-workflow/sources), impeccable (operate/craft-floor), responsive (patterns), vercel-react-best-practices, dan agent-browser (core/session-management).

## Persiapan staging

1. Konfirmasi project ref AJM agar terpisah dari proyek lain. Pulihkan OAuth Supabase MCP jika gagal. Baca skema, riwayat migrasi, dan role. Terapkan migrasi yang tertunda melalui MCP. Periksa RLS, bucket privat, publication Realtime, serta tipe schema.
2. Nonaktifkan signup publik dan anonymous login. Tetapkan Site URL, redirect allowlist yang mencakup callback invite dan recovery, template pada `supabase/templates`, serta SMTP. Gunakan HTTPS dan rahasia server. Verifikasi aplikasi host bisa menerima payload multipart 10 MiB plus overhead.
3. Siapkan akun Admin dan Viewer uji serta workspace isolasi lain. Periksa penolakan langsung pada API/database, lintas workspace, akun tercabut, arsip, duplikat dan konflik versi, file, serta ekspor. Jalankan pemeriksaan penerimaan PRD dengan data staging yang diotorisasi.
4. Tinjau screenshot 1440/1280/768/390/360, WCAG 2.2 AA, fokus keyboard, chart, dan tampilan offline. Target p95 pada 1.000 PO uji adalah layar awal 3 detik, simpan 2 detik di luar file, dan sinkronisasi 5 detik pada koneksi sehat.

## Verifikasi form dan ekspor — 8 Desember 2026

- Chrome DevTools MCP dipakai untuk mengirim form PO, mengedit nilai/deskripsi, memperbarui progres cepat, mencatat BAP, mengunggah/pratinjau/mengunduh/menghapus dokumen, serta menghapus dan memulihkan PO. Setiap hasil mutasi diperiksa langsung melalui MCP Supabase pada proyek `spuqpakabkhektfboxpr`.
- Fixture browser `QA-AJM-20261208-EXPORT`: buat Rp12.500.000/progres 25%, edit Rp13.750.000/40%, progres cepat 50%, unggah PNG 136 byte, hapus dokumen, BAP menjadi progres 100%, hapus ke arsip, lalu pulihkan. Versi meningkat sampai 10. Fixture beserta log miliknya sudah dibersihkan; database kembali memuat 10 PO semula dan tidak menyisakan objek Storage uji.
- Bug nyata pascasimpan: navigasi client dari halaman edit ke rute detail yang diintersep drawer dapat menghasilkan 404. `components/po-form.tsx` kini menyelesaikan penyimpanan dengan navigasi kanonis, mengganti riwayat edit dan menonaktifkan penjaga draf hanya untuk penyimpanan yang sudah berhasil. Hasil diperiksa ulang di browser; detail PO terbuka dan data tersimpan. `lib/project-actions.ts` melakukan invalidasi layout workspace setelah mutasi sukses.
- Aksi edit/hapus tersedia pada tabel, kartu mobile, Kanban, dan detail. Kolom aksi tabel tetap terlihat saat scroll horizontal. Hapus memindahkan PO/dokumen ke arsip dengan konfirmasi; dapat dipulihkan. Tidak menambah operasi hapus permanen pada data pengguna atau mengubah skema database.
- Validasi kosong, tanggal, plant, dan nomor PO duplikat diperiksa; pesan utama memakai Bahasa Indonesia, fokus menuju field bermasalah, dan draf tetap tersedia setelah penolakan. Pengaturan nilai rupiah publik diuji simpan lalu dikembalikan ke kondisi awal (`true/true/false` untuk portal/nilai/dokumen). Validasi email undangan diperiksa tanpa mengirim undangan atau mengubah akun pengguna.
- `components/report-download.tsx` menyatukan PDF, PNG, JPEG, dan CSV pada header workspace, toolbar PO, dan detail PO. Mendukung filter seluruh dataset atau satu ID PO, status proses, pencegahan klik ganda, unduhan Blob, serta pesan kegagalan. Laporan anonim ditolak 401, ID salah ditolak 422, filter kosong ditolak 422, dan format tak didukung ditolak 404.
- `lib/export.ts` menghasilkan PDF teks terkompresi dengan enam kelompok kolom yang tepat mengisi A4 landscape (273 mm), ringkasan nilai, header berulang, catatan lengkap, dan nomor halaman. Mengatasi tabel lama yang total lebar kolomnya melebihi halaman. `lib/report-data.ts` menyamakan isi laporan; `lib/report-images.ts` menghasilkan gambar 2160 px, PNG lossless, JPEG kualitas 84 dengan chroma 4:4:4, pagination, serta ZIP jika lebih dari satu halaman. Gambar diproses berurutan untuk membatasi memori; laporan di atas 120 halaman meminta filter lebih sempit atau PDF/CSV.
- Sampel unduhan browser sebelum pembersihan (11 PO): PDF 7.566 byte/2 halaman, PNG 1.251.331 byte/3 halaman dalam ZIP, JPEG 731.562 byte/3 halaman dalam ZIP, CSV 3.785 byte. Pengukuran permintaan pertama di server dev masing-masing sekitar 3.582/5.014/2.821/1.294 ms, termasuk kompilasi/query; bukan benchmark produksi. Unduh satu PO melalui menu PNG juga berhasil menghasilkan file 183.942 byte.
- Pemeriksaan kualitas: PDF dirender dengan PyMuPDF dan semua halaman ditinjau; PNG semua halaman ditinjau lewat contact sheet. ZIP diuji CRC dan dimensi setiap gambar. Fixture panjang (catatan ribuan karakter, kata panjang, rupiah di atas integer aman) menghasilkan PDF dan ZIP 4 halaman; penanda akhir catatan dan record terakhir tetap ada, tanpa teks melampaui batas halaman.
- Responsif diperiksa lewat DOM Chrome DevTools pada viewport HP 390 px untuk form, detail, pengaturan, menu unduh, dan kartu PO: tidak ada overflow halaman/field/menu. Percobaan screenshot UI melalui MCP macet dan dihentikan; tidak mengklaim verifikasi visual UI dari screenshot tersebut.
- `pnpm exec tsc --noEmit --incremental --pretty false` selesai dengan exit 0. Detector statis Impeccable untuk file UI terkait mengembalikan `[]`. Tidak menjalankan full suite, E2E otomatis, build produksi, atau lint seluruh proyek.
- Dependency langsung `sharp@0.35.6` dipakai dari versi yang sudah ada dalam lockfile. Manifest `class-variance-authority` diselaraskan ke versi `0.7.1` yang sudah terkunci; ketidaksesuaian sebelumnya menyebabkan pemasangan paket gagal. Instalasi offline dengan frozen lockfile selesai sukses. Referensi API yang dibaca: dokumentasi [sharp output](https://sharp.pixelplumbing.com/api-output/), [jsPDF AutoTable](https://github.com/simonbengtsson/jsPDF-AutoTable), dan panduan Next.js lokal tentang route handler/revalidatePath/parallel routes. File HTML lama dibaca hanya pada bagian ekspor dan aksi terkait.

## Backup dan cutover

- Siapkan ekspor resmi terotorisasi dan manifest file. Rencanakan backup database dan file secara terpisah, enkripsi, retensi yang disetujui, dan akses terbatas. Verifikasi pemulihan staging dengan menghitung PO per status/tahun/plant, total eksak, jumlah file, dan checksum.
- Jalankan dry run dan selesaikan karantina. Impor staging, ulangi untuk membuktikan idempotensi, dan rekonsiliasi perubahan serta lampiran bersama pemilik.
- Setelah acceptance dan UAT disetujui, bekukan edit legacy, buat backup/delta akhir, rekonsiliasi, pindah tautan, dan jadikan legacy read-only. Pantau kegagalan auth, database, upload, Realtime, dan kuota. Jaga periode rollback sesuai persetujuan pemilik.
- Bila cutover bermasalah, hentikan mutasi baru. Ekspor perubahan pasca-cutover dan rekonsiliasi sebelum memulihkan backup atau membuka kembali legacy. Gunakan migrasi kompatibel ke depan dan simpan log rilis tanpa rahasia atau PII mentah.
