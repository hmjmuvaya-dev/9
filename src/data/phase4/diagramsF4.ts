import type { DiagramSpec } from '../../types/bos';

export const PHASE4_DIAGRAMS: Record<string, DiagramSpec> = {
  'f4-saas-arch': {
    id: 'f4-saas-arch',
    title: 'Arsitektur Platform SaaS FnB Coffee BOS (Fase 4)',
    category: 'Platform & SaaS',
    relatedDeliverable: 'F4-D12',
    description:
      'Topologi menyeluruh: 5 kanal klien, API Gateway & IAM terpusat, Modular Monolith/Core Services, isolasi tenant, billing terpisah dari POS, serta jalur Data/AI & Event Bus.',
    code: `flowchart TB
  subgraph Clients["Kanal Pengguna & Eksternal"]
    W["Tenant Business App (Web/PWA)"]
    M["Outlet & Mobile Ops"]
    F["Franchise Partner Portal"]
    C["Customer Loyalty / Order"]
    S["Super Admin Console"]
  end

  subgraph Edge["Edge, Keamanan & Gateway"]
    GW["API Gateway + Rate Limit + WAF"]
    IAM["IAM / SSO / MFA / RBAC"]
  end

  subgraph Core["Modular Monolith & Platform Services"]
    TC["Tenant & Config Engine"]
    CORE["Core BOS F1–F3 (POS, Inv, Fin, HR, Mfg)"]
    FRC["Franchise Engine"]
    BIL["Subscription & Billing Engine"]
    MTR["Usage Metering"]
    AUTO["Automation & Workflow Engine"]
  end

  subgraph Async["Event & Data/AI Layer"]
    BUS["Message Queue / Event Bus + DLQ"]
    DWH["Data Warehouse / Semantic Layer"]
    ML["ML Registry & Forecasting Service"]
    AIG["AI BI Assistant (Read-Only + Citation)"]
  end

  subgraph Store["Storage & Observability"]
    DB[("PostgreSQL + Row-Level Security")]
    OBJ[("Object Storage")]
    OBS["Logs · Metrics · Traces · Alerts"]
  end

  Clients --> GW
  GW --> IAM
  IAM --> Core
  TC --> DB
  CORE --> DB
  FRC --> DB
  BIL --> DB
  MTR --> BUS
  CORE --> BUS
  AUTO --> BUS
  BUS --> DWH
  DWH --> ML
  ML --> AIG
  DWH --> AIG
  CORE --> OBJ
  Core --> OBS
  Async --> OBS`,
  },
  'f4-tenant-isolation': {
    id: 'f4-tenant-isolation',
    title: 'Hierarki Isolasi Multi-Tenant & Row-Level Security (RLS)',
    category: 'Multi-Tenancy',
    relatedDeliverable: 'F4-D13',
    description:
      'Model default Shared Database + tenant_id + RLS untuk efisiensi operasional awal; opsi schema/DB-per-tenant disiapkan untuk klien enterprise teregulasi [KEPUTUSAN].',
    code: `flowchart TD
  P["Platform SaaS (Super Admin)"] --> T1["Tenant A (Group Brand A)"]
  P --> T2["Tenant B (Franchise Network B)"]

  T1 --> C1["Company A1 (PT)"]
  C1 --> BU1["BU: Cafe & Roastery"]
  BU1 --> AR1["Area Jakarta"]
  AR1 --> O1["Outlet A1-01"]
  AR1 --> O2["Outlet A1-02"]
  BU1 --> WH1["Central Warehouse / Roastery"]

  T2 --> C2["Company B1 (Franchisor)"]
  T2 --> C3["Company B2 (Franchisee PT)"]
  C2 --> AR2["Area Nasional"]
  C3 --> O3["Outlet Franchise B2-01"]

  RLS["PostgreSQL RLS Policy\\ncurrent_setting('app.tenant_id') = tenant_id"]
  T1 -.-> RLS
  T2 -.-> RLS`,
  },
  'f4-ai-forecasting': {
    id: 'f4-ai-forecasting',
    title: 'Alur Demand Forecasting & Human-in-the-Loop (HITL)',
    category: 'AI & Forecasting',
    relatedDeliverable: 'F4-D07',
    description:
      'Seluruh output AI wajib dipisahkan antara fakta historis dan prediksi, menyertakan sumber data & tingkat keyakinan, serta melewati persetujuan manusia untuk keputusan berisiko.',
    code: `flowchart LR
  D["Data Historis\\n(POS, Inv, Promo, Cuaca/Event)"] --> FE["Feature Engineering\\n& Quality Gate"]
  FE --> MD["Model Registry\\n(Baseline vs ML)"]
  MD --> FC["Prediksi Permintaan\\n+ Confidence Interval"]
  FC --> EX["Penjelasan & Sitasi Sumber\\n(Fakta vs Prediksi)"]
  EX --> HITL{"Perlu Approval?\\n(Batas Risiko / Nominal)"}
  HITL -- Ya --> RV["Review Manager\\n(Terima / Override + Alasan)"]
  HITL -- Tidak --> AU["Draft Rekomendasi\\nPO / Produksi / Shift"]
  RV --> AU
  AU --> AC["Eksekusi ke Modul F2/F3"]
  AC --> FB["Monitoring Akurasi\\n(MAPE/RMSE) & Drift"]
  FB --> FE`,
  },
  'f4-franchise-lifecycle': {
    id: 'f4-franchise-lifecycle',
    title: 'Siklus 12 Tahap Onboarding & Operasional Franchise',
    category: 'Franchise Management',
    relatedDeliverable: 'F4-D09',
    description:
      'Mengintegrasikan akuisisi mitra, kepatuhan legal/NDA, setup tenant outlet terisolasi, QC berkala, hingga rekonsiliasi royalti [VALIDASI].',
    code: `flowchart LR
  S1["1. Lead & Inquiry"] --> S2["2. Screening Mitra"]
  S2 --> S3["3. NDA & Disclosure"]
  S3 --> S4["4. Site Survey"]
  S4 --> S5["5. Perjanjian Legal"]
  S5 --> S6["6. Initial Fee Invoice"]
  S6 --> S7["7. Provisioning Outlet"]
  S7 --> S8["8. Fit-Out & Equipment"]
  S8 --> S9["9. Training & Sertifikasi"]
  S9 --> S10["10. Pre-Opening Audit"]
  S10 --> S11["11. Go-Live Support"]
  S11 --> S12["12. QC & Royalti Bulanan"]`,
  },
  'f4-event-automation': {
    id: 'f4-event-automation',
    title: 'Arsitektur Event-Driven Automation (Retry, DLQ & Idempotency)',
    category: 'Automation & Events',
    relatedDeliverable: 'F4-D17',
    description:
      'Pemrosesan asinkron menjamin transaksi inti POS/Billing tidak terhambat kegagalan notifikasi atau integrasi eksternal.',
    code: `flowchart LR
  PUB["Domain Publisher\\n(Order/Stock/Invoice/Alert)"] --> OUT["Transactional Outbox"]
  OUT --> Q["Event Bus / Queue"]
  Q --> CON["Consumer / Rule Engine"]
  CON --> IDM{"Cek Idempotency Key\\n(Sudah Diproses?)"}
  IDM -- Ya --> SKIP["Skip Duplikat + Log"]
  IDM -- Tidak --> RUN["Eksekusi Aksi\\n(Notif / Draft PO / Webhook)"]
  RUN -- Sukses --> AUD["Audit Log"]
  RUN -- Gagal --> RT["Retry + Exponential Backoff"]
  RT -- Max Retry --> DLQ["Dead Letter Queue (DLQ)"]
  DLQ --> OPS["Alert Ops & Replay Manual"]`,
  },
  'f4-data-ml-pipeline': {
    id: 'f4-data-ml-pipeline',
    title: 'Enterprise Data Platform & ML Pipeline',
    category: 'Data Platform',
    relatedDeliverable: 'F4-D18',
    description:
      'Memisahkan beban transaksional OLTP dari analitik berat (OLAP) serta menyediakan Semantic Layer agar definisi metrik konsisten.',
    code: `flowchart LR
  OLTP[("OLTP PostgreSQL\\n(RLS Per Tenant)")] --> CDC["CDC / Batch ETL\\n(Tenant-Tagged)"]
  EXT["Eksternal\\n(Kalender, Weather, Payment)"] --> CDC
  CDC --> RAW["Raw / Bronze Layer"]
  RAW --> DQ{"Data Quality Gate\\n(Null, Schema, Freshness)"}
  DQ -- Fail --> ALR["Alert Data Steward"]
  DQ -- Pass --> SLV["Curated / Silver Layer"]
  SLV --> GLD["Data Mart / Gold Layer\\n+ Semantic Metric Store"]
  GLD --> BI["Executive BI & AI Assistant"]
  GLD --> MLP["ML Training & Drift Monitor"]`,
  },
  'f4-gantt-24w': {
    id: 'f4-gantt-24w',
    title: 'Roadmap Implementasi Bertahap Fase 4 (~24+ Minggu [ASUMSI])',
    category: 'Roadmap',
    relatedDeliverable: 'F4-D33',
    description:
      'Estimasi bersifat indikatif berbasis asumsi tim inti & kesiapan fondasi Fase 3; wajib dikalibrasi ulang pada Kick-off Sprint 0.',
    code: `gantt
  title Roadmap Fase 4 Advanced Platform [ASUMSI]
  dateFormat YYYY-MM-DD
  axisFormat %b W%W
  section WS1 Foundation & SaaS
    Tenant Isolation & RLS Hardening :ws1a, 2027-01-04, 4w
    Config, Plans, Billing & Metering :ws1b, after ws1a, 5w
    Super Admin Console & Onboarding :ws1c, after ws1b, 3w
  section WS2 Data & AI Platform
    Data Warehouse & Semantic Layer :ws2a, 2027-01-18, 5w
    Demand Forecasting & HITL :ws2b, after ws2a, 5w
    AI BI Assistant (Read-Only) :ws2c, after ws2b, 4w
  section WS3 Predictive Ops
    Predictive Inv & Production :ws3a, 2027-03-01, 4w
    Workforce & Maintenance Plan :ws3b, after ws3a, 4w
  section WS4 Franchise Suite
    12-Step Onboarding & Portal :ws4a, 2027-02-01, 5w
    Royalty Billing & QC Audit :ws4b, after ws4a, 4w
  section WS5 Automation & Sec
    Event Bus, DLQ & Rule Engine :ws5a, 2027-02-15, 5w
    MFA/SSO, PenTest & DR Drill :ws5b, 2027-04-26, 4w
  section WS6 Pilot & Commercial
    UAT, Beta Tenant & GTM Prep :ws6a, 2027-05-17, 5w`,
  },
};
