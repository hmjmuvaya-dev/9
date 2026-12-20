import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import {
  PHASE3_ACCOUNTING_MAPPINGS,
  PHASE3_COA_ACCOUNTS,
} from '../../../data/phase3/domainsF3';
import { PHASE3_DIAGRAMS } from '../../../data/phase3/diagramsF3';
import { MermaidDiagram } from '../../MermaidDiagram';
import type { Phase3CoaAccount } from '../../../types/phase3';

type CoaCat = 'ALL' | Phase3CoaAccount['category'];

const COA_CATS: CoaCat[] = ['ALL', 'Asset', 'Liability', 'Equity', 'Revenue', 'COGS', 'OpEx'];

const FINANCIAL_FUNCTIONS = [
  '1. Chart of Accounts', '2. General Ledger', '3. Journal Entry', '4. Accounts Receivable',
  '5. Accounts Payable', '6. Cash Management', '7. Bank Reconciliation', '8. Payment Reconciliation',
  '9. Tax Configuration [VALIDASI]', '10. Fixed Asset Management', '11. Depreciation', '12. Cost Center',
  '13. Budget Management', '14. Financial Reporting', '15. Profit & Loss', '16. Balance Sheet',
  '17. Cash Flow Statement', '18. Outlet Profitability', '19. Consolidated Financial Reporting', '20. Financial Closing',
];

