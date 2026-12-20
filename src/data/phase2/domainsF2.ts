import type { Phase2DomainSpec } from '../../types/phase2';

export const PHASE2_F1_DEPENDENCIES = [
  { item: 'User Management & RBAC Dasar', source: 'F1-D21 / MVP-01', requiredFor: 'Otorisasi workflow, audit trail, pemisahan tugas.' },
  { item: 'Outlet Management & Outlet Master', source: 'F1-D19 / MVP-02', requiredFor: 'Warehouse outlet, shift, stock ledger per lokasi.' },
  { item: 'Product & Menu Master (SSOT)', source: 'F1-D19 / MVP-03', requiredFor: 'Recipe versioning, konsumsi stok otomatis POS.' },
  { item: 'POS & Sales Transaction (Offline-First)', source: 'MVP-04 / MVP-05', requiredFor: 'Pemotongan stok aktual penjualan & perbandingan teoritis.' },
  { item: 'Basic Inventory & Stock Ledger', source: 'MVP-07 / MD-15', requiredFor: 'Diperluas ke batch, FEFO, transfer & opname penuh.' },
  { item: 'Basic Recipe Costing & Daily Closing', source: 'MVP-09 / MVP-10', requiredFor: 'Dasar validasi HPP produksi, waste & selisih operasional.' },
];

export const PHASE2_OPERATIONAL_QUESTIONS = [
  'Apa yang dibeli?',
  'Siapa yang membeli?',
  'Dari supplier mana?',
  'Berapa harga pembelian?',
  'Apakah pembelian sudah disetujui?',
  'Apakah barang diterima sesuai pesanan?',
  'Berapa stok aktual?',
  'Berapa stok teoritis?',
  'Mengapa terjadi selisih?',
  'Berapa nilai waste?',
  'Berapa nilai kehilangan stok?',
  'Siapa yang bertanggung jawab?',
  'Apakah SOP dijalankan?',
  'Apakah karyawan hadir sesuai jadwal?',
  'Apakah seluruh aktivitas operasional mendapatkan persetujuan yang tepat?',
];

