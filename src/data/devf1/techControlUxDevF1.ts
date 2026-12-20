import type {
  DevF1ApiEndpoint,
  DevF1Entity,
  DevF1RoleMatrixRow,
  DevF1Rule,
  DevF1Screen,
  DevF1StackItem,
  DevF1Workflow,
} from '../../types/devf1';

export const DEV_F1_NAV_TREE = `FnB COFFEE BOS
│
├── Dashboard
│
├── Business Management
│   ├── Company
│   ├── Organization
│   └── Outlet
│
├── Sales & POS
│   ├── POS
│   ├── Orders
│   ├── Transactions
│   └── Sales Reports
│
├── Product & Menu
│   ├── Categories
│   ├── Products
│   ├── Variants
│   ├── Modifiers
│   └── Menu
│
├── Recipe & Costing
│   ├── Recipe Master
│   ├── Recipe Version
│   ├── Ingredient
│   └── Product Costing
│
├── Inventory
│   ├── Stock
│   ├── Stock Movement
│   ├── Stock Count
│   └── Waste
│
├── Procurement (Fase 3)
├── Production (Fase 4)
├── Human Resources (Fase 3–4)
├── Finance (Export F2 / Full F4)
├── CRM & Loyalty (Fase 4)
├── Marketing (Fase 4)
├── Business Intelligence
├── Audit & Control
│
└── System Administration
    ├── Users
    ├── Roles
    ├── Permissions
    ├── Workflow
    ├── Notifications
    ├── Audit Logs
    └── Settings`;

export const DEV_F1_DB_PRINCIPLES: string[] = [
  'Normalized relational database (menghindari satu tabel raksasa campur domain).',
  'Referential integrity ketat melalui foreign keys.',
  'Unique constraints (mis. SKU, kode outlet, client_tx_id anti-duplikat).',
  'Foreign keys konsisten lintas tabel induk-anak.',
  'Transaction integrity (ACID) untuk penjualan, stok & pembayaran.',
  'Index optimization pada kolom outlet_id, tanggal, status, & SKU.',
  'Audit timestamps (created_at, updated_at, created_by, updated_by).',
  'Soft delete untuk master data agar riwayat transaksi tetap utuh.',
  'Data ownership jelas per modul/domain.',
  'Data versioning pada resep & harga jual.',
  'Outlet-level data scope di seluruh tabel operasional.',
  'Future multi-tenant readiness (siap menambah tenant_id).',
];

