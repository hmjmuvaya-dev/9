# DEVELOPMENT BACKLOG

**Produk:** FnB Coffee BOS — System Foundation & Product Design  
**Tahapan:** Fase 1 dari 5 Fase Implementasi  
**Status:** `PENDING APPROVAL`  
**Sumber Utama:** FnB Coffee BOS — Comprehensive Business Management System Blueprint v1.0  
**Referensi:** Chapter 15 · DF1-24  
**Mata Uang / Bahasa:** Indonesian Rupiah (IDR) / Bahasa Indonesia

---

Struktur: **EPIC → FEATURE → USER STORY → TASK → ACCEPTANCE CRITERIA**

### BL-01 — EP-IAM: Identity & Access: Login, RBAC & Outlet Scope
- **Priority:** P0 | **Complexity:** Sedang | **Phase:** Fase 2 (MVP) | **Dependencies:** Fondasi DB
- **User Story:** Sebagai System Admin, saya ingin mengelola user, role, permission, & scope outlet agar staf hanya mengakses data sesuai wewenangnya.
- **Tasks:**
  - Skema User/Role/Permission/UserRole
  - Auth endpoint & hash password
  - Middleware validasi scope outlet
  - UI Users & Roles Matrix
- **Acceptance Criteria:**
  - Password tersimpan ter-hash.
  - Akses lintas outlet tanpa izin ditolak server (403).
  - Perubahan role tercatat di Audit Log.

### BL-02 — EP-OUT: Outlet Management: Master Outlet & Konfigurasi
- **Priority:** P0 | **Complexity:** Rendah | **Phase:** Fase 2 (MVP) | **Dependencies:** BL-01
- **User Story:** Sebagai Owner, saya ingin mengatur outlet, jam buka, struk, & pajak agar seluruh cabang memiliki identitas dan aturan konsisten.
- **Tasks:**
  - Tabel Company & Outlet
  - CRUD Outlet API
  - UI Outlet Management & Settings
- **Acceptance Criteria:**
  - Kode outlet unik.
  - Konfigurasi pajak ditandai [VALIDASI].
  - Nonaktif outlet tidak menghapus transaksi lama.

### BL-03 — EP-PRD: Product & Menu: Create Product & Variants
- **Priority:** P0 | **Complexity:** Sedang | **Phase:** Fase 2 (MVP) | **Dependencies:** BL-02
- **User Story:** Sebagai Product Manager, saya ingin membuat produk baru lengkap dengan kategori, SKU, varian, modifier, & harga agar dapat dijual di POS.
- **Tasks:**
  - Tabel Product/Category/Variant/Modifier/Menu
  - API validasi SKU & aktivasi
  - UI Product List & Detail
- **Acceptance Criteria:**
  - Nama produk wajib diisi.
  - Kategori wajib dipilih.
  - SKU unik sesuai aturan bisnis.
  - Harga valid (>= 0).
  - Status & outlet scope dapat diatur.
  - Aktivitas tercatat di Audit Log.

### BL-04 — EP-RCP: Recipe & Costing: Recipe Dasar & HPP Menu
- **Priority:** P0 | **Complexity:** Sedang | **Phase:** Fase 2 (MVP) | **Dependencies:** BL-03, BL-06
- **User Story:** Sebagai Outlet Manager, saya ingin memetakan bahan baku ke setiap menu agar HPP dihitung dan stok terpotong otomatis.
- **Tasks:**
  - Tabel Ingredient/UOM/Recipe/RecipeVersion
  - Engine kalkulasi HPP dasar
  - UI Editor Resep
- **Acceptance Criteria:**
  - Qty bahan > 0.
  - Revisi resep membuat versi baru.
  - HPP dan estimasi margin tampil akurat.

### BL-05 — EP-POS: Point of Sale: Order, Payment & Offline Sync
- **Priority:** P0 | **Complexity:** Tinggi | **Phase:** Fase 2 (MVP) | **Dependencies:** BL-02, BL-03
- **User Story:** Sebagai Cashier, saya ingin tetap memproses pesanan dan pembayaran meski internet putus agar layanan pelanggan tidak terhenti.
- **Tasks:**
  - UI POS tablet-first
  - Shift open/close
  - Queue lokal IndexedDB + sync worker
  - Anti-duplikasi client_tx_id
- **Acceptance Criteria:**
  - Shift harus terbuka sebelum transaksi.
  - Transaksi tersimpan lokal saat offline.
  - Sync ulang tidak menggandakan penjualan atau stok.
  - Masuk Audit Log P05.

### BL-06 — EP-INV: Inventory & Waste: Stock Ledger & Waste Dasar
- **Priority:** P0 | **Complexity:** Tinggi | **Phase:** Fase 2 (MVP) | **Dependencies:** BL-02
- **User Story:** Sebagai Warehouse Staff, saya ingin setiap mutasi stok & waste tercatat di Stock Ledger agar saldo selalu akurat dan dapat diaudit.
- **Tasks:**
  - Tabel StockLedger/StockBalance/WasteRecord
  - Deduction otomatis dari penjualan POS
  - UI Saldo, Ledger & Form Waste
- **Acceptance Criteria:**
  - Saldo tidak dapat diedit langsung.
  - Penjualan memotong bahan sesuai resep.
  - Waste wajib memiliki alasan & tercatat biayanya.

### BL-07 — EP-CLS: Closing & Reporting: Daily Closing & Owner Dashboard
- **Priority:** P0 | **Complexity:** Sedang | **Phase:** Fase 2 (MVP) | **Dependencies:** BL-04, BL-05, BL-06
- **User Story:** Sebagai Owner & Outlet Manager, saya ingin menutup kas harian dan melihat laporan penjualan/GP terpercaya untuk mengambil keputusan.
- **Tasks:**
  - API Daily Closing & Cash Variance
  - Ekspor finance CSV/Excel
  - UI Owner Dashboard & Sales Report
- **Acceptance Criteria:**
  - Selisih kas wajib diberi catatan alasan.
  - Daily Closing mengunci tanggal outlet.
  - Dashboard sesuai total transaksi riil.
