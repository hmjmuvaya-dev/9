# DECISION LOG

**Produk:** FnB Coffee BOS — System Foundation & Product Design  
**Tahapan:** Fase 1 dari 5 Fase Implementasi  
**Status:** `PENDING APPROVAL`  
**Sumber Utama:** FnB Coffee BOS — Comprehensive Business Management System Blueprint v1.0  
**Referensi:** Pertanyaan Terbuka & Keputusan  
**Mata Uang / Bahasa:** Indonesian Rupiah (IDR) / Bahasa Indonesia

---

| ID | Topik | Status Tag | Keputusan / Pertanyaan | Dampak | Keputusan Final |
|---|---|---|---|---|---|
| Q-01 | Profil Aktual Perusahaan | [KONFIRMASI] | Berapa jumlah badan hukum (PT/CV), outlet aktif, gudang pusat, dan total karyawan saat ini? | Menentukan skala migrasi awal, struktur organisasi, dan prioritas multi-outlet. | _[Menunggu Konfirmasi Sponsor]_ |
| Q-02 | Model Penjualan & Kanal | [KONFIRMASI] | Apakah hanya dine-in/takeaway, atau termasuk delivery aggregator (GoFood/GrabFood/ShopeeFood), catering, & B2B biji kopi? | Memengaruhi konfigurasi harga per kanal & rekonsiliasi komisi. | _[Menunggu Konfirmasi Sponsor]_ |
| Q-03 | Batas Otoritas Approval | [ASUMSI] | Berapa batas nominal/persentase untuk Void, Refund, Diskon, Stock Adjustment, & Perubahan Harga per level jabatan? | Wajib dikonfigurasi di Workflow Engine — tidak boleh dikarang. | _[Menunggu Konfirmasi Sponsor]_ |
| Q-04 | Perangkat Keras POS | [KONFIRMASI] | Apakah POS berjalan di tablet Android, iPad, PC Windows/Linux, atau browser PWA? Printer & EDC apa yang digunakan? | Menentukan pilihan IndexedDB (PWA) vs SQLite lokal & integrasi driver cetak. | _[Menunggu Konfirmasi Sponsor]_ |
| Q-05 | Kepatuhan Pajak & Akuntansi | [VALIDASI] | Apakah transaksi dikenai PB1 (pajak daerah) atau PPN, serta apakah harga menu bersifat tax-inclusive atau exclusive? | Wajib validasi konsultan pajak/akuntan Indonesia. | _[Menunggu Konfirmasi Sponsor]_ |
| Q-06 | Target SLA & Performa | [ASUMSI] | Berapa target transaksi puncak per jam, masa retensi data audit, serta target RPO/RTO backup? | Menjadi dasar pengukuran resmi NFR & kapasitas cloud. | _[Menunggu Konfirmasi Sponsor]_ |
