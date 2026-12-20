import type {
  Phase3AuthorityRow,
  Phase3GapItem,
  Phase3OperatingCadence,
  Phase3PartIndex,
  Phase3RaciRow,
  Phase3ReadinessItem,
} from '../../types/phase3';

export const PHASE3_PRINCIPLES = [
  'System-Driven Business',
  'Process-Driven Management',
  'Data-Driven Decision Making',
  'Standardized Operation',
  'Accountability and Delegation',
  'Control and Governance',
  'Continuous Improvement',
  'Controlled Decentralization',
];

export const PHASE3_READINESS_ITEMS: Phase3ReadinessItem[] = [
  { id: 'R3-01', capability: 'Business discovery & system design (D01–D20)', sourcePhase: 'Fase 1', evidenceRequired: 'Dokumen discovery ditandatangani & klasifikasi fakta/asumsi jelas', defaultVerified: true },
  { id: 'R3-02', capability: 'Fondasi organisasi, peran & tata kelola', sourcePhase: 'Fase 1', evidenceRequired: 'Struktur jabatan & matriks delegasi dasar berlaku', defaultVerified: true },
  { id: 'R3-03', capability: 'POS & order management (offline-first)', sourcePhase: 'Fase 1–2', evidenceRequired: 'Transaksi penjualan & closing harian stabil lintas outlet', defaultVerified: true },
  { id: 'R3-04', capability: 'Product & recipe master berversi (SSOT)', sourcePhase: 'Fase 1–2', evidenceRequired: 'Tidak ada duplikasi SKU; resep aktif berstatus Approved', defaultVerified: false },
  { id: 'R3-05', capability: 'Procurement (PR/PO/GRN) & verifikasi supplier', sourcePhase: 'Fase 2', evidenceRequired: 'PO compliance terukur & GRN terpisah dari pembuat PO', defaultVerified: false },
  { id: 'R3-06', capability: 'Inventory, batch FEFO & single stock_ledger', sourcePhase: 'Fase 2', evidenceRequired: 'Satu ledger append-only aktif; opname blind count berjalan', defaultVerified: false },
  { id: 'R3-07', capability: 'Operational checklist & corrective action', sourcePhase: 'Fase 2', evidenceRequired: '13 template checklist digital terpantau & item kritis tereskalasi', defaultVerified: false },
  { id: 'R3-08', capability: 'HRIS dasar, shift & attendance', sourcePhase: 'Fase 2', evidenceRequired: 'Data karyawan tunggal, roster & absensi terverifikasi siap payroll', defaultVerified: false },
  { id: 'R3-09', capability: 'Workflow & approval engine dasar', sourcePhase: 'Fase 2', evidenceRequired: 'No self-approval aktif & waktu keputusan SLA tercatat', defaultVerified: false },
];