export const DEV_F1_ENTITIES: DevF1Entity[] = [
  // Organization
  { domain: 'Organization', entity: 'Company', pk: 'company_id', fks: '—', keyFields: 'name, legal_code, currency (IDR), status', constraints: 'unique(legal_code)', owner: 'Owner / Admin' },
  { domain: 'Organization', entity: 'BusinessUnit', pk: 'bu_id', fks: 'company_id', keyFields: 'name, unit_type, status', constraints: 'unique(company_id, name)', owner: 'Owner / Admin' },
  { domain: 'Organization', entity: 'Department', pk: 'department_id', fks: 'company_id', keyFields: 'code, name, parent_id', constraints: 'unique(company_id, code)', owner: 'HR / Admin' },
  { domain: 'Organization', entity: 'Outlet', pk: 'outlet_id', fks: 'company_id, bu_id', keyFields: 'code, name, address, tax_config, status', constraints: 'unique(code)', owner: 'Admin / Ops' },
  { domain: 'Organization', entity: 'Warehouse', pk: 'warehouse_id', fks: 'company_id, outlet_id?', keyFields: 'code, name, wh_type, status', constraints: 'unique(code)', owner: 'Warehouse' },
  // Identity
  { domain: 'Identity', entity: 'User', pk: 'user_id', fks: 'employee_id?', keyFields: 'email/username, password_hash, mfa_enabled, status', constraints: 'unique(email), no plaintext', owner: 'System Admin' },
  { domain: 'Identity', entity: 'Employee', pk: 'employee_id', fks: 'company_id, department_id', keyFields: 'nik_internal, full_name, outlet_home_id, status', constraints: 'unique(nik_internal) — sumber tunggal', owner: 'HR' },
  { domain: 'Identity', entity: 'Role', pk: 'role_id', fks: '—', keyFields: 'code, name, scope_level', constraints: 'unique(code)', owner: 'System Admin' },
  { domain: 'Identity', entity: 'Permission', pk: 'permission_id', fks: '—', keyFields: 'module, action, resource', constraints: 'unique(module, action, resource)', owner: 'System Admin' },
  { domain: 'Identity', entity: 'UserRole', pk: 'user_role_id', fks: 'user_id, role_id, outlet_id?', keyFields: 'scope_type, granted_by, expires_at', constraints: 'unique(user_id, role_id, outlet_id)', owner: 'System Admin' },
  { domain: 'Identity', entity: 'RolePermission', pk: 'role_perm_id', fks: 'role_id, permission_id', keyFields: 'allowed, condition_json', constraints: 'unique(role_id, permission_id)', owner: 'System Admin' },
  // Product
  { domain: 'Product', entity: 'ProductCategory', pk: 'category_id', fks: 'parent_id?', keyFields: 'code, name, sort_order, active', constraints: 'unique(code)', owner: 'Product Mgr' },
  { domain: 'Product', entity: 'Product', pk: 'product_id', fks: 'category_id', keyFields: 'sku, name, base_price, tax_flag, active', constraints: 'unique(sku) — sumber tunggal', owner: 'Product Mgr' },
  { domain: 'Product', entity: 'ProductVariant', pk: 'variant_id', fks: 'product_id', keyFields: 'sku_variant, name, price_delta, active', constraints: 'unique(sku_variant)', owner: 'Product Mgr' },
  { domain: 'Product', entity: 'Modifier', pk: 'modifier_id', fks: 'group_id', keyFields: 'name, price_delta, ingredient_id?', constraints: 'active flag', owner: 'Product Mgr' },
  { domain: 'Product', entity: 'Menu', pk: 'menu_id', fks: 'outlet_id?', keyFields: 'name, channel, effective_from/to', constraints: 'status active/draft', owner: 'Product Mgr' },
  { domain: 'Product', entity: 'MenuItem', pk: 'menu_item_id', fks: 'menu_id, product_id', keyFields: 'display_price, available, sort_order', constraints: 'unique(menu_id, product_id)', owner: 'Product Mgr' },
  // Recipe
  { domain: 'Recipe', entity: 'Ingredient', pk: 'ingredient_id', fks: 'uom_id', keyFields: 'code, name, avg_cost, min_stock, active', constraints: 'unique(code)', owner: 'Warehouse / R&D' },
  { domain: 'Recipe', entity: 'UnitOfMeasure', pk: 'uom_id', fks: 'base_uom_id?', keyFields: 'code, name, conversion_factor', constraints: 'unique(code)', owner: 'Admin (P06)' },
  { domain: 'Recipe', entity: 'Recipe', pk: 'recipe_id', fks: 'product_id, variant_id?', keyFields: 'code, status, active_version_id', constraints: 'unique(code)', owner: 'R&D / Outlet Mgr' },
  { domain: 'Recipe', entity: 'RecipeVersion', pk: 'recipe_version_id', fks: 'recipe_id', keyFields: 'version_no, yield_qty, total_cost, effective_at', constraints: 'immutable setelah aktif', owner: 'R&D / Outlet Mgr' },
  { domain: 'Recipe', entity: 'RecipeIngredient', pk: 'recipe_ing_id', fks: 'recipe_version_id, ingredient_id, uom_id', keyFields: 'qty, waste_factor_pct', constraints: 'qty > 0', owner: 'R&D / Outlet Mgr' },
  // Sales
  { domain: 'Sales', entity: 'CashierShift', pk: 'shift_id', fks: 'outlet_id, user_id', keyFields: 'opened_at, opening_cash, closed_at, expected_cash, actual_cash, variance', constraints: '1 shift aktif per kasir/mesin', owner: 'Cashier / Supv' },
  { domain: 'Sales', entity: 'Order', pk: 'order_id', fks: 'outlet_id, shift_id', keyFields: 'order_no, client_tx_id, channel, status, subtotal, discount, tax, total', constraints: 'unique(client_tx_id) anti-duplikat', owner: 'POS (M03/M04)' },
  { domain: 'Sales', entity: 'OrderItem', pk: 'order_item_id', fks: 'order_id, product_id, variant_id?', keyFields: 'qty, unit_price, modifiers_json, recipe_version_id, line_cost', constraints: 'qty > 0', owner: 'POS (M04)' },
  { domain: 'Sales', entity: 'Transaction', pk: 'transaction_id', fks: 'order_id', keyFields: 'tx_type (sale/refund/void), amount, ref_tx_id?, occurred_at', constraints: 'immutable append-only', owner: 'POS (M03)' },
  { domain: 'Sales', entity: 'Payment', pk: 'payment_id', fks: 'order_id, method_id', keyFields: 'amount, reference_no, status, paid_at', constraints: 'sum >= total saat paid', owner: 'POS (M03)' },
  { domain: 'Sales', entity: 'PaymentMethod', pk: 'method_id', fks: '—', keyFields: 'code, name, type (cash/qris/card/transfer), active', constraints: 'unique(code)', owner: 'Finance' },
  { domain: 'Sales', entity: 'DailyClosing', pk: 'closing_id', fks: 'outlet_id, approved_by', keyFields: 'business_date, total_sales, total_refund, cash_variance, status', constraints: 'unique(outlet_id, business_date)', owner: 'Outlet Mgr' },
  // Inventory
  { domain: 'Inventory', entity: 'StockItem', pk: 'stock_item_id', fks: 'ingredient_id', keyFields: 'sku_stock, track_batch, reorder_point', constraints: 'unique(ingredient_id)', owner: 'Warehouse' },
  { domain: 'Inventory', entity: 'StockLedger', pk: 'ledger_id', fks: 'outlet_id, ingredient_id', keyFields: 'tx_type, qty_in, qty_out, unit_cost, ref_type, ref_id, occurred_at', constraints: 'append-only — sumber riwayat stok', owner: 'Inventory (M09)' },
  { domain: 'Inventory', entity: 'StockBalance', pk: 'balance_id', fks: 'outlet_id, ingredient_id', keyFields: 'on_hand_qty, avg_unit_cost, updated_at', constraints: 'unique(outlet_id, ingredient_id)', owner: 'Inventory (M09)' },
  { domain: 'Inventory', entity: 'StockMovement', pk: 'movement_id', fks: 'source_wh_id, dest_wh_id', keyFields: 'doc_no, status, approved_by, moved_at', constraints: 'unique(doc_no)', owner: 'Warehouse' },
  { domain: 'Inventory', entity: 'StockCount', pk: 'count_id', fks: 'outlet_id', keyFields: 'count_date, status, variance_value, approved_by', constraints: 'tidak mengubah ledger sebelum approval', owner: 'Warehouse / Mgr' },
  { domain: 'Inventory', entity: 'WasteRecord', pk: 'waste_id', fks: 'outlet_id, ingredient_id', keyFields: 'qty, reason_code, cost_est, recorded_by, approved_by', constraints: 'qty > 0 + alasan wajib', owner: 'Barista / Mgr' },
  // Finance
  { domain: 'Finance', entity: 'Account', pk: 'account_id', fks: 'parent_id?', keyFields: 'code, name, account_type, normal_balance', constraints: 'unique(code)', owner: 'Finance' },
  { domain: 'Finance', entity: 'Journal', pk: 'journal_id', fks: 'period_id, outlet_id?', keyFields: 'journal_no, source_module, ref_id, status, posted_at', constraints: 'balance debit = kredit', owner: 'Finance' },
  { domain: 'Finance', entity: 'JournalEntry', pk: 'entry_id', fks: 'journal_id, account_id', keyFields: 'debit, credit, memo', constraints: 'debit >= 0, credit >= 0', owner: 'Finance' },
  { domain: 'Finance', entity: 'FinancialPeriod', pk: 'period_id', fks: 'company_id', keyFields: 'year, month, status (open/closed/locked)', constraints: 'tidak dapat posting saat locked', owner: 'Finance' },
  // Audit
  { domain: 'Audit', entity: 'AuditLog', pk: 'audit_id', fks: 'user_id, outlet_id?', keyFields: 'action, entity_name, entity_id, before_json, after_json, reason, created_at', constraints: 'immutable append-only', owner: 'Platform (P05)' },
  { domain: 'Audit', entity: 'ActivityLog', pk: 'activity_id', fks: 'user_id', keyFields: 'event_type, path, ip_hash, user_agent, created_at', constraints: 'append-only', owner: 'Platform (P05)' },
];

