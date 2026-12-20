# SCREEN BLUEPRINT (15 HALAMAN UTAMA)

**Produk:** FnB Coffee BOS — System Foundation & Product Design  
**Tahapan:** Fase 1 dari 5 Fase Implementasi  
**Status:** `PENDING APPROVAL`  
**Sumber Utama:** FnB Coffee BOS — Comprehensive Business Management System Blueprint v1.0  
**Referensi:** DF1-22  
**Mata Uang / Bahasa:** Indonesian Rupiah (IDR) / Bahasa Indonesia

---

### SCR-01 — Login & Pilih Outlet (Web Back Office)
- **Tujuan:** Autentikasi aman & penentuan konteks outlet aktif.
- **Role:** Semua User
- **Komponen:** Form email/password, MFA opsional, selector outlet
- **Aksi:** Login, Reset Password
- **Validasi:** Email/password wajib, rate limit
- **Empty State:** User tanpa outlet menampilkan arahan hubungi Admin.
- **Loading State:** Button spinner non-klik ganda.
- **Error State:** Pesan umum aman tanpa membocorkan status akun.

### SCR-02 — Main / Owner Dashboard (Owner Dashboard)
- **Tujuan:** Ringkasan penjualan, GP, transaksi, ATV, performa outlet & alert.
- **Role:** Owner, Director
- **Komponen:** KPI cards, grafik tren, ranking outlet, alert panel
- **Aksi:** Filter periode/outlet, ekspor ringkasan
- **Validasi:** Rentang tanggal valid
- **Empty State:** Belum ada transaksi pada periode terpilih.
- **Loading State:** Skeleton kartu & grafik.
- **Error State:** Banner muat ulang tanpa angka palsu.

### SCR-03 — Outlet Management (Web Back Office)
- **Tujuan:** Daftar, tambah, & konfigurasi outlet.
- **Role:** Owner, Admin
- **Komponen:** Tabel outlet, modal form, status toggle
- **Aksi:** Tambah, Edit, Nonaktifkan
- **Validasi:** Kode unik, zona waktu/pajak
- **Empty State:** Tambah outlet pertama untuk mulai.
- **Loading State:** Skeleton baris tabel.
- **Error State:** Tampilkan konflik kode unik.

### SCR-04 — Product Management (Web Back Office)
- **Tujuan:** Katalog produk, kategori, SKU, harga & status aktif.
- **Role:** Owner, Product Mgr
- **Komponen:** Filter kategori, tabel produk, tombol tambah
- **Aksi:** Buat, Edit, Filter, Import
- **Validasi:** SKU unik, harga >= 0
- **Empty State:** Belum ada produk di kategori ini.
- **Loading State:** Skeleton tabel.
- **Error State:** Retry + pesan validasi jelas.

### SCR-05 — Product Detail (Web Back Office)
- **Tujuan:** Detail produk, varian, modifier, resep & margin.
- **Role:** Product Mgr, Finance
- **Komponen:** Tab Info, Varian/Modifier, Resep, Riwayat Harga
- **Aksi:** Ubah data, Ajukan perubahan harga
- **Validasi:** Harga & SKU valid
- **Empty State:** Belum ada varian/resep tertaut.
- **Loading State:** Skeleton form & tab.
- **Error State:** Rollback tampilan bila simpan gagal.

### SCR-06 — Recipe Management (Web Back Office)
- **Tujuan:** Kelola gramasi bahan, versi resep, yield & kalkulasi HPP.
- **Role:** R&D, Outlet Mgr
- **Komponen:** Daftar resep, editor komposisi, ringkasan HPP
- **Aksi:** Buat versi baru, Aktifkan resep
- **Validasi:** qty > 0, UOM valid
- **Empty State:** Belum ada bahan dalam resep ini.
- **Loading State:** Spinner hitung ulang HPP.
- **Error State:** Tolak aktivasi jika bahan kosong.

### SCR-07 — Inventory & Waste (Web Back Office)
- **Tujuan:** Saldo stok, pergerakan ledger, stock count & catat waste.
- **Role:** Warehouse, Outlet Mgr
- **Komponen:** Tab Saldo, Ledger, Opname, Waste
- **Aksi:** Catat waste, Ajukan adjustment
- **Validasi:** Alasan wajib untuk waste/adjust
- **Empty State:** Belum ada pergerakan pada periode ini.
- **Loading State:** Skeleton tabel.
- **Error State:** Cegah submit ganda idempotency.