export const PHASE3_GAP_REGISTER: Phase3GapItem[] = [
  {
    id: 'GAP-01', domain: 'Financial Accounting',
    description: 'Belum ada integrasi otomatis dari transaksi POS, GRN, waste, dan opname ke Chart of Accounts & General Ledger.',
    businessImpact: 'Laba rugi outlet & konsolidasi masih disusun manual di spreadsheet sehingga rawan salah dan terlambat.',
    riskLevel: 'Critical',
    recommendedAction: 'Bangun Journal Mapping Engine pada WS-A dengan referensi wajib ke dokumen sumber (anti-jurnal ganda).',
    owner: 'CFO / Finance Mgr', targetResolution: 'WS-A (Minggu 1–10 [ASUMSI])', defaultStatus: 'Open',
  },
  {
    id: 'GAP-02', domain: 'HR & Payroll',
    description: 'Data absensi & lembur Fase 2 belum terhubung dengan struktur kompensasi, potongan, serta perhitungan pajak/BPJS.',
    businessImpact: 'Risiko salah bayar gaji, keterlambatan penggajian, dan ketidakpatuhan regulasi ketenagakerjaan Indonesia.',
    riskLevel: 'High',
    recommendedAction: 'Rancang Payroll Engine (WS-B) dengan penanda [VALIDASI] PPh 21, BPJS & UU Ketenagakerjaan sebelum go-live.',
    owner: 'HR Manager', targetResolution: 'WS-B (Minggu 5–12 [ASUMSI])', defaultStatus: 'Open',
  },
  {
    id: 'GAP-03', domain: 'CRM & Privacy',
    description: 'Belum ada Customer Master terpadu dengan pengelolaan persetujuan (consent) dan hak penghapusan data pribadi.',
    businessImpact: 'Tidak mampu menganalisis retensi/CLV dan berisiko melanggar kepatuhan privasi UU PDP Indonesia.',
    riskLevel: 'High',
    recommendedAction: 'Implementasikan Customer Master, consent log & mekanisme anonymization pada WS-C [VALIDASI legal].',
    owner: 'Marketing / Legal', targetResolution: 'WS-C (Minggu 7–15 [ASUMSI])', defaultStatus: 'Open',
  },
  {
    id: 'GAP-04', domain: 'Loyalty Financial Control',
    description: 'Program poin/voucher berpotensi menggerus margin apabila loyalty liability belum dicatat di neraca.',
    businessImpact: 'Margin terlihat tinggi semu sementara kewajiban penukaran poin pelanggan terus menumpuk.',
    riskLevel: 'High',
    recommendedAction: 'Sertakan Loyalty Ledger & cadangan Loyalty Liability serta aturan fraud check penukaran poin.',
    owner: 'CFO / Marketing Mgr', targetResolution: 'WS-C (Minggu 10–15 [ASUMSI])', defaultStatus: 'Open',
  },
  {
    id: 'GAP-05', domain: 'Marketing Attribution',
    description: 'Kampanye dan diskon dijalankan tanpa anggaran terkendali, kode promo unik, maupun pengukuran ROI terhadap margin.',
    businessImpact: 'Belanja promosi tidak terukur efektivitasnya dan rawan penyalahgunaan diskon di kasir.',
    riskLevel: 'Medium',
    recommendedAction: 'Bangun Campaign Budget Control, approval diskon, dan laporan ROI berbasis gross margin setelah promo.',
    owner: 'Marketing Manager', targetResolution: 'WS-D (Minggu 13–19 [ASUMSI])', defaultStatus: 'Open',
  },
  {
    id: 'GAP-06', domain: 'Multi-Outlet Consolidation',
    description: 'Transfer internal antar gudang/central kitchen ke outlet belum memiliki mekanisme eliminasi konsolidasi.',
    businessImpact: 'Pendapatan dan biaya konsolidasi berisiko terhitung ganda saat central kitchen menagih outlet.',
    riskLevel: 'High',
    recommendedAction: 'Gunakan Cost Center terpisah & aturan eliminasi transaksi internal pada Enterprise Data Model (WS-F).',
    owner: 'Financial Controller', targetResolution: 'WS-F (Minggu 17–23 [ASUMSI])', defaultStatus: 'Open',
  },
  {
    id: 'GAP-07', domain: 'Production & Roastery',
    description: 'Fase 2 hanya mencakup produksi batch sederhana tanpa green bean tracking, roasting loss, dan costing overhead.',
    businessImpact: 'HPP produk roastery/central kitchen tidak akurat dan kualitas batch sulit ditelusuri kembali.',
    riskLevel: 'Medium',
    recommendedAction: 'Aktifkan WS-G secara modular hanya bila perusahaan memiliki central kitchen atau roastery aktif.',
    owner: 'Production Manager', targetResolution: 'WS-G (Minggu 9–19 [ASUMSI])', defaultStatus: 'Open',
  },
  {
    id: 'GAP-08', domain: 'Data Governance & BI',
    description: 'Baseline historis KPI finansial, retensi, dan produktivitas belum tersedia untuk menetapkan target resmi.',
    businessImpact: 'Risiko menetapkan target KPI tidak realistis yang mendistorsi evaluasi kinerja manajemen.',
    riskLevel: 'Medium',
    recommendedAction: 'Ukur baseline 60–90 hari pertama; tandai seluruh target awal sebagai [ASUMSI] hingga disahkan.',
    owner: 'BI Lead / COO', targetResolution: 'WS-E (Minggu 11–20 [ASUMSI])', defaultStatus: 'Open',
  },
];