export const DEV_F1_STACK: DevF1StackItem[] = [
  { layer: 'Frontend Web', recommendation: 'TypeScript + React (Responsive UI)', note: 'Modular component & ekosistem luas.', evaluation: 'Cocok untuk Back Office & Dashboard; mudah cari talenta lokal.', status: 'REKOMENDASI TEKNIS' },
  { layer: 'Backend API', recommendation: 'TypeScript + Node.js (NestJS / alternatif setara)', note: 'Modular architecture, DI & dukungan OpenAPI baik.', evaluation: 'Berbagi bahasa dengan frontend sehingga produktivitas tim lebih efisien.', status: 'REKOMENDASI TEKNIS' },
  { layer: 'Database Utama', recommendation: 'PostgreSQL', note: 'ACID kuat, JSONB, indeks matang, & siap RLS.', evaluation: 'Wajib validasi kapasitas tim & biaya managed hosting.', status: 'REKOMENDASI TEKNIS' },
  { layer: 'Cache & Session', recommendation: 'Redis', note: 'Cepat untuk cache katalog menu, sesi, & rate limit.', evaluation: 'Tambahkan saat trafik atau kebutuhan session terpusat menuntut.', status: 'REKOMENDASI TEKNIS' },
  { layer: 'Queue / Async', recommendation: 'Redis-based Queue (BullMQ) atau RabbitMQ', note: 'Memisahkan notifikasi, ekspor, & webhook dari API inti.', evaluation: 'Mulai dengan queue ringan untuk menekan overhead operasional.', status: 'REKOMENDASI TEKNIS' },
  { layer: 'API & Docs', recommendation: 'REST API + OpenAPI Specification', note: 'Standar jelas bagi Web, POS, Mobile & mitra.', evaluation: 'Kontrak divalidasi otomatis & berversi (/api/v1/*).', status: 'REKOMENDASI TEKNIS' },
  { layer: 'Auth & Security', recommendation: 'OIDC / OAuth 2.0 + MFA opsional role berisiko tinggi', note: 'Standar industri tanpa membuat kriptografi sendiri.', evaluation: 'Kombinasikan RBAC + scope outlet (+ ABAC kasus khusus).', status: 'REKOMENDASI TEKNIS' },
  { layer: 'POS Offline', recommendation: 'PWA + IndexedDB (atau SQLite lokal bila native/desktop)', note: 'Operasional tetap jalan saat koneksi internet terputus.', evaluation: 'Uji konsistensi sync & konflik sebelum rollout outlet.', status: 'KONFIRMASI' },
  { layer: 'Object Storage', recommendation: 'S3-compatible Object Storage', note: 'Menyimpan foto produk, bukti waste, & ekspor laporan.', evaluation: 'Akses file via signed URL terbatas waktu.', status: 'REKOMENDASI TEKNIS' },
];