export const PHASE2_DOMAINS: Phase2DomainSpec[] = [
  {
    id: 'DOM-1',
    number: 1,
    title: 'Procurement & Purchasing Management',
    shortTitle: 'Procurement',
    tier: 'Core',
    summary:
      'Mengendalikan seluruh siklus pengadaan bahan baku dan kemasan secara terstruktur mulai dari seleksi supplier, permintaan pembelian (PR), penerbitan PO berjenjang, kontrol harga, hingga penerimaan barang (GRN).',
    keyControls: [
      'Pemisahan tugas: Pembuat PO ≠ Penerima Fisik (GRN) ≠ Pembayar (Finance).',
      'Deteksi duplikasi PO dan selisih harga beli (Purchase Price Variance).',
      'Pembatasan nominal pembelian dan anggaran via Workflow Engine (parameter dikonfigurasi manajemen).',
      'Monitoring konsentrasi supplier agar tidak bergantung penuh pada satu pemasok kritis.',
    ],
    subsections: [
      {
        code: '1.1',
        title: 'Supplier Management',
        items: [
          'Supplier master, kategori, klasifikasi (prioritas/cadangan), status aktif/blacklist.',
          'Kontak, alamat pengiriman, termin pembayaran (TOP), lead time, minimum order (MOQ).',
          'Katalog produk supplier, price list berjangka, dokumen legal/halal [VALIDASI].',
          'Evaluasi & scorecard performa supplier (ketepatan waktu, kualitas, kesesuaian harga).',
        ],
      },
      {
        code: '1.2',
        title: 'Purchase Requisition (PR)',
        items: [
          'Permintaan dari outlet, gudang pusat, maupun departemen pendukung.',
          'Auto-PR otomatis berdasarkan minimum stock / reorder point.',
          'Validasi kebutuhan terhadap stok on-hand, pemeriksaan anggaran, dan approval PR.',
        ],
      },
      {
        code: '1.3',
        title: 'Purchase Order (PO)',
        items: [
          'Pembuatan PO, penomoran otomatis unik, pemilihan supplier & item.',
          'Kuantitas, UOM, harga beli (IDR), diskon, konfigurasi pajak (PPN/non-PKP) [VALIDASI].',
          'Tanggal kirim, termin bayar, revisi PO berversi, pembatalan beralasan & pelacakan status.',
        ],
      },
      {
        code: '1.4',
        title: 'Goods Receiving (11 Langkah Terkendali)',
        items: [
          'Cek PO aktif → cek fisik barang → hitung jumlah → inspeksi kualitas.',
          'Verifikasi tanggal kedaluwarsa & nomor batch supplier.',
          'Catat barang rusak, kurang, atau berlebih (discrepancy) & retur bila perlu.',
          'Terbitkan dokumen GRN dan perbarui Stock Ledger tunggal secara otomatis.',
        ],
      },
    ],
    reports: [
      'Purchase summary',
      'Purchase by supplier',
      'Purchase by outlet',
      'Purchase price variance',
      'Supplier performance',
      'Outstanding PO',
      'Goods receiving discrepancy',
      'Purchase approval history',
    ],
  },
  {
    id: 'DOM-2',
    number: 2,
    title: 'Warehouse Management System',
    shortTitle: 'Warehouse',
    tier: 'Supporting',
    summary:
      'Mengatur struktur gudang pusat maupun penyimpanan outlet hingga level zona, rak, dan bin serta seluruh mutasi barang dengan otorisasi ketat.',
    keyControls: [
      'Akses fisik dan sistem terbatas pada personel gudang terdaftar.',
      'Setiap perpindahan, reservasi, picking, dan pengeluaran wajib berdokumen.',
      'Penyesuaian stok gudang dilarang aktif tanpa approval independen.',
    ],
    subsections: [
      {
        code: '2.1',
        title: 'Warehouse Master',
        items: [
          'Tipe gudang: Central Warehouse, Outlet Warehouse, Production/Kitchen Store.',
          'Hierarki lokasi: Storage Zone (Dry/Chiller/Freezer) → Rack → Bin Location.',
          'Kapasitas penyimpanan dan penanggung jawab gudang (PIC).',
        ],
        note: 'Untuk skala Single Outlet (1–2 cabang), cukup gunakan struktur sederhana Outlet Store + Zona (Dry/Chiller/Freezer) tanpa bin kompleks.',
      },
      {
        code: '2.2',
        title: 'Warehouse Operations',
        items: [
          'Goods receiving, Putaway ke lokasi rak, Stock movement internal.',
          'Stock transfer antar lokasi, Stock reservation, Picking & Stock issuing.',
          'Stock adjustment berizin, Stock return ke supplier, Stock reconciliation.',
        ],
      },
      {
        code: '2.3',
        title: 'Warehouse Control',
        items: [
          'Otorisasi pergerakan stok & verifikasi penerimaan ganda untuk item bernilai tinggi.',
          'Riwayat pergerakan stok menyeluruh, audit gudang berkala, & alert selisih.',
        ],
      },
    ],
    reports: [
      'Warehouse stock report',
      'Stock movement report',
      'Stock aging',
      'Stock valuation',
      'Stock discrepancy',
      'Stock transfer report',
      'Warehouse activity report',
    ],
  },
  {
    id: 'DOM-3',
    number: 3,
    title: 'Inventory Management System',
    shortTitle: 'Inventory',
    tier: 'Core',
    summary:
      'Pusat pengendalian persediaan perusahaan dengan satu Stock Ledger tunggal (SSOT), pelacakan batch, prinsip FEFO, serta mekanisme stock opname blind-count.',
    keyControls: [
      'Satu Stock Ledger terpadu untuk POS, Gudang, Produksi, dan Waste — dilarang membuat ledger terpisah.',
      'Sistem memblokir penggunaan batch kedaluwarsa pada transaksi normal (BR-INV-001).',
      'Stock opname menggunakan blind counting dan approval independen untuk koreksi saldo.',
    ],
    subsections: [
      {
        code: '3.1',
        title: 'Inventory Master',
        items: [
          'Tipe item: Raw Material, Packaging, Finished Goods, Semi-Finished Goods, Consumables.',
          'Kategori, UOM dasar & konversi pembelian ke pakai (kg→g, L→ml, box→pcs).',
          'Syarat penyimpanan, masa simpan (shelf life), min/max stock, reorder point, safety stock.',
        ],
      },
      {
        code: '3.2',
        title: 'Batch & FEFO Management',
        items: [
          'Catat batch number internal, batch supplier, tanggal terima, produksi & kedaluwarsa.',
          'FEFO (First Expired, First Out): sistem merekomendasikan batch terdekat kedaluwarsa terlebih dahulu.',
          'Alert menjelang kedaluwarsa & pemblokiran otomatis batch kedaluwarsa.',
        ],
      },
      {
        code: '3.3',
        title: 'Single Stock Movement Ledger',
        items: [
          '11 tipe transaksi wajib: Opening stock, Goods receipt, Stock issue, Sales consumption, Production consumption, Production output, Stock transfer, Stock return, Waste, Stock adjustment, Opname correction.',
          'Atribut wajib setiap baris: Transaction ID, date, Item ID, Warehouse ID, Batch ID, Qty, Unit, Reference document, Type, Created by, Approved by, Timestamp.',
        ],
      },
      {
        code: '3.4',
        title: 'Stock Opname',
        items: [
          'Scheduled count, Cycle counting (bahan kritis mingguan), Full stock opname (bulanan).',
          'Mobile stock count, Blind counting (qty sistem disembunyikan), Recount bila selisih signifikan.',
          'Investigasi akar masalah variance, approval adjustment, dan pelaporan resmi.',
        ],
      },
    ],
    reports: [
      'Stock on hand',
      'Theoretical vs Actual stock',
      'Stock variance',
      'Inventory valuation',
      'Stock aging & Expired stock',
      'Slow-moving & Fast-moving stock',
      'Stock consumption',
      'Inventory turnover',
    ],
  },
  {
    id: 'DOM-4',
    number: 4,
    title: 'Recipe, Production & Waste Control',
    shortTitle: 'Production & Waste',
    tier: 'Core',
    summary:
      'Mengembangkan Recipe Master berversi dari Fase 1, mengendalikan produksi batch sederhana (sirup/base/pastry), dan mengelola 9 kategori waste agar biaya aktual terkendali.',
    keyControls: [
      'Resep baru wajib memiliki tanggal efektif dan persetujuan sebelum memotong stok.',
      'Alur produksi wajib melewati Quality Check sebelum hasil masuk ke Stock Ledger.',
      'Setiap waste wajib menyertakan kategori, kuantitas, biaya (IDR), alasan, dan bukti foto bila diminta.',
    ],
    subsections: [
      {
        code: '4.1',
        title: 'Recipe Management (Enhanced)',
        items: [
          'Versi resep, spesifikasi bahan, takaran, konversi UOM, instruksi persiapan.',
          'Production yield, ukuran porsi, biaya resep (IDR), tanggal efektif, approval & riwayat revisi.',
        ],
      },
      {
        code: '4.2',
        title: 'Production Management',
        items: [
          'Alur resmi: Production Request → Approval → Production Order → Material Issue (FEFO) → Execution → Quality Check → Finished Goods Receipt → Stock Ledger Update.',
          'Perhitungan yield aktual vs standar, susut produksi (production loss), dan batch output baru.',
        ],
        note: 'Untuk kedai tanpa central kitchen/roastery, aktifkan hanya mode "Sub-resep / Batch Sederhana" (mis. simple syrup, cold brew concentrate).',
      },
      {
        code: '4.3',
        title: 'Waste Management (9 Kategori Wajib)',
        items: [
          'Preparation waste, Production waste, Expired waste, Spoilage, Damaged goods.',
          'Customer return, Beverage remake, Overproduction, Operational waste.',
          'Data wajib: Waste ID, item, qty, unit, cost (IDR), kategori, alasan, outlet, karyawan, tanggal, bukti, approval, referensi Stock Ledger.',
        ],
      },
    ],
    reports: [
      'Production report & yield',
      'Recipe consumption',
      'Production variance',
      'Waste report & cost',
      'Waste by outlet / employee / product',
      'Actual vs theoretical consumption',
    ],
  },
  {
    id: 'DOM-5',
    number: 5,
    title: 'Operational Checklist & Compliance',
    shortTitle: 'Checklist & SOP',
    tier: 'Core',
    summary:
      'Digitalisasi 13 daftar periksa operasional outlet dengan bukti foto, kriteria lulus/gagal, tenggat waktu, serta eskalasi otomatis bila terlambat atau gagal.',
    keyControls: [
      'Tercatat otomatis bila checklist terlambat, tidak dikerjakan, atau gagal.',
      'Kegagalan item kritis (mis. suhu chiller di luar batas food safety) otomatis memicu Corrective Action.',
    ],
    subsections: [
      {
        code: '5.1',
        title: '13 Template Checklist Operasional',
        items: [
          'Opening checklist, Closing checklist, Daily cleaning, Equipment cleaning, Equipment inspection.',
          'Food storage, Temperature monitoring, Stock handling, Hygiene, Sanitation.',
          'Product preparation, Shift handover, Cash handover.',
        ],
      },
      {
        code: '5.2',
        title: 'Checklist Engine & Compliance Control',
        items: [
          'Checklist ID, kategori, template, item, peran penanggung jawab, frekuensi, due time.',
          'Bukti foto wajib untuk item tertentu, kriteria pass/fail, aturan eskalasi & approval.',
          'Pengukuran otomatis Compliance Rate per shift dan per outlet.',
        ],
      },
    ],
    reports: [
      'Checklist compliance rate per outlet',
      'Missed / late checklist report',
      'Failed items & corrective actions',
    ],
  },
  {
    id: 'DOM-6',
    number: 6,
    title: 'Basic Human Resource Management (HRIS)',
    shortTitle: 'Basic HRIS',
    tier: 'Supporting',
    summary:
      'Mengembangkan Employee Master Fase 1 menjadi administrasi kepegawaian terpusat. Penggajian penuh (payroll) secara tegas ditunda ke Fase 3.',
    keyControls: [
      'Satu Employee Master terhubung langsung dengan akun login sistem dan jadwal shift.',
      'Status resign/nonaktif otomatis memicu pencabutan akses operasional.',
    ],
    subsections: [
      {
        code: '6.1',
        title: 'Employee Management',
        items: [
          'Employee ID, data pribadi (sesuai UU PDP [VALIDASI]), info kepegawaian, jabatan, departemen.',
          'Penugasan outlet, status kerja, dokumen kontrak, atasan langsung, kontak darurat & riwayat.',
        ],
      },
      {
        code: '6.2',
        title: 'Employee Administration',
        items: [
          'Onboarding, mutasi/transfer antar outlet, resign/offboarding, perubahan status & arsip dokumen.',
        ],
        note: 'Catatan ruang lingkup: Perhitungan payroll penuh, PPh 21, dan BPJS bukan fokus Fase 2 (disiapkan pada Fase 3).',
      },
    ],
    reports: [
      'Employee directory',
      'Employee by outlet',
      'Employee by department',
      'Employee status & movement report',
    ],
  },
  {
    id: 'DOM-7',
    number: 7,
    title: 'Workforce & Shift Management',
    shortTitle: 'Workforce & Shift',
    tier: 'Supporting',
    summary:
      'Mengelola roster shift, rotasi, tukar shift, absensi clock-in/clock-out, keterlambatan, serta pengajuan lembur secara terukur.',
    keyControls: [
      'Deteksi konflik jadwal otomatis & verifikasi cakupan tenaga kerja (shift coverage).',
      'Koreksi absensi dan pengajuan lembur wajib melalui persetujuan atasan.',
      'Seluruh kebijakan jam kerja, istirahat, dan upah lembur ditandai [VALIDASI] sesuai UU Ketenagakerjaan RI.',
    ],
    subsections: [
      {
        code: '7.1',
        title: 'Shift Management',
        items: [
          'Shift master, jadwal mingguan, rotasi, penugasan, tukar shift (swap), pengganti & serah terima.',
        ],
      },
      {
        code: '7.2',
        title: 'Attendance Management',
        items: [
          'Clock in/out, pencatatan terlambat, pulang awal, ketidakhadiran (alpa/izin/sakit).',
          'Pengajuan lembur (overtime request) & koreksi absensi dengan bukti/approval.',
        ],
      },
      {
        code: '7.3',
        title: 'Workforce Planning',
        items: [
          'Ketersediaan karyawan, shift coverage, pelacakan jam kerja (labor hours), deteksi konflik & lembur.',
        ],
      },
    ],
    reports: [
      'Daily & Monthly attendance',
      'Late arrival & Absence report',
      'Shift coverage',
      'Working hours & Overtime report',
      'Schedule compliance',
    ],
  },
  {
    id: 'DOM-8',
    number: 8,
    title: 'Workflow & Approval Engine',
    shortTitle: 'Workflow & Approval',
    tier: 'Core',
    summary:
      'Mesin persetujuan terpusat yang mengatur 12 alur approval lintas domain dengan prinsip pemisahan tugas, tanpa self-approval, eskalasi SLA, dan parameter limit yang dapat dikonfigurasi manajemen.',
    keyControls: [
      'No self-approval: pengaju dilarang menyetujui permintaannya sendiri pada transaksi independen.',
      'Dual control untuk transaksi berisiko tinggi (stock adjustment besar, harga pengecualian).',
      'Nominal batas persetujuan (IDR) bersifat konfigurabel dan tidak di-hardcode sembarangan.',
    ],
    subsections: [
      {
        code: '8.1',
        title: '12 Workflow Approval Wajib',
        items: [
          '1. Purchase Requisition · 2. Purchase Order · 3. Purchase Price Exception · 4. GRN Discrepancy.',
          '5. Stock Adjustment · 6. Stock Transfer · 7. Production Request · 8. Waste Approval.',
          '9. Attendance Correction · 10. Overtime · 11. Shift Change · 12. Operational Exception.',
        ],
      },
      {
        code: '8.2',
        title: 'Konfigurasi Engine',
        items: [
          'Workflow ID, trigger, kondisi, hierarki sequential/parallel, limit konfigurabel manajemen.',
          'Delegasi sementara (cuti), alasan tolak wajib, revisi, eskalasi SLA & audit log.',
        ],
      },
    ],
    reports: [
      'Pending approval aging',
      'Approval turnaround time',
      'SLA compliance & rejection rate',
    ],
  },
  {
    id: 'DOM-9',
    number: 9,
    title: 'Operational Control & Performance Management',
    shortTitle: 'Control & Dashboard',
    tier: 'Core',
    summary:
      'Lapisan pengawasan operasional berbasis peran (Owner, Operations Manager, Store Manager), 12 peringatan otomatis (alerts), dan siklus penanganan variance 10 langkah.',
    keyControls: [
      'Pemisahan pandangan dashboard sesuai kebutuhan keputusan tiap jenjang.',
      'Setiap variance tidak boleh ditutup sebelum akar masalah, PIC, tindakan korektif, dan verifikasi terisi.',
    ],
    subsections: [
      {
        code: '9.1',
        title: '3 Dashboard Berbasis Peran',
        items: [
          'Owner: Purchase value, Inventory value, Stock variance, Waste cost, Expired stock, Purchase compliance, Inventory accuracy, Approval pending, Checklist compliance, Attendance.',
          'Operations Manager: Variance & waste per outlet, performa pembelian, aktivitas gudang, kepatuhan operasional & produksi.',
          'Store Manager: Status stok harian, jadwal opname, waste, permintaan tertunda, checklist, absensi & shift coverage.',
        ],
      },
      {
        code: '9.2',
        title: '12 Operational Alerts',
        items: [
          'Low stock, Out of stock, Expiring stock, Expired stock, Abnormal variance, Abnormal waste.',
          'Unauthorized purchase, Delayed receiving, Unapproved adjustment, Pending approval, Attendance irregularity, Checklist non-compliance.',
        ],
      },
      {
        code: '9.3',
        title: 'Operational Variance Management (10 Langkah)',
        items: [
          'Identifikasi → Klasifikasi → Investigasi → Root cause → PIC → Corrective action → Approval → Follow-up → Closure → Historical tracking.',
        ],
      },
    ],
    reports: [
      'Executive operational summary',
      'Variance investigation log',
      'Corrective action closure report',
    ],
  },
];

