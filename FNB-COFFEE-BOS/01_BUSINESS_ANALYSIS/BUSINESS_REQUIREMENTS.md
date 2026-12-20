# BUSINESS REQUIREMENT DOCUMENT (BRD)

**Produk:** FnB Coffee BOS — System Foundation & Product Design  
**Tahapan:** Fase 1 dari 5 Fase Implementasi  
**Status:** `PENDING APPROVAL`  
**Sumber Utama:** FnB Coffee BOS — Comprehensive Business Management System Blueprint v1.0  
**Referensi:** DF1-03  
**Mata Uang / Bahasa:** Indonesian Rupiah (IDR) / Bahasa Indonesia

---

## Kebutuhan Bisnis Inti
### PRC-01 — Strategy to Execution
- **Owner:** Owner / Director
- **Input:** Histori kinerja & kondisi pasar
- **Aktivitas:** Tetapkan target, KPI, & rencana kerja outlet
- **Keputusan:** Alokasi anggaran & prioritas
- **Output:** Rencana bisnis & target outlet
- **Kontrol:** Review capaian bulanan
- **Modul Terkait:** M01, M24

### PRC-02 — Outlet to Performance
- **Owner:** Area / Outlet Manager
- **Input:** Data shift, transaksi, stok & checklist
- **Aktivitas:** Buka operasional, monitor SLA, lakukan closing
- **Keputusan:** Eskalasi deviasi kas/stok
- **Output:** Laporan closing & skor outlet
- **Kontrol:** Verifikasi variance kas & stok
- **Modul Terkait:** M02, M12

### PRC-03 — Procure to Pay
- **Owner:** Procurement Staff
- **Input:** PR, katalog supplier, harga kontrak
- **Aktivitas:** Buat PO, approval, terima barang (GR), bayar
- **Keputusan:** Approval PO & verifikasi 3-way match
- **Output:** GR, stok bertambah, hutang terbayar
- **Kontrol:** Pencocokan PO–GR–Invoice
- **Modul Terkait:** M08, M22

### PRC-04 — Inventory to Consumption
- **Owner:** Warehouse Staff
- **Input:** Mutasi barang & resep aktif
- **Aktivitas:** Catat ke Stock Ledger, pantau saldo, opname
- **Keputusan:** Persetujuan adjustment selisih
- **Output:** Saldo stok akurat & nilai persediaan
- **Kontrol:** Stock Ledger append-only & opname
- **Modul Terkait:** M09, M10

### PRC-05 — Recipe to Production
- **Owner:** R&D / Head Barista
- **Input:** Bahan baku, gramasi, yield, susut
- **Aktivitas:** Susun versi resep, uji costing, produksi batch
- **Keputusan:** Approval versi resep & harga jual
- **Output:** BOM aktif & hasil produksi
- **Kontrol:** Versi resep terkunci per periode
- **Modul Terkait:** M06, M07, M11

### PRC-06 — Order to Cash
- **Owner:** Cashier / Supervisor
- **Input:** Order item, modifier, metode bayar
- **Aktivitas:** Input POS, bayar, cetak struk, potong stok
- **Keputusan:** Validasi diskon/void/refund
- **Output:** Struk, sales record, mutasi stok & kas
- **Kontrol:** Idempotency & audit trail P05
- **Modul Terkait:** M03, M04, M21

### PRC-07 — Hire to Retire
- **Owner:** HR Staff
- **Input:** Data karyawan, kontrak, absensi
- **Aktivitas:** Rekrutmen, onboarding, shift, payroll, offboarding
- **Keputusan:** Approval kontrak & lembur
- **Output:** Karyawan aktif, jadwal & slip gaji
- **Kontrol:** Satu Employee Master & SoD payroll
- **Modul Terkait:** M14, M15, M16, M17

### PRC-08 — Record to Report
- **Owner:** Finance Staff
- **Input:** Sales, payment, pembelian, biaya, payroll
- **Aktivitas:** Rekonsiliasi, posting jurnal, tutup periode
- **Keputusan:** Approval jurnal penyesuaian
- **Output:** Laporan Laba Rugi, Neraca & Arus Kas
- **Kontrol:** Periode terkunci pasca-closing
- **Modul Terkait:** M22, M23

### PRC-09 — Customer to Loyalty
- **Owner:** Marketing Staff
- **Input:** Profil member, riwayat belanja, promo
- **Aktivitas:** Segmentasi, pemberian poin, kampanye & tukar poin
- **Keputusan:** Kelayakan promo & batas diskon
- **Output:** Repeat order & data retensi
- **Kontrol:** Pencegahan penyalahgunaan poin
- **Modul Terkait:** M18, M19, M20

### PRC-10 — Expansion to Operation
- **Owner:** Owner / Expansion Lead
- **Input:** Survei lokasi, kesiapan modal/SOP
- **Aktivitas:** Setup outlet, training, uji sistem, go-live
- **Keputusan:** Kelulusan pre-opening checklist
- **Output:** Outlet baru beroperasi sesuai standar
- **Kontrol:** Audit kesiapan sebelum buka
- **Modul Terkait:** M25, M26