export const PHASE3_GOVERNANCE_PILLARS = [
  {
    pillar: 'Corporate Governance',
    scope: 'Owner, Board of Directors, CEO, COO, CFO',
    rules: 'Pemisahan pemilik modal vs eksekusi manajemen; rapat evaluasi bulanan terdokumentasi; kebijakan konflik kepentingan.',
  },
  {
    pillar: 'Financial Governance',
    scope: 'Finance, Accounting, Tax, Treasury, Audit',
    rules: 'Segregation of Duties pembayaran; period lock pasca-closing; setiap jurnal wajib referensi dokumen sumber & bebas duplikasi.',
  },
  {
    pillar: 'HR & Payroll Governance',
    scope: 'HRIS, Payroll, Operasional Outlet',
    rules: 'Akses gaji terbatas ketat; verifikasi silang HR & Finance sebelum pencairan; kepatuhan pajak/BPJS/UU Kerja [VALIDASI].',
  },
  {
    pillar: 'Customer Data Governance',
    scope: 'CRM, Loyalty, Marketing, IT',
    rules: 'Consent eksplisit komunikasi & data pribadi; enkripsi & kontrol akses; prosedur hapus/anonimisasi sesuai UU PDP [VALIDASI].',
  },
  {
    pillar: 'Marketing Governance',
    scope: 'Marketing, Sales Channel, POS, Finance',
    rules: 'Anggaran kampanye & diskon wajib disetujui sesuai margin floor; pelacakan hasil wajib dibanding baseline.',
  },
  {
    pillar: 'Production & QA Governance',
    scope: 'Central Kitchen, Roastery, QA, Gudang',
    rules: 'Traceability penuh dari green bean/bahan baku ke batch jadi; release hanya pasca-QC & kepatuhan Halal/BPOM [VALIDASI].',
  },
];

export const PHASE3_RACI_MATRIX: Phase3RaciRow[] = [
  { domain: 'Finance', activity: 'Penyusunan & Approval COA / Kebijakan Akuntansi', ownerCeo: 'A', cfo: 'R', coo: 'C', hr: 'I', marketing: 'I', storeMgr: 'I', prodMgr: 'I' },
  { domain: 'Finance', activity: 'Month-End Closing & Laporan Konsolidasi', ownerCeo: 'I', cfo: 'A/R', coo: 'C', hr: 'C', marketing: 'C', storeMgr: 'I', prodMgr: 'I' },
  { domain: 'Finance', activity: 'Budget Tahunan & Variance Analysis Outlet', ownerCeo: 'A', cfo: 'R', coo: 'C', hr: 'C', marketing: 'C', storeMgr: 'C', prodMgr: 'C' },
  { domain: 'Payroll', activity: 'Struktur Gaji, Grade & Tunjangan', ownerCeo: 'A', cfo: 'C', coo: 'C', hr: 'R', marketing: 'I', storeMgr: 'I', prodMgr: 'I' },
  { domain: 'Payroll', activity: 'Perhitungan, Verifikasi & Pencairan Payroll', ownerCeo: 'I', cfo: 'A', coo: 'I', hr: 'R', marketing: 'I', storeMgr: 'C', prodMgr: 'C' },
  { domain: 'CRM & Loyalty', activity: 'Kebijakan Membership, Poin & Loyalty Liability', ownerCeo: 'A', cfo: 'C', coo: 'C', hr: 'I', marketing: 'R', storeMgr: 'I', prodMgr: 'I' },
  { domain: 'CRM & Loyalty', activity: 'Penanganan Keluhan Pelanggan Tingkat Outlet', ownerCeo: 'I', cfo: 'I', coo: 'A', hr: 'I', marketing: 'C', storeMgr: 'R', prodMgr: 'I' },
  { domain: 'Marketing', activity: 'Rencana Kampanye, Diskon & Anggaran', ownerCeo: 'I', cfo: 'C', coo: 'C', hr: 'I', marketing: 'A/R', storeMgr: 'I', prodMgr: 'I' },
  { domain: 'BI & Outlet', activity: 'Benchmarking & Evaluasi Outlet Bulanan', ownerCeo: 'A', cfo: 'C', coo: 'R', hr: 'C', marketing: 'C', storeMgr: 'I', prodMgr: 'I' },
  { domain: 'Production', activity: 'Production Plan Central Kitchen & Roastery', ownerCeo: 'I', cfo: 'I', coo: 'A', hr: 'I', marketing: 'I', storeMgr: 'C', prodMgr: 'R' },
  { domain: 'Production', activity: 'Quality Control, Cupping & Release Batch', ownerCeo: 'I', cfo: 'I', coo: 'C', hr: 'I', marketing: 'I', storeMgr: 'I', prodMgr: 'A/R' },
];

