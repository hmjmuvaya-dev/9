# IMPLEMENTATION ROADMAP (5 FASE)

**Produk:** FnB Coffee BOS — System Foundation & Product Design  
**Tahapan:** Fase 1 dari 5 Fase Implementasi  
**Status:** `PENDING APPROVAL`  
**Sumber Utama:** FnB Coffee BOS — Comprehensive Business Management System Blueprint v1.0  
**Referensi:** Chapter 17 · DF1-28  
**Mata Uang / Bahasa:** Indonesian Rupiah (IDR) / Bahasa Indonesia

---

## FASE 1 — System Foundation & Product Design
- **Objective:** Menyusun fondasi bisnis, produk, arsitektur, DB, UX, backlog & QA sebelum coding.
- **Scope:** Business Discovery & BRD, PRD, FRS & NFR, Database, ERD, RBAC, Workflow & API, UI/UX Design System, Wireframe, Backlog & QA
- **Deliverables:** 30 output akhir & folder FNB-COFFEE-BOS/
- **Dependencies:** Dokumen sumber Blueprint v1.0 & konfirmasi sponsor
- **Risks:** Asumsi bisnis belum tervalidasi
- **Success Criteria:** Seluruh dokumen konsisten & lengkap
- **Exit Criteria:** 15 kriteria kelulusan terpenuhi & Sign-Off disetujui

## FASE 2 — MVP Development
- **Objective:** Membangun fondasi transaksi & kontrol harian yang dapat dipakai outlet nyata.
- **Scope:** Auth, User/Role, Outlet & Produk, Recipe dasar, POS + Offline Sync & Order, Inventory dasar, Waste, Daily Closing, Basic Sales Report & Owner Dashboard
- **Deliverables:** Aplikasi MVP teruji di outlet pilot
- **Dependencies:** Fase 1 Approved
- **Risks:** Bug sync offline & resistensi adopsi kasir
- **Success Criteria:** Outlet pilot closing harian stabil
- **Exit Criteria:** UAT lulus & 0 bug Blocker terbuka

## FASE 3 — Operational Control
- **Objective:** Memperkuat rantai pasok, pengendalian stok lanjutan, & jadwal staf.
- **Scope:** Procurement, Warehouse & Stock Transfer, Batch management & FEFO, Produksi sederhana & HRIS/Shift dasar, Approval Workflow & Operational Checklist
- **Deliverables:** Sistem kontrol operasional lintas outlet
- **Dependencies:** Fase 2 stabil di produksi
- **Risks:** Disiplin pencatatan gudang belum konsisten
- **Success Criteria:** Selisih opname & kebocoran stok menurun
- **Exit Criteria:** Rekonsiliasi PO–GR–Stok tervalidasi

## FASE 4 — Enterprise Management
- **Objective:** Mengintegrasikan keuangan penuh, SDM/Payroll, CRM, BI & dapur pusat.
- **Scope:** Full Finance, Accounting & Payroll, CRM, Loyalty & Marketing, Business Intelligence & Multi-outlet, Central Kitchen & Roastery
- **Deliverables:** Platform ERP Coffee terintegrasi penuh
- **Dependencies:** Fase 3 berjalan disiplin
- **Risks:** Kompleksitas migrasi akuntansi & pajak [VALIDASI]
- **Success Criteria:** Closing bulanan & laporan keuangan akurat
- **Exit Criteria:** Review Finance Controller & audit internal lulus

## FASE 5 — Advanced Platform
- **Objective:** Mengembangkan kapabilitas AI, otomasi, franchise & kesiapan SaaS.
- **Scope:** AI-assisted analytics & Demand Forecasting, Advanced automation, Franchise Management, SaaS Multi-Tenant & Predictive Maintenance
- **Deliverables:** Platform enterprise komersial siap skala
- **Dependencies:** Data bersih & stabilitas Fase 4
- **Risks:** Risiko isolasi multi-tenant & halusinasi AI
- **Success Criteria:** Akurasi prediksi & kepatuhan isolasi teruji
- **Exit Criteria:** Pentest, DR drill & sign-off legal selesai
