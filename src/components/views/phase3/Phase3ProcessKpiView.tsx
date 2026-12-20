import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import {
  PHASE3_BUSINESS_RULES,
  PHASE3_KPIS,
  PHASE3_PROCESSES,
  PHASE3_SOPS,
} from '../../../data/phase3/processSopRulesKpiF3';
import { PHASE3_DIAGRAMS } from '../../../data/phase3/diagramsF3';
import { MermaidDiagram } from '../../MermaidDiagram';
import type { Phase3Kpi } from '../../../types/phase3';

type SubTab = 'process' | 'sop' | 'rules' | 'kpi';

const KPI_CATS: Array<'ALL' | Phase3Kpi['category']> = [
  'ALL',
  'Financial',
  'HR & Payroll',
  'Customer & Loyalty',
  'Marketing',
  'Multi-Outlet',
  'Production & Roastery',
];

const ROLE_DASHBOARDS = [
  { role: 'Dashboard Owner', metrics: 'Net Sales · Gross Margin · Prime Cost · Operating Profit · Cash Position · Outlet Ranking · Financial/Inventory Alerts · Payroll Cost · Customer Retention' },
  { role: 'Dashboard Finance', metrics: 'Revenue · COGS · Gross Profit · OpEx · Net Profit · Cash Flow · AP/AR · Budget vs Actual · Closing Status' },
  { role: 'Dashboard HR', metrics: 'Total Employees · Payroll Cost · Labor Cost Ratio · Attendance · Overtime · Turnover · Productivity' },
  { role: 'Dashboard Marketing', metrics: 'Campaign Performance · Marketing Spend · Customer Acquisition · Repeat Purchase · Redemption Rate · Marketing ROI' },
  { role: 'Dashboard Outlet', metrics: 'Sales · Profitability · Prime Cost · Labor Cost · Inventory Variance · Waste · Productivity · Customer Satisfaction' },
];