export const DEV_F1_ROLE_MATRIX: DevF1RoleMatrixRow[] = [
  { role: 'Owner', dashboard: 'Full', pos: 'View', inventory: 'View', finance: 'Full', settings: 'Full', scope: 'Semua Company & Outlet' },
  { role: 'Director', dashboard: 'Full', pos: 'View', inventory: 'View', finance: 'Full', settings: 'Limited', scope: 'Company / Unit Bisnis' },
  { role: 'Area Manager', dashboard: 'Area', pos: 'View', inventory: 'View', finance: 'Limited', settings: 'No', scope: 'Outlet dalam Area' },
  { role: 'Outlet Manager', dashboard: 'Outlet', pos: 'View', inventory: 'Full', finance: 'Limited', settings: 'No', scope: 'Outlet Tertugaskan' },
  { role: 'Supervisor', dashboard: 'Limited', pos: 'Operational', inventory: 'Limited', finance: 'No', settings: 'No', scope: 'Shift / Outlet' },
  { role: 'Cashier', dashboard: 'Limited', pos: 'Full', inventory: 'No', finance: 'No', settings: 'No', scope: 'Shift & Outlet Sendiri' },
  { role: 'Barista', dashboard: 'Limited', pos: 'Operational', inventory: 'Limited', finance: 'No', settings: 'No', scope: 'Outlet Sendiri' },
  { role: 'Warehouse', dashboard: 'Limited', pos: 'No', inventory: 'Full', finance: 'No', settings: 'No', scope: 'Gudang / Outlet' },
  { role: 'Procurement', dashboard: 'Limited', pos: 'No', inventory: 'View', finance: 'Limited', settings: 'No', scope: 'Purchasing Scope' },
  { role: 'Finance', dashboard: 'Financial', pos: 'View', inventory: 'View', finance: 'Full', settings: 'No', scope: 'Semua Outlet (Read/Fin)' },
  { role: 'HR', dashboard: 'HR Only', pos: 'No', inventory: 'No', finance: 'No', settings: 'No', scope: 'Data Karyawan' },
  { role: 'System Admin', dashboard: 'System', pos: 'No', inventory: 'No', finance: 'No', settings: 'Full', scope: 'IAM & Konfigurasi (SoD)' },
];

export const DEV_F1_WORKFLOWS: DevF1Workflow[] = [
  { id: 'WF-01', name: 'Refund Approval', trigger: 'Permintaan refund transaksi selesai', initiator: 'Cashier', approver: 'Outlet Manager / Owner', levels: '1–2 level [ASUMSI]', condition: 'Nominal/alasan di atas ambang konfigurasi', rejection: 'Kembali ke kasir + alasan wajib; transaksi tetap utuh', escalation: 'Naik ke Area Mgr/Owner bila melewati SLA', sla: '[ASUMSI] ditetapkan manajemen', ruleRef: 'BR-POS-03' },
  { id: 'WF-02', name: 'Stock Adjustment Approval', trigger: 'Selisih stock count / penyesuaian manual', initiator: 'Warehouse Staff', approver: 'Outlet Manager / Finance', levels: '1–2 level [ASUMSI]', condition: 'Nilai selisih melampaui batas toleransi', rejection: 'Wajib hitung ulang & catatan klarifikasi', escalation: 'Eskalasi ke Auditor/Owner untuk selisih berulang', sla: '[ASUMSI] 1 hari kerja', ruleRef: 'BR-INV-02' },
  { id: 'WF-03', name: 'Product Price Change', trigger: 'Pengajuan perubahan harga jual menu', initiator: 'Product Manager', approver: 'Director / Owner', levels: '1 level', condition: 'Seluruh perubahan harga aktif', rejection: 'Harga lama tetap berlaku; status Draft', escalation: 'Notifikasi Finance untuk evaluasi margin', sla: '[ASUMSI] sebelum tanggal efektif', ruleRef: 'BR-PRC-01' },
  { id: 'WF-04', name: 'Daily Closing Verification', trigger: 'Kasir & manager menutup operasional hari itu', initiator: 'Outlet Manager', approver: 'Finance / Area Manager', levels: '1 level (jika variance)', condition: 'Cash variance != 0', rejection: 'Wajib lampirkan bukti hitung ulang & berita acara', escalation: 'Alert Owner jika variance melewati ambang', sla: 'H+1 pagi [ASUMSI]', ruleRef: 'BR-CLS-01' },
];