export const PHASE2_EXIT_CRITERIA = [
  { id: 1, text: 'Proses pembelian berjalan melalui sistem procurement.', official: true },
  { id: 2, text: 'Penggunaan purchase order meningkat dan dapat diukur.', official: false },
  { id: 3, text: 'Penerimaan barang tercatat secara digital (GRN).', official: false },
  { id: 4, text: 'Pergerakan stok tercatat melalui satu Stock Ledger.', official: true },
  { id: 5, text: 'Pengelolaan batch dan prinsip FEFO berjalan aktif.', official: false },
  { id: 6, text: 'Stock opname dilakukan melalui sistem (blind count).', official: false },
  { id: 7, text: 'Akurasi stok terukur dan mencapai target berbasis baseline.', official: true },
  { id: 8, text: 'Waste tercatat dan dapat dianalisis biayanya (IDR).', official: false },
  { id: 9, text: 'Produksi sederhana dapat ditelusuri dari bahan ke output.', official: false },
  { id: 10, text: 'Checklist operasional digital dapat dipantau real-time.', official: true },
  { id: 11, text: 'Absensi karyawan tercatat melalui sistem.', official: false },
  { id: 12, text: 'Jadwal shift dapat dikelola secara digital.', official: false },
  { id: 13, text: 'Approval berjalan sesuai matriks kewenangan & tanpa self-approval.', official: true },
  { id: 14, text: 'Waktu approval dapat diukur terhadap SLA.', official: false },
  { id: 15, text: 'KPI inventori dapat dihasilkan secara otomatis.', official: true },
  { id: 16, text: 'Seluruh outlet aktif menggunakan modul inti.', official: true },
  { id: 17, text: 'Audit trail dapat ditelusuri lengkap untuk transaksi kritis.', official: false },
  { id: 18, text: 'Seluruh skenario pengujian QA & UAT dinyatakan lulus.', official: false },
];