export function Phase3ProcessKpiView() {
  const [tab, setTab] = useState<SubTab>('process');
  const [search, setSearch] = useState('');
  const [kpiCat, setKpiCat] = useState<'ALL' | Phase3Kpi['category']>('ALL');

  const multiDiag = PHASE3_DIAGRAMS.find((d) => d.id === 'f3-multi-outlet')!;

  const filteredKpis = useMemo(() => {
    const q = search.trim().toLowerCase();
    return PHASE3_KPIS.filter((k) => {
      const matchCat = kpiCat === 'ALL' || k.category === kpiCat;
      const matchQ =
        !q ||
        k.id.toLowerCase().includes(q) ||
        k.name.toLowerCase().includes(q) ||
        k.formula.toLowerCase().includes(q) ||
        k.owner.toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [kpiCat, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#0064D9]">
            PART VI · PART XII · F3-D12 · F3-D13 · F3-D16 · F3-D17 · F3-D22
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-[#1D2D3E] mt-1">
            Proses E2E, SOP (16), Rules (18) & KPI Enterprise (36)
          </h1>
          <p className="text-sm text-[#475E75] mt-1 max-w-[70ch]">
            Alur bisnis end-to-end terintegrasi lintas departemen, SOP standar 15 atribut, aturan blokir otomatis, serta 36 KPI untuk 5 dashboard berbasis peran.
          </p>
        </div>

        <div className="inline-flex flex-wrap border border-[#D5DADD] rounded-md bg-white p-0.5 self-start shrink-0">
          {[
            { id: 'process', label: 'E2E Proses (8)' },
            { id: 'sop', label: 'SOP (16)' },
            { id: 'rules', label: 'Rules (18)' },
            { id: 'kpi', label: 'KPI & Dashboard (36)' },
          ].map((it) => (
            <button
              key={it.id}
              type="button"
              onClick={() => {
                setTab(it.id as SubTab);
                setSearch('');
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-sm transition-colors cursor-pointer whitespace-nowrap ${
                tab === it.id ? 'bg-[#0064D9] text-white' : 'text-[#475E75] hover:text-[#1D2D3E]'
              }`}
            >
              {it.label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'process' && (
        <div className="space-y-4">
          {PHASE3_PROCESSES.map((p) => (
            <div key={p.id} className="bg-white border border-[#D5DADD] rounded-lg p-5 space-y-3 text-xs">
              <div className="border-b border-[#D5DADD] pb-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                  <p className="font-mono text-[11px] text-[#0064D9]">
                    {p.id} · {p.relatedModule} · Owner: {p.owner}
                  </p>
                  <h3 className="text-base font-semibold text-[#1D2D3E] mt-0.5">{p.name}</h3>
                </div>
                <p className="font-mono text-[11px] text-[#556B82]">{p.relatedSop}</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div><span className="font-semibold text-[#556B82]">Trigger:</span> <span className="text-[#1D2D3E]">{p.trigger}</span></div>
                <div><span className="font-semibold text-[#556B82]">Input:</span> <span className="text-[#1D2D3E]">{p.input}</span></div>
                <div><span className="font-semibold text-[#556B82]">Precondition:</span> <span className="text-[#1D2D3E]">{p.precondition}</span></div>
              </div>
              <div className="bg-[#F5F6F7] border border-[#D5DADD] rounded-md p-3">
                <p className="text-[11px] font-semibold text-[#556B82] mb-1.5">Langkah Kerja End-to-End</p>
                <p className="text-[#1D2D3E] leading-relaxed">
                  {p.steps.map((s, idx) => `${idx + 1}. ${s}`).join(' → ')}
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
                <div><p className="text-[11px] font-semibold text-[#556B82]">Decision Point</p><p className="text-[#2B3C4E] mt-0.5">{p.decisionPoint}</p></div>
                <div><p className="text-[11px] font-semibold text-[#556B82]">Approval</p><p className="text-[#0064D9] mt-0.5">{p.approval}</p></div>
                <div><p className="text-[11px] font-semibold text-[#556B82]">Exception Handling</p><p className="text-[#B44B00] mt-0.5">{p.exceptionHandling}</p></div>
                <div><p className="text-[11px] font-semibold text-[#556B82]">Output & KPI</p><p className="text-[#256F3A] mt-0.5">{p.output}</p><p className="font-mono text-[10px] text-[#556B82] mt-0.5">{p.kpi}</p></div>
              </div>
              <p className="text-[11px] font-mono text-[#556B82] border-t border-[#EAECEE] pt-2">
                Data Recorded: {p.dataRecorded}
              </p>
            </div>
          ))}
        </div>
      )}

      {tab === 'sop' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {PHASE3_SOPS.map((s) => (
            <div key={s.id} className="bg-white border border-[#D5DADD] rounded-lg p-5 space-y-3 text-xs">
              <div className="border-b border-[#D5DADD] pb-2.5">
                <p className="font-mono text-[11px] text-[#0064D9]">
                  {s.id} · {s.domain} · Form: {s.relatedForm}
                </p>
                <h3 className="text-sm font-semibold text-[#1D2D3E] mt-0.5">{s.name}</h3>
                <p className="text-[#475E75] mt-0.5">{s.purpose}</p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div><span className="font-semibold text-[#556B82]">PIC:</span> {s.pic}</div>
                <div><span className="font-semibold text-[#556B82]">Scope:</span> {s.scope}</div>
                <div><span className="font-semibold text-[#556B82]">Trigger:</span> {s.trigger}</div>
                <div><span className="font-semibold text-[#556B82]">Input:</span> {s.input}</div>
              </div>
              <ol className="list-decimal list-inside space-y-1 text-[#1D2D3E] bg-[#F5F6F7] border border-[#EAECEE] rounded-md p-3">
                {s.procedure.map((step) => <li key={step}>{step}</li>)}
              </ol>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                <div><span className="font-semibold text-[#556B82]">Approval:</span> <span className="text-[#0064D9]">{s.approval}</span></div>
                <div><span className="font-semibold text-[#556B82]">Control:</span> {s.controlPoint}</div>
                <div><span className="font-semibold text-[#556B82]">Exception:</span> <span className="text-[#B44B00]">{s.exception}</span></div>
                <div><span className="font-semibold text-[#556B82]">Output & KPI:</span> {s.output} · <span className="font-mono text-[10px]">{s.kpi}</span></div>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'rules' && (
        <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#F5F6F7] border-b border-[#D5DADD]">
                  <th className="px-4 py-3 font-semibold text-[#1D2D3E] whitespace-nowrap">Rule ID</th>
                  <th className="px-4 py-3 font-semibold text-[#1D2D3E]">Nama Aturan</th>
                  <th className="px-4 py-3 font-semibold text-[#1D2D3E]">Kondisi Logika</th>
                  <th className="px-4 py-3 font-semibold text-[#1D2D3E]">Aksi Sistem</th>
                  <th className="px-4 py-3 font-semibold text-[#1D2D3E] whitespace-nowrap">Owner / Approval</th>
                  <th className="px-4 py-3 font-semibold text-[#1D2D3E]">Jejak Audit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D5DADD]">
                {PHASE3_BUSINESS_RULES.map((r) => (
                  <tr key={r.id} className="hover:bg-[#F5F6F7] align-top">
                    <td className="px-4 py-3 font-mono text-[11px] font-semibold text-[#0064D9] whitespace-nowrap">
                      {r.id}
                      <p className="text-[#556B82] font-normal mt-0.5">{r.domain}</p>
                    </td>
                    <td className="px-4 py-3 font-medium text-[#1D2D3E]">
                      {r.name}{' '}
                      {r.tag && <span className="font-mono text-[10px] text-[#0064D9]">{r.tag}</span>}
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-[#0064D9] max-w-[220px] break-words">{r.condition}</td>
                    <td className="px-4 py-3 text-[#1D2D3E] max-w-[220px]">{r.action}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <p className="text-[#1D2D3E]">{r.owner}</p>
                      <p className="text-[11px] text-[#556B82] mt-0.5">{r.approval}</p>
                    </td>
                    <td className="px-4 py-3 text-[#475E75]">{r.audit}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'kpi' && (
        <div className="space-y-6">
          <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-[#D5DADD]">
              <h2 className="text-base font-semibold text-[#1D2D3E]">
                Blueprint 5 Dashboard Berbasis Peran (Bagian 11)
              </h2>
            </div>
            <div className="divide-y divide-[#D5DADD]">
              {ROLE_DASHBOARDS.map((d) => (
                <div key={d.role} className="px-5 py-3 flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-6 text-xs">
                  <span className="font-semibold text-[#0064D9] sm:w-44 shrink-0">{d.role}</span>
                  <span className="text-[#2B3C4E]">{d.metrics}</span>
                </div>
              ))}
            </div>
          </div>

          <MermaidDiagram diagram={multiDiag} />

          <div className="bg-white border border-[#D5DADD] rounded-lg p-4 space-y-3">
            <div className="flex flex-col md:flex-row md:items-center gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-[#556B82] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari kode KPI, nama, rumus, atau owner..."
                  className="w-full pl-9 pr-3 py-2 text-xs border border-[#A9B4BE] rounded-md bg-white text-[#1D2D3E] focus:outline-none focus:border-[#0064D9]"
                />
              </div>
              <p className="text-xs text-[#556B82] tabular-nums">
                Menampilkan {filteredKpis.length} dari {PHASE3_KPIS.length} KPI enterprise
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {KPI_CATS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setKpiCat(c)}
                  className={`px-2.5 py-1 text-[11px] rounded-sm border transition-colors cursor-pointer whitespace-nowrap ${
                    kpiCat === c
                      ? 'border-[#0064D9] bg-[#EBF5FF] text-[#0064D9] font-semibold'
                      : 'border-[#D5DADD] bg-white text-[#475E75] hover:bg-[#EAECEE]'
                  }`}
                >
                  {c === 'ALL' ? 'Semua Kategori' : c}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F5F6F7] border-b border-[#D5DADD]">
                    <th className="px-4 py-3 font-semibold text-[#1D2D3E] whitespace-nowrap">KPI</th>
                    <th className="px-4 py-3 font-semibold text-[#1D2D3E]">Formula & Sumber</th>
                    <th className="px-4 py-3 font-semibold text-[#1D2D3E] whitespace-nowrap">Unit / Frek</th>
                    <th className="px-4 py-3 font-semibold text-[#1D2D3E]">Target [ASUMSI]</th>
                    <th className="px-4 py-3 font-semibold text-[#1D2D3E]">Warning / Critical</th>
                    <th className="px-4 py-3 font-semibold text-[#1D2D3E]">Tindakan Korektif</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D5DADD]">
                  {filteredKpis.map((k) => (
                    <tr key={k.id} className="hover:bg-[#F5F6F7] align-top">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <p className="font-mono text-[11px] text-[#0064D9]">{k.id}</p>
                        <p className="font-semibold text-[#1D2D3E] whitespace-normal max-w-[170px] mt-0.5">{k.name}</p>
                        <p className="text-[11px] text-[#556B82] mt-0.5">{k.category} · {k.owner}</p>
                      </td>
                      <td className="px-4 py-3 max-w-[230px]">
                        <p className="font-mono text-[11px] text-[#1D2D3E] break-words">{k.formula}</p>
                        <p className="text-[11px] text-[#556B82] font-mono mt-1">{k.dataSource}</p>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap tabular-nums">
                        <p className="text-[#1D2D3E] font-medium">{k.unit}</p>
                        <p className="text-[11px] text-[#556B82]">{k.frequency}</p>
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] text-[#B44B00] max-w-[160px]">{k.target}</td>
                      <td className="px-4 py-3 max-w-[180px]">
                        <p className="text-[#B44B00]">W: {k.warningThreshold}</p>
                        <p className="text-[#AA0808] mt-0.5">C: {k.criticalThreshold}</p>
                      </td>
                      <td className="px-4 py-3 text-[#2B3C4E] max-w-[180px]">{k.correctiveAction}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
