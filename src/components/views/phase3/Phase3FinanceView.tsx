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
        <p className="text-xs font-medium text-[#0064D9]">
          PART II (Bab 5–14) · F3-D05 · F3-D06 · F3-D07 · M22 & M23
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-[#1D2D3E] mt-1">
          Financial Management, COA & Accounting Integration
        </h1>
        <p className="text-sm text-[#475E75] mt-1 max-w-[70ch]">
          Struktur akun Indonesia (IDR), 18 pemetaan jurnal otomatis dari POS/gudang/produksi/payroll/loyalty tanpa jurnal ganda, serta kontrol closing dan period lock.
        </p>
      </div>

      {/* 20 Functions Grid */}
      <div className="bg-white border border-[#D5DADD] rounded-lg p-5">
        <h2 className="text-base font-semibold text-[#1D2D3E]">20 Fungsi Keuangan Enterprise (Bagian 5.1)</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 mt-4 text-xs text-[#2B3C4E]">
          {FINANCIAL_FUNCTIONS.map((f) => (
            <p key={f} className="py-1.5 px-2.5 border border-[#EAECEE] rounded-sm bg-[#F5F6F7]">
              {f}
            </p>
          ))}
        </div>
        <p className="text-[11px] text-[#B44B00] mt-3">
          [VALIDASI] Perlakuan pajak (PPN, PB1/Pajak Restoran Daerah, PPh 23/4(2)) dan kebijakan PSAK wajib dikonfirmasi bersama konsultan pajak/akuntan publik.
        </p>
      </div>

      <MermaidDiagram diagram={r2rDiagram} />

      {/* Chart of Accounts */}
      <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#D5DADD] space-y-3">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-[#1D2D3E]">
                Chart of Accounts — Indonesia IDR ({filteredCoa.length} / {PHASE3_COA_ACCOUNTS.length} Akun)
              </h2>
              <p className="text-xs text-[#556B82] mt-0.5">
                Menjadi kerangka tunggal untuk P&L per outlet, P&L konsolidasi, Neraca, dan Cash Flow.
              </p>
            </div>
            <div className="relative w-full md:w-64">
              <Search className="w-4 h-4 text-[#556B82] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari kode atau nama akun..."
                className="w-full pl-9 pr-3 py-1.5 text-xs border border-[#A9B4BE] rounded-md bg-white text-[#1D2D3E] focus:outline-none focus:border-[#0064D9]"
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
                    ? 'border-[#0064D9] bg-[#EBF5FF] text-[#0064D9] font-semibold'
                    : 'border-[#D5DADD] bg-white text-[#475E75] hover:bg-[#EAECEE]'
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
              <tr className="bg-[#F5F6F7] border-b border-[#D5DADD]">
                <th className="px-4 py-2.5 font-semibold text-[#1D2D3E] whitespace-nowrap">Kode</th>
                <th className="px-4 py-2.5 font-semibold text-[#1D2D3E]">Nama Akun</th>
                <th className="px-4 py-2.5 font-semibold text-[#1D2D3E] whitespace-nowrap">Kategori</th>
                <th className="px-4 py-2.5 font-semibold text-[#1D2D3E] whitespace-nowrap">Saldo Normal</th>
                <th className="px-4 py-2.5 font-semibold text-[#1D2D3E] whitespace-nowrap">Per Outlet</th>
                <th className="px-4 py-2.5 font-semibold text-[#1D2D3E]">Catatan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D5DADD]">
              {filteredCoa.map((a) => (
                <tr key={a.code} className="hover:bg-[#F5F6F7]">
                  <td className="px-4 py-2.5 font-mono font-semibold text-[#0064D9] whitespace-nowrap tabular-nums">{a.code}</td>
                  <td className="px-4 py-2.5 font-medium text-[#1D2D3E]">{a.name}</td>
                  <td className="px-4 py-2.5 text-[#475E75] whitespace-nowrap">
                    {a.category} · <span className="text-[#556B82]">{a.subCategory}</span>
                  </td>
                  <td className="px-4 py-2.5 font-mono text-[11px] text-[#2B3C4E] whitespace-nowrap">{a.normalBalance}</td>
                  <td className="px-4 py-2.5 whitespace-nowrap">
                    <span className={a.outletScoped ? 'text-[#256F3A] font-medium' : 'text-[#556B82]'}>
                      {a.outletScoped ? 'Ya' : 'Pusat / PT'}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-[#475E75]">{a.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 18 Accounting Integration Mappings */}
      <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#D5DADD]">
          <h2 className="text-base font-semibold text-[#1D2D3E]">
            18 Pemetaan Jurnal Integrasi Otomatis (Bagian 9.1)
          </h2>
          <p className="text-xs text-[#556B82] mt-0.5">
            Setiap jurnal wajib merujuk dokumen sumber unik (source_type, source_id) agar tidak pernah terjadi jurnal ganda.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#F5F6F7] border-b border-[#D5DADD]">
                <th className="px-4 py-2.5 font-semibold text-[#1D2D3E] whitespace-nowrap">ID / Sumber</th>
                <th className="px-4 py-2.5 font-semibold text-[#1D2D3E]">Transaksi Bisnis</th>
                <th className="px-4 py-2.5 font-semibold text-[#1D2D3E]">Debit</th>
                <th className="px-4 py-2.5 font-semibold text-[#1D2D3E]">Kredit</th>
                <th className="px-4 py-2.5 font-semibold text-[#1D2D3E] whitespace-nowrap">Trigger</th>
                <th className="px-4 py-2.5 font-semibold text-[#1D2D3E]">Kontrol</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D5DADD]">
              {PHASE3_ACCOUNTING_MAPPINGS.map((m) => (
                <tr key={m.id} className="hover:bg-[#F5F6F7] align-top">
                  <td className="px-4 py-2.5 whitespace-nowrap">
                    <p className="font-mono font-semibold text-[#0064D9]">{m.id}</p>
                    <p className="text-[11px] text-[#556B82]">{m.sourceModule}</p>
                  </td>
                  <td className="px-4 py-2.5 font-medium text-[#1D2D3E]">{m.transaction}</td>
                  <td className="px-4 py-2.5 font-mono text-[11px] text-[#256F3A]">{m.debitAccount}</td>
                  <td className="px-4 py-2.5 font-mono text-[11px] text-[#0064D9]">{m.creditAccount}</td>
                  <td className="px-4 py-2.5 text-[#475E75] whitespace-nowrap">{m.trigger}</td>
                  <td className="px-4 py-2.5 text-[#2B3C4E]">{m.controlNote}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
