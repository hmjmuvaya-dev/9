import type { DiagramSpec } from '../types/bos';

export const BLUEPRINT_DIAGRAMS: DiagramSpec[] = [
  {
    id: 'conceptual-system',
    title: '01. Diagram Konseptual Sistem FnB Coffee BOS',
    category: 'System Vision',
    relatedDeliverable: 'F1-D01',
    description:
      'Menjelaskan integrasi tiga kerangka utama FnB Coffee BOS: Management Framework (tata kelola & keputusan), Business Process Framework (eksekusi operasional & kontrol), dan Digital System Framework (aplikasi & data tunggal) yang saling mengunci.',
    code: `flowchart TB
  subgraph MF["1. Management Framework (Bagaimana Perusahaan Dikelola)"]
    M1["Strategi & Target Bisnis"]
    M2["Struktur Organisasi & RACI"]
    M3["Governance, Kebijakan & Batas Wewenang"]
    M4["KPI & Evaluasi Kinerja (PDCA)"]
  end

  subgraph BF["2. Business Process Framework (Bagaimana Pekerjaan Dijalankan)"]
    B1["Pengembangan Menu & Resep (M05-M07)"]
    B2["Procurement, Stok & Produksi (M08-M11)"]
    B3["Operasional Outlet & POS (M02-M04)"]
    B4["Keuangan, SDM & Kontrol Internal (M14-M25)"]
  end

  subgraph DF["3. Digital System Framework (Dukungan & Kendali Digital)"]
    D1["Web Back-Office & Owner Dashboard"]
    D2["Aplikasi POS (Offline-First)"]
    D3["Mobile Ops & Employee App"]
    D4["Single Source of Truth Data Layer"]
  end

  MF -->|"Menetapkan standar, wewenang & target"| BF
  BF -->|"Menjadi kebutuhan proses (Process Before Software)"| DF
  DF -->|"Menghasilkan data akurat, audit trail & kontrol otomatis"| MF`,
  },
  {
    id: 'business-model',
    title: '02. Diagram Business Model Architecture',
    category: 'Business Model',
    relatedDeliverable: 'F1-D02',
    description:
      'Memetakan hubungan antara produk/menu, kanal penjualan, segmen pelanggan, outlet, struktur biaya (COGS, Labor, Opex, Komisi), serta arus pendapatan menuju profitabilitas bersih.',
    code: `flowchart LR
  SUP["Supplier & Roastery"] -->|"Bahan Baku & Kemasan"| OPS["Outlet / Central Kitchen"]
  OPS -->|"Resep & Produksi"| PRD["Produk: Kopi, Non-Kopi, Makanan, Beans"]
  PRD --> CH1["Dine-In & Takeaway"]
  PRD --> CH2["Online Delivery (Agregat)"]
  PRD --> CH3["B2B / Retail / Event"]
  CH1 --> CUST["Segmen Pelanggan"]
  CH2 --> CUST
  CH3 --> CUST
  CUST -->|"Transaksi (Tunai, QRIS, Kartu, E-Wallet)"| REV["Gross Sales"]
  REV -->|"Kurangi Diskon, Void, Refund, Pajak"| NET["Net Sales"]
  NET --> COGS["COGS / F&B Cost"]
  NET --> LAB["Labor Cost"]
  NET --> OPEX["Sewa, Utilitas, MDR, Komisi, Opex"]
  COGS --> PROF["Outlet Contribution & Net Profit"]
  LAB --> PROF
  OPEX --> PROF`,
  },
  {
    id: 'business-lifecycle',
    title: '03. Diagram End-to-End Business Lifecycle (13 Tahap)',
    category: 'Business Lifecycle',
    relatedDeliverable: 'F1-D03',
    description:
      'Siklus hidup perusahaan menyeluruh mulai dari perencanaan bisnis hingga ekspansi cabang, terhubung kembali ke perencanaan melalui umpan balik perbaikan berkelanjutan (PDCA / Kaizen).',
    code: `flowchart LR
  L1["1. Business Planning"] --> L2["2. Business Setup"]
  L2 --> L3["3. Product Dev"]
  L3 --> L4["4. Procurement"]
  L4 --> L5["5. Inventory"]
  L5 --> L6["6. Production"]
  L6 --> L7["7. Outlet Operation"]
  L7 --> L8["8. Sales & Order"]
  L8 --> L9["9. Customer Service"]
  L9 --> L10["10. Financial Recording"]
  L10 --> L11["11. Performance Eval"]
  L11 --> L12["12. Improvement (Kaizen)"]
  L12 --> L13["13. Expansion"]
  L12 -.->|"Umpan balik siklus berikutnya"| L1`,
  },
  {
    id: 'org-chart-multi',
    title: '04. Organization Chart (Model Skalabel Multi-Outlet)',
    category: 'Organization',
    relatedDeliverable: 'F1-D05',
    description:
      'Struktur organisasi referensi untuk skala bertumbuh (Multi-Outlet Coffee Shop). Untuk skala Single Outlet, fungsi Area Manager, QA, dan HR dapat dirangkap secara efisien oleh Owner/Outlet Manager tanpa mengorbankan kontrol pemisahan tugas kritis.',
    code: `flowchart TB
  OWN["Owner / Shareholder"] --> DIR["Board / Director"]
  DIR --> GM["General Manager"]

  GM --> OPS["Operations Manager"]
  GM --> FIN["Finance & Accounting"]
  GM --> SCM["Procurement & Warehouse"]
  GM --> HR["Human Resources"]
  GM --> MKT["Marketing"]
  GM --> QA["Quality Assurance & Food Safety"]
  GM --> IT["IT / System Administrator"]

  OPS --> AM["Area Manager"]
  AM --> OM["Outlet Manager"]
  OM --> SPV["Shift Supervisor"]
  SPV --> CASH["Cashier"]
  SPV --> BAR["Barista / Kitchen"]`,
  },
  {
    id: 'org-chart-single',
    title: '04b. Organization Chart (Model Ramping Single Outlet)',
    category: 'Organization',
    relatedDeliverable: 'F1-D05',
    description:
      'Konfigurasi ramping untuk Coffee Shop / Kiosk skala awal (1–2 outlet) agar tidak terjadi struktur organisasi yang boros biaya (over-structured).',
    code: `flowchart TB
  OWN["Owner (Merangkap Direktur & Strategi)"] --> OM["Outlet Manager / Head Store"]
  OWN --> FIN["Finance Admin (Paruh Waktu / Eksternal)"]
  OM --> SPV["Shift Leader / Senior Barista"]
  SPV --> CASH["Cashier / Barista"]
  SPV --> KIT["Kitchen / Helper"]
  OM -.->|"Pembelian Rutin (Disetujui Owner)"| SUP["Supplier"]`,
  },
  {
    id: 'dept-interaction',
    title: '05. Diagram Interaksi Antar-Departemen',
    category: 'Organization',
    relatedDeliverable: 'F1-D07',
    description:
      'Memetakan aliran informasi, persetujuan, barang, dan pertanggungjawaban lintas fungsi agar tidak terjadi silo organisasi maupun tumpang tindih tanggung jawab.',
    code: `flowchart LR
  MKT["Marketing"] -->|"Promo & Target Traffic"| OPS["Operations / Outlet"]
  QA["QA & R&D"] -->|"Resep Baku & SOP"| OPS
  QA -->|"Spesifikasi Bahan"| PRC["Procurement"]
  OPS -->|"Permintaan Stok (PR)"| PRC
  PRC -->|"PO & Jadwal Kirim"| WH["Inventory / Warehouse"]
  WH -->|"Transfer Stok & Receiving"| OPS
  OPS -->|"Daily Sales & Closing"| FIN["Finance & Accounting"]
  PRC -->|"Invoice & GRN (3-Way Match)"| FIN
  WH -->|"Laporan Opname & Waste"| FIN
  OPS -->|"Jadwal Shift & Absensi"| HR["Human Resources"]
  HR -->|"Payroll & Pelatihan"| OPS
  IT["IT / System Admin"] -.->|"Akses, Audit Trail & Uptime"| OPS
  IT -.->|"Integrasi Data"| FIN`,
  },
  {
    id: 'enterprise-process-map',
    title: '06. Enterprise Process Map (Level 0 & Level 1)',
    category: 'Business Process',
    relatedDeliverable: 'F1-D10',
    description:
      'Peta proses menyeluruh perusahaan yang membagi seluruh aktivitas ke dalam 4 lapisan: Management Processes, Core Business Processes, Support Processes, dan Control Processes.',
    code: `flowchart TB
  subgraph MP["Management Processes"]
    MP1["Business Planning"]
    MP2["Budgeting"]
    MP3["Performance Review"]
    MP4["Decision Making"]
  end

  subgraph CP["Core Business Processes (Value Chain)"]
    C1["R&D & Menu (M05-M06)"] --> C2["Procurement & Receiving (M08)"]
    C2 --> C3["Inventory & Production (M09-M11)"]
    C3 --> C4["Outlet Ops & POS (M02-M04)"]
    C4 --> C5["Order, Delivery & Service"]
  end

  subgraph SP["Support Processes"]
    SP1["Finance & Accounting"]
    SP2["HR, Shift & Payroll"]
    SP3["Training & Competency"]
    SP4["Maintenance & IT"]
  end

  subgraph CT["Control Processes"]
    CT1["Cash Control"]
    CT2["Inventory & Waste Control"]
    CT3["Quality & Food Safety"]
    CT4["Internal Audit & Risk"]
  end

  MP --> CP
  CP --> CT
  SP --> CP
  CT --> MP`,
  },
  {
    id: 'process-flowchart-otc',
    title: '07. Process Flowchart: Order-to-Cash & Daily Closing',
    category: 'Business Process',
    relatedDeliverable: 'F1-D10',
    description:
      'Alur kritis harian di outlet dari transaksi pelanggan (termasuk skenario offline dan approval void/diskon) hingga rekonsiliasi tutup kasir (Daily Closing).',
    code: `flowchart TD
  START["Pelanggan Memesan"] --> INPUT["Input Item & Modifier di POS"]
  INPUT --> DISC{"Perlu Diskon Manual / Void?"}
  DISC -->|"Ya, di atas batas"| AUTH["PIN Approval Supervisor / OM"]
  DISC -->|"Tidak"| PAY["Pilih Metode Bayar (Tunai/QRIS/Kartu)"]
  AUTH --> PAY
  PAY --> NET{"Koneksi Internet Aktif?"}
  NET -->|"Ya"| SYNC["Simpan Lokal & Sinkron Server"]
  NET -->|"Tidak"| LOCAL["Simpan Antrean Lokal (Offline POS)"]
  LOCAL -->|"Saat online"| SYNC
  SYNC --> BAR["Cetak Struk & Tiket Bar/Kitchen"]
  BAR --> STOCK["Potong Stok Otomatis Berdasarkan Resep"]
  STOCK --> CLOSE["Tutup Shift: Blind Cash Count"]
  CLOSE --> RECON{"Ada Selisih Kas / Variance?"}
  RECON -->|"Ya"| BA["Wajib Berita Acara & Eskalasi OM/Finance"]
  RECON -->|"Tidak"| FIN["Ekspor Jurnal Penjualan Harian ke Finance"]`,
  },
  {
    id: 'data-erd',
    title: '08. Data Relationship Diagram (Single Source of Truth)',
    category: 'Data Architecture',
    relatedDeliverable: 'F1-D19',
    description:
      'Model relasi data inti yang menegaskan tiga pilar Single Source of Truth (SSOT): Product Master, Employee Master, dan Stock Ledger untuk mencegah duplikasi antar-modul.',
    code: `erDiagram
  COMPANY ||--o{ OUTLET : owns
  OUTLET ||--o{ USER_ROLE : assigns
  EMPLOYEE ||--o| USER_ROLE : maps_to
  DEPARTMENT ||--o{ EMPLOYEE : groups

  PRODUCT ||--o{ MENU_ITEM : listed_as
  MENU_ITEM ||--o{ RECIPE_HEADER : has_recipe
  RECIPE_HEADER ||--o{ RECIPE_LINE : contains
  INGREDIENT ||--o{ RECIPE_LINE : used_in
  UOM ||--o{ INGREDIENT : measures

  OUTLET ||--o{ STOCK_LEDGER : tracks
  INGREDIENT ||--o{ STOCK_LEDGER : mutates
  SUPPLIER ||--o{ PURCHASE_ORDER : fulfills
  PURCHASE_ORDER ||--o{ STOCK_LEDGER : receives

  OUTLET ||--o{ SALES_ORDER : records
  SALES_ORDER ||--o{ ORDER_ITEM : includes
  MENU_ITEM ||--o{ ORDER_ITEM : sold_as
  PAYMENT_METHOD ||--o{ SALES_ORDER : settles
  CUSTOMER ||--o{ SALES_ORDER : places
  SALES_ORDER ||--o{ STOCK_LEDGER : deducts
  SALES_ORDER ||--o{ ACCOUNTING_ENTRY : posts_to
  COA ||--o{ ACCOUNTING_ENTRY : classifies`,
  },
  {
    id: 'application-ecosystem',
    title: '09. Diagram Application Ecosystem',
    category: 'Digital Architecture',
    relatedDeliverable: 'F1-D17',
    description:
      'Ekosistem aplikasi modular FnB Coffee BOS. Fase 2 (MVP) memprioritaskan POS (Offline-First), Web Back-Office inti, dan Owner Dashboard.',
    code: `flowchart TB
  subgraph EXT["Kanal & Eksternal"]
    E1["Delivery Aggregator (GoFood/GrabFood/Shopee)"]
    E2["Payment Gateway / QRIS"]
    E3["Software Akuntansi / Pajak"]
  end

  subgraph APP["Aplikasi Operasional & Manajemen"]
    A1["POS Application (MVP · Offline-First)"]
    A2["Web Back-Office (MVP · Master, Stok, Finance)"]
    A3["Owner / Executive Dashboard (MVP)"]
    A4["Mobile Ops App (Fase 3)"]
    A5["Employee App (Fase 3-4)"]
    A6["Customer / Loyalty App (Fase 4)"]
  end

  subgraph CORE["Platform & Integration Layer (P01-P06)"]
    C1["API Gateway & Integration Services"]
    C2["Auth, RBAC & Audit Trail (P01, P03)"]
    C3["Central BOS Database (SSOT)"]
  end

  EXT <--> C1
  A1 <--> C1
  A2 <--> C1
  A3 <--> C1
  A4 <--> C1
  A5 <--> C1
  A6 <--> C1
  C1 <--> C2
  C1 <--> C3`,
  },
  {
    id: 'system-context',
    title: '10. System Context Architecture Diagram',
    category: 'System Architecture',
    relatedDeliverable: 'F1-D20',
    description:
      'Menggambarkan batas sistem FnB Coffee BOS, interaksi aktor utama, alur offline-sync, serta integrasi pihak ketiga dengan prinsip keamanan dan jejak audit menyeluruh.',
    code: `flowchart LR
  CUST["Pelanggan"] -->|"Pesan & Bayar"| POS["Outlet POS"]
  STAFF["Cashier / Barista"] -->|"Operasi Transaksi & Waste"| POS
  OM["Outlet Manager"] -->|"Closing, Opname, PR"| BO["Web Back-Office"]
  FIN["Finance / Admin"] -->|"Rekonsiliasi & Ekspor"| BO
  OWN["Owner / Manajemen"] -->|"Monitoring KPI & Approval"| DASH["Executive Dashboard"]

  subgraph BOS["FnB Coffee BOS Core"]
    POS
    BO
    DASH
    DB[("Single Source of Truth DB + Audit Log")]
  end

  POS -->|"Sync Antrean Terenkripsi"| DB
  BO <--> DB
  DASH <--> DB

  BOS <-->|"QRIS / Settlement"| PG["Payment Provider"]
  BOS <-->|"Ekspor Jurnal CSV/API"| ACC["Sistem Akuntansi"]
  BOS <-->|"Notifikasi Approval"| MSG["WhatsApp / Email Gateway"]`,
  },
  {
    id: 'user-journey',
    title: '11. User Journey: Transaksi Outlet & Perspektif Barista',
    category: 'UI/UX',
    relatedDeliverable: 'F1-D22',
    description:
      'Merancang pengalaman layar kasir dan operasional di jam sibuk (peak hour) dengan target minimal ketukan layar dan tanpa hambatan birokrasi untuk tugas berisiko rendah.',
    code: `flowchart LR
  U1["1. Pelanggan Datang & Pilih Menu"] --> U2["2. Kasir Tap Menu + Modifier (≤3 detik)"]
  U2 --> U3["3. Konfirmasi Pesanan & Metode Bayar"]
  U3 --> U4["4. Cetak Struk / Tiket Order ke Bar"]
  U4 --> U5["5. Barista Racik Sesuai Resep Baku"]
  U5 --> U6["6. Penyerahan Pesanan & Verifikasi Nama"]
  U6 --> U7["7. Tutup Shift & Blind Cash Count"]`,
  },
];
