# ACCEPTANCE CRITERIA

**Produk:** FnB Coffee BOS — System Foundation & Product Design  
**Tahapan:** Fase 1 dari 5 Fase Implementasi  
**Status:** `PENDING APPROVAL`  
**Sumber Utama:** FnB Coffee BOS — Comprehensive Business Management System Blueprint v1.0  
**Referensi:** DF1-26  
**Mata Uang / Bahasa:** Indonesian Rupiah (IDR) / Bahasa Indonesia

---

### BL-01 — Login, RBAC & Outlet Scope
- [ ] Password tersimpan ter-hash.
- [ ] Akses lintas outlet tanpa izin ditolak server (403).
- [ ] Perubahan role tercatat di Audit Log.

### BL-02 — Master Outlet & Konfigurasi
- [ ] Kode outlet unik.
- [ ] Konfigurasi pajak ditandai [VALIDASI].
- [ ] Nonaktif outlet tidak menghapus transaksi lama.

### BL-03 — Create Product & Variants
- [ ] Nama produk wajib diisi.
- [ ] Kategori wajib dipilih.
- [ ] SKU unik sesuai aturan bisnis.
- [ ] Harga valid (>= 0).
- [ ] Status & outlet scope dapat diatur.
- [ ] Aktivitas tercatat di Audit Log.

### BL-04 — Recipe Dasar & HPP Menu
- [ ] Qty bahan > 0.
- [ ] Revisi resep membuat versi baru.
- [ ] HPP dan estimasi margin tampil akurat.

### BL-05 — Order, Payment & Offline Sync
- [ ] Shift harus terbuka sebelum transaksi.
- [ ] Transaksi tersimpan lokal saat offline.
- [ ] Sync ulang tidak menggandakan penjualan atau stok.
- [ ] Masuk Audit Log P05.

### BL-06 — Stock Ledger & Waste Dasar
- [ ] Saldo tidak dapat diedit langsung.
- [ ] Penjualan memotong bahan sesuai resep.
- [ ] Waste wajib memiliki alasan & tercatat biayanya.

### BL-07 — Daily Closing & Owner Dashboard
- [ ] Selisih kas wajib diberi catatan alasan.
- [ ] Daily Closing mengunci tanggal outlet.
- [ ] Dashboard sesuai total transaksi riil.
