# API SPECIFICATION

**Produk:** FnB Coffee BOS — System Foundation & Product Design  
**Tahapan:** Fase 1 dari 5 Fase Implementasi  
**Status:** `PENDING APPROVAL`  
**Sumber Utama:** FnB Coffee BOS — Comprehensive Business Management System Blueprint v1.0  
**Referensi:** Chapter 13 · DF1-18  
**Mata Uang / Bahasa:** Indonesian Rupiah (IDR) / Bahasa Indonesia

---

Standar: REST `/api/v1/*`, OpenAPI, pagination/filtering/sorting konsisten, versioning URL, idempotency key untuk mutasi transaksi, dan error response standar (`code`, `message`, `trace_id`).

| Method | Endpoint | Tujuan | Auth | Validasi | Idempotency |
|---|---|---|---|---|---|
| POST | `/api/v1/auth` | Login, refresh token, logout & MFA | Public / Refresh | Rate limit & lockout brute-force | N/A |
| GET | `/api/v1/users` | Daftar & manajemen pengguna | Admin RBAC | Email unik, no plaintext password | Safe GET |
| GET | `/api/v1/roles` | Manajemen role, permission & scope | Admin RBAC | Cegah hapus role sistem aktif | Safe GET |
| GET | `/api/v1/companies` | Data perusahaan & unit bisnis | Owner / Admin | Kode legal unik | Safe GET |
| GET | `/api/v1/outlets` | Daftar & konfigurasi outlet | RBAC + Scope | Kode outlet unik | Safe GET |
| POST | `/api/v1/products` | Buat/ubah produk & status menu | Product / Admin | SKU unik, kategori wajib, harga >= 0 | Idempotency-Key |
| GET | `/api/v1/categories` | Kategori produk berhirarki | Authenticated | Kode kategori unik | Safe GET |
| POST | `/api/v1/recipes` | Kelola resep & RecipeVersion | R&D / Manager | qty > 0, UOM valid | Versioning lock |
| POST | `/api/v1/orders` | Buat pesanan POS (online/sync offline) | Cashier + Scope | Shift aktif, item valid | client_tx_id unik |
| GET | `/api/v1/transactions` | Riwayat penjualan, void & refund | RBAC + Scope | Filter tanggal & pagination | Safe GET |
| POST | `/api/v1/payments` | Catat pembayaran & rekonsiliasi | Cashier + Scope | Nominal valid & metode aktif | Idempotency-Key |
| GET | `/api/v1/inventory` | Saldo stok & alert minimum | Inventory / Mgr | Scope outlet wajib | Safe GET |
| POST | `/api/v1/stock-ledger` | Catat mutasi stok / waste / adjustment | Inventory / Mgr | Append-only, approval jika adjustment | ref_type + ref_id |
| GET | `/api/v1/reports` | Laporan penjualan & ekspor finance | Manager / Fin / Owner | Batas rentang tanggal | Safe GET |
| GET | `/api/v1/dashboard` | KPI ringkas Owner & Outlet Dashboard | Owner / Mgr | Agregasi ber-scope | Safe GET |
