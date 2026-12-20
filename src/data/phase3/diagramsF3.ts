import type { DiagramSpec } from '../../types/bos';

export const PHASE3_DIAGRAMS: DiagramSpec[] = [
  {
    id: 'f3-enterprise-arch',
    title: 'F3-01. Arsitektur 3 Lapis Enterprise Management System',
    category: 'Enterprise Architecture',
    relatedDeliverable: 'F3-D01',
    description:
      'Menghubungkan Management Framework, Business Process Framework, dan Digital Application Framework di atas fondasi Fase 1 (MVP) dan Fase 2 (Operational Control).',
    code: `flowchart TB
  subgraph L1["Lapisan 1 — Management Framework"]
    M1["Struktur Organisasi & Hierarki"]
    M2["RACI & Authority Matrix"]
    M3["Corporate Governance & Meeting Cadence"]
  end

  subgraph L2["Lapisan 2 — Business Process Framework"]
    P1["End-to-End Enterprise Processes"]
    P2["SOP, Checklist & Business Rules"]
    P3["Approval Workflow & Internal Control"]
  end

  subgraph L3["Lapisan 3 — Digital Application Framework"]
    A1["Finance & Accounting (M22/M23)"]
    A2["HRIS & Payroll (M14-M16)"]
    A3["CRM & Loyalty (M18/M19)"]
    A4["Marketing (M20/M21)"]
    A5["Enterprise BI & Multi-Outlet (M02/M24/M26)"]
    A6["Production & Roastery (M11-M13)"]
  end

  subgraph F12["Fondasi Fase 1 & 2 (SSOT)"]
    BASE["POS · Product/Recipe · Procurement · Single Stock Ledger · Workforce · Audit Logs"]
  end

  L1 --> L2
  L2 --> L3
  L3 --> F12
  A1 --> A5
  A2 --> A1
  A3 --> A4
  A4 --> A1
  A6 --> A1`,
  },
  {
    id: 'f3-record-to-report',
    title: 'F3-02. Record-to-Report & Integrasi Akuntansi Otomatis',
    category: 'Financial Management',
    relatedDeliverable: 'F3-D07',
    description:
      'Alur pembentukan jurnal otomatis dari POS, procurement, inventori, waste, produksi, payroll, dan loyalty menuju konsolidasi laporan keuangan lintas outlet.',
    code: `flowchart LR
  SRC["POS, GRN, Inv, Waste, Prod, Payroll, Loyalty"] --> MAP["Journal Mapping Engine"]
  MAP --> JE["Draft Journal Entry (Ref Sumber)"]
  JE --> APP{"Approval Jurnal / Kontrol SoD"}
  APP -->|"Disetujui"| GL[("General Ledger (Multi Cost Center)")]
  GL --> REC["Rekonsiliasi Bank, AP/AR & Payment"]
  REC --> CLS["Month-End Closing & Period Lock"]
  CLS --> RPT["P&L Outlet, Consolidated P&L, Balance Sheet, Cash Flow"]
  RPT --> REV["Monthly Financial Review"]`,
  },
  {
    id: 'f3-hire-to-retire',
    title: 'F3-03. Hire-to-Retire & Alur Payroll Terintegrasi Akuntansi',
    category: 'HR & Payroll',
    relatedDeliverable: 'F3-D08',
    description:
      'Mengintegrasikan Employee Master, absensi, shift, lembur, dan kompensasi (dengan validasi pajak/BPJS Indonesia) hingga jurnal beban gaji per outlet.',
    code: `flowchart LR
  EMP["Employee Master & Contract"] --> ATT["Absensi, Shift & Lembur (Fase 2)"]
  ATT --> COMP["Struktur Gaji, Tunjangan, Insentif & Potongan"]
  COMP --> CALC["Payroll Calculation (VALIDASI PPh 21 & BPJS)"]
  CALC --> CHK{"Verifikasi HR & Finance"}
  CHK -->|"Disetujui"| PAY["Payslip & Disbursement"]
  PAY --> JRN["Payroll Journal ke General Ledger"]
  JRN --> COST["Analisis Labor Cost % per Outlet"]`,
  },
  {
    id: 'f3-customer-loyalty',
    title: 'F3-04. Customer-to-Loyalty & Kontrol Liabilitas Poin',
    category: 'CRM & Loyalty',
    relatedDeliverable: 'F3-D10',
    description:
      'Alur pencatatan pelanggan dengan persetujuan privasi (consent UU PDP), pengumpulan & penukaran poin, hingga pencatatan loyalty liability pada akuntansi.',
    code: `flowchart LR
  REG["Registrasi Member & Consent (UU PDP)"] --> POS["Transaksi POS / Channel"]
  POS --> SEG["Segmentasi & RFM / CLV Analytics"]
  POS --> EARN["Point Earning & Ledger"]
  EARN --> LIAB[("Loyalty Liability Reserve")]
  EARN --> RED{"Redemption / Voucher / Reward"}
  RED -->|"Fraud Check OK"| USED["Potong Poin & Update Margin"]
  USED --> FIN["Jurnal Penyesuaian Revenue & Liability"]
  RED -->|"Anomali"| BLK["Blokir & Review Audit"]`,
  },
  {
    id: 'f3-plan-to-produce',
    title: 'F3-05. Plan-to-Produce: Central Kitchen & Roastery Management',
    category: 'Production & Roastery',
    relatedDeliverable: 'F3-D15',
    description:
      'Siklus perencanaan produksi dan roasting green bean menjadi roasted bean/produk jadi lengkap pelacakan batch, susut (loss), quality control, dan costing.',
    code: `flowchart LR
  PLN["Production Planning (Permintaan Outlet)"] --> PO["Production Order & BOM"]
  PO --> MAT["Alokasi Bahan / Green Bean (FEFO)"]
  MAT --> EXE["Eksekusi Produksi / Roasting Batch"]
  EXE --> LOSS["Catat Roasting Loss / Production Waste"]
  EXE --> QC{"Quality Control & Cupping/Uji Mutu"}
  QC -->|"Lulus"| FG["Finished Goods / Roasted Bean (Batch Baru + Shelf Life)"]
  QC -->|"Gagal"| WST["Quarantine / Waste Record"]
  FG --> CST["Production Costing & Update Stock Ledger"]
  CST --> GL["Jurnal Persediaan & HPP"]`,
  },
  {
    id: 'f3-multi-outlet',
    title: 'F3-06. Konsolidasi Multi-Outlet & Enterprise BI',
    category: 'BI & Multi-Outlet',
    relatedDeliverable: 'F3-D14',
    description:
      'Struktur konsolidasi data operasional dan finansial dari setiap outlet/unit bisnis menuju perbandingan performa (benchmarking) dan dashboard eksekutif.',
    code: `flowchart TB
  O1["Outlet A (Cost Center 101)"] --> CON["Enterprise Data Consolidation Layer"]
  O2["Outlet B (Cost Center 102)"] --> CON
  O3["Outlet N (Cost Center 1xx)"] --> CON
  CK["Central Kitchen / Roastery (CC 201)"] --> CON
  HQ["Head Office / Shared Service (CC 900)"] --> CON
  CON --> ELIM["Eliminasi Inter-Company / Transfer Internal"]
  ELIM --> KPI["Enterprise KPI Engine & Alert"]
  KPI --> D1["Owner Dashboard"]
  KPI --> D2["Finance Dashboard"]
  KPI --> D3["HR & Marketing Dashboard"]
  KPI --> D4["Outlet Benchmarking"]`,
  },
  {
    id: 'f3-gantt-28w',
    title: 'F3-07. Roadmap Implementasi Fase 3 — 28 Minggu [ASUMSI]',
    category: 'Implementation Roadmap',
    relatedDeliverable: 'F3-D26',
    description:
      'Jadwal ilustratif 28 minggu [ASUMSI] mengacu pada 7 workstream Fase 3 (A–G). Durasi aktual wajib divalidasi berdasarkan kesiapan tim & hasil Fase 2.',
    code: `gantt
  title Roadmap Fase 3 Enterprise Management (28 Minggu - ASUMSI)
  dateFormat  YYYY-MM-DD
  axisFormat  %b
  section WS-A Finance
  COA, GL, AP/AR, Closing & P&L    :wa, 2027-06-01, 10w
  section WS-B Payroll
  Kompensasi, Payroll & Jurnal     :wb, 2027-06-29, 8w
  section WS-C CRM & Loyalty
  CRM, Consent, Point & Liability  :wc, 2027-07-13, 9w
  section WS-D Marketing
  Campaign, Promo, Budget & ROI    :wd, 2027-08-24, 7w
  section WS-E Enterprise BI
  Data Model, KPI & 5 Dashboards   :we, 2027-08-10, 10w
  section WS-F Multi-Outlet
  Konsolidasi & Benchmarking       :wf, 2027-09-21, 7w
  section WS-G Prod & Roastery
  Central Kitchen, Roast & Costing :wg, 2027-07-27, 11w
  section Exit & Go-Live
  UAT, Parallel Run & Handover F4  :gx, 2027-11-09, 4w`,
  },
];