export const DEV_F1_RULES: DevF1Rule[] = [
  { id: 'BR-POS-01', domain: 'POS', title: 'Wajib Shift Terbuka', statement: 'Kasir tidak dapat memproses order sebelum Open Shift dicatat dengan saldo kas awal.', control: 'Hard check pada endpoint order.' },
  { id: 'BR-POS-02', domain: 'Void', title: 'Void Sebelum Pembayaran', statement: 'Pembatalan item/order hanya dapat dilakukan sebelum status Paid; wajib mengisi alasan & dicatat di Audit Log.', control: 'Role Supervisor/Manager untuk void pasca-kirim bar.' },
  { id: 'BR-POS-03', domain: 'Refund', title: 'Refund Tidak Menghapus Transaksi', statement: 'Refund dicatat sebagai transaksi reversal baru terhubung ke transaksi asli setelah approval.', control: 'Workflow WF-01 + batas nominal konfigurabel [ASUMSI].', tag: 'ASUMSI' },
  { id: 'BR-POS-04', domain: 'Discount', title: 'Batas Diskon Terkonfigurasi', statement: 'Diskon manual hanya diizinkan sesuai batas persentase/nominal role; promo otomatis mengikuti aturan aktif.', control: 'Validasi batas role di server.', tag: 'ASUMSI' },
  { id: 'BR-POS-05', domain: 'Offline', title: 'Anti-Duplikasi Transaksi', statement: 'Setiap transaksi POS membawa client_tx_id unik agar sync ulang tidak menggandakan penjualan atau pemotongan stok.', control: 'Unique constraint di DB.' },
  { id: 'BR-INV-01', domain: 'Inventory', title: 'Stock Ledger Append-Only', statement: 'Saldo stok tidak boleh diedit langsung; setiap perubahan wajib berupa baris baru di Stock Ledger.', control: 'Tidak ada endpoint direct edit saldo.' },
  { id: 'BR-INV-02', domain: 'Adjustment', title: 'Approval Penyesuaian Stok', statement: 'Adjustment stok di atas ambang toleransi wajib disetujui Manager/Finance.', control: 'Workflow WF-02 [ASUMSI].', tag: 'ASUMSI' },
  { id: 'BR-INV-03', domain: 'Transfer', title: 'Transfer Antar Outlet Dua Tahap', statement: 'Stok keluar gudang asal berstatus In-Transit hingga dikonfirmasi diterima tujuan.', control: 'Cegah stok hilang tanpa penanggung jawab.' },
  { id: 'BR-PUR-01', domain: 'Procurement', title: 'Approval PO & 3-Way Match', statement: 'PO mengikuti batas otorisasi berjenjang; pembayaran dicocokkan terhadap PO dan GR.', control: 'Konfigurasi batas nominal [ASUMSI].', tag: 'ASUMSI' },
  { id: 'BR-PRD-01', domain: 'Product', title: 'Aktivasi Produk Wajib Lengkap', statement: 'Produk hanya dapat diaktifkan ke menu bila kategori, SKU unik, harga valid, dan pajak lengkap.', control: 'Hard validation pada form aktivasi.' },
  { id: 'BR-RCP-01', domain: 'Recipe', title: 'Versi Resep Terkunci', statement: 'Revisi resep membuat RecipeVersion baru; transaksi lama tetap mengacu versi saat terjual.', control: 'Audit historis HPP tetap akurat.' },
  { id: 'BR-PRC-01', domain: 'Pricing', title: 'Riwayat Harga Berversi', statement: 'Perubahan harga membutuhkan approval & tidak mengubah nilai transaksi historis.', control: 'Workflow WF-03.' },
  { id: 'BR-CLS-01', domain: 'Closing', title: 'Tutup Kas & Variance Wajib Alasan', statement: 'Daily Closing mengunci tanggal operasional outlet; selisih kas wajib diberi penjelasan.', control: 'Workflow WF-04.' },
];

