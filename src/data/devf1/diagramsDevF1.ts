import type { DiagramSpec } from '../../types/bos';

export const DEV_F1_DIAGRAMS: Record<string, DiagramSpec> = {
  'df1-order-to-cash': {
    id: 'df1-order-to-cash',
    title: 'Proses Utama: Order to Cash (One Business Event, One Reliable Record)',
    category: 'Business Process',
    relatedDeliverable: 'DF1-08',
    description:
      'Setiap penjualan satu produk Latte menghasilkan catatan saling terhubung dari POS hingga dashboard manajemen tanpa duplikasi sumber kebenaran.',
    code: `flowchart TD
    A["Customer Order"] --> B["POS Transaction"]
    B --> C["Payment & Reconciliation"]
    C --> D["Sales Record (Immutable)"]
    D --> E["Inventory Deduction (Recipe BOM)"]
    E --> F["Cost Calculation (COGS)"]
    F --> G["Financial Reporting"]
    G --> H["Management Dashboard"]
    B --> I["Audit Trail (P05)"]`,
  },
  'df1-system-arch': {
    id: 'df1-system-arch',
    title: 'Arsitektur Sistem Modular (Rekomendasi Teknis Awal)',
    category: 'Software Architecture',
    relatedDeliverable: 'DF1-16',
    description:
      'Rekomendasi teknis awal: Web Back Office, POS (PWA Offline), dan Owner Dashboard terhubung ke REST API modular, PostgreSQL, Redis, Queue, dan Audit Log.',
    code: `flowchart TD
    A["Web Back Office"] --> D["Backend API (REST / OpenAPI)"]
    B["POS Application (PWA Offline)"] --> D
    C["Owner Dashboard"] --> D

    D --> E["Business Modules (M01–M26)"]
    E --> F[("PostgreSQL (Source of Truth)")]
    E --> G[("Redis (Cache / Session)")]
    E --> H["Queue System (Async Jobs)"]

    H --> I["Integration Services (P04)"]
    I --> J["Payment Gateway / Eksternal"]

    D --> K["Audit Log (P05)"]
    D --> L["Reporting & BI Layer"]`,
  },
  'df1-erd-core': {
    id: 'df1-erd-core',
    title: 'ERD Inti MVP — Organisasi, Produk, Resep, Penjualan & Stok',
    category: 'Database Architecture',
    relatedDeliverable: 'DF1-11',
    description:
      'Menjaga normalisasi domain: Product Master tunggal, Employee Master tunggal, dan Stock Ledger append-only sebagai sumber riwayat pergerakan stok.',
    code: `erDiagram
    COMPANY ||--o{ OUTLET : owns
    OUTLET ||--o{ CASHIER_SHIFT : operates
    USER ||--o{ USER_ROLE : assigned
    ROLE ||--o{ USER_ROLE : granted
    ROLE ||--o{ ROLE_PERMISSION : contains
    PERMISSION ||--o{ ROLE_PERMISSION : mapped

    PRODUCT_CATEGORY ||--o{ PRODUCT : classifies
    PRODUCT ||--o{ PRODUCT_VARIANT : has
    PRODUCT ||--o{ RECIPE : linked
    RECIPE ||--o{ RECIPE_VERSION : versioned
    RECIPE_VERSION ||--o{ RECIPE_INGREDIENT : uses
    INGREDIENT ||--o{ RECIPE_INGREDIENT : required

    CASHIER_SHIFT ||--o{ ORDER : records
    ORDER ||--|{ ORDER_ITEM : includes
    ORDER ||--o{ PAYMENT : settled_by
    OUTLET ||--o{ DAILY_CLOSING : closes

    INGREDIENT ||--o{ STOCK_LEDGER : tracks
    OUTLET ||--o{ STOCK_LEDGER : scopes
    STOCK_LEDGER ||--o{ STOCK_BALANCE : summarizes
    OUTLET ||--o{ WASTE_RECORD : logs`,
  },
  'df1-workflow-approval': {
    id: 'df1-workflow-approval',
    title: 'Arsitektur Workflow Persetujuan (Refund, Stock Adjustment, Price Change)',
    category: 'Workflow & Control',
    relatedDeliverable: 'DF1-14',
    description:
      'Seluruh perubahan sensitif melewati initiator → approval berbatas otoritas [ASUMSI] → mutasi resmi → jejak audit P05.',
    code: `flowchart LR
    subgraph W1["Refund Approval"]
      R1["Cashier: Refund Request"] --> R2["Outlet Manager Approval"]
      R2 --> R3["Transaction Reversal"]
      R3 --> R4["Audit Log (P05)"]
    end
    subgraph W2["Stock Adjustment"]
      S1["Warehouse: Adjustment Req"] --> S2["Manager Approval"]
      S2 --> S3["Stock Ledger Update"]
      S3 --> S4["Audit Log (P05)"]
    end
    subgraph W3["Price Change"]
      P1["Product Mgr: Price Req"] --> P2["Authorized Approval"]
      P2 --> P3["New Price Version"]
      P3 --> P4["Audit Log (P05)"]
    end`,
  },
  'df1-offline-pos': {
    id: 'df1-offline-pos',
    title: 'Alur Ketahanan Offline POS & Sinkronisasi Transaksi',
    category: 'POS Resilience',
    relatedDeliverable: 'DF1-07',
    description:
      'Memastikan kasir tetap beroperasi saat internet putus dengan penyimpanan lokal, pencegahan duplikasi (client_tx_id), dan rekonsiliasi.',
    code: `flowchart LR
    C["Kasir Input Order"] --> N{"Internet Aktif?"}
    N -- Ya --> API["Kirim ke Backend API\\n(Idempotency Key)"]
    N -- Tidak --> IDB["Simpan Lokal\\n(IndexedDB Queue)"]
    IDB --> SYNC["Background Sync\\nsaat Online Kembali"]
    SYNC --> API
    API --> DED{"Cek Duplikat\\n(client_tx_id)"}
    DED -- Baru --> SAVE["Simpan Transaksi &\\nPotong Stok Ledger"]
    DED -- Duplikat --> SKIP["Abaikan + Tandai Synced"]
    SAVE --> REC["Rekonsiliasi & Audit"]`,
  },
};
