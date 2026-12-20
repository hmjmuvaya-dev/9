# ROLE & PERMISSION MATRIX

**Produk:** FnB Coffee BOS — System Foundation & Product Design  
**Tahapan:** Fase 1 dari 5 Fase Implementasi  
**Status:** `PENDING APPROVAL`  
**Sumber Utama:** FnB Coffee BOS — Comprehensive Business Management System Blueprint v1.0  
**Referensi:** Chapter 8 · DF1-13  
**Mata Uang / Bahasa:** Indonesian Rupiah (IDR) / Bahasa Indonesia

---

> Tabel berikut merupakan rancangan awal dan **wajib divalidasi** manajemen.

| Role | Dashboard | POS | Inventory | Finance | Settings | Scope Data |
|---|---|---|---|---|---|---|
| Owner | Full | View | View | Full | Full | Semua Company & Outlet |
| Director | Full | View | View | Full | Limited | Company / Unit Bisnis |
| Area Manager | Area | View | View | Limited | No | Outlet dalam Area |
| Outlet Manager | Outlet | View | Full | Limited | No | Outlet Tertugaskan |
| Supervisor | Limited | Operational | Limited | No | No | Shift / Outlet |
| Cashier | Limited | Full | No | No | No | Shift & Outlet Sendiri |
| Barista | Limited | Operational | Limited | No | No | Outlet Sendiri |
| Warehouse | Limited | No | Full | No | No | Gudang / Outlet |
| Procurement | Limited | No | View | Limited | No | Purchasing Scope |
| Finance | Financial | View | View | Full | No | Semua Outlet (Read/Fin) |
| HR | HR Only | No | No | No | No | Data Karyawan |
| System Admin | System | No | No | No | Full | IAM & Konfigurasi (SoD) |

## Segregation of Duties (SoD)
- Cashier tidak boleh menyetujui refund transaksinya sendiri.
- Warehouse tidak boleh menyetujui stock adjustment di atas toleransi.
- System Administrator mengelola akses tanpa otomatis mengubah transaksi finansial.