export const DEV_F1_APIS: DevF1ApiEndpoint[] = [
  { method: 'POST', endpoint: '/api/v1/auth', purpose: 'Login, refresh token, logout & MFA', auth: 'Public / Refresh', validation: 'Rate limit & lockout brute-force', idempotency: 'N/A' },
  { method: 'GET', endpoint: '/api/v1/users', purpose: 'Daftar & manajemen pengguna', auth: 'Admin RBAC', validation: 'Email unik, no plaintext password', idempotency: 'Safe GET' },
  { method: 'GET', endpoint: '/api/v1/roles', purpose: 'Manajemen role, permission & scope', auth: 'Admin RBAC', validation: 'Cegah hapus role sistem aktif', idempotency: 'Safe GET' },
  { method: 'GET', endpoint: '/api/v1/companies', purpose: 'Data perusahaan & unit bisnis', auth: 'Owner / Admin', validation: 'Kode legal unik', idempotency: 'Safe GET' },
  { method: 'GET', endpoint: '/api/v1/outlets', purpose: 'Daftar & konfigurasi outlet', auth: 'RBAC + Scope', validation: 'Kode outlet unik', idempotency: 'Safe GET' },
  { method: 'POST', endpoint: '/api/v1/products', purpose: 'Buat/ubah produk & status menu', auth: 'Product / Admin', validation: 'SKU unik, kategori wajib, harga >= 0', idempotency: 'Idempotency-Key' },
  { method: 'GET', endpoint: '/api/v1/categories', purpose: 'Kategori produk berhirarki', auth: 'Authenticated', validation: 'Kode kategori unik', idempotency: 'Safe GET' },
  { method: 'POST', endpoint: '/api/v1/recipes', purpose: 'Kelola resep & RecipeVersion', auth: 'R&D / Manager', validation: 'qty > 0, UOM valid', idempotency: 'Versioning lock' },
  { method: 'POST', endpoint: '/api/v1/orders', purpose: 'Buat pesanan POS (online/sync offline)', auth: 'Cashier + Scope', validation: 'Shift aktif, item valid', idempotency: 'client_tx_id unik' },
  { method: 'GET', endpoint: '/api/v1/transactions', purpose: 'Riwayat penjualan, void & refund', auth: 'RBAC + Scope', validation: 'Filter tanggal & pagination', idempotency: 'Safe GET' },
  { method: 'POST', endpoint: '/api/v1/payments', purpose: 'Catat pembayaran & rekonsiliasi', auth: 'Cashier + Scope', validation: 'Nominal valid & metode aktif', idempotency: 'Idempotency-Key' },
  { method: 'GET', endpoint: '/api/v1/inventory', purpose: 'Saldo stok & alert minimum', auth: 'Inventory / Mgr', validation: 'Scope outlet wajib', idempotency: 'Safe GET' },
  { method: 'POST', endpoint: '/api/v1/stock-ledger', purpose: 'Catat mutasi stok / waste / adjustment', auth: 'Inventory / Mgr', validation: 'Append-only, approval jika adjustment', idempotency: 'ref_type + ref_id' },
  { method: 'GET', endpoint: '/api/v1/reports', purpose: 'Laporan penjualan & ekspor finance', auth: 'Manager / Fin / Owner', validation: 'Batas rentang tanggal', idempotency: 'Safe GET' },
  { method: 'GET', endpoint: '/api/v1/dashboard', purpose: 'KPI ringkas Owner & Outlet Dashboard', auth: 'Owner / Mgr', validation: 'Agregasi ber-scope', idempotency: 'Safe GET' },
];

export const DEV_F1_SECURITY_ITEMS: { area: string; requirement: string }[] = [
  { area: '1. Authentication', requirement: 'Token berbasis OIDC/JWT pendek + refresh rotasi aman.' },
  { area: '2. Authorization', requirement: 'RBAC dengan outlet scope; validasi di server pada setiap endpoint.' },
  { area: '3. Password Security', requirement: 'Hash kuat (Argon2/bcrypt), dilarang keras plaintext.' },
  { area: '4. Session Management', requirement: 'Timeout idle, cabut sesi saat logout/reset akses.' },
  { area: '5. Access Control', requirement: 'Least privilege & larangan akun bersama (shared account).' },
  { area: '6. Data Encryption', requirement: 'TLS in-transit & enkripsi at-rest untuk DB serta backup.' },
  { area: '7. API Security', requirement: 'Validasi skema, CORS ketat, proteksi injeksi SQL/XSS/CSRF.' },
  { area: '8. Audit Logging', requirement: 'Log immutable transaksi finansial, refund, void & perubahan master.' },
  { area: '9. Backup', requirement: 'Backup otomatis terjadwal terenkripsi.' },
  { area: '10. Recovery', requirement: 'Prosedur restore teruji berkala untuk membuktikan keterpulihan.' },
  { area: '11. Rate Limiting', requirement: 'Pembatasan request pada login, API publik & ekspor berat.' },
  { area: '12. Input Validation', requirement: 'Sanitasi tipe, rentang angka, dan format pada client & server.' },
  { area: '13. Data Isolation', requirement: 'Filter outlet_id/company_id otomatis mencegah akses lintas cabang.' },
  { area: '14. Security Monitoring', requirement: 'Alert anomali gagal login, lonjakan refund, & perubahan role.' },
];

