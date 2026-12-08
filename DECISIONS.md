# Keputusan teknis AJM

| Area | Keputusan dan alasan |
|---|---|
| Fondasi | Starter Next.js with-supabase, App Router, TypeScript strict, Tailwind 4, dan pnpm lockfile. Server Components membaca dengan session pengguna. Inter Variable disajikan lokal. |
| Komponen | Primitif shadcn/ui dari registry New York berbasis Radix dan struktur shell dari dashboard-01. TanStack Table v8 mengelola kolom. Recharts menggambar grafik. dnd-kit memicu konfirmasi tahap dari Kanban. |
| Tampilan workspace | Lima menu memakai Card shadcn dan warna semantik AJM. Bar menunjukkan progres, porsi rupiah, atau kelengkapan dokumen dari data yang sedang difilter. Tema terang menjadi bawaan dan pilihan tema disimpan per browser. |
| Navigasi responsif | Navigasi bawah digunakan di bawah 768 px dengan area aman perangkat, target sentuh, dan penanda menu aktif. Pada tablet dan desktop, Admin memakai sidebar dan Viewer memakai menu horizontal di header. |
| Sidebar desktop | Tersedia mode Terbuka, Ringkas, dan Sembunyi. Pilihan disimpan pada cookie. Saat sidebar disembunyikan, tombol header tetap menyediakan pemilih mode dan akses ke menu. |
| Akses | Session Supabase diverifikasi di server. Membership database menentukan peran. RLS dan grant eksplisit mengikat ke workspace. Tulis proyek melalui RPC berotorisasi dan version check. |
| Akses Viewer | Sesuai konfirmasi pemilik. Viewer dapat membaca PO, ekspor, dan dokumen dalam workspace yang diizinkan. Arsip dan pengelolaan anggota dibatasi ke Admin. |
| Portal Viewer | Viewer memulai sesi di `/w/[workspace]/viewer`. Portal menampilkan portofolio, alarm, PO terbaru, dokumen, serta tren bulanan. Server membaca peran workspace untuk memilih halaman awal. Tautan workspace umum mengikuti peran akun yang membukanya. |
| Validasi | Zod memvalidasi input. Constraint SQL menjaga nilai PO, milestone, progres, dan FK satu workspace. Koreksi mundur dan tanggal lama memerlukan alasan. |
| Query | SQL memakai satu scope proyek untuk agregat, filter, dan ekspor. Tahun kosong memakai tahun WIB. `year=all` memilih seluruh tahun. `alarm=1` berarti alarm aktif. Filter kritis dan peringatan tersedia untuk drill-down. |
| Rupiah dan waktu | Database menghitung dengan integer dan numeric. API mengirim string desimal. Konversi ke number hanya untuk geometri Recharts, dengan tooltip dan data alternatif memakai nilai asli. |
| Dokumen | Multipart server berbatas 10 MiB, bucket privat, validasi signature, metadata transaksional, lalu hapus objek lama. Antrean internal menyimpan objek yang menunggu cleanup. |
| Realtime | Perubahan proyek dan dokumen memicu invalidasi. Sinyal revisi workspace ikut memastikan pengarsipan segera terlihat walau RLS sudah menyembunyikan barisnya bagi Viewer. Keanggotaan diperiksa kembali saat reconnect, focus, dan berkala. |
| Migrasi data | Dry run tidak terhubung ke database. Jalur staging ber-allowlist ref, idempoten, dan memverifikasi checksum lampiran. Fixture sintetis disimpan terpisah dari data operasional. |
| Data contoh AJM | Atas permintaan pemilik, 10 contoh dari `generateInitialData` di HTML lama dimasukkan ke workspace uji online melalui MCP dan ditandai pada catatan PO. Tanggal relatif diikat ke 8 Desember 2026 WIB dan ID sumber memakai awalan `sample-html:`. |
| Lampiran legacy | Pertahankan tanggal unggah sumber ketika valid. Impor ulang melaporkan konflik ketika file sudah diubah atau dihapus sesudah impor. |
| Rilis | Node standalone untuk memungkinkan multipart hingga 10 MiB. Pemilik menandatangani rekonsiliasi dan UAT sebelum cutover. |
