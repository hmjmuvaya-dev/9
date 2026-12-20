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
          <p className="text-xs font-medium text-[#6F3E1D]">
            PART VI · PART XII · F3-D12 · F3-D13 · F3-D16 · F3-D17 · F3-D22
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-[#17191C] mt-1">
            Proses E2E, SOP (16), Rules (18) & KPI Enterprise (36)
          </h1>
          <p className="text-sm text-[#525866] mt-1 max-w-[70ch]">
            Alur bisnis end-to-end terintegrasi lintas departemen, SOP standar 15 atribut, aturan blokir otomatis, serta 36 KPI untuk 5 dashboard berbasis peran.
          </p>
        </div>

        <div className="inline-flex flex-wrap border border-[#E4E7EC] rounded-md bg-white p-0.5 self-start shrink-0">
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
                tab === it.id ? 'bg-[#6F3E1D] text-white' : 'text-[#525866] hover:text-[#17191C]'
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
            <div key={p.id} className="bg-white border border-[#E4E7EC] rounded-lg p-5 space-y-3 text-xs">
              <div className="border-b border-[#E4E7EC] pb-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                  <p className="font-mono text-[11px] text-[#6F3E1D]">
                    {p.id} · {p.relatedModule} · Owner: {p.owner}
                  </p>
                  <h3 className="text-base font-semibold text-[#17191C] mt-0.5">{p.name}</h3>
                </div>
                <p className="font-mono text-[11px] text-[#6E7687]">{p.relatedSop}</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div><span className="font-semibold text-[#6E7687]">Trigger:</span> <span className="text-[#17191C]">{p.trigger}</span></div>
                <div><span className="font-semibold text-[#6E7687]">Input:</span> <span className="text-[#17191C]">{p.input}</span></div>
                <div><span className="font-semibold text-[#6E7687]">Precondition:</span> <span className="text-[#17191C]">{p.precondition}</span></div>
              </div>
              <div className="bg-[#FAFAFB] border border-[#E4E7EC] rounded-md p-3">
                <p className="text-[11px] font-semibold text-[#6E7687] mb-1.5">Langkah Kerja End-to-End</p>
                <p className="text-[#17191C] leading-relaxed">
                  {p.steps.map((s, idx) => `${idx + 1}. ${s}`).join(' → ')}
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
                <div><p className="text-[11px] font-semibold text-[#6E7687]">Decision Point</p><p className="text-[#374151] mt-0.5">{p.decisionPoint}</p></div>
                <div><p className="text-[11px] font-semibold text-[#6E7687]">Approval</p><p className="text-[#6F3E1D] mt-0.5">{p.approval}</p></div>
                <div><p className="text-[11px] font-semibold text-[#6E7687]">Exception Handling</p><p className="text-[#B45309] mt-0.5">{p.exceptionHandling}</p></div>
                <div><p className="text-[11px] font-semibold text-[#6E7687]">Output & KPI</p><p className="text-[#166534] mt-0.5">{p.output}</p><p className="font-mono text-[10px] text-[#6E7687] mt-0.5">{p.kpi}</p></div>
              </div>
              <p className="text-[11px] font-mono text-[#6E7687] border-t border-[#F2F4F7] pt-2">
                Data Recorded: {p.dataRecorded}
              </p>
            </div>
          ))}
        </div>
      )}

      {tab === 'sop' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {PHASE3_SOPS.map((s) => (
            <div key={s.id} className="bg-white border border-[#E4E7EC] rounded-lg p-5 space-y-3 text-xs">
              <div className="border-b border-[#E4E7EC] pb-2.5">
                <p className="font-mono text-[11px] text-[#6F3E1D]">
                  {s.id} · {s.domain} · Form: {s.relatedForm}
                </p>
                <h3 className="text-sm font-semibold text-[#17191C] mt-0.5">{s.name}</h3>
                <p className="text-[#525866] mt-0.5">{s.purpose}</p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div><span className="font-semibold text-[#6E7687]">PIC:</span> {s.pic}</div>
                <div><span className="font-semibold text-[#6E7687]">Scope:</span> {s.scope}</div>
                <div><span className="font-semibold text-[#6E7687]">Trigger:</span> {s.trigger}</div>
                <div><span className="font-semibold text-[#6E7687]">Input:</span> {s.input}</div>
              </div>
              <ol className="list-decimal list-inside space-y-1 text-[#17191C] bg-[#FAFAFB] border border-[#F2F4F7] rounded-md p-3">
                {s.procedure.map((step) => <li key={step}>{step}</li>)}
              </ol>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                <div><span className="font-semibold text-[#6E7687]">Approval:</span> <span className="text-[#6F3E1D]">{s.approval}</span></div>
                <div><span className="font-semibold text-[#6E7687]">Control:</span> {s.controlPoint}</div>
                <div><span className="font-semibold text-[#6E7687]">Exception:</span> <span className="text-[#B45309]">{s.exception}</span></div>
                <div><span className="font-semibold text-[#6E7687]">Output & KPI:</span> {s.output} · <span className="font-mono text-[10px]">{s.kpi}</span></div>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'rules' && (
        <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#FAFAFB] border-b border-[#E4E7EC]">
                  <th className="px-4 py-3 font-semibold text-[#17191C] whitespace-nowrap">Rule ID</th>
                  <th className="px-4 py-3 font-semibold text-[#17191C]">Nama Aturan</th>
                  <th className="px-4 py-3 font-semibold text-[#17191C]">Kondisi Logika</th>
                  <th className="px-4 py-3 font-semibold text-[#17191C]">Aksi Sistem</th>
                  <th className="px-4 py-3 font-semibold text-[#17191C] whitespace-nowrap">Owner / Approval</th>
                  <th className="px-4 py-3 font-semibold text-[#17191C]">Jejak Audit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E7EC]">
                {PHASE3_BUSINESS_RULES.map((r) => (
                  <tr key={r.id} className="hover:bg-[#FAFAFB] align-top">
                    <td className="px-4 py-3 font-mono text-[11px] font-semibold text-[#6F3E1D] whitespace-nowrap">
                      {r.id}
                      <p className="text-[#6E7687] font-normal mt-0.5">{r.domain}</p>
                    </td>
                    <td className="px-4 py-3 font-medium text-[#17191C]">
                      {r.name}{' '}
                      {r.tag && <span className="font-mono text-[10px] text-[#1D4ED8]">{r.tag}</span>}
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-[#6F3E1D] max-w-[220px] break-words">{r.condition}</td>
                    <td className="px-4 py-3 text-[#17191C] max-w-[220px]">{r.action}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <p className="text-[#17191C]">{r.owner}</p>
                      <p className="text-[11px] text-[#6E7687] mt-0.5">{r.approval}</p>
                    </td>
                    <td className="px-4 py-3 text-[#525866]">{r.audit}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'kpi' && (
        <div className="space-y-6">
          <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E4E7EC]">
              <h2 className="text-base font-semibold text-[#17191C]">
                Blueprint 5 Dashboard Berbasis Peran (Bagian 11)
              </h2>
            </div>
            <div className="divide-y divide-[#E4E7EC]">
              {ROLE_DASHBOARDS.map((d) => (
                <div key={d.role} className="px-5 py-3 flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-6 text-xs">
                  <span className="font-semibold text-[#6F3E1D] sm:w-44 shrink-0">{d.role}</span>
                  <span className="text-[#374151]">{d.metrics}</span>
                </div>
              ))}
            </div>
          </div>

          <MermaidDiagram diagram={multiDiag} />

          <div className="bg-white border border-[#E4E7EC] rounded-lg p-4 space-y-3">
            <div className="flex flex-col md:flex-row md:items-center gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-[#6E7687] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari kode KPI, nama, rumus, atau owner..."
                  className="w-full pl-9 pr-3 py-2 text-xs border border-[#CBD2D9] rounded-md bg-white text-[#17191C] focus:outline-none focus:border-[#6F3E1D]"
                />
              </div>
              <p className="text-xs text-[#6E7687] tabular-nums">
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
                      ? 'border-[#6F3E1D] bg-[#F7F1EC] text-[#6F3E1D] font-semibold'
                      : 'border-[#E4E7EC] bg-white text-[#525866] hover:bg-[#F2F4F7]'
                  }`}
                >
                  {c === 'ALL' ? 'Semua Kategori' : c}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#FAFAFB] border-b border-[#E4E7EC]">
                    <th className="px-4 py-3 font-semibold text-[#17191C] whitespace-nowrap">KPI</th>
                    <th className="px-4 py-3 font-semibold text-[#17191C]">Formula & Sumber</th>
                    <th className="px-4 py-3 font-semibold text-[#17191C] whitespace-nowrap">Unit / Frek</th>
                    <th className="px-4 py-3 font-semibold text-[#17191C]">Target [ASUMSI]</th>
                    <th className="px-4 py-3 font-semibold text-[#17191C]">Warning / Critical</th>
                    <th className="px-4 py-3 font-semibold text-[#17191C]">Tindakan Korektif</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E7EC]">
                  {filteredKpis.map((k) => (
                    <tr key={k.id} className="hover:bg-[#FAFAFB] align-top">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <p className="font-mono text-[11px] text-[#6F3E1D]">{k.id}</p>
                        <p className="font-semibold text-[#17191C] whitespace-normal max-w-[170px] mt-0.5">{k.name}</p>
                        <p className="text-[11px] text-[#6E7687] mt-0.5">{k.category} · {k.owner}</p>
                      </td>
                      <td className="px-4 py-3 max-w-[230px]">
                        <p className="font-mono text-[11px] text-[#17191C] break-words">{k.formula}</p>
                        <p className="text-[11px] text-[#6E7687] font-mono mt-1">{k.dataSource}</p>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap tabular-nums">
                        <p className="text-[#17191C] font-medium">{k.unit}</p>
                        <p className="text-[11px] text-[#6E7687]">{k.frequency}</p>
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] text-[#B45309] max-w-[160px]">{k.target}</td>
                      <td className="px-4 py-3 max-w-[180px]">
                        <p className="text-[#B45309]">W: {k.warningThreshold}</p>
                        <p className="text-[#B91C1C] mt-0.5">C: {k.criticalThreshold}</p>
                      </td>
                      <td className="px-4 py-3 text-[#374151] max-w-[180px]">{k.correctiveAction}</td>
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