export const DEV_F1_SCREENS: DevF1Screen[] = [
  { id: 'SCR-01', title: 'Login & Pilih Outlet', app: 'Web Back Office', purpose: 'Autentikasi aman & penentuan konteks outlet aktif.', roles: 'Semua User', components: 'Form email/password, MFA opsional, selector outlet', actions: 'Login, Reset Password', validation: 'Email/password wajib, rate limit', emptyState: 'User tanpa outlet menampilkan arahan hubungi Admin.', loadingState: 'Button spinner non-klik ganda.', errorState: 'Pesan umum aman tanpa membocorkan status akun.', wireframe: '[ Logo FnB Coffee BOS ] -> [ Email ] [ Password ] [ Masuk ]' },
  { id: 'SCR-02', title: 'Main / Owner Dashboard', app: 'Owner Dashboard', purpose: 'Ringkasan penjualan, GP, transaksi, ATV, performa outlet & alert.', roles: 'Owner, Director', components: 'KPI cards, grafik tren, ranking outlet, alert panel', actions: 'Filter periode/outlet, ekspor ringkasan', validation: 'Rentang tanggal valid', emptyState: 'Belum ada transaksi pada periode terpilih.', loadingState: 'Skeleton kartu & grafik.', errorState: 'Banner muat ulang tanpa angka palsu.', wireframe: '[Filter Periode/Outlet] | [Sales][GP][Tx][ATV] | [Trend Chart] [Outlet Table] [Alerts]' },
  { id: 'SCR-03', title: 'Outlet Management', app: 'Web Back Office', purpose: 'Daftar, tambah, & konfigurasi outlet.', roles: 'Owner, Admin', components: 'Tabel outlet, modal form, status toggle', actions: 'Tambah, Edit, Nonaktifkan', validation: 'Kode unik, zona waktu/pajak', emptyState: 'Tambah outlet pertama untuk mulai.', loadingState: 'Skeleton baris tabel.', errorState: 'Tampilkan konflik kode unik.', wireframe: '[+ Outlet] [Search] | Kode | Nama | Status | Aksi' },
  { id: 'SCR-04', title: 'Product Management', app: 'Web Back Office', purpose: 'Katalog produk, kategori, SKU, harga & status aktif.', roles: 'Owner, Product Mgr', components: 'Filter kategori, tabel produk, tombol tambah', actions: 'Buat, Edit, Filter, Import', validation: 'SKU unik, harga >= 0', emptyState: 'Belum ada produk di kategori ini.', loadingState: 'Skeleton tabel.', errorState: 'Retry + pesan validasi jelas.', wireframe: '[+ Produk] [Kategori] [Cari] | SKU | Nama | Harga | Resep | Status' },
  { id: 'SCR-05', title: 'Product Detail', app: 'Web Back Office', purpose: 'Detail produk, varian, modifier, resep & margin.', roles: 'Product Mgr, Finance', components: 'Tab Info, Varian/Modifier, Resep, Riwayat Harga', actions: 'Ubah data, Ajukan perubahan harga', validation: 'Harga & SKU valid', emptyState: 'Belum ada varian/resep tertaut.', loadingState: 'Skeleton form & tab.', errorState: 'Rollback tampilan bila simpan gagal.', wireframe: '[Header Produk + Status] | [Tab: Info | Varian | Resep | Harga]' },
  { id: 'SCR-06', title: 'Recipe Management', app: 'Web Back Office', purpose: 'Kelola gramasi bahan, versi resep, yield & kalkulasi HPP.', roles: 'R&D, Outlet Mgr', components: 'Daftar resep, editor komposisi, ringkasan HPP', actions: 'Buat versi baru, Aktifkan resep', validation: 'qty > 0, UOM valid', emptyState: 'Belum ada bahan dalam resep ini.', loadingState: 'Spinner hitung ulang HPP.', errorState: 'Tolak aktivasi jika bahan kosong.', wireframe: '[Menu] [Versi] | Bahan | Qty | UOM | Biaya | [HPP Total & Margin]' },
  { id: 'SCR-07', title: 'Inventory & Waste', app: 'Web Back Office', purpose: 'Saldo stok, pergerakan ledger, stock count & catat waste.', roles: 'Warehouse, Outlet Mgr', components: 'Tab Saldo, Ledger, Opname, Waste', actions: 'Catat waste, Ajukan adjustment', validation: 'Alasan wajib untuk waste/adjust', emptyState: 'Belum ada pergerakan pada periode ini.', loadingState: 'Skeleton tabel.', errorState: 'Cegah submit ganda idempotency.', wireframe: '[Tab: Saldo | Ledger | Count | Waste] | [Search] [Alert Min]' },
  { id: 'SCR-08', title: 'POS Screen (Tablet-First)', app: 'POS Application', purpose: 'Antarmuka kasir cepat & tahan kondisi offline.', roles: 'Cashier, Barista, Supv', components: 'Grid menu, keranjang, modifier modal, badge sync', actions: 'Tambah item, Bayar, Hold, Cetak struk', validation: 'Shift harus terbuka', emptyState: 'Keranjang kosong — pilih menu di kiri.', loadingState: 'Transisi instan dari cache lokal.', errorState: 'Mode offline: antre ke IndexedDB + indikator sinkronisasi.', wireframe: '[Kategori] [Grid Menu Cepat] || [Order Aktif] [Total] [Bayar]' },
  { id: 'SCR-09', title: 'Order Detail', app: 'POS Application', purpose: 'Rincian pesanan, status bayar, modifier & ajukan void/refund.', roles: 'Cashier, Supv, Mgr', components: 'Header order, line items, timeline status', actions: 'Cetak ulang, Ajukan Refund/Void', validation: 'Alasan wajib refund/void', emptyState: 'Pilih order dari daftar.', loadingState: 'Skeleton detail.', errorState: 'Tolak refund ganda.', wireframe: '[Order #] [Status] | Item & Modifier | Pembayaran | [Ajukan Refund]' },
  { id: 'SCR-10', title: 'Transaction History', app: 'Web Back Office', purpose: 'Pencarian transaksi penjualan, void, & refund.', roles: 'Supv, Mgr, Finance', components: 'Filter tanggal/metode/status, tabel riwayat', actions: 'Cari, Lihat detail, Ekspor CSV', validation: 'Batas rentang tanggal', emptyState: 'Tidak ada transaksi cocok dengan filter.', loadingState: 'Skeleton tabel.', errorState: 'Pesan error query jelas.', wireframe: '[Tanggal][Outlet][Metode] | No | Waktu | Total | Metode | Status' },
  { id: 'SCR-11', title: 'Daily Closing', app: 'Web Back Office', purpose: 'Tutup kas harian, hitung fisik uang & rekonsiliasi payment.', roles: 'Outlet Mgr, Finance', components: 'Rekap sistem, input uang fisik, kalkulasi selisih', actions: 'Simpan draft, Ajukan closing', validation: 'Alasan wajib jika variance != 0', emptyState: 'Shift masih terbuka — selesaikan shift dahulu.', loadingState: 'Hitung ulang agregasi.', errorState: 'Blokir closing ganda tanggal sama.', wireframe: '[Tanggal] | Sistem vs Fisik | Selisih | Catatan | [Tutup Hari]' },
  { id: 'SCR-12', title: 'Sales Report', app: 'Web Back Office', purpose: 'Analisis omzet harian, per produk, kategori, & kanal.', roles: 'Owner, Mgr, Finance', components: 'Filter lengkap, grafik batang, tabel + ekspor', actions: 'Filter, Ekspor Excel/CSV', validation: 'Maksimal rentang wajar', emptyState: 'Belum ada penjualan pada filter dipilih.', loadingState: 'Skeleton chart & tabel.', errorState: 'Retry jika timeout.', wireframe: '[Filter] | [Grafik Penjualan] | [Tabel Rekap Produk/Kanal]' },
  { id: 'SCR-13', title: 'User Management', app: 'System Admin', purpose: 'Kelola akun staf, reset akses & scope outlet.', roles: 'System Admin', components: 'Tabel user, form assign role/outlet', actions: 'Undang user, Nonaktifkan, Reset', validation: 'Email unik, cegah akun bersama', emptyState: 'Belum ada pengguna tambahan.', loadingState: 'Skeleton tabel.', errorState: 'Pesan gagal kirim undangan.', wireframe: '[+ User] | Nama | Email | Role | Outlet Scope | Status' },
  { id: 'SCR-14', title: 'Role & Permission', app: 'System Admin', purpose: 'Matriks izin RBAC & aturan Segregation of Duties.', roles: 'System Admin, Owner', components: 'Daftar role, grid centang izin per modul', actions: 'Duplikasi role, Simpan izin', validation: 'Peringatan SoD konflik', emptyState: 'Pilih role untuk mengatur izin.', loadingState: 'Spinner simpan.', errorState: 'Larang hapus role sedang dipakai.', wireframe: '[Daftar Role] || [Modul | View | Create | Edit | Approve]' },
  { id: 'SCR-15', title: 'System Settings', app: 'System Admin', purpose: 'Konfigurasi mata uang (IDR), pajak, format struk, & workflow threshold.', roles: 'Owner, System Admin', components: 'Tab Umum, Pajak, Struk, Batas Approval', actions: 'Simpan konfigurasi (ber-audit)', validation: 'Nilai numerik >= 0', emptyState: 'Gunakan konfigurasi standar awal.', loadingState: 'Spinner simpan.', errorState: 'Rollback nilai bila gagal.', wireframe: '[Tab: Umum | Pajak | Struk | Approval] | Form | [Simpan]' },
];