export const PHASE3_TRANSITION_ITEMS = [
  { no: 1, area: 'Full Finance & Accounting', readinessFromF2: 'Data PO, GRN, valuasi stok, waste cost & rekonsiliasi siap menjadi jurnal.' },
  { no: 2, area: 'Payroll & Compensation', readinessFromF2: 'Attendance, shift, jam kerja & lembur tervalidasi sebagai input gaji.' },
  { no: 3, area: 'CRM', readinessFromF2: 'Data transaksi pelanggan dari POS Fase 1–2 terhubung konsisten.' },
  { no: 4, area: 'Loyalty & Membership', readinessFromF2: 'Aturan produk, harga & kanal sudah stabil dan tidak duplikat.' },
  { no: 5, area: 'Marketing & Campaign Management', readinessFromF2: 'Data stok & kapasitas operasional siap menopang lonjakan promo.' },
  { no: 6, area: 'Business Intelligence', readinessFromF2: 'Riwayat data operasional bersih & terdefinisi melalui KPI Registry.' },
  { no: 7, area: 'Advanced Multi-Outlet Management', readinessFromF2: 'Standardisasi proses, checklist & transfer lintas lokasi telah berjalan.' },
  { no: 8, area: 'Advanced Production Management', readinessFromF2: 'Pondasi resep berversi, batch, dan yield calculation sudah teruji.' },
  { no: 9, area: 'Roastery Management', readinessFromF2: 'Tracking batch & susut/loss telah terbiasa di tingkat outlet/kitchen.' },
  { no: 10, area: 'Enterprise Performance Management', readinessFromF2: 'Governance, SLA approval & variance loop sudah menjadi budaya kerja.' },
];