export const PHASE3_AUTHORITY_MATRIX: Phase3AuthorityRow[] = [
  { transaction: 'Perubahan COA & Reopen Closed Period', initiator: 'Accounting Mgr', reviewer: 'Financial Controller', approver: 'CFO & CEO/Owner', limitPolicy: 'Tidak ada batas nominal; wajib justifikasi audit', escalation: 'Internal Audit / Board' },
  { transaction: 'Manual Journal Entry', initiator: 'Accountant', reviewer: 'Accounting Mgr', approver: 'Financial Controller / CFO', limitPolicy: 'Nominal batas konfigurabel manajemen [ASUMSI]', escalation: 'CEO/Owner' },
  { transaction: 'Pembayaran AP / Vendor Transfer', initiator: 'AP Staff', reviewer: 'Finance Manager', approver: 'CFO / CEO (Dual Control)', limitPolicy: '3-way match PO-GRN-Invoice wajib; limit konfigurabel', escalation: 'Owner' },
  { transaction: 'Budget Reallocation Antar Cost Center', initiator: 'Head of Dept', reviewer: 'CFO', approver: 'CEO / Owner', limitPolicy: 'Di atas toleransi % anggaran tahunan [ASUMSI]', escalation: 'Board' },
  { transaction: 'Final Payroll Run & Disbursement', initiator: 'Payroll Staff', reviewer: 'HR Mgr & Finance Mgr', approver: 'CFO & CEO', limitPolicy: 'Wajib verifikasi variance vs bulan lalu', escalation: 'Owner' },
  { transaction: 'Promosi Diskon & Voucher Kampanye', initiator: 'Marketing Staff', reviewer: 'Marketing Mgr & Finance', approver: 'COO / CEO', limitPolicy: 'Wajib cek margin floor setelah diskon [ASUMSI]', escalation: 'CFO' },
  { transaction: 'Penyesuaian Poin Loyalty Manual', initiator: 'CS / CRM Staff', reviewer: 'CRM Lead', approver: 'Marketing Mgr / Finance', limitPolicy: 'Batas poin per tiket konfigurabel; log fraud aktif', escalation: 'Internal Audit' },
  { transaction: 'Produksi Khusus / Write-off Batch Roastery', initiator: 'Roaster / Kitchen', reviewer: 'QA Lead', approver: 'Production Mgr / COO', limitPolicy: 'Nilai loss di atas toleransi eskalasi Finance', escalation: 'CFO' },
];

export const PHASE3_OPERATING_CADENCE: Phase3OperatingCadence[] = [
  {
    cadence: 'Harian', chapterRef: 'Bab 66', title: 'Daily Enterprise Management',
    owner: 'COO / Store & Finance Lead', participants: 'COO, Area Mgr, Store Mgr, Treasury',
    agenda: ['Tinjau net sales harian vs target & posisi kas/rekening', 'Cek anomali refund, void, diskon & stok kritis', 'Pastikan seluruh keluhan pelanggan prioritas ditangani', 'Pantau antrean pending approval melewati SLA'],
    inputs: 'Dashboard Owner, Outlet & Cash Position harian',
    outputs: 'Daftar tindakan cepat hari berjalan & tiket eskalasi',
  },
  {
    cadence: 'Mingguan', chapterRef: 'Bab 67', title: 'Weekly Management System',
    owner: 'COO & Functional Heads', participants: 'COO, CFO, HR, Marketing, Production, Area Mgr',
    agenda: ['Evaluasi prime cost, waste, & stock variance mingguan', 'Review jadwal produksi/roasting & stok green bean', 'Pantau performa kampanye aktif & redemption rate loyalty', 'Audit kepatuhan absensi, lembur & jadwal shift'],
    inputs: 'Laporan mingguan tiap departemen & alert BI',
    outputs: 'Action plan mingguan dengan PIC & tenggat waktu',
  },
  {
    cadence: 'Bulanan', chapterRef: 'Bab 68', title: 'Monthly Financial Review',
    owner: 'CFO / Financial Controller', participants: 'Owner/CEO, CFO, COO, Head of Dept',
    agenda: ['Validasi closing bulanan, rekonsiliasi bank & AP/AR aging', 'Tinjau P&L per outlet, P&L konsolidasi, Neraca & Cash Flow', 'Analisis Budget vs Actual & loyalty liability', 'Evaluasi labor cost ratio & efektivitas belanja marketing (ROI)'],
    inputs: 'Paket laporan keuangan tertutup (period locked)',
    outputs: 'Keputusan koreksi biaya, harga, alokasi anggaran & insentif',
  },
  {
    cadence: 'Rapat Manajemen', chapterRef: 'Bab 69', title: 'Enterprise Management Meeting',
    owner: 'CEO / Business Owner', participants: 'Board, C-Level, Functional Heads',
    agenda: ['Review pencapaian Enterprise Scorecard lintas 6 perspektif', 'Benchmarking ranking outlet atas vs bawah', 'Putuskan prioritas investasi, ekspansi internal & perbaikan sistem', 'Tinjau risiko enterprise & kepatuhan regulasi [VALIDASI]'],
    inputs: 'Enterprise BI Scorecard & Risk Register',
    outputs: 'Notulen keputusan strategis & revisi OKR/KPI',
  },
  {
    cadence: 'Review & CA', chapterRef: 'Bab 70', title: 'Performance Review & Corrective Action',
    owner: 'COO & Internal Control', participants: 'PIC Departemen & Store Manager terkait',
    agenda: ['Bandingkan KPI aktual vs ambang warning/critical', 'Identifikasi akar masalah penyimpangan berulang', 'Tetapkan corrective action terukur & tenggat penutupan', 'Verifikasi efektivitas perbaikan pada siklus berikutnya'],
    inputs: 'Variance Analysis & log Corrective Action',
    outputs: 'Status penutupan isu & pembaruan SOP bila diperlukan',
  },
];

