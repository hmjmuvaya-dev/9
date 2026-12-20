# PRODUCT REQUIREMENTS DOCUMENT (PRD & FRS)

**Produk:** FnB Coffee BOS — System Foundation & Product Design  
**Tahapan:** Fase 1 dari 5 Fase Implementasi  
**Status:** `PENDING APPROVAL`  
**Sumber Utama:** FnB Coffee BOS — Comprehensive Business Management System Blueprint v1.0  
**Referensi:** Chapter 3 · DF1-04 & DF1-05  
**Mata Uang / Bahasa:** Indonesian Rupiah (IDR) / Bahasa Indonesia

---

## Product Overview
- **Nama Produk:** FnB Coffee Business Operating System (FnB Coffee BOS)
- **Visi:** Platform manajemen bisnis kopi & FnB terpadu dari 1 outlet hingga jaringan franchise/SaaS.
- **Filosofi:** One Business Event, One Reliable Record, One Source of Truth
- **Target Pengguna:** 14 peran operasional, manajerial, dan pendukung (lihat `USER_PERSONAS.md`).
- **Mata Uang & Bahasa:** IDR / Bahasa Indonesia.

## Klasifikasi Ruang Lingkup Produk
- **Core (MVP Fase 2):** P01, P05, P06, M02, M03, M04, M05, M06, M07, M09, M24 (dasar), Basic Export M22.
- **Supporting (Fase 3–4):** M08, M10, M11, M12, M14, M15, M16, M18, M21, M23, M25, P02, P03, P04.
- **Optional:** M13, M17, M19, M20.
- **Advanced / Future (Fase 5):** M01, M26, AI Analytics, Demand Forecasting, SaaS Multi-Tenant.

## Ringkasan Kebutuhan Fungsional (Backlog Inti)
- **BL-01 (Login, RBAC & Outlet Scope)**: Sebagai System Admin, saya ingin mengelola user, role, permission, & scope outlet agar staf hanya mengakses data sesuai wewenangnya.
- **BL-02 (Master Outlet & Konfigurasi)**: Sebagai Owner, saya ingin mengatur outlet, jam buka, struk, & pajak agar seluruh cabang memiliki identitas dan aturan konsisten.
- **BL-03 (Create Product & Variants)**: Sebagai Product Manager, saya ingin membuat produk baru lengkap dengan kategori, SKU, varian, modifier, & harga agar dapat dijual di POS.
- **BL-04 (Recipe Dasar & HPP Menu)**: Sebagai Outlet Manager, saya ingin memetakan bahan baku ke setiap menu agar HPP dihitung dan stok terpotong otomatis.
- **BL-05 (Order, Payment & Offline Sync)**: Sebagai Cashier, saya ingin tetap memproses pesanan dan pembayaran meski internet putus agar layanan pelanggan tidak terhenti.
- **BL-06 (Stock Ledger & Waste Dasar)**: Sebagai Warehouse Staff, saya ingin setiap mutasi stok & waste tercatat di Stock Ledger agar saldo selalu akurat dan dapat diaudit.
- **BL-07 (Daily Closing & Owner Dashboard)**: Sebagai Owner & Outlet Manager, saya ingin menutup kas harian dan melihat laporan penjualan/GP terpercaya untuk mengambil keputusan.
