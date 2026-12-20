# GAP ANALYSIS

**Produk:** FnB Coffee BOS — System Foundation & Product Design  
**Tahapan:** Fase 1 dari 5 Fase Implementasi  
**Status:** `PENDING APPROVAL`  
**Sumber Utama:** FnB Coffee BOS — Comprehensive Business Management System Blueprint v1.0  
**Referensi:** Kondisi Awal vs Target ERP Terintegrasi  
**Mata Uang / Bahasa:** Indonesian Rupiah (IDR) / Bahasa Indonesia

---

| Area | Risiko Kondisi Manual / Terpisah | Target FnB Coffee BOS | Prioritas | Fase |
|---|---|---|---|---|
| Penjualan & Stok | Penjualan POS tidak memotong stok resep secara otomatis | Deduction resep otomatis via Stock Ledger | P0 | Fase 2 (MVP) |
| Offline POS | Operasional berhenti saat internet terputus | Queue lokal IndexedDB/SQLite + anti-duplikat | P0 | Fase 2 (MVP) |
| HPP & Margin | Harga pokok tidak terukur per versi resep | Recipe versioning & kalkulasi HPP dasar | P0 | Fase 2 (MVP) |
| Kontrol Akses | Akun bersama / tanpa scope outlet | RBAC ber-scope & Audit Log immutable | P0 | Fase 2 (MVP) |
| Procurement & Gudang | PO manual tanpa 3-way match & FEFO | PO approval, transfer 2 tahap, batch/FEFO | P1 | Fase 3 |
| Keuangan Penuh | Jurnal manual terpisah dari operasional | Full GL, COA, Closing & Payroll | P2 | Fase 4 |
| Skala & AI | Tidak ada proyeksi permintaan / portal mitra | Forecasting, Franchise & Multi-Tenant SaaS | P3 | Fase 5 |