export const PHASE3_CHAPTER_INDEX: Phase3PartIndex[] = [
  { part: 'PART I', title: 'Enterprise Management Foundation', chapters: 'Bab 1–4', chapterRange: '4 Bab', focus: 'Visi, arsitektur 3 lapis, organisasi, RACI, authority matrix & governance.', linkedTab: 'f3-foundation' },
  { part: 'PART II', title: 'Financial Management System', chapters: 'Bab 5–14', chapterRange: '10 Bab', focus: 'COA, GL, AP/AR, kas/bank, budget, laporan keuangan, closing & profitabilitas outlet.', linkedTab: 'f3-finance' },
  { part: 'PART III', title: 'Human Capital & Payroll Management', chapters: 'Bab 15–22', chapterRange: '8 Bab', focus: 'HRIS enterprise, kompensasi, payroll, insentif, labor cost & validasi pajak/BPJS.', linkedTab: 'f3-domains' },
  { part: 'PART IV', title: 'Customer & Loyalty Management', chapters: 'Bab 23–32', chapterRange: '10 Bab', focus: 'CRM, consent UU PDP, segmentasi, keluhan, membership, poin & loyalty liability.', linkedTab: 'f3-domains' },
  { part: 'PART V', title: 'Marketing Management', chapters: 'Bab 33–40', chapterRange: '8 Bab', focus: 'Strategi, kalender, kampanye, promosi/diskon, anggaran & ROI marketing.', linkedTab: 'f3-domains' },
  { part: 'PART VI', title: 'Business Intelligence & Analytics', chapters: 'Bab 41–50', chapterRange: '10 Bab', focus: 'Enterprise data model, KPI framework, 5 dashboard berbasis peran & analytics.', linkedTab: 'f3-process-kpi' },
  { part: 'PART VII', title: 'Multi-Outlet Management', chapters: 'Bab 51–56', chapterRange: '6 Bab', focus: 'Company/business unit, konsolidasi keuangan, benchmarking & kontrol terpusat.', linkedTab: 'f3-domains' },
  { part: 'PART VIII', title: 'Production & Roastery Management', chapters: 'Bab 57–65', chapterRange: '9 Bab', focus: 'Planning, BOM, batch, yield, central kitchen, roastery, QC & costing.', linkedTab: 'f3-domains' },
  { part: 'PART IX', title: 'Enterprise Operating System', chapters: 'Bab 66–70', chapterRange: '5 Bab', focus: 'Ritme manajemen harian, mingguan, monthly review, rapat & corrective action.', linkedTab: 'f3-foundation' },
  { part: 'PART X', title: 'Digital Enterprise Application', chapters: 'Bab 71–82', chapterRange: '12 Bab', focus: 'Arsitektur aplikasi 7 platform, blueprint layar, integrasi, RBAC & workflow.', linkedTab: 'f3-app-db' },
  { part: 'PART XI', title: 'Software Requirements & Data Architecture', chapters: 'Bab 83–92', chapterRange: '10 Bab', focus: 'PRD, FRS, NFR, user stories, 40 tabel DB, data governance, API & QA.', linkedTab: 'f3-app-db' },
  { part: 'PART XII', title: 'KPI, Control & Performance', chapters: 'Bab 93–100', chapterRange: '8 Bab', focus: '36 KPI enterprise lintas 6 kategori & Enterprise Performance Scorecard.', linkedTab: 'f3-process-kpi' },
  { part: 'PART XIII', title: 'Implementation & Control', chapters: 'Bab 101–109', chapterRange: '9 Bab', focus: 'Strategi, prioritas, roadmap 28 minggu [ASUMSI], risiko, change mgmt & UAT.', linkedTab: 'f3-app-db' },
  { part: 'PART XIV', title: 'Master Deliverables', chapters: 'Bab 110–121', chapterRange: '12 Bab', focus: 'Registry 28 Master Deliverables, QC 20 poin, Exit Criteria & handover Fase 4.', linkedTab: 'f3-readiness' },
];

