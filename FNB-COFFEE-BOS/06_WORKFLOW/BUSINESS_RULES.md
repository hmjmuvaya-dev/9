# BUSINESS RULES REGISTRY

**Produk:** FnB Coffee BOS — System Foundation & Product Design  
**Tahapan:** Fase 1 dari 5 Fase Implementasi  
**Status:** `PENDING APPROVAL`  
**Sumber Utama:** FnB Coffee BOS — Comprehensive Business Management System Blueprint v1.0  
**Referensi:** DF1-15 · BR-xxx-nn  
**Mata Uang / Bahasa:** Indonesian Rupiah (IDR) / Bahasa Indonesia

---

| ID | Domain | Judul | Pernyataan Aturan | Kontrol | Tag |
|---|---|---|---|---|---|
| BR-POS-01 | POS | Wajib Shift Terbuka | Kasir tidak dapat memproses order sebelum Open Shift dicatat dengan saldo kas awal. | Hard check pada endpoint order. | — |
| BR-POS-02 | Void | Void Sebelum Pembayaran | Pembatalan item/order hanya dapat dilakukan sebelum status Paid; wajib mengisi alasan & dicatat di Audit Log. | Role Supervisor/Manager untuk void pasca-kirim bar. | — |
| BR-POS-03 | Refund | Refund Tidak Menghapus Transaksi | Refund dicatat sebagai transaksi reversal baru terhubung ke transaksi asli setelah approval. | Workflow WF-01 + batas nominal konfigurabel [ASUMSI]. | [ASUMSI] |
| BR-POS-04 | Discount | Batas Diskon Terkonfigurasi | Diskon manual hanya diizinkan sesuai batas persentase/nominal role; promo otomatis mengikuti aturan aktif. | Validasi batas role di server. | [ASUMSI] |
| BR-POS-05 | Offline | Anti-Duplikasi Transaksi | Setiap transaksi POS membawa client_tx_id unik agar sync ulang tidak menggandakan penjualan atau pemotongan stok. | Unique constraint di DB. | — |
| BR-INV-01 | Inventory | Stock Ledger Append-Only | Saldo stok tidak boleh diedit langsung; setiap perubahan wajib berupa baris baru di Stock Ledger. | Tidak ada endpoint direct edit saldo. | — |
| BR-INV-02 | Adjustment | Approval Penyesuaian Stok | Adjustment stok di atas ambang toleransi wajib disetujui Manager/Finance. | Workflow WF-02 [ASUMSI]. | [ASUMSI] |
| BR-INV-03 | Transfer | Transfer Antar Outlet Dua Tahap | Stok keluar gudang asal berstatus In-Transit hingga dikonfirmasi diterima tujuan. | Cegah stok hilang tanpa penanggung jawab. | — |
| BR-PUR-01 | Procurement | Approval PO & 3-Way Match | PO mengikuti batas otorisasi berjenjang; pembayaran dicocokkan terhadap PO dan GR. | Konfigurasi batas nominal [ASUMSI]. | [ASUMSI] |
| BR-PRD-01 | Product | Aktivasi Produk Wajib Lengkap | Produk hanya dapat diaktifkan ke menu bila kategori, SKU unik, harga valid, dan pajak lengkap. | Hard validation pada form aktivasi. | — |
| BR-RCP-01 | Recipe | Versi Resep Terkunci | Revisi resep membuat RecipeVersion baru; transaksi lama tetap mengacu versi saat terjual. | Audit historis HPP tetap akurat. | — |
| BR-PRC-01 | Pricing | Riwayat Harga Berversi | Perubahan harga membutuhkan approval & tidak mengubah nilai transaksi historis. | Workflow WF-03. | — |
| BR-CLS-01 | Closing | Tutup Kas & Variance Wajib Alasan | Daily Closing mengunci tanggal operasional outlet; selisih kas wajib diberi penjelasan. | Workflow WF-04. | — |
