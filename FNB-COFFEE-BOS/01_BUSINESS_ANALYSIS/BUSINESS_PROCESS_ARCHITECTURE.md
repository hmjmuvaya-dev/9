# BUSINESS PROCESS ARCHITECTURE

**Produk:** FnB Coffee BOS — System Foundation & Product Design  
**Tahapan:** Fase 1 dari 5 Fase Implementasi  
**Status:** `PENDING APPROVAL`  
**Sumber Utama:** FnB Coffee BOS — Comprehensive Business Management System Blueprint v1.0  
**Referensi:** Chapter 2 · DF1-08  
**Mata Uang / Bahasa:** Indonesian Rupiah (IDR) / Bahasa Indonesia

---

Pendekatan: **Process-Driven Management** (*One Business Event, One Reliable Record, One Source of Truth*).

## Diagram Utama: Order to Cash
```mermaid
flowchart TD
    A["Customer Order"] --> B["POS Transaction"]
    B --> C["Payment & Reconciliation"]
    C --> D["Sales Record (Immutable)"]
    D --> E["Inventory Deduction (Recipe BOM)"]
    E --> F["Cost Calculation (COGS)"]
    F --> G["Financial Reporting"]
    G --> H["Management Dashboard"]
    B --> I["Audit Trail (P05)"]
```

## Peta 10 Proses End-to-End
| ID | Nama Proses | Owner | Trigger | Output | Kontrol Utama | Modul | SOP | KPI |
|---|---|---|---|---|---|---|---|---|
| PRC-01 | Strategy to Execution | Owner / Director | Perencanaan periode / target baru | Rencana bisnis & target outlet | Review capaian bulanan | M01, M24 | SOP-STR-001 | KPI-STR-001 |
| PRC-02 | Outlet to Performance | Area / Outlet Manager | Pembukaan & penutupan harian | Laporan closing & skor outlet | Verifikasi variance kas & stok | M02, M12 | SOP-OPS-001 | KPI-OPS-001 |
| PRC-03 | Procure to Pay | Procurement Staff | Stok mendekati reorder point / PR | GR, stok bertambah, hutang terbayar | Pencocokan PO–GR–Invoice | M08, M22 | SOP-PRC-001 | KPI-PRC-001 |
| PRC-04 | Inventory to Consumption | Warehouse Staff | Penerimaan barang, penjualan, waste, opname | Saldo stok akurat & nilai persediaan | Stock Ledger append-only & opname | M09, M10 | SOP-INV-001 | KPI-INV-001 |
| PRC-05 | Recipe to Production | R&D / Head Barista | Menu baru / jadwal produksi batch | BOM aktif & hasil produksi | Versi resep terkunci per periode | M06, M07, M11 | SOP-RCP-001 | KPI-COGS-001 |
| PRC-06 | Order to Cash | Cashier / Supervisor | Pelanggan memesan menu | Struk, sales record, mutasi stok & kas | Idempotency & audit trail P05 | M03, M04, M21 | SOP-POS-001 | KPI-SLS-001 |
| PRC-07 | Hire to Retire | HR Staff | Kebutuhan staf baru / rotasi / resign | Karyawan aktif, jadwal & slip gaji | Satu Employee Master & SoD payroll | M14, M15, M16, M17 | SOP-HR-001 | KPI-HR-001 |
| PRC-08 | Record to Report | Finance Staff | Transaksi harian & tutup buku | Laporan Laba Rugi, Neraca & Arus Kas | Periode terkunci pasca-closing | M22, M23 | SOP-FIN-001 | KPI-FIN-001 |
| PRC-09 | Customer to Loyalty | Marketing Staff | Registrasi member / transaksi eligible | Repeat order & data retensi | Pencegahan penyalahgunaan poin | M18, M19, M20 | SOP-CRM-001 | KPI-CRM-001 |
| PRC-10 | Expansion to Operation | Owner / Expansion Lead | Rencana pembukaan outlet/mitra | Outlet baru beroperasi sesuai standar | Audit kesiapan sebelum buka | M25, M26 | SOP-EXP-001 | KPI-EXP-001 |
