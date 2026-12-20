import type { DiagramSpec } from '../../types/bos';

export const PHASE2_DIAGRAMS: DiagramSpec[] = [
  {
    id: 'f2-control-architecture',
    title: 'F2-01. Arsitektur 9 Domain Operational Control System',
    category: 'Phase 2 Architecture',
    relatedDeliverable: 'F2-D01',
    description:
      'Menghubungkan fondasi MVP Fase 1 (POS, Menu, Closing, Dashboard) dengan 9 domain pengendalian operasional Fase 2 melalui satu Stock Ledger tunggal, Workflow & Approval Engine, dan Audit Trail immutable.',
    code: `flowchart TB
  subgraph F1["Fondasi Fase 1 (MVP — Sumber Kebenaran Tunggal)"]
    F1A["POS & Sales Transaction"]
    F1B["Outlet & Product Master"]
    F1C["Employee Master & Basic RBAC"]
    F1D["Daily Closing & Basic Finance"]
  end

  subgraph D14["Operasional Material & Produksi"]
    D1["D1. Procurement & Purchasing"]
    D2["D2. Warehouse Management"]
    D3["D3. Inventory, Batch & FEFO"]
    D4["D4. Recipe, Production & Waste"]
  end

  subgraph D57["Eksekusi Outlet & SDM"]
    D5["D5. Operational Checklist"]
    D6["D6. Basic HRIS"]
    D7["D7. Workforce & Shift"]
  end

  subgraph GOV["Lapisan Kendali & Pengawasan"]
    D8["D8. Workflow & Approval Engine"]
    SL[("Single Stock Ledger (SSOT)")]
    AL[("Immutable Audit Logs")]
    D9["D9. Operational Control, Alerts & Dashboards"]
  end

  D1 -->|"PO & GRN"| D2
  D2 -->|"Mutasi Lokasi"| D3
  D3 -->|"FEFO & Bahan"| D4
  F1A -->|"Sales Consumption"| SL
  D1 --> SL
  D2 --> SL
  D3 --> SL
  D4 --> SL
  D5 --> D9
  F1C --> D6
  D6 --> D7
  D1 --> D8
  D3 --> D8
  D4 --> D8
  D7 --> D8
  D8 --> AL
  SL --> D9
  AL --> D9
  D7 --> D9`,
  },
  {
    id: 'f2-procure-to-pay',
    title: 'F2-02. End-to-End Procurement, Receiving & Warehouse Flow',
    category: 'Business Process',
    relatedDeliverable: 'F2-D02',
    description:
      'Alur pengendalian pembelian dari deteksi stok minimum/PR hingga penerimaan fisik berbasis batch & FEFO, termasuk penanganan barang kurang/rusak dan pembaruan Stock Ledger.',
    code: `flowchart LR
  MIN["Stok Min / PR Outlet"] --> VAL{"Cek Anggaran & Kebutuhan"}
  VAL -->|"Disetujui"| PO["Terbitkan PO Resmi"]
  PO --> LIM{"Melewati Batas Approval?"}
  LIM -->|"Ya"| APP["Approval Engine (D8)"]
  LIM -->|"Tidak"| SEND["Kirim PO ke Supplier"]
  APP -->|"Setuju"| SEND
  APP -->|"Tolak"| REV["Revisi / Batal"]
  SEND --> RCV["Penerimaan Fisik (Cek Qty, Kualitas, Batch, Expiry)"]
  RCV --> DISC{"Ada Selisih / Rusak?"}
  DISC -->|"Ya"| EXC["Catat Discrepancy / Purchase Return + Approval"]
  DISC -->|"Tidak"| GRN["Terbitkan Goods Receipt (GRN)"]
  EXC --> GRN
  GRN --> PUT["Putaway ke Zone/Rack/Bin + Update Stock Ledger"]`,
  },
  {
    id: 'f2-production-waste',
    title: 'F2-03. Alur Production Order, Quality Check & Waste Control',
    category: 'Production & Waste',
    relatedDeliverable: 'F2-D09',
    description:
      'Menggambarkan alur resmi produksi sederhana (batch sirup, base, pastry) serta alur pencatatan dan persetujuan waste yang langsung memotong Stock Ledger.',
    code: `flowchart LR
  PRQ["Production Request"] --> PAP["Approval"]
  PAP --> PO["Production Order (Resep Berversi)"]
  PO --> ISS["Material Issue (FEFO Batch)"]
  ISS --> EXE["Eksekusi Produksi"]
  EXE --> QC{"Quality Check Lulus?"}
  QC -->|"Ya"| FGR["Finished Goods Receipt + Batch Baru"]
  QC -->|"Tidak"| WST["Waste Record (Kategori + Alasan + Bukti)"]
  WST --> WAPP{"Approval Waste?"}
  WAPP -->|"Disetujui"| SL[("Update Stock Ledger")]
  FGR --> SL`,
  },
  {
    id: 'f2-approval-workflow',
    title: 'F2-04. Workflow & Approval Engine Architecture',
    category: 'Workflow',
    relatedDeliverable: 'F2-D14',
    description:
      'Mesin persetujuan terpusat menerapkan pemisahan tugas (no self-approval), eskalasi SLA otomatis, delegasi saat cuti, serta pencatatan jejak audit lengkap.',
    code: `flowchart TD
  REQ["Pengaju Kirim Permintaan (PR/PO/Adj/Waste/Shift)"] --> SOD{"Cek No Self-Approval & Limit"}
  SOD -->|"Invalid"| BLK["Blokir Sistem + Log"]
  SOD -->|"Valid"| RTE["Tentukan Approver (Sequential / Parallel)"]
  RTE --> DEL{"Approver Sedang Delegasi?"}
  DEL -->|"Ya"| ALT["Alihkan ke Delegasi Sah"]
  DEL -->|"Tidak"| NOTIF["Kirim Notifikasi + Hitung SLA"]
  ALT --> NOTIF
  NOTIF --> DEC{"Keputusan Approver"}
  DEC -->|"Approve"| EXEC["Eksekusi Transaksi + Audit Log"]
  DEC -->|"Reject"| REJ["Wajib Alasan Penolakan + Info Pengaju"]
  DEC -->|"Revisi"| REV["Kembalikan ke Draft Pengaju"]
  DEC -->|"Lewat SLA"| ESC["Eskalasi Otomatis ke Atasan"]
  ESC --> NOTIF`,
  },
  {
    id: 'f2-erd-core',
    title: 'F2-05. Entity Relationship Diagram (Core Operational Control)',
    category: 'Database Architecture',
    relatedDeliverable: 'F2-D23',
    description:
      'Relasi inti lintas domain Fase 2. Seluruh transaksi pengadaan, transfer, produksi, penjualan POS, opname, dan waste bermuara ke satu tabel stock_ledger append-only.',
    code: `erDiagram
  SUPPLIERS ||--o{ SUPPLIER_PRODUCTS : supplies
  SUPPLIERS ||--o{ PURCHASE_ORDERS : receives
  PURCHASE_REQUISITIONS ||--o{ PURCHASE_REQUISITION_ITEMS : has
  PURCHASE_REQUISITIONS ||--o| PURCHASE_ORDERS : converts_to
  PURCHASE_ORDERS ||--o{ PURCHASE_ORDER_ITEMS : contains
  PURCHASE_ORDERS ||--o{ GOODS_RECEIPTS : fulfilled_by
  GOODS_RECEIPTS ||--o{ GOODS_RECEIPT_ITEMS : records

  WAREHOUSES ||--o{ WAREHOUSE_LOCATIONS : divides
  INVENTORY_ITEMS ||--o{ INVENTORY_BATCHES : tracked_as
  WAREHOUSE_LOCATIONS ||--o{ INVENTORY_BATCHES : stores
  GOODS_RECEIPT_ITEMS ||--o| INVENTORY_BATCHES : creates

  INVENTORY_ITEMS ||--o{ STOCK_LEDGER : mutates
  WAREHOUSES ||--o{ STOCK_LEDGER : scoped_to
  INVENTORY_BATCHES ||--o{ STOCK_LEDGER : references

  STOCK_TRANSFERS ||--o{ STOCK_TRANSFER_ITEMS : includes
  STOCK_COUNTS ||--o{ STOCK_COUNT_ITEMS : measures
  STOCK_COUNTS ||--o| STOCK_ADJUSTMENTS : triggers
  RECIPES ||--o{ RECIPE_VERSIONS : versions
  RECIPE_VERSIONS ||--o{ PRODUCTION_ORDERS : drives
  PRODUCTION_ORDERS ||--o{ PRODUCTION_OUTPUTS : yields
  WASTE_CATEGORIES ||--o{ WASTE_RECORDS : classifies

  EMPLOYEES ||--o{ EMPLOYEE_ASSIGNMENTS : assigned
  EMPLOYEES ||--o{ SHIFT_SCHEDULES : scheduled
  SHIFT_SCHEDULES ||--o| ATTENDANCE_RECORDS : logs
  WORKFLOW_DEFINITIONS ||--o{ APPROVAL_REQUESTS : governs
  APPROVAL_REQUESTS ||--o{ APPROVAL_ACTIONS : audited_by`,
  },
  {
    id: 'f2-gantt-22w',
    title: 'F2-06. Roadmap Implementasi Fase 2 — 22 Minggu [ASUMSI]',
    category: 'Implementation Roadmap',
    relatedDeliverable: 'F2-D29',
    description:
      'Jadwal implementasi indikatif 22 minggu [ASUMSI] mengikuti 6 workstream terintegrasi dengan ketergantungan urutan dari standardisasi proses menuju rollout seluruh outlet.',
    code: `gantt
  title Roadmap Implementasi Fase 2 (22 Minggu - ASUMSI)
  dateFormat  YYYY-MM-DD
  axisFormat  M%m
  section WS1 Proses & Master
  SOP, Supplier, Item, WH, Policy   :w1, 2027-01-04, 4w
  section WS2 Procurement & WH
  Supplier, PR, PO, GRN & Gudang    :w2, after w1, 6w
  section WS3 Inventory Control
  Batch, FEFO, Transfer, Opname     :w3, 2027-02-15, 6w
  section WS4 Production & Waste
  Resep v2, Produksi & Waste        :w4, 2027-03-15, 5w
  section WS5 HRIS & Workforce
  Employee, Shift, Absensi, Lembur  :w5, 2027-03-29, 5w
  section WS6 Workflow & QA/UAT
  Approval Engine & Dashboard       :w6, 2027-03-01, 7w
  UAT, Training & Pilot Rollout     :w7, 2027-05-03, 5w`,
  },
  {
    id: 'f2-variance-loop',
    title: 'F2-07. Siklus Operational Variance Management (10 Langkah)',
    category: 'Control & Performance',
    relatedDeliverable: 'F2-D01',
    description:
      'Setiap penyimpangan stok, waste, kas, maupun kepatuhan SOP wajib melalui siklus tertutup hingga verifikasi penutupan agar masalah yang sama tidak berulang.',
    code: `flowchart LR
  V1["1. Identifikasi"] --> V2["2. Klasifikasi"]
  V2 --> V3["3. Investigasi"]
  V3 --> V4["4. Akar Masalah"]
  V4 --> V5["5. Tetapkan PIC"]
  V5 --> V6["6. Corrective Action"]
  V6 --> V7["7. Approval"]
  V7 --> V8["8. Follow-up"]
  V8 --> V9["9. Closure"]
  V9 --> V10["10. Historical Tracking"]
  V10 -.->|"Pencegahan berulang"| V1`,
  },
];