export function Phase3FinanceView() {
  const [coaCat, setCoaCat] = useState<CoaCat>('ALL');
  const [search, setSearch] = useState('');

  const r2rDiagram = PHASE3_DIAGRAMS.find((d) => d.id === 'f3-record-to-report')!;

  const filteredCoa = useMemo(() => {
    const q = search.trim().toLowerCase();
    return PHASE3_COA_ACCOUNTS.filter((a) => {
      const matchCat = coaCat === 'ALL' || a.category === coaCat;
      const matchQ =
        !q ||
        a.code.toLowerCase().includes(q) ||
        a.name.toLowerCase().includes(q) ||
        a.subCategory.toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [coaCat, search]);

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-medium text-[#6F3E1D]">
          PART II (Bab 5–14) · F3-D05 · F3-D06 · F3-D07 · M22 & M23
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-[#17191C] mt-1">
          Financial Management, COA & Accounting Integration
        </h1>
        <p className="text-sm text-[#525866] mt-1 max-w-[70ch]">
          Struktur akun Indonesia (IDR), 18 pemetaan jurnal otomatis dari POS/gudang/produksi/payroll/loyalty tanpa jurnal ganda, serta kontrol closing dan period lock.
        </p>
      </div>

      {/* 20 Functions Grid */}
      <div className="bg-white border border-[#E4E7EC] rounded-lg p-5">
        <h2 className="text-base font-semibold text-[#17191C]">20 Fungsi Keuangan Enterprise (Bagian 5.1)</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 mt-4 text-xs text-[#374151]">
          {FINANCIAL_FUNCTIONS.map((f) => (
            <p key={f} className="py-1.5 px-2.5 border border-[#F2F4F7] rounded-sm bg-[#FAFAFB]">
              {f}
            </p>
          ))}
        </div>
        <p className="text-[11px] text-[#B45309] mt-3">
          [VALIDASI] Perlakuan pajak (PPN, PB1/Pajak Restoran Daerah, PPh 23/4(2)) dan kebijakan PSAK wajib dikonfirmasi bersama konsultan pajak/akuntan publik.
        </p>
      </div>

      <MermaidDiagram diagram={r2rDiagram} />

      {/* Chart of Accounts */}
      <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E4E7EC] space-y-3">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-[#17191C]">
                Chart of Accounts — Indonesia IDR ({filteredCoa.length} / {PHASE3_COA_ACCOUNTS.length} Akun)
              </h2>
              <p className="text-xs text-[#6E7687] mt-0.5">
                Menjadi kerangka tunggal untuk P&L per outlet, P&L konsolidasi, Neraca, dan Cash Flow.
              </p>
            </div>
            <div className="relative w-full md:w-64">
              <Search className="w-4 h-4 text-[#6E7687] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari kode atau nama akun..."
                className="w-full pl-9 pr-3 py-1.5 text-xs border border-[#CBD2D9] rounded-md bg-white text-[#17191C] focus:outline-none focus:border-[#6F3E1D]"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {COA_CATS.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCoaCat(cat)}
                className={`px-2.5 py-1 text-[11px] rounded-sm border transition-colors cursor-pointer whitespace-nowrap ${
                  coaCat === cat
                    ? 'border-[#6F3E1D] bg-[#F7F1EC] text-[#6F3E1D] font-semibold'
                    : 'border-[#E4E7EC] bg-white text-[#525866] hover:bg-[#F2F4F7]'
                }`}
              >
                {cat === 'ALL' ? 'Semua Kategori' : cat}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#FAFAFB] border-b border-[#E4E7EC]">
                <th className="px-4 py-2.5 font-semibold text-[#17191C] whitespace-nowrap">Kode</th>
                <th className="px-4 py-2.5 font-semibold text-[#17191C]">Nama Akun</th>
                <th className="px-4 py-2.5 font-semibold text-[#17191C] whitespace-nowrap">Kategori</th>
                <th className="px-4 py-2.5 font-semibold text-[#17191C] whitespace-nowrap">Saldo Normal</th>
                <th className="px-4 py-2.5 font-semibold text-[#17191C] whitespace-nowrap">Per Outlet</th>
                <th className="px-4 py-2.5 font-semibold text-[#17191C]">Catatan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E7EC]">
              {filteredCoa.map((a) => (
                <tr key={a.code} className="hover:bg-[#FAFAFB]">
                  <td className="px-4 py-2.5 font-mono font-semibold text-[#6F3E1D] whitespace-nowrap tabular-nums">{a.code}</td>
                  <td className="px-4 py-2.5 font-medium text-[#17191C]">{a.name}</td>
                  <td className="px-4 py-2.5 text-[#525866] whitespace-nowrap">
                    {a.category} · <span className="text-[#6E7687]">{a.subCategory}</span>
                  </td>
                  <td className="px-4 py-2.5 font-mono text-[11px] text-[#374151] whitespace-nowrap">{a.normalBalance}</td>
                  <td className="px-4 py-2.5 whitespace-nowrap">
                    <span className={a.outletScoped ? 'text-[#166534] font-medium' : 'text-[#6E7687]'}>
                      {a.outletScoped ? 'Ya' : 'Pusat / PT'}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-[#525866]">{a.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 18 Accounting Integration Mappings */}
      <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E4E7EC]">
          <h2 className="text-base font-semibold text-[#17191C]">
            18 Pemetaan Jurnal Integrasi Otomatis (Bagian 9.1)
          </h2>
          <p className="text-xs text-[#6E7687] mt-0.5">
            Setiap jurnal wajib merujuk dokumen sumber unik (source_type, source_id) agar tidak pernah terjadi jurnal ganda.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#FAFAFB] border-b border-[#E4E7EC]">
                <th className="px-4 py-2.5 font-semibold text-[#17191C] whitespace-nowrap">ID / Sumber</th>
                <th className="px-4 py-2.5 font-semibold text-[#17191C]">Transaksi Bisnis</th>
                <th className="px-4 py-2.5 font-semibold text-[#17191C]">Debit</th>
                <th className="px-4 py-2.5 font-semibold text-[#17191C]">Kredit</th>
                <th className="px-4 py-2.5 font-semibold text-[#17191C] whitespace-nowrap">Trigger</th>
                <th className="px-4 py-2.5 font-semibold text-[#17191C]">Kontrol</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E7EC]">
              {PHASE3_ACCOUNTING_MAPPINGS.map((m) => (
                <tr key={m.id} className="hover:bg-[#FAFAFB] align-top">
                  <td className="px-4 py-2.5 whitespace-nowrap">
                    <p className="font-mono font-semibold text-[#6F3E1D]">{m.id}</p>
                    <p className="text-[11px] text-[#6E7687]">{m.sourceModule}</p>
                  </td>
                  <td className="px-4 py-2.5 font-medium text-[#17191C]">{m.transaction}</td>
                  <td className="px-4 py-2.5 font-mono text-[11px] text-[#166534]">{m.debitAccount}</td>
                  <td className="px-4 py-2.5 font-mono text-[11px] text-[#1D4ED8]">{m.creditAccount}</td>
                  <td className="px-4 py-2.5 text-[#525866] whitespace-nowrap">{m.trigger}</td>
                  <td className="px-4 py-2.5 text-[#374151]">{m.controlNote}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