export const PHASE3_EXIT_CRITERIA = [
  { id: 1, category: 'Financial', text: 'Laporan keuangan per outlet (P&L) tersedia akurat dan dapat direkonsiliasi.', official: true },
  { id: 2, category: 'Financial', text: 'Konsolidasi keuangan perusahaan berjalan termasuk eliminasi transfer internal.', official: true },
  { id: 3, category: 'Financial', text: 'Setiap transaksi jurnal dapat ditelusuri kembali ke dokumen sumber (tanpa jurnal ganda).', official: true },
  { id: 4, category: 'Financial', text: 'Proses month-end closing & period lock berjalan sesuai jadwal.', official: false },
  { id: 5, category: 'Financial', text: 'Rekonsiliasi bank, payment gateway/QRIS, AP dan AR berjalan rutin.', official: false },
  { id: 6, category: 'HR & Payroll', text: 'Payroll dapat dihitung, diverifikasi & divalidasi (pajak/BPJS [VALIDASI]).', official: true },
  { id: 7, category: 'HR & Payroll', text: 'Jurnal beban payroll dan analisis biaya tenaga kerja per outlet terintegrasi ke GL.', official: false },
  { id: 8, category: 'Customer & Loyalty', text: 'CRM mencatat pelanggan, consent privasi (UU PDP) dan segmentasi aktif.', official: true },
  { id: 9, category: 'Customer & Loyalty', text: 'Program loyalty berjalan dengan pencatatan loyalty liability & fraud prevention.', official: false },
  { id: 10, category: 'Customer & Loyalty', text: 'Biaya reward dan margin setelah diskon/poin dapat diukur.', official: false },
  { id: 11, category: 'Marketing', text: 'Kampanye direncanakan dengan anggaran, approval & pelacakan ROI berbasis data.', official: false },
  { id: 12, category: 'BI & Multi-Outlet', text: '5 dashboard berbasis peran (Owner, Finance, HR, Marketing, Outlet) aktif digunakan.', official: true },
  { id: 13, category: 'BI & Multi-Outlet', text: 'Benchmarking dan perbandingan kinerja antar-outlet berjalan rutin.', official: false },
  { id: 14, category: 'Production', text: 'Produksi central kitchen/roastery melacak batch, yield, loss, QC & HPP.', official: false },
  { id: 15, category: 'Production', text: 'Produksi terhubung langsung ke single stock_ledger dan jurnal persediaan.', official: false },
  { id: 16, category: 'Governance', text: 'Kontrol internal, SoD, dan audit trail menyeluruh teruji bebas temuan kritis.', official: true },
  { id: 17, category: 'Governance', text: 'Audit internal/eksternal atas laporan keuangan berhasil sesuai ruang lingkup.', official: false },
  { id: 18, category: 'Governance', text: 'Evaluasi kepuasan pengguna memadai dan manajemen mengambil keputusan berbasis data.', official: false },
];

export const PHASE4_HANDOVER_ITEMS = [
  { no: 1, area: 'Forecasting & Demand Planning', readinessFromF3: 'Histori penjualan multi-outlet, musiman, promo & produksi telah bersih.' },
  { no: 2, area: 'Advanced Analytics & Predictive Modeling', readinessFromF3: 'Enterprise Data Model, RFM/CLV & 36 KPI terstandarisasi tersedia.' },
  { no: 3, area: 'AI-Assisted Decision Making', readinessFromF3: 'Tata kelola data, audit trail & kontrol keputusan manusia sudah mapan.' },
  { no: 4, area: 'Franchise Management Penuh (M26)', readinessFromF3: 'Multi-outlet internal, royalty base & konsolidasi biaya telah teruji.' },
  { no: 5, area: 'Otomasi Lanjutan & Integrasi Ekosistem (Fase 5)', readinessFromF3: 'API & integrasi internal lintas 7 platform berjalan stabil.' },
];
