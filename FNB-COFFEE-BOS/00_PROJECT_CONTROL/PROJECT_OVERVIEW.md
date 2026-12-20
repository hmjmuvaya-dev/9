# PROJECT OVERVIEW

**Produk:** FnB Coffee BOS — System Foundation & Product Design  
**Tahapan:** Fase 1 dari 5 Fase Implementasi  
**Status:** `PENDING APPROVAL`  
**Sumber Utama:** FnB Coffee BOS — Comprehensive Business Management System Blueprint v1.0  
**Referensi:** DF1-01 · Executive Summary  
**Mata Uang / Bahasa:** Indonesian Rupiah (IDR) / Bahasa Indonesia

---

## Visi & Filosofi Utama
**One Business Event, One Reliable Record, One Source of Truth**

Dokumen perencanaan rekayasa perangkat lunak ERP Coffee & FnB untuk menyiapkan fondasi produk, bisnis, arsitektur, database, keamanan, UI/UX, backlog, dan strategi QA sebelum memasuki pembangunan MVP pada Fase 2.

## Metodologi Pengerjaan (9 Steps)
- **STEP 1 — Source Analysis**: Memetakan Blueprint v1.0 (PART I–XI), modul M01–M26, P01–P06, aturan penamaan, dan gap informasi.
- **STEP 2 — Business Discovery**: Menyusun kondisi saat ini, pain point, stakeholder, kapabilitas, asumsi, dan batasan tanpa data fiktif.
- **STEP 3 — Business Architecture**: Memetakan 10 proses end-to-end ber-owner, trigger, keputusan, kontrol, SOP, dan KPI.
- **STEP 4 — Product Architecture**: Menyusun PRD, 14 persona, user journey, ruang lingkup Core–Future, dan batas MVP Fase 2.
- **STEP 5 — Technical Architecture**: Merancang arsitektur aplikasi, database PostgreSQL, ERD, RBAC, workflow, keamanan, API, dan NFR.
- **STEP 6 — UX Architecture**: Membuat design system, sitemap, 7 dashboard peran, dan 15 screen blueprint/wireframe.
- **STEP 7 — Development Planning**: Mengurai backlog Epic→Feature→Story→Task→AC, strategi QA 10 tipe uji, dan roadmap 5 fase.
- **STEP 8 — Quality Control**: Memeriksa konsistensi Bisnis, Produk, Database, Keamanan, Teknis, dan Kesiapan Development.
- **STEP 9 — Phase 1 Sign-Off**: Verifikasi 15 kriteria kelulusan dengan status PENDING APPROVAL hingga sponsor menandatangani.

## Indeks 17 Chapter
| Ch | Judul | Folder | File | Ringkasan |
|---|---|---|---|---|
| 1 | Business Discovery | `01_BUSINESS_ANALYSIS` | `01_BUSINESS_DISCOVERY.md` | Analisis profil usaha, masalah operasional/keuangan, stakeholder, gap analysis, asumsi & batasan. |
| 2 | Business Process Architecture | `01_BUSINESS_ANALYSIS` | `02_BUSINESS_PROCESS_ARCHITECTURE.md` | 10 proses end-to-end Process-Driven Management lengkap dengan diagram Mermaid. |
| 3 | Product Requirement Document | `02_PRODUCT_DESIGN` | `03_PRODUCT_REQUIREMENTS_DOCUMENT.md` | Visi produk, 14 user personas, user journey utama, dan klasifikasi scope Core–Future. |
| 4 | Master Module Architecture | `03_MODULE_ARCHITECTURE` | `04_MASTER_MODULE_REGISTRY.md` | Registri lengkap M01–M26 dan platform lintas fungsi P01–P06. |
| 5 | MVP Scope Definition | `02_PRODUCT_DESIGN` | `05_MVP_SCOPE.md` | Batas 14 fondasi MVP Fase 2, ketentuan POS offline, dan prioritas P0–P3. |
| 6 | Application Architecture | `03_MODULE_ARCHITECTURE` | `06_APPLICATION_ARCHITECTURE.md` | 5 target aplikasi (Back Office, POS, Owner, Mobile, Future Customer) & navigasi. |
| 7 | Database Architecture | `04_DATABASE` | `07_DATABASE_ARCHITECTURE.md` | 12 prinsip DB, entitas 8 domain, ERD Mermaid, dan Stock Ledger append-only. |
| 8 | Role & Permission Architecture | `05_SECURITY` | `08_ROLE_PERMISSION_MATRIX.md` | RBAC berbasis scope, matriks akses awal, otoritas approval, dan Segregation of Duties. |
| 9 | Workflow & Business Rules | `06_WORKFLOW` | `09_WORKFLOW_BUSINESS_RULES.md` | Alur Refund/Adjustment/Price Change, 10 aturan bisnis konfigurabel [ASUMSI]. |
| 10 | Software Architecture | `07_TECHNICAL_ARCHITECTURE` | `10_SOFTWARE_ARCHITECTURE.md` | Rekomendasi stack teknis modular, evaluasi 7 kriteria, & diagram arsitektur. |
| 11 | Security & Data Governance | `05_SECURITY` | `11_SECURITY_DATA_GOVERNANCE.md` | 14 cakupan keamanan, isolasi outlet, enkripsi, audit trail, dan uji backup/restore. |
| 12 | UI/UX Design System | `08_UI_UX` | `12_UI_UX_DESIGN_SYSTEM.md` | Design system ERP FnB, 7 dashboard peran, dan 15 screen blueprint/wireframe. |
| 13 | API Architecture | `07_TECHNICAL_ARCHITECTURE` | `13_API_SPECIFICATION.md` | REST API /api/v1/*, pagination/filtering, versioning, idempotency & error contract. |
| 14 | Non-Functional Requirements | `07_TECHNICAL_ARCHITECTURE` | `14_NON_FUNCTIONAL_REQUIREMENTS.md` | 10 kategori kualitas sistem tanpa angka performa rekaan [ASUMSI]. |
| 15 | Development Backlog | `09_DEVELOPMENT_PLANNING` | `15_DEVELOPMENT_BACKLOG.md` | Struktur Epic → Feature → User Story → Task → Acceptance Criteria. |
| 16 | QA & Testing Strategy | `10_QUALITY_ASSURANCE` | `16_QA_TESTING_STRATEGY.md` | 10 jenis pengujian dan 11 skenario uji kritis dari login hingga sales reporting. |
| 17 | Implementation Roadmap | `09_DEVELOPMENT_PLANNING` | `17_IMPLEMENTATION_ROADMAP.md` | Roadmap 5 fase lengkap dengan tujuan, scope, risiko, success & exit criteria. |

> **Catatan Status:** Status resmi Fase 1 saat ini adalah PENDING APPROVAL. Penyelesaian dokumen tidak berarti sistem siap dikembangkan tanpa persetujuan kebutuhan bisnis, batas MVP, arsitektur, dan validasi regulasi.
