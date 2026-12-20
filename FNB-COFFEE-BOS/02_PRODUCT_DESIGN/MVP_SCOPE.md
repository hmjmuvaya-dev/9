# MVP SCOPE DEFINITION

**Produk:** FnB Coffee BOS — System Foundation & Product Design  
**Tahapan:** Fase 1 dari 5 Fase Implementasi  
**Status:** `PENDING APPROVAL`  
**Sumber Utama:** FnB Coffee BOS — Comprehensive Business Management System Blueprint v1.0  
**Referensi:** Chapter 5 · DF1-07  
**Mata Uang / Bahasa:** Indonesian Rupiah (IDR) / Bahasa Indonesia

---

Prinsip: **Build What Is Necessary, Not Everything at Once.**

## Alur Ketahanan POS Offline
```mermaid
flowchart LR
    C["Kasir Input Order"] --> N{"Internet Aktif?"}
    N -- Ya --> API["Kirim ke Backend API\n(Idempotency Key)"]
    N -- Tidak --> IDB["Simpan Lokal\n(IndexedDB Queue)"]
    IDB --> SYNC["Background Sync\nsaat Online Kembali"]
    SYNC --> API
    API --> DED{"Cek Duplikat\n(client_tx_id)"}
    DED -- Baru --> SAVE["Simpan Transaksi &\nPotong Stok Ledger"]
    DED -- Duplikat --> SKIP["Abaikan + Tandai Synced"]
    SAVE --> REC["Rekonsiliasi & Audit"]
```

## Daftar Fitur & Prioritas
| Modul | Fitur | Prioritas | Dependencies | Fase | Catatan Offline |
|---|---|---|---|---|---|
| P01 | User Management & Login Aman | P0 | — | Fase 2 (MVP) | — |
| P01 | Role & Permission (RBAC + Outlet Scope) | P0 | User Mgmt | Fase 2 (MVP) | — |
| M02 | Outlet Management & Konfigurasi Dasar | P0 | P01, P06 | Fase 2 (MVP) | — |
| M05 | Product & Menu Management (Kategori, Varian, Modifier) | P0 | P06 | Fase 2 (MVP) | — |
| M03 | POS (Shift, Input Order, Payment, Struk) | P0 | M02, M05 | Fase 2 (MVP) | Offline operation, IndexedDB/SQLite lokal, sync, anti-duplikat |
| M04 | Order Management (Status, Void/Refund dasar) | P0 | M03, P05 | Fase 2 (MVP) | Audit trail transaksi penuh |
| M06 | Recipe Management Dasar (Pemetaan Bahan) | P0 | M05, M09 | Fase 2 (MVP) | — |
| M07 | Product Costing Dasar (HPP Menu) | P0 | M06 | Fase 2 (MVP) | — |
| M09 | Inventory Dasar (Stock Ledger, Saldo, Alert) | P0 | M02, P05 | Fase 2 (MVP) | — |
| M09 | Waste Management Dasar | P0 | Inventory Dasar | Fase 2 (MVP) | — |
| M03 | Daily Closing & Cash Reconciliation | P0 | M03, M04 | Fase 2 (MVP) | Rekonsiliasi payment & variance kas |
| M24 | Sales Reporting (Harian, Produk, Outlet) | P0 | M03 | Fase 2 (MVP) | — |
| M22 | Basic Finance Export (CSV/Excel Terstruktur) | P0 | M03, Daily Closing | Fase 2 (MVP) | — |
| M24 | Owner Dashboard (Sales, GP, Outlet, Alert) | P0 | M03, M07, M09 | Fase 2 (MVP) | — |
| M08/M10 | Procurement PO, Gudang Lanjutan & FEFO | P1 | M09 | Fase 3 (Ops Control) | — |
| M14/M15 | HRIS Dasar, Absensi & Shift Roster | P1 | P01 | Fase 3 (Ops Control) | — |
| M22/M16 | Full Accounting GL, Closing & Payroll | P2 | M03, M08, M15 | Fase 4 (Enterprise) | — |
| M18–M20 | CRM, Loyalty & Marketing Campaign | P2 | M03 | Fase 4 (Enterprise) | — |
| M26/AI | Franchise, SaaS Multi-Tenant & AI Forecasting | P3 | Fase 4 | Fase 5 (Advanced) | — |
