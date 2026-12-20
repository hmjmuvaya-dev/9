# ASSUMPTIONS & RISK REGISTER

**Produk:** FnB Coffee BOS — System Foundation & Product Design  
**Tahapan:** Fase 1 dari 5 Fase Implementasi  
**Status:** `PENDING APPROVAL`  
**Sumber Utama:** FnB Coffee BOS — Comprehensive Business Management System Blueprint v1.0  
**Referensi:** DF1-29 · [ASUMSI] & [VALIDASI]  
**Mata Uang / Bahasa:** Indonesian Rupiah (IDR) / Bahasa Indonesia

---

## Daftar Asumsi & Hal yang Memerlukan Validasi
- **Q-01 [KONFIRMASI] Profil Aktual Perusahaan**: Berapa jumlah badan hukum (PT/CV), outlet aktif, gudang pusat, dan total karyawan saat ini?
  - _Dampak:_ Menentukan skala migrasi awal, struktur organisasi, dan prioritas multi-outlet.
- **Q-02 [KONFIRMASI] Model Penjualan & Kanal**: Apakah hanya dine-in/takeaway, atau termasuk delivery aggregator (GoFood/GrabFood/ShopeeFood), catering, & B2B biji kopi?
  - _Dampak:_ Memengaruhi konfigurasi harga per kanal & rekonsiliasi komisi.
- **Q-03 [ASUMSI] Batas Otoritas Approval**: Berapa batas nominal/persentase untuk Void, Refund, Diskon, Stock Adjustment, & Perubahan Harga per level jabatan?
  - _Dampak:_ Wajib dikonfigurasi di Workflow Engine — tidak boleh dikarang.
- **Q-04 [KONFIRMASI] Perangkat Keras POS**: Apakah POS berjalan di tablet Android, iPad, PC Windows/Linux, atau browser PWA? Printer & EDC apa yang digunakan?
  - _Dampak:_ Menentukan pilihan IndexedDB (PWA) vs SQLite lokal & integrasi driver cetak.
- **Q-05 [VALIDASI] Kepatuhan Pajak & Akuntansi**: Apakah transaksi dikenai PB1 (pajak daerah) atau PPN, serta apakah harga menu bersifat tax-inclusive atau exclusive?
  - _Dampak:_ Wajib validasi konsultan pajak/akuntan Indonesia.
- **Q-06 [ASUMSI] Target SLA & Performa**: Berapa target transaksi puncak per jam, masa retensi data audit, serta target RPO/RTO backup?
  - _Dampak:_ Menjadi dasar pengukuran resmi NFR & kapasitas cloud.

## Risk Register Awal
| ID | Kategori | Risiko | Level | Mitigasi | Owner |
|---|---|---|---|---|---|
| RSK-01 | Scope | Mencoba membangun seluruh M01–M26 sekaligus pada MVP | Kritis | Kunci batas 14 fondasi MVP Fase 2; tahan modul Advanced/Future. | Product Manager |
| RSK-02 | Data | Asumsi bisnis & pajak belum divalidasi manajemen | Tinggi | Tandai [ASUMSI]/[VALIDASI] dan minta konfirmasi tertulis sebelum coding. | Business Analyst |
| RSK-03 | POS Offline | Duplikasi transaksi atau konflik stok saat reconnect | Kritis | Gunakan client_tx_id unik & antrean sync idempotent teruji. | Software Architect |
| RSK-04 | Inventory | Edit saldo stok manual merusak jejak audit HPP | Tinggi | Terapkan Stock Ledger append-only tanpa edit saldo langsung. | Database Architect |
| RSK-05 | Security | Akses lintas outlet atau akun kasir dipakai bersama | Kritis | Wajibkan RBAC + scope outlet + audit log + larangan shared account. | Security Specialist |
| RSK-06 | Adoption | POS terlalu rumit memperlambat antrean outlet | Sedang | Rancang layar POS tablet-first minimal klik & uji dengan barista/kasir. | UI/UX Designer |
