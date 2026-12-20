# TEST SCENARIOS (11 SKENARIO KRITIS)

**Produk:** FnB Coffee BOS — System Foundation & Product Design  
**Tahapan:** Fase 1 dari 5 Fase Implementasi  
**Status:** `PENDING APPROVAL`  
**Sumber Utama:** FnB Coffee BOS — Comprehensive Business Management System Blueprint v1.0  
**Referensi:** Chapter 16  
**Mata Uang / Bahasa:** Indonesian Rupiah (IDR) / Bahasa Indonesia

---

| ID | Area | Tipe | Skenario | Hasil Diharapkan | Priority |
|---|---|---|---|---|---|
| TC-01 | Login | Security / Functional | Login valid, password salah, & percobaan berulang | Akses valid diberi token; percobaan salah dibatasi rate limit tanpa membocorkan info akun. | Blocker |
| TC-02 | Permission | Security | Cashier mencoba membuka pengaturan role atau outlet lain | Server menolak 403 Forbidden & mencatat percobaan ke log. | Blocker |
| TC-03 | Product Creation | API / UI | Membuat produk dengan SKU duplikat atau harga negatif | Validasi menolak dengan pesan jelas; tidak tersimpan di DB. | Tinggi |
| TC-04 | Order Creation | E2E / Offline | Membuat order saat internet putus lalu tersambung kembali | Tersimpan lokal, sync 1× saja berdasarkan client_tx_id tanpa duplikat. | Blocker |
| TC-05 | Payment | Integration | Pembayaran tunai, QRIS, & split payment | Total pembayaran = tagihan, struk sesuai, metode bayar terrekonsiliasi. | Blocker |
| TC-06 | Refund | Workflow / Audit | Cashier mengajukan refund transaksi Paid | Butuh approval Manager; membuat reversal baru; Audit Log tercatat. | Kritis |
| TC-07 | Stock Deduction | Data Integrity | Menjual 2 Latte dengan resep aktif | Saldo kopi & susu berkurang tepat sesuai qty × gramasi di Stock Ledger. | Blocker |
| TC-08 | Stock Adjustment | Workflow / Integrity | Warehouse mengajukan penyesuaian selisih stok | Saldo tidak berubah sebelum disetujui Manager. | Kritis |
| TC-09 | Recipe Costing | Unit / Functional | Perubahan harga bahan baku & revisi versi resep | HPP versi baru berubah; transaksi lama tetap memakai versi resep historis. | Tinggi |
| TC-10 | Daily Closing | E2E / Control | Tutup hari dengan selisih kas fisik | Wajib mengisi alasan variance & tanggal operasional terkunci. | Kritis |
| TC-11 | Sales Reporting | Data Integrity | Bandingkan total Sales Report vs jumlah transaksi valid | Angka identik (selisih = 0) setelah dikurangi refund yang disetujui. | Blocker |
