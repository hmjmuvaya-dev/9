import type { DeliverableMeta } from '../types/bos';

export const DELIVERABLES_DATA: DeliverableMeta[] = [
  {
    code: 'F1-D01',
    number: 1,
    title: 'Executive Summary',
    part: 'Part I — Business Foundation & System Vision',
    bab: 'BAB 1',
    stage: 'Tahap 2 — Business Foundation',
    owner: 'Owner / Lead Consultant',
    summary: 'Ringkasan eksekutif menyeluruh mengenai latar belakang, visi, misi, filosofi, tantangan, dan konsep terpadu FnB Coffee BOS.',
    dependencies: ['Discovery D01–D20'],
    defaultStatus: 'Completed',
    sections: [
      {
        heading: '1.1 Gambaran Umum & Konsep FnB Coffee BOS',
        content: [
          'FnB Coffee Business Operating System (FnB Coffee BOS) adalah fondasi sistem manajemen bisnis terpadu yang dirancang khusus untuk industri kopi dan Food & Beverage di Indonesia (Coffee Shop, Cafe, Restaurant, Specialty Coffee, Kiosk, Roastery, Central Kitchen, hingga Multi-Outlet dan Franchise).',
          'Tujuan utamanya bukan membangun software yang terlihat canggih, melainkan menyatukan tiga pilar operasional yang saling mengunci agar bisnis berjalan konsisten, terkendali, dan siap bertumbuh tanpa bergantung pada individu tertentu.',
        ],
        table: {
          headers: ['Pilar Utama', 'Pertanyaan Kunci', 'Hasil Konkret'],
          rows: [
            ['1. Management Framework', 'Bagaimana perusahaan dikelola?', 'Visi, organisasi, wewenang, RACI, governance, KPI, dan evaluasi PDCA.'],
            ['2. Business Process Framework', 'Bagaimana pekerjaan dijalankan?', 'Peta proses Level 0–2, pemilik proses, SOP baku, business rules, dan titik kontrol.'],
            ['3. Digital System Framework', 'Bagaimana sistem mendukung & mengendalikan?', 'Ekosistem aplikasi modular (M01–M26), platform inti (P01–P06), dan satu sumber data (SSOT).'],
          ],
        },
        diagramId: 'conceptual-system',
      },
      {
        heading: '1.2 Visi, Misi & Arah Strategis [ASUMSI — Menunggu Validasi Owner]',
        content: [
          'Visi referensi: Menjadi perusahaan kopi & FnB yang dikelola secara profesional, menguntungkan secara berkelanjutan, konsisten di setiap outlet, dan siap berkembang secara terukur.',
          'Misi referensi: (1) Menghadirkan produk dan layanan berkualitas konsisten; (2) Menjalankan operasional berbasis proses dan data akurat; (3) Membangun tim yang kompeten dan akuntabel; (4) Menjaga profitabilitas sehat melalui kontrol biaya dan pencegahan kebocoran.',
        ],
        callout: {
          label: 'DISIPLIN DATA',
          text: 'Profil spesifik perusahaan (nama, jumlah outlet, omzet, struktur aktual) berstatus [BELUM TERSEDIA] sampai pengguna melengkapi tab Discovery (D01–D20). Tidak ada fakta perusahaan yang dikarang dalam dokumen ini.',
        },
      },
    ],
  },
  {
    code: 'F1-D02',
    number: 2,
    title: 'Business Model Architecture',
    part: 'Part I — Business Foundation & System Vision',
    bab: 'BAB 2',
    stage: 'Tahap 2 — Business Foundation',
    owner: 'Owner / Strategy Consultant',
    summary: 'Arsitektur model bisnis, Business Model Canvas, arus pendapatan, struktur biaya, serta hubungan outlet–produk–pelanggan.',
    dependencies: ['F1-D01', 'Discovery D03–D04, D09–D13'],
    defaultStatus: 'Needs Validation',
    sections: [
      {
        heading: '2.1 Business Model Canvas (Template Terstruktur)',
        content: [
          'Arsitektur model bisnis memetakan bagaimana nilai diciptakan, disalurkan, dan dikonversi menjadi profitabilitas bersih dalam Rupiah (IDR). Komponen di bawah ini merupakan kerangka referensi industri kopi Indonesia yang wajib disesuaikan setelah Discovery D09–D13 diisi.',
        ],
        table: {
          headers: ['Elemen BMC', 'Kerangka Referensi FnB Coffee Indonesia', 'Status'],
          rows: [
            ['Customer Segments', 'Pekerja komuter, mahasiswa, komunitas kopi, keluarga, serta klien B2B/kantor.', '[VALIDASI]'],
            ['Value Propositions', 'Kualitas rasa konsisten, kecepatan layanan, harga sepadan, kenyamanan/aksesibilitas.', '[VALIDASI]'],
            ['Sales Channels', 'Dine-in, Takeaway, GoFood/GrabFood/ShopeeFood, WhatsApp/Web, Retail/B2B.', '[VALIDASI]'],
            ['Revenue Streams', 'Penjualan minuman, makanan, biji kopi kemasan, catering/event, distribusi B2B.', '[ASUMSI]'],
            ['Cost Structure', 'COGS/HPP bahan baku, Labor Cost, sewa outlet, utilitas, komisi agregator/MDR, marketing.', '[ASUMSI]'],
            ['Key Resources', 'Resep baku, mesin espresso/grinder, lokasi strategis, barista terlatih, data POS & stok.', '[FAKTA DOMAIN]'],
            ['Key Activities', 'R&D menu, pengadaan & kontrol stok, produksi/penyeduhan, layanan pelanggan, kontrol kas.', '[FAKTA DOMAIN]'],
            ['Key Partners', 'Roastery/petani kopi, pemasok susu & kemasan, penyedia pembayaran QRIS, platform delivery.', '[ASUMSI]'],
          ],
        },
        diagramId: 'business-model',
      },
      {
        heading: '2.2 Rumus Dasar Profitabilitas Outlet',
        content: [
          'Banyak bisnis kopi terjebak ilusi omzet kotor (Gross Sales) tinggi namun rugi secara kas karena mengabaikan diskon, komisi agregator, waste bahan baku, dan biaya tetap. Oleh karena itu model profit wajib memisahkan Gross Sales, Net Sales, Prime Cost, dan Direct Opex.',
        ],
        table: {
          headers: ['Komponen Keuangan (IDR)', 'Keterangan & Kontrol Utama'],
          rows: [
            ['Gross Sales', 'Nilai seluruh item terjual sesuai harga katalog sebelum potongan.'],
            ['(−) Diskon, Void, Refund & Pajak (PB1/PPN)', 'Wajib terpisah; pajak bukan pendapatan perusahaan.'],
            ['(=) Net Sales', 'Dasar perhitungan seluruh rasio biaya (COGS %, Labor %, Opex %).'],
            ['(−) F&B Cost / COGS Aktual', 'Dihitung dari Stok Awal + Pembelian − Stok Akhir (termasuk waste).'],
            ['(−) Direct Labor Cost', 'Gaji, lembur, dan tunjangan tim operasional outlet.'],
            ['(=) Prime Cost Margin', 'Indikator utama kesehatan operasional outlet sebelum biaya tetap.'],
            ['(−) Direct Opex & Komisi Kanal', 'Sewa, listrik/air, internet, MDR QRIS/kartu, komisi platform delivery, servis mesin.'],
            ['(=) Outlet Contribution Profit', 'Kontribusi riil outlet untuk menutup biaya Head Office & laba bersih.'],
          ],
        },
      },
    ],
  },
  {
    code: 'F1-D03',
    number: 3,
    title: 'Business Lifecycle Map',
    part: 'Part I — Business Foundation & System Vision',
    bab: 'BAB 3',
    stage: 'Tahap 2 — Business Foundation',
    owner: 'General Manager',
    summary: 'Peta siklus hidup bisnis 13 tahap dari perencanaan hingga ekspansi cabang yang terhubung dengan umpan balik PDCA.',
    dependencies: ['F1-D01'],
    defaultStatus: 'Completed',
    sections: [
      {
        heading: '3.1 End-to-End Business Lifecycle (13 Tahap)',
        content: [
          'Setiap tahap siklus hidup dihubungkan langsung dengan modul bisnis FnB Coffee BOS sehingga tidak ada aktivitas operasional yang berjalan di luar sistem manajemen.',
        ],
        diagramId: 'business-lifecycle',
        table: {
          headers: ['Tahap', 'Aktivitas Utama', 'Modul Terkait', 'Output Kunci'],
          rows: [
            ['1. Business Planning', 'Penetapan target, anggaran & strategi tahunan.', 'M01', 'Rencana Bisnis & Budget'],
            ['2. Business Setup', 'Konfigurasi outlet, struktur, SOP, perizinan & alat.', 'M02, M14', 'Outlet Siap Operasi'],
            ['3. Product Development', 'Riset menu, resep baku, uji rasa & costing HPP.', 'M05, M06, M07', 'Menu & Recipe Master'],
            ['4. Procurement', 'Seleksi vendor, PR, PO & negosiasi harga.', 'M08', 'PO Disetujui'],
            ['5. Inventory', 'Penerimaan fisik (GRN), penyimpanan FIFO/FEFO & opname.', 'M09, M10', 'Stock Ledger Akurat'],
            ['6. Production', 'Persiapan batch sirup, makanan, atau roasting biji.', 'M11', 'Batch Siap Pakai'],
            ['7. Outlet Operation', 'Checklist buka, kalibrasi, jadwal shift & sanitasi.', 'M02, M12, M15', 'Kesiapan Outlet'],
            ['8. Sales & Order', 'Transaksi kasir POS, offline sync & pemrosesan antrean.', 'M03, M04, M21', 'Transaksi & Tiket Bar'],
            ['9. Customer Service', 'Penyerahan pesanan, penanganan keluhan & retensi.', 'M18, M19, M20', 'Kepuasan Pelanggan'],
            ['10. Financial Recording', 'Daily Closing, blind count, rekonsiliasi & pembukuan.', 'M22', 'Laporan Keuangan'],
            ['11. Performance Evaluation', 'Analisis KPI penjualan, biaya, stok & layanan.', 'M23, M24, M25', 'Review Kinerja'],
            ['12. Business Improvement', 'Tindak lanjut PDCA/Kaizen atas gap & temuan audit.', 'M01, M25', 'Perbaikan SOP/Resep'],
            ['13. Business Expansion', 'Duplikasi standar ke cabang baru atau kemitraan.', 'M26', 'Outlet/Mitra Baru'],
          ],
        },
      },
    ],
  },
  {
    code: 'F1-D04',
    number: 4,
    title: 'Business Philosophy',
    part: 'Part I — Business Foundation & System Vision',
    bab: 'BAB 4',
    stage: 'Tahap 2 — Business Foundation',
    owner: 'Owner / Director',
    summary: 'Delapan prinsip desain dan filosofi manajemen yang menjadi pedoman wajib setiap keputusan operasional dan sistem.',
    dependencies: ['F1-D01'],
    defaultStatus: 'Completed',
    sections: [
      {
        heading: '4.1 Delapan Prinsip Manajemen FnB Coffee BOS',
        content: [
          'Prinsip ini bukan slogan dinding, melainkan aturan desain praktis yang membatasi bagaimana SOP, wewenang, dan software dibangun.',
        ],
        table: {
          headers: ['Prinsip', 'Makna Praktis di Bisnis Kopi', 'Bukti Penerapan dalam Sistem'],
          rows: [
            ['System-Driven Business', 'Operasional tidak runtuh ketika barista senior atau manajer keluar.', 'SOP, resep & pelatihan terdokumentasi di M06 & M17.'],
            ['Process-Driven Management', 'Setiap pekerjaan punya pemicu, alur, pemilik, output, dan kontrol.', 'Peta proses PRC-xxx dengan 15 atribut lengkap.'],
            ['Data-Driven Decision Making', 'Keputusan harga, promo, dan stok didasarkan pada angka valid, bukan tebakan.', 'Dashboard terpadu & laporan variance (M07, M24).'],
            ['Standardized Operation', 'Rasa kopi & layanan konsisten lintas shift dan cabang.', 'Takaran baku, kalibrasi harian & checklist (M06, M12).'],
            ['Accountability & Delegation', 'Setiap tugas memiliki penanggung jawab tunggal & batas wewenang IDR.', 'RACI, Approval Matrix, dan akun login personal (P01).'],
            ['Control & Governance', 'Pencegahan lebih murah daripada investigasi setelah kerugian terjadi.', 'Blind count, PIN void, 3-way match, audit log (P03).'],
            ['Continuous Improvement', 'Standar selalu dievaluasi dan disederhanakan lewat siklus PDCA/Kaizen.', 'Rapat tinjauan berkala & pencatatan perubahan SOP.'],
            ['Modular & Scalable', 'Fitur kompleks hanya diaktifkan saat skala bisnis benar-benar membutuhkan.', 'Arsitektur M01–M26 bertahap dari MVP hingga Enterprise.'],
          ],
        },
      },
    ],
  },
  {
    code: 'F1-D05',
    number: 5,
    title: 'Organization Structure',
    part: 'Part II — Enterprise Organization & Management System',
    bab: 'BAB 5',
    stage: 'Tahap 3 — Organization Design',
    owner: 'Owner / HR',
    summary: 'Struktur organisasi skalabel (Single Outlet, Multi-Outlet, dan Enterprise) lengkap dengan garis pelaporan dan opsi efisiensi.',
    dependencies: ['F1-D02', 'Discovery D05, D07, D08'],
    defaultStatus: 'Needs Validation',
    sections: [
      {
        heading: '5.1 Adaptasi Struktur Berdasarkan Skala Perusahaan',
        content: [
          'Tidak semua bisnis kopi memerlukan 14 jabatan terpisah. Menumpuk lapisan manajemen di usaha kecil akan merusak profitabilitas karena biaya tetap tinggi.',
          'Gunakan pilihan konfigurasi di bawah ini sesuai jumlah outlet aktual pada Discovery D05.',
        ],
        table: {
          headers: ['Skala Bisnis', 'Jumlah Outlet [ASUMSI]', 'Konfigurasi Jabatan yang Disarankan', 'Fokus Kontrol Utama'],
          rows: [
            ['Single / Starter', '1–2 Outlet', 'Owner, Outlet Manager, Shift Supervisor, Cashier/Barista, Finance Admin (eksternal/part-time).', 'Blind cash count, stok bahan utama & resep baku.'],
            ['Multi-Outlet', '3–10 Outlet', 'Tambah General Manager, Operations Manager, Procurement, Warehouse, HR, Marketing, IT Admin.', 'Pemisahan tugas (SoD), 3-way match, komparasi cabang.'],
            ['Enterprise / Franchise', '>10 Outlet / Roastery', 'Aktifkan penuh 14 fungsi termasuk Board/Director, Area Manager, dan Quality Assurance mandiri.', 'Audit internal berkala, rantai pasok pusat & standar merek.'],
          ],
        },
        diagramId: 'org-chart-multi',
      },
      {
        heading: '5.2 Konfigurasi Ramping (Single Outlet)',
        content: [
          'Diagram ini memperlihatkan struktur hemat biaya untuk bisnis baru atau skala 1–2 cabang sambil tetap memisahkan pencatatan penjualan kasir dari verifikasi keuangan Owner/Admin.',
        ],
        diagramId: 'org-chart-single',
      },
    ],
  },
  {
    code: 'F1-D06',
    number: 6,
    title: 'Job Description Registry',
    part: 'Part II — Enterprise Organization & Management System',
    bab: 'BAB 5',
    stage: 'Tahap 3 — Organization Design',
    owner: 'Human Resources',
    summary: 'Registrasi uraian jabatan lengkap 14 fungsi perusahaan (tujuan, tanggung jawab, wewenang, KPI, kompetensi, dan pelaporan).',
    dependencies: ['F1-D05'],
    defaultStatus: 'Completed',
    sections: [
      {
        heading: '6.1 Ringkasan 14 Fungsi Jabatan Standar',
        content: [
          'Rincian lengkap setiap jabatan beserta kompetensi, KPI, dan batas persetujuan nominal (IDR) dapat ditelusuri dan difilter berdasarkan skala bisnis di menu "Organisasi & RACI".',
        ],
        table: {
          headers: ['ID', 'Jabatan', 'Level', 'Skala Minimal', 'Melapor Kepada'],
          rows: [
            ['POS-01', 'Owner / Shareholder', 'Strategic', 'Single', 'RUPS / Pemegang Saham'],
            ['POS-02', 'Board / Director', 'Strategic', 'Multi-Outlet', 'Owner / Shareholder'],
            ['POS-03', 'General Manager', 'Strategic', 'Multi-Outlet', 'Board / Director'],
            ['POS-04', 'Operations Manager', 'Tactical', 'Multi-Outlet', 'General Manager'],
            ['POS-05', 'Area Manager', 'Tactical', 'Enterprise', 'Operations Manager'],
            ['POS-06', 'Outlet Manager', 'Operational', 'Single', 'Area Manager / Owner'],
            ['POS-07', 'Shift Supervisor', 'Operational', 'Single', 'Outlet Manager'],
            ['POS-08', 'Finance & Accounting', 'Tactical', 'Single', 'General Manager / Owner'],
            ['POS-09', 'Procurement', 'Tactical', 'Multi-Outlet', 'General Manager'],
            ['POS-10', 'Inventory & Warehouse', 'Operational', 'Multi-Outlet', 'Procurement Lead / GM'],
            ['POS-11', 'Human Resources', 'Tactical', 'Multi-Outlet', 'General Manager'],
            ['POS-12', 'Marketing', 'Tactical', 'Multi-Outlet', 'General Manager'],
            ['POS-13', 'Quality Assurance', 'Tactical', 'Enterprise', 'General Manager / Director'],
            ['POS-14', 'IT / System Administrator', 'Tactical', 'Multi-Outlet', 'General Manager'],
          ],
        },
      },
    ],
  },
  {
    code: 'F1-D07',
    number: 7,
    title: 'Department Architecture',
    part: 'Part II — Enterprise Organization & Management System',
    bab: 'BAB 6',
    stage: 'Tahap 3 — Organization Design',
    owner: 'General Manager',
    summary: 'Arsitektur 8 departemen fungsional beserta lingkup tugas, pelanggan internal, output utama, dan interaksi lintas fungsi.',
    dependencies: ['F1-D05'],
    defaultStatus: 'Completed',
    sections: [
      {
        heading: '7.1 Peta Interaksi Antar-Departemen',
        content: [
          'Kegagalan operasional umumnya bukan terjadi di dalam satu departemen, melainkan pada titik serah terima antar-departemen (mis. promo diluncurkan Marketing tanpa konfirmasi stok Procurement).',
        ],
        diagramId: 'dept-interaction',
        table: {
          headers: ['Departemen', 'Fungsi Utama', 'Pelanggan Internal', 'KPI Utama Departemen'],
          rows: [
            ['Executive & Strategy', 'Arah strategis, anggaran, tata kelola & ekspansi.', 'Seluruh departemen', 'Net Profit, Sales Growth'],
            ['Operations (Outlet)', 'Eksekusi penjualan, layanan, kebersihan & disiplin shift.', 'Pelanggan akhir', 'Net Sales, Service Time, SOP %'],
            ['Finance & Accounting', 'Kontrol kas, 3-way match, rekonsiliasi, P&L & pajak.', 'Owner, GM, Vendor', 'Gross Margin, Prime Cost %'],
            ['Procurement & Warehouse', 'Pembelian kompetitif, GRN, FIFO/FEFO & distribusi.', 'Outlet, Central Kitchen', 'Stock Accuracy, Variance %'],
            ['Human Resources', 'Rekrutmen, roster, absensi, payroll & pelatihan.', 'Operations, Seluruh Tim', 'Labor Cost %, Turnover %'],
            ['Marketing & R&D', 'Pengembangan produk, harga, kanal & loyalitas.', 'Operations, Pelanggan', 'ATV, Repeat Purchase %'],
            ['Quality Assurance', 'Resep baku, sanitasi, kalibrasi & food safety.', 'Operations, Procurement', 'Order Accuracy, Complaint Rate'],
            ['IT / System Admin', 'Ketersediaan POS/offline, RBAC, backup & keamanan data.', 'Seluruh pengguna sistem', 'System Uptime, Sync Rate'],
          ],
        },
      },
    ],
  },
  {
    code: 'F1-D08',
    number: 8,
    title: 'Authority & Delegation Matrix',
    part: 'Part II — Enterprise Organization & Management System',
    bab: 'BAB 7',
    stage: 'Tahap 3 — Organization Design',
    owner: 'Owner / Director',
    summary: 'Hierarki manajemen, pendelegasian wewenang, matriks persetujuan (IDR), matriks eskalasi, dan pembagian RACI.',
    dependencies: ['F1-D05', 'F1-D06'],
    defaultStatus: 'Needs Validation',
    sections: [
      {
        heading: '8.1 Approval Matrix (Ambang Nominal IDR — [ASUMSI])',
        content: [
          'Nominal di bawah ini adalah usulan awal proporsional untuk mencegah kemacetan operasional sekaligus melindungi kas. Nilai final wajib disahkan oleh Owner sesuai kapasitas keuangan perusahaan.',
        ],
        table: {
          headers: ['Aktivitas / Keputusan', 'Supervisor', 'Outlet Mgr', 'Ops / Area Mgr', 'GM', 'Director / Owner'],
          rows: [
            ['Hapus item sebelum bayar', 'Mandiri (Kasir)', '—', '—', '—', '—'],
            ['Void pasca-cetak tiket', 'Approve (Alasan)', 'Review H+1', 'Pantau anomali', '—', '—'],
            ['Refund pelanggan (struk asli)', 'Eskalasi', 'Approve ≤Rp250rb', 'Approve >Rp250rb', 'Approve >Rp1jt', '—'],
            ['Pembelian bahan rutin / darurat', '—', '≤Rp2.000.000', '≤Rp10.000.000', '≤Rp25.000.000', '>Rp25.000.000'],
            ['Penyesuaian stok opname (variance)', '—', 'Usulkan saja', 'Verifikasi', 'Approve ≤Rp2jt', 'Approve >Rp2jt'],
            ['Perubahan harga jual & resep baku', '—', '—', 'Konsultasi', 'Review', 'Approve Wajib'],
            ['Rekrutmen & PHK / Perubahan gaji', '—', 'Usulkan', 'Review', 'Verifikasi', 'Approve Wajib'],
          ],
        },
      },
      {
        heading: '8.2 Matriks RACI Proses Kritis',
        content: [
          'Keterangan: R = Responsible (pelaksana), A = Accountable (pemilik akhir/tunggal), C = Consulted (dimintai masukan), I = Informed (diberi informasi). Tidak boleh ada dua peran memegang huruf A pada satu aktivitas.',
        ],
        table: {
          headers: ['Proses Kritis', 'Owner/GM', 'Ops/OM', 'Finance', 'Proc/WH', 'HR', 'IT'],
          rows: [
            ['Peluncuran Menu & Resep', 'A', 'C', 'C (HPP)', 'C (Bahan)', 'I', 'I'],
            ['Pembelian (PO) & Penerimaan', 'I', 'R (PR)', 'C (3-Way)', 'A / R', '—', '—'],
            ['Tutup Kasir Harian (Closing)', 'I', 'R', 'A (Rekon)', '—', '—', 'I'],
            ['Stok Opname & Variance', 'I', 'R (Hitung)', 'C (Nilai)', 'A', '—', '—'],
            ['Penggajian (Payroll)', 'A', 'C (Shift)', 'R (Bayar)', '—', 'R (Hitung)', 'I'],
            ['Manajemen Akses & Offboarding', 'I', 'I', 'I', '—', 'R (Trigger)', 'A / R'],
          ],
        },
      },
    ],
  },
  {
    code: 'F1-D09',
    number: 9,
    title: 'Corporate Governance Framework',
    part: 'Part II — Enterprise Organization & Management System',
    bab: 'BAB 8',
    stage: 'Tahap 3 — Organization Design',
    owner: 'Owner / Internal Audit',
    summary: 'Kerangka tata kelola perusahaan mencakup kebijakan keuangan, pengadaan, inventori, SDM, informasi, dan pencegahan konflik kepentingan.',
    dependencies: ['F1-D08'],
    defaultStatus: 'Completed',
    sections: [
      {
        heading: '9.1 Prinsip Pemisahan Tugas (Segregation of Duties)',
        content: [
          'Tata kelola korporasi yang sehat pada bisnis FnB berfokus pada satu aturan emas: tidak boleh ada satu orang yang menguasai seluruh rantai transaksi dari awal hingga akhir (memesan, menerima barang, dan membayar; atau menerima uang kas, membatalkan transaksi, dan menyetujui selisih kas).',
        ],
        table: {
          headers: ['Area Governance', 'Risiko Fraud / Konflik Kepentingan', 'Kebijakan Wajib'],
          rows: [
            ['Financial Governance', 'Penggelapan kas atau manipulasi laporan laba rugi.', 'Blind cash count, rekonsiliasi bank terpisah, penguncian periode bulanan.'],
            ['Procurement Governance', 'Vendor milik kerabat/staf, mark-up harga, barang fiktif.', 'Deklarasi konflik kepentingan, pemisahan PO vs GRN vs Bayar, verifikasi rekening ganda.'],
            ['Inventory Governance', 'Pencurian bahan baku mahal (biji kopi, susu, sirup).', 'Saldo stok append-only, opname 2 orang, approval hapus stok oleh GM/Finance.'],
            ['HR Governance', 'Karyawan fiktif (ghost employee) & manipulasi lembur.', 'Data tunggal Employee Master, persetujuan ganda payroll, audit kehadiran berkala.'],
            ['Information Governance', 'Akses data pelanggan tanpa izin & penghapusan log.', 'Kepatuhan UU PDP, hak akses minimum (RBAC), backup otomatis harian, audit log immutable.'],
          ],
        },
      },
    ],
  },
  {
    code: 'F1-D10',
    number: 10,
    title: 'Enterprise Process Map',
    part: 'Part III — Business Process Architecture',
    bab: 'BAB 9',
    stage: 'Tahap 4 — Process Architecture',
    owner: 'Operations Manager',
    summary: 'Peta proses bisnis Level 0, 1, dan 2 untuk proses Management, Core, Support, dan Control beserta alur Order-to-Cash.',
    dependencies: ['F1-D03', 'F1-D07'],
    defaultStatus: 'Completed',
    sections: [
      {
        heading: '10.1 Peta Proses Perusahaan (Level 0 & Level 1)',
        content: [
          'Seluruh aktivitas perusahaan dikelompokkan ke dalam empat kategori utama agar jelas mana proses pencipta nilai langsung (Core), pengarah (Management), pendukung (Support), dan pengaman risiko (Control). Daftar lengkap 15 atribut tiap proses tersedia di tab "Peta Proses".',
        ],
        diagramId: 'enterprise-process-map',
      },
      {
        heading: '10.2 Flowchart Proses Harian Kritis (Order-to-Cash)',
        content: [
          'Alur di bawah ini menjadi dasar langsung perancangan antarmuka POS, aturan PIN otorisasi, mode offline, dan alur tutup kasir di Fase 2.',
        ],
        diagramId: 'process-flowchart-otc',
      },
    ],
  },
  {
    code: 'F1-D11',
    number: 11,
    title: 'Process Governance Framework',
    part: 'Part III — Business Process Architecture',
    bab: 'BAB 10',
    stage: 'Tahap 4 — Process Architecture',
    owner: 'General Manager',
    summary: 'Tata kelola pengelolaan proses, kepemilikan SOP, kontrol perubahan (change management), aturan bisnis, dan audit kepatuhan.',
    dependencies: ['F1-D10'],
    defaultStatus: 'Completed',
    sections: [
      {
        heading: '11.1 Standar Siklus Hidup SOP & Business Rules',
        content: [
          'SOP bukan dokumen mati yang disimpan di lemari. Setiap SOP menggunakan kode unik SOP-xxx-nnn, terhubung ke aturan bisnis BR-xxx-nn, memiliki pemilik proses, tanggal efektif, dan jadwal tinjauan ulang berkala.',
        ],
        table: {
          headers: ['Elemen Tata Kelola', 'Mekanisme Pengelolaan', 'Frekuensi Tinjauan'],
          rows: [
            ['Process Ownership', 'Setiap proses wajib memiliki tepat satu Process Owner (jabatan, bukan nama orang).', 'Saat struktur berubah'],
            ['SOP Approval', 'Draft oleh Process Owner → Review Finance/QA → Pengesahan GM/Owner.', 'Sebelum berlaku'],
            ['SOP Versioning', 'Perubahan disimpan sebagai versi baru (v1.1, v2.0); versi lama diarsipkan.', 'Setiap revisi'],
            ['Process Compliance', 'Audit lapangan (checklist outlet) & tinjauan log exception sistem.', 'Bulanan'],
            ['Change Management', 'Sosialisasi & pelatihan ulang barista sebelum SOP baru diwajibkan.', 'Min. 7 hari sebelum aktif'],
          ],
        },
      },
    ],
  },
  {
    code: 'F1-D12',
    number: 12,
    title: 'As-Is Assessment',
    part: 'Part IV — Business Requirement Discovery',
    bab: 'BAB 11',
    stage: 'Tahap 1 — Discovery',
    owner: 'Lead Consultant',
    summary: 'Kerangka penilaian kondisi bisnis saat ini (As-Is) mencakup maturitas operasional, organisasi, keuangan, dan kesiapan digital.',
    dependencies: ['Discovery D01–D20'],
    defaultStatus: 'Needs Validation',
    sections: [
      {
        heading: '12.1 Pemisahan Fakta, Asumsi & Bukti As-Is',
        content: [
          'Sesuai aturan integritas Fase 1, tidak ada klaim masalah bisnis yang boleh disimpulkan tanpa bukti aktual dari wawancara atau data perusahaan. Tabel berikut menampilkan dimensi yang akan dinilai setelah kuesioner Discovery selesai.',
        ],
        table: {
          headers: ['Dimensi Assessment', 'Status Bukti Saat Ini', 'Pertanyaan Validasi Utama'],
          rows: [
            ['Business Capability & Model', '[BELUM TERSEDIA]', 'Apakah sumber pendapatan dan biaya per kanal sudah dipisahkan?'],
            ['Operational Maturity', '[BELUM TERSEDIA]', 'Apakah resep baku dan SOP tertulis digunakan konsisten di semua shift?'],
            ['Organization Maturity', '[BELUM TERSEDIA]', 'Apakah setiap peran memiliki batas wewenang jelas tanpa tumpang tindih?'],
            ['Financial Management', '[BELUM TERSEDIA]', 'Seberapa cepat laporan laba rugi akurat tersedia setelah akhir bulan?'],
            ['Inventory & Procurement', '[BELUM TERSEDIA]', 'Apakah selisih stok aktual vs pemakaian resep diketahui per minggu?'],
            ['Digital Readiness', '[BELUM TERSEDIA]', 'Apakah outlet memiliki internet stabil & perangkat kasir memadai?'],
          ],
        },
      },
    ],
  },
  {
    code: 'F1-D13',
    number: 13,
    title: 'Gap Analysis',
    part: 'Part IV — Business Requirement Discovery',
    bab: 'BAB 11',
    stage: 'Tahap 1 — Discovery',
    owner: 'Business Process Analyst',
    summary: 'Analisis kesenjangan umum industri kopi Indonesia (As-Is Tipikal vs To-Be Target) sebagai hipotesis awal yang wajib divalidasi.',
    dependencies: ['F1-D12'],
    defaultStatus: 'Needs Validation',
    sections: [
      {
        heading: '13.1 Hipotesis Gap Umum [ASUMSI — Validasi dengan D18]',
        content: [
          'Sembari menunggu data aktual perusahaan, tabel berikut merangkum pola gap paling kritis yang menjadi alasan utama mengapa bisnis kopi memerlukan FnB Coffee BOS.',
        ],
        table: {
          headers: ['Area Bisnis', 'Kondisi As-Is Tipikal [ASUMSI]', 'Target To-Be BOS', 'Dampak Finansial'],
          rows: [
            ['Kas & Penjualan', 'Catatan terpisah, tanpa blind count, void bebas dilakukan kasir.', 'POS Offline-First, PIN void/diskon, blind count wajib.', 'Mencegah kebocoran kas langsung.'],
            ['Stok & Resep', 'Pembelian dicatat sebagai biaya langsung; stok tidak terpotong resep.', 'Stock Ledger SSOT, potong resep otomatis, waste log.', 'Mengendalikan F&B Cost % & shrinkage.'],
            ['HPP & Harga', 'Harga jual ditetapkan hanya meniru kompetitor.', 'HPP teoritis otomatis & margin jelas per kanal.', 'Menghindari produk terlaris yang merugi.'],
            ['Pelaporan Owner', 'Owner menunggu rekap manual Excel akhir bulan.', 'Dashboard harian Net Sales, ATV, Waste & Closing.', 'Keputusan korektif lebih cepat.'],
            ['Pengetahuan Tim', 'Resep & aturan berada di kepala orang kunci.', 'SOP visual, Recipe Master & onboarding standar.', 'Siap replikasi ke cabang baru.'],
          ],
        },
      },
    ],
  },
  {
    code: 'F1-D14',
    number: 14,
    title: 'To-Be Business Architecture',
    part: 'Part IV — Business Requirement Discovery',
    bab: 'BAB 12',
    stage: 'Tahap 4 — Process Architecture',
    owner: 'Enterprise Architect',
    summary: 'Rancangan kondisi masa depan perusahaan (Target Business Model, Organization, Process, Control, Data, & Digital Ecosystem).',
    dependencies: ['F1-D13'],
    defaultStatus: 'Completed',
    sections: [
      {
        heading: '14.1 Transformasi As-Is menuju To-Be',
        content: [
          'Arsitektur To-Be memastikan setiap lapisan perusahaan bergerak dari pola kerja informal dan reaktif menjadi sistematis, terukur, dan skalabel.',
        ],
        table: {
          headers: ['Dimensi', 'Dari (As-Is Informal)', 'Menuju (To-Be FnB Coffee BOS)'],
          rows: [
            ['Pengambilan Keputusan', 'Berbasis intuisi & cerita lisan', 'Berbasis data tunggal (Dashboard & KPI Registry)'],
            ['Organisasi', 'Ketergantungan tinggi pada Owner/individu', 'Delegasi terstruktur dengan batas wewenang IDR & RACI'],
            ['Kontrol Kas & Stok', 'Deteksi telat saat uang/barang habis', 'Preventif (PIN, blind count) + Detektif (variance, audit log)'],
            ['Arsitektur Data', 'Data tersebar di chat WA, Excel, dan POS', 'Single Source of Truth (Product, Employee, Stock Ledger)'],
            ['Kesiapan Ekspansi', 'Buka cabang meniru kebiasaan secara acak', 'Replikasi paket SOP, sistem modular & phase gate terukur'],
          ],
        },
      },
    ],
  },
  {
    code: 'F1-D15',
    number: 15,
    title: 'Business Requirement Registry',
    part: 'Part IV — Business Requirement Discovery',
    bab: 'BAB 13',
    stage: 'Tahap 5 — System Discovery',
    owner: 'Business System Analyst',
    summary: 'Spesifikasi lengkap 15 kebutuhan bisnis utama menggunakan prioritas MoSCoW (Must Have, Should Have, Could Have, Won\'t Have Yet).',
    dependencies: ['F1-D14'],
    defaultStatus: 'Completed',
    sections: [
      {
        heading: '15.1 Ringkasan Prioritas MoSCoW',
        content: [
          'Seluruh kebutuhan dengan atribut lengkap (ID, Nama, Deskripsi, Tujuan, Pemilik, Nilai Bisnis, Ketergantungan, Kriteria Penerimaan) tersedia secara interaktif pada tab "Kebutuhan & MVP".',
        ],
        table: {
          headers: ['Prioritas MoSCoW', 'Jumlah', 'Cakupan Utama', 'Fase Target'],
          rows: [
            ['Must Have', '10', 'RBAC, POS modifier, Offline POS, PIN void, potong resep, waste/opname, blind count, HPP dasar, ekspor CSV, dashboard.', 'Fase 2 (MVP)'],
            ['Should Have', '3', 'Procurement 3-way match, rekonsiliasi komisi agregator, roster shift & absensi.', 'Fase 3 (Operasional)'],
            ['Could Have', '1', 'Loyalty & membership digital terintegrasi.', 'Fase 4 (Optimasi)'],
            ["Won't Have Yet", '1', 'AI forecasting & arsitektur SaaS multi-tenant komersial.', 'Fase 5 (Ekspansi)'],
          ],
          numericCols: [1],
        },
      },
    ],
  },
  {
    code: 'F1-D16',
    number: 16,
    title: 'Digital Transformation Strategy',
    part: 'Part V — System Discovery & Digital Design',
    bab: 'BAB 14',
    stage: 'Tahap 5 — System Discovery',
    owner: 'Product Manager',
    summary: 'Strategi transformasi digital berbasis prinsip "Process Before Software": perbaikan proses sebelum otomatisasi.',
    dependencies: ['F1-D10', 'F1-D15'],
    defaultStatus: 'Completed',
    sections: [
      {
        heading: '16.1 Prinsip Process Before Software',
        content: [
          'Mendigitalisasi proses yang masih kacau hanya akan mempercepat lahirnya kekacauan dan data sampah. Oleh karena itu setiap proses dikelompokkan ke dalam empat tindakan transformasi:',
        ],
        table: {
          headers: ['Kategori Proses', 'Contoh Konkret di Bisnis Kopi', 'Pendekatan Implementasi'],
          rows: [
            ['Diperbaiki Dahulu (Sebelum Software)', 'Penamaan SKU/kategori menu, standar konversi satuan (kg→g, L→ml), disiplin opname.', 'Standarisasi manual & validasi awal sebelum migrasi ke sistem.'],
            ['Didigitalisasi & Diotomatisasi', 'Pemotongan stok resep, kalkulasi HPP, nomor urut tiket, ekspor penjualan, audit log.', 'Otomatis penuh oleh sistem guna menghilangkan salah hitung.'],
            ['Tetap Membutuhkan Keputusan Manusia', 'Seleksi vendor, investigasi selisih stok, penentuan promo strategis, pembinaan staf.', 'Sistem menyediakan data & alert; manusia mengambil keputusan.'],
            ['Kebutuhan Mobile & Offline', 'POS outlet (offline-first), ringkasan Owner di ponsel, approval darurat.', 'Desain responsif & sinkronisasi latar belakang yang tahan putus.'],
          ],
        },
      },
    ],
  },
  {
    code: 'F1-D17',
    number: 17,
    title: 'Application Ecosystem Map',
    part: 'Part V — System Discovery & Digital Design',
    bab: 'BAB 15',
    stage: 'Tahap 5 — System Discovery',
    owner: 'Software Solution Architect',
    summary: 'Peta ekosistem 7 kategori aplikasi (Back-Office, POS, Mobile Mgmt, Employee, Customer, Dashboard, Integration Services).',
    dependencies: ['F1-D16'],
    defaultStatus: 'Completed',
    sections: [
      {
        heading: '17.1 Diagram Ekosistem Aplikasi',
        content: [
          'Seluruh aplikasi terhubung ke satu lapisan platform bersama (P01–P06) dan satu basis data tunggal (SSOT) sehingga tidak terjadi pulau data antar-aplikasi.',
        ],
        diagramId: 'application-ecosystem',
        table: {
          headers: ['Aplikasi', 'Pengguna Utama', 'Fungsi Inti', 'Tahap Rilis'],
          rows: [
            ['POS Application', 'Cashier, Supervisor', 'Transaksi cepat, offline-first, cetak struk/tiket, PIN void.', 'Fase 2 (MVP)'],
            ['Web Back-Office', 'OM, Finance, Proc, WH, HR', 'Master data, resep, HPP, stok ledger, closing, ekspor.', 'Fase 2 (MVP)'],
            ['Reporting / Owner Dashboard', 'Owner, Director, GM', 'Ringkasan Net Sales, ATV, Top Menu, waste & pengecualian.', 'Fase 2 (MVP)'],
            ['Integration Services', 'Sistem Eksternal', 'Payment/QRIS, agregator delivery, ekspor akuntansi, notifikasi.', 'Bertahap Fase 2–3'],
            ['Mobile Management App', 'Area Mgr, Ops Mgr, Owner', 'Approval cepat & skor inspeksi lapangan di ponsel.', 'Fase 3'],
            ['Employee Application', 'Barista, Crew Outlet', 'Absensi, lihat roster shift, slip gaji & modul SOP.', 'Fase 3–4'],
            ['Customer Application', 'Pelanggan Akhir', 'Order mandiri, poin loyalitas & voucher.', 'Fase 4'],
          ],
        },
      },
    ],
  },
  {
    code: 'F1-D18',
    number: 18,
    title: 'Business Module Registry',
    part: 'Part V — System Discovery & Digital Design',
    bab: 'BAB 16',
    stage: 'Tahap 5 — System Discovery',
    owner: 'Product Manager',
    summary: 'Master daftar 26 Modul Bisnis (M01–M26) dan 6 Modul Platform (P01–P06) beserta klasifikasi Core/Supporting/Optional/Advanced/Future.',
    dependencies: ['F1-D15', 'F1-D17'],
    defaultStatus: 'Completed',
    sections: [
      {
        heading: '18.1 Distribusi Klasifikasi 26 Modul Bisnis',
        content: [
          'Registri interaktif lengkap M01–M26 dan P01–P06 (tujuan, fitur, ketergantungan, aturan bisnis, KPI, dan data wajib) dapat difilter berdasarkan kategori dan fase pada menu "Modul Bisnis".',
        ],
        table: {
          headers: ['Kategori', 'ID Modul', 'Penjelasan Strategis'],
          rows: [
            ['Core (9 Modul)', 'M02, M03, M04, M05, M06, M07, M09, M22, M24', 'Tulang punggung transaksi, resep, stok, closing & visibilitas Owner.'],
            ['Supporting (8 Modul)', 'M01, M08, M12, M14, M15, M21, M23, M25', 'Penguat tata kelola, pengadaan, SDM, kanal, profitabilitas & audit.'],
            ['Optional (7 Modul)', 'M10, M11, M13, M17, M18, M19, M20', 'Diaktifkan sesuai format usaha (mis. M11 hanya jika ada central kitchen/roastery).'],
            ['Advanced (1 Modul)', 'M16', 'Payroll & kalkulasi pajak/BPJS otomatis saat jumlah karyawan sudah besar.'],
            ['Future (1 Modul)', 'M26', 'Ekspansi waralaba & manajemen mitra jangka panjang.'],
          ],
        },
        callout: {
          label: 'CATATAN KONSISTENSI',
          text: 'Total seluruh registry tetap tepat 26 modul unik (M01 s.d. M26) tanpa duplikasi maupun modul hilang. Jangan mengaktifkan seluruh 26 modul pada rilis pertama.',
        },
      },
    ],
  },
  {
    code: 'F1-D19',
    number: 19,
    title: 'Initial Data Dictionary',
    part: 'Part V — System Discovery & Digital Design',
    bab: 'BAB 17',
    stage: 'Tahap 5 — System Discovery',
    owner: 'Database Architect',
    summary: 'Fondasi 15 Master Data, Data Relationship Diagram (ERD), dan penegakan prinsip Single Source of Truth (SSOT).',
    dependencies: ['F1-D18'],
    defaultStatus: 'Completed',
    sections: [
      {
        heading: '19.1 Diagram Relasi Data Inti (ERD)',
        content: [
          'Tiga pilar SSOT yang wajib dijaga ketat dari duplikasi adalah: (1) Product Master (MD-06), (2) Employee Master (MD-04), dan (3) Stock Ledger (MD-15). Seluruh 15 entitas dapat diperiksa lengkap di tab "Data & Role".',
        ],
        diagramId: 'data-erd',
      },
    ],
  },
  {
    code: 'F1-D20',
    number: 20,
    title: 'Initial System Architecture',
    part: 'Part V — System Discovery & Digital Design',
    bab: 'BAB 18',
    stage: 'Tahap 5 — System Discovery',
    owner: 'Software Solution Architect',
    summary: 'Rancangan awal arsitektur sistem modular, keamanan, jejak audit tak terhapus, kebutuhan offline, dan skalabilitas.',
    dependencies: ['F1-D17', 'F1-D19'],
    defaultStatus: 'Completed',
    sections: [
      {
        heading: '20.1 System Context Architecture',
        content: [
          'Arsitektur dirancang agnostik terhadap vendor cloud agar pemilihan teknologi final (ADR-005) dapat mempertimbangkan anggaran IDR, kemampuan tim lokal, dan biaya operasional jangka panjang.',
        ],
        diagramId: 'system-context',
        table: {
          headers: ['Aspek Arsitektur', 'Prinsip Desain Wajib'],
          rows: [
            ['Gaya Arsitektur', 'Modular Monolith (ADR-001) dengan pemisahan domain jelas per modul M01–M26.'],
            ['Keamanan & Akses', 'Autentikasi aman, RBAC multi-outlet, enkripsi data in-transit (TLS) & at-rest.'],
            ['Audit Trail', 'Append-only immutable log (P03): aktor, waktu, nilai lama/baru, & alasan perubahan.'],
            ['Offline Resilience', 'Antrean lokal terenkripsi dengan idempotency key unik mencegah transaksi ganda (ADR-002).'],
            ['Backup & Recovery', 'Backup harian otomatis di lokasi terpisah & uji pemulihan berkala.'],
          ],
        },
      },
    ],
  },
  {
    code: 'F1-D21',
    number: 21,
    title: 'User Role Registry',
    part: 'Part V — System Discovery & Digital Design',
    bab: 'BAB 19',
    stage: 'Tahap 5 — System Discovery',
    owner: 'IT / Security Specialist',
    summary: 'Identifikasi 15 peran pengguna (Owner hingga System Administrator) lengkap dengan hak akses, wewenang approval, dan larangan.',
    dependencies: ['F1-D06', 'F1-D08'],
    defaultStatus: 'Completed',
    sections: [
      {
        heading: '21.1 Prinsip Hak Akses Minimum (Least Privilege)',
        content: [
          'Pengguna hanya diberikan akses yang mutlak dibutuhkan untuk pekerjaannya. Khusus System Administrator: memiliki hak konfigurasi teknis tetapi dilarang mengubah nominal transaksi maupun menghapus log audit. Matriks lengkap 15 peran tersedia di tab "Data & Role".',
        ],
      },
    ],
  },
  {
    code: 'F1-D22',
    number: 22,
    title: 'Initial UI/UX Blueprint',
    part: 'Part V — System Discovery & Digital Design',
    bab: 'BAB 20',
    stage: 'Tahap 5 — System Discovery',
    owner: 'Product Designer',
    summary: 'User journey outlet, arsitektur navigasi, konsep layar POS jam sibuk, serta pengalaman Back-Office dan Mobile.',
    dependencies: ['F1-D10', 'F1-D21'],
    defaultStatus: 'In Progress',
    sections: [
      {
        heading: '22.1 User Journey Outlet & Prinsip Desain Kasir',
        content: [
          'Di lingkungan coffee shop yang sibuk, antarmuka POS yang penuh dialog pop-up akan memperpanjang antrean. Target utama UX kasir adalah tombol besar (≥44px), kontras tinggi, pengelompokan warna kategori yang tenang, dan minimal ketukan untuk modifier kopi.',
        ],
        diagramId: 'user-journey',
        table: {
          headers: ['Antarmuka', 'Inventaris Layar Awal', 'Prioritas UX'],
          rows: [
            ['POS Application', 'Login PIN, Grid Menu & Modifier, Keranjang & Bayar, Tiket Bar, Blind Closing, Antrean Offline.', 'Kecepatan transaksi (≤15 detik), tanpa hambatan jaringan.'],
            ['Web Back-Office', 'Master Produk/Resep, Stock Ledger, Input Waste, Opname, Riwayat Order, Ekspor CSV.', 'Tabel rapi, filter cepat, peringatan jelas untuk selisih.'],
            ['Owner Dashboard', 'Ringkasan Harian (Net Sales, ATV, Transaksi), Pengecualian Void/Kas, Komparasi Outlet.', 'Dapat dibaca dalam <10 detik lewat ponsel maupun desktop.'],
          ],
        },
      },
    ],
  },
  {
    code: 'F1-D23',
    number: 23,
    title: 'Internal Control Framework',
    part: 'Part VI — System Control & Performance Foundation',
    bab: 'BAB 21',
    stage: 'Tahap 4 — Process Architecture',
    owner: 'Internal Audit / Finance',
    summary: 'Sepuluh area kontrol internal (Cash, Sales, Discount, Void, Refund, Inventory, Procurement, Access, Approval, Master Data).',
    dependencies: ['F1-D09', 'F1-D10'],
    defaultStatus: 'Completed',
    sections: [
      {
        heading: '23.1 Pertahanan Tiga Lapis (Preventive, Detective, Corrective)',
        content: [
          'Setiap risiko kebocoran dilindungi oleh tiga mekanisme: kontrol preventif (mencegah sebelum terjadi), detektif (menemukan anomali dengan cepat), dan korektif (memulihkan serta memperbaiki standar). Tabel lengkap 10 area tersedia di tab "Kontrol & Risiko".',
        ],
      },
    ],
  },
  {
    code: 'F1-D24',
    number: 24,
    title: 'Initial KPI Registry',
    part: 'Part VI — System Control & Performance Foundation',
    bab: 'BAB 22',
    stage: 'Tahap 6 — Project Planning',
    owner: 'General Manager / Finance',
    summary: '25 KPI baku dalam 6 kelompok (Sales, Financial, Inventory, Operational, HR, Customer) tanpa menetapkan target angka sembarangan.',
    dependencies: ['F1-D02', 'F1-D10'],
    defaultStatus: 'Needs Validation',
    sections: [
      {
        heading: '24.1 Disiplin Baseline Sebelum Menetapkan Target',
        content: [
          'Sesuai prinsip manajemen berbasis data, dokumen ini secara sengaja TIDAK menetapkan angka target KPI (mis. "target COGS 28%" atau "turnover <5%") sebelum perusahaan memiliki baseline historis minimal 1–3 bulan pencatatan akurat.',
          'Seluruh 25 KPI lengkap dengan kode KPI-xxx-nnn, rumus matematis, sumber data, frekuensi, dan pemilik tersedia pada tab "KPI Registry".',
        ],
      },
    ],
  },
  {
    code: 'F1-D25',
    number: 25,
    title: 'Risk Register',
    part: 'Part VI — System Control & Performance Foundation',
    bab: 'BAB 23',
    stage: 'Tahap 6 — Project Planning',
    owner: 'Risk Owner / GM',
    summary: 'Daftar 11 kategori risiko perusahaan lengkap dengan penilaian dampak, kemungkinan, tingkat risiko, mitigasi, dan pemantauan.',
    dependencies: ['F1-D23'],
    defaultStatus: 'Completed',
    sections: [
      {
        heading: '25.1 Ringkasan Risiko Kritis (Prioritas Mitigasi)',
        content: [
          'Tiga risiko dengan skor tertinggi (Critical) yang wajib diatasi terlebih dahulu melalui desain MVP Fase 2 adalah: (1) Erosi margin akibat kenaikan harga bahan & komisi (RSK-002); (2) Selisih stok & waste tidak terkontrol (RSK-004); dan (3) Ekspansi cabang sebelum sistem stabil (RSK-011). Matriks interaktif 5×5 tersedia di tab "Kontrol & Risiko".',
        ],
      },
    ],
  },
  {
    code: 'F1-D26',
    number: 26,
    title: 'MVP Scope Document',
    part: 'Project Planning & Phase Gate',
    bab: 'BAB 24',
    stage: 'Tahap 6 — Project Planning',
    owner: 'Product Manager / Owner',
    summary: 'Evaluasi 12 modul kandidat MVP dengan prinsip "Minimum Viable Product, Maximum Operational Value".',
    dependencies: ['F1-D15', 'F1-D18'],
    defaultStatus: 'Needs Validation',
    sections: [
      {
        heading: '26.1 Batasan Tegas Fase 2 (Operational MVP)',
        content: [
          'Ruang lingkup MVP dipilih secara disiplin untuk menyelesaikan masalah uang kas, kecepatan kasir, operasional offline, kontrol bahan baku/waste, dan visibilitas Owner. Fitur kompleks seperti akuntansi penuh, multi-gudang, loyalty app, AI forecasting, dan SaaS multi-tenant secara tegas dikeluarkan dari MVP. Lihat evaluasi 12 modul di tab "Kebutuhan & MVP".',
        ],
      },
    ],
  },
  {
    code: 'F1-D27',
    number: 27,
    title: 'Project Implementation Plan',
    part: 'Project Planning & Phase Gate',
    bab: 'BAB 25',
    stage: 'Tahap 6 — Project Planning',
    owner: 'Project Manager',
    summary: 'Rencana proyek implementasi Fase 2: organisasi tim, WBS, milestone, kerangka anggaran [ASUMSI], komunikasi, dan manajemen perubahan.',
    dependencies: ['F1-D26'],
    defaultStatus: 'Needs Validation',
    sections: [
      {
        heading: '27.1 Work Breakdown Structure (WBS) Indikatif [ASUMSI — 12–16 Minggu]',
        content: [
          'Estimasi durasi di bawah ini merupakan asumsi awal untuk tim ramping dan sangat bergantung pada kesiapan data master (menu, resep, satuan) dari pihak perusahaan.',
        ],
        table: {
          headers: ['Tahap / Milestone', 'Durasi [ASUMSI]', 'Deliverable Utama', 'Kriteria Selesai'],
          rows: [
            ['M1. Persiapan & Data Cleansing', 'Minggu 1–2', 'Validasi Discovery, finalisasi ADR-005, perapihan Product/Recipe Master.', 'Master data 100% bebas duplikasi.'],
            ['M2. Pengembangan Inti & SSOT', 'Minggu 3–7', 'RBAC, Outlet, Menu/Resep, Stock Ledger append-only, API inti.', 'Uji unit & alur stok lulus.'],
            ['M3. POS Offline-First & Closing', 'Minggu 8–11', 'Antarmuka POS, sinkronisasi offline, PIN void, blind count, ekspor CSV.', 'Uji putus jaringan 30 menit lulus.'],
            ['M4. Pilot 1 Outlet (UAT)', 'Minggu 12–14', 'Uji coba paralel di 1 outlet aktif, pelatihan barista & kasir.', 'Selisih kas & sync 0 error kritis.'],
            ['M5. Rollout & Evaluasi', 'Minggu 15–16', 'Aktivasi cabang lain (bila multi-outlet) & serah terima operasi.', 'Dashboard aktif & tim mandiri.'],
          ],
        },
      },
      {
        heading: '27.2 Kerangka Anggaran Awal [ASUMSI — Wajib Validasi Vendor]',
        content: [
          'Jangan menetapkan angka anggaran final tanpa penawaran resmi vendor/tim developer dan audit perangkat outlet. Komponen biaya yang wajib dievaluasi meliputi: (1) Pengembangan/lisensi perangkat lunak MVP; (2) Perangkat keras outlet (tablet/POS, printer thermal 58mm/80mm, laci kas, router cadangan); (3) Infrastruktur cloud & backup bulanan; (4) Pelatihan, migrasi data, dan dana cadangan kontingensi 15–20%.',
        ],
      },
    ],
  },
  {
    code: 'F1-D28',
    number: 28,
    title: 'Architecture Decision Records',
    part: 'Project Planning & Phase Gate',
    bab: 'BAB 26',
    stage: 'Tahap 6 — Project Planning',
    owner: 'Software Solution Architect',
    summary: 'Catatan 6 keputusan arsitektur awal (ADR-001 s.d. ADR-006) lengkap dengan opsi, alasan, konsekuensi, dan status.',
    dependencies: ['F1-D20', 'F1-D26'],
    defaultStatus: 'Completed',
    sections: [
      {
        heading: '28.1 Ringkasan ADR Awal',
        content: [
          'Setiap keputusan arsitektur bersifat hidup dan dapat ditinjau ulang bila ditemukan fakta baru pada tahap implementasi. Detail lengkap ADR-001 hingga ADR-006 tersedia pada tab "Kebutuhan & MVP".',
        ],
        table: {
          headers: ['ID', 'Keputusan Arsitektur', 'Status'],
          rows: [
            ['ADR-001', 'Modular Monolith untuk Fase 2–3', 'Accepted'],
            ['ADR-002', 'Offline-First POS dengan Idempotency Key', 'Accepted'],
            ['ADR-003', 'Append-Only Stock Ledger sebagai SSOT', 'Accepted'],
            ['ADR-004', 'Penundaan Akuntansi Penuh; Ekspor Terstruktur di MVP', 'Proposed'],
            ['ADR-005', 'Seleksi Tumpukan Teknologi Agnostik Berbasis Kriteria', 'Needs Review'],
            ['ADR-006', 'Penundaan AI Forecasting & SaaS Multi-Tenant ke Fase 5', 'Accepted'],
          ],
        },
      },
    ],
  },
  {
    code: 'F1-D29',
    number: 29,
    title: 'Phase 1 Readiness Checklist',
    part: 'Project Planning & Phase Gate',
    bab: 'BAB 27',
    stage: 'Tahap 7 — Quality Assurance',
    owner: 'Owner / Lead Consultant',
    summary: 'Evaluasi 16 indikator gerbang kesiapan (Phase Gate) sebelum proyek diizinkan melangkah ke Fase 2 — Operational MVP.',
    dependencies: ['F1-D01 s.d. F1-D28'],
    defaultStatus: 'In Progress',
    sections: [
      {
        heading: '29.1 Prinsip Gerbang Persetujuan (Phase Gate)',
        content: [
          'Sesuai instruksi Master Prompt: Fase 1 DILARANG dinyatakan selesai apabila deliverable kritis masih berstatus Blocked, Needs Validation, atau belum disetujui manajemen. Perbarui dan pantau ke-16 indikator pada tab "Readiness & Handover".',
        ],
      },
    ],
  },
  {
    code: 'F1-D30',
    number: 30,
    title: 'Phase 2 Handover Document',
    part: 'Project Planning & Phase Gate',
    bab: 'BAB 27',
    stage: 'Tahap 7 — Quality Assurance',
    owner: 'Lead Consultant → Project Lead Fase 2',
    summary: 'Dokumen serah terima resmi dari tim Discovery & Design (Fase 1) kepada tim implementasi Operational MVP (Fase 2).',
    dependencies: ['F1-D29'],
    defaultStatus: 'Blocked',
    sections: [
      {
        heading: '30.1 Syarat Mutlak Sebelum Handover Resmi',
        content: [
          'Dokumen ini saat ini berstatus [Blocked] sampai empat syarat kunci dipenuhi oleh manajemen perusahaan: (1) Pengisian minimal parameter Discovery prioritas Tinggi (D01, D03–D05, D07–D09, D12–D16, D18); (2) Pemilihan skala organisasi (Single / Multi / Enterprise); (3) Penetapan batas persetujuan nominal Rupiah (IDR); dan (4) Tanda tangan persetujuan ruang lingkup MVP serta anggaran awal.',
        ],
        table: {
          headers: ['Paket Handover ke Fase 2', 'Referensi Dokumen', 'Catatan Implementasi'],
          rows: [
            ['Ruang Lingkup & Kriteria Terima MVP', 'F1-D15, F1-D26', 'Dilarang menambah fitur luar MVP tanpa Change Request tertulis.'],
            ['Peta Proses & Aturan Bisnis Kritis', 'F1-D10, F1-D11, F1-D23', 'Validasi konversi satuan & alur void sebelum coding.'],
            ['Skema Awal, SSOT & Konteks Sistem', 'F1-D19, F1-D20, F1-D28', 'Patuhi ADR-001 (Modular), ADR-002 (Offline), ADR-003 (Stock Ledger).'],
            ['Daftar Peran & Hak Akses', 'F1-D21', 'Pastikan System Admin tidak dapat menghapus audit log.'],
            ['Baseline KPI & Daftar Risiko', 'F1-D24, F1-D25', 'Uji pilot 1 outlet sebelum rollout ke seluruh cabang.'],
          ],
        },
      },
    ],
  },
];