### SCR-08 — POS Screen (Tablet-First) (POS Application)
- **Tujuan:** Antarmuka kasir cepat & tahan kondisi offline.
- **Role:** Cashier, Barista, Supv
- **Komponen:** Grid menu, keranjang, modifier modal, badge sync
- **Aksi:** Tambah item, Bayar, Hold, Cetak struk
- **Validasi:** Shift harus terbuka
- **Empty State:** Keranjang kosong — pilih menu di kiri.
- **Loading State:** Transisi instan dari cache lokal.
- **Error State:** Mode offline: antre ke IndexedDB + indikator sinkronisasi.

### SCR-09 — Order Detail (POS Application)
- **Tujuan:** Rincian pesanan, status bayar, modifier & ajukan void/refund.
- **Role:** Cashier, Supv, Mgr
- **Komponen:** Header order, line items, timeline status
- **Aksi:** Cetak ulang, Ajukan Refund/Void
- **Validasi:** Alasan wajib refund/void
- **Empty State:** Pilih order dari daftar.
- **Loading State:** Skeleton detail.
- **Error State:** Tolak refund ganda.

### SCR-10 — Transaction History (Web Back Office)
- **Tujuan:** Pencarian transaksi penjualan, void, & refund.
- **Role:** Supv, Mgr, Finance
- **Komponen:** Filter tanggal/metode/status, tabel riwayat
- **Aksi:** Cari, Lihat detail, Ekspor CSV
- **Validasi:** Batas rentang tanggal
- **Empty State:** Tidak ada transaksi cocok dengan filter.
- **Loading State:** Skeleton tabel.
- **Error State:** Pesan error query jelas.

### SCR-11 — Daily Closing (Web Back Office)
- **Tujuan:** Tutup kas harian, hitung fisik uang & rekonsiliasi payment.
- **Role:** Outlet Mgr, Finance
- **Komponen:** Rekap sistem, input uang fisik, kalkulasi selisih
- **Aksi:** Simpan draft, Ajukan closing
- **Validasi:** Alasan wajib jika variance != 0
- **Empty State:** Shift masih terbuka — selesaikan shift dahulu.
- **Loading State:** Hitung ulang agregasi.
- **Error State:** Blokir closing ganda tanggal sama.

### SCR-12 — Sales Report (Web Back Office)
- **Tujuan:** Analisis omzet harian, per produk, kategori, & kanal.
- **Role:** Owner, Mgr, Finance
- **Komponen:** Filter lengkap, grafik batang, tabel + ekspor
- **Aksi:** Filter, Ekspor Excel/CSV
- **Validasi:** Maksimal rentang wajar
- **Empty State:** Belum ada penjualan pada filter dipilih.
- **Loading State:** Skeleton chart & tabel.
- **Error State:** Retry jika timeout.

### SCR-13 — User Management (System Admin)
- **Tujuan:** Kelola akun staf, reset akses & scope outlet.
- **Role:** System Admin
- **Komponen:** Tabel user, form assign role/outlet
- **Aksi:** Undang user, Nonaktifkan, Reset
- **Validasi:** Email unik, cegah akun bersama
- **Empty State:** Belum ada pengguna tambahan.
- **Loading State:** Skeleton tabel.
- **Error State:** Pesan gagal kirim undangan.

### SCR-14 — Role & Permission (System Admin)
- **Tujuan:** Matriks izin RBAC & aturan Segregation of Duties.
- **Role:** System Admin, Owner
- **Komponen:** Daftar role, grid centang izin per modul
- **Aksi:** Duplikasi role, Simpan izin
- **Validasi:** Peringatan SoD konflik
- **Empty State:** Pilih role untuk mengatur izin.
- **Loading State:** Spinner simpan.
- **Error State:** Larang hapus role sedang dipakai.

### SCR-15 — System Settings (System Admin)
- **Tujuan:** Konfigurasi mata uang (IDR), pajak, format struk, & workflow threshold.
- **Role:** Owner, System Admin
- **Komponen:** Tab Umum, Pajak, Struk, Batas Approval
- **Aksi:** Simpan konfigurasi (ber-audit)
- **Validasi:** Nilai numerik >= 0
- **Empty State:** Gunakan konfigurasi standar awal.
- **Loading State:** Spinner simpan.
- **Error State:** Rollback nilai bila gagal.
