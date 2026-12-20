# DATABASE ARCHITECTURE

**Produk:** FnB Coffee BOS — System Foundation & Product Design  
**Tahapan:** Fase 1 dari 5 Fase Implementasi  
**Status:** `PENDING APPROVAL`  
**Sumber Utama:** FnB Coffee BOS — Comprehensive Business Management System Blueprint v1.0  
**Referensi:** Chapter 7 · DF1-10  
**Mata Uang / Bahasa:** Indonesian Rupiah (IDR) / Bahasa Indonesia

---

Rekomendasi utama awal: **PostgreSQL** `[REKOMENDASI TEKNIS]` (validasi kapasitas tim & hosting).

## 12 Prinsip Database
1. Normalized relational database (menghindari satu tabel raksasa campur domain).
2. Referential integrity ketat melalui foreign keys.
3. Unique constraints (mis. SKU, kode outlet, client_tx_id anti-duplikat).
4. Foreign keys konsisten lintas tabel induk-anak.
5. Transaction integrity (ACID) untuk penjualan, stok & pembayaran.
6. Index optimization pada kolom outlet_id, tanggal, status, & SKU.
7. Audit timestamps (created_at, updated_at, created_by, updated_by).
8. Soft delete untuk master data agar riwayat transaksi tetap utuh.
9. Data ownership jelas per modul/domain.
10. Data versioning pada resep & harga jual.
11. Outlet-level data scope di seluruh tabel operasional.
12. Future multi-tenant readiness (siap menambah tenant_id).

## Strategi Indeks, Migrasi & Retensi
- Indeks wajib pada kolom `outlet_id`, `company_id`, `created_at`, `status`, `sku`, dan `client_tx_id`.
- Migrasi skema terversi & dapat di-rollback.
- Retensi transaksi finansial & audit mengikuti ketentuan pajak/hukum Indonesia `[VALIDASI]`.
- **Single Source of Truth:** Product Master, Employee Master, dan Stock Ledger append-only.
