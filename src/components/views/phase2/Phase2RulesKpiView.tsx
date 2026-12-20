import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Search } from 'lucide-react';
import { PHASE2_BUSINESS_RULES, PHASE2_KPIS } from '../../../data/phase2/rulesKpiF2';
import type { Phase2Kpi } from '../../../types/phase2';

type SubTab = 'rules' | 'kpi';

const RULE_PREFIXES = [
  { id: 'ALL', label: 'Semua (18)' },
  { id: 'BR-PRC', label: 'BR-PRC' },
  { id: 'BR-WHS', label: 'BR-WHS' },
  { id: 'BR-INV', label: 'BR-INV' },
  { id: 'BR-PRO', label: 'BR-PRO' },
  { id: 'BR-WST', label: 'BR-WST' },
  { id: 'BR-OPS', label: 'BR-OPS' },
  { id: 'BR-HR', label: 'BR-HR' },
  { id: 'BR-SHF', label: 'BR-SHF' },
  { id: 'BR-WFL', label: 'BR-WFL' },
] as const;

const KPI_CATEGORIES: Array<'ALL' | Phase2Kpi['category']> = [
  'ALL',
  'Procurement',
  'Inventory',
  'Warehouse',
  'Production',
  'Waste',
  'Operational',
  'HR & Workforce',
  'Workflow',
];

export function Phase2RulesKpiView() {
  const [tab, setTab] = useState<SubTab>('rules');
  const [rulePrefix, setRulePrefix] = useState<string>('ALL');
  const [ruleSearch, setRuleSearch] = useState('');
  const [expandedRule, setExpandedRule] = useState<string | null>('BR-PRC-001');

  const [kpiCategory, setKpiCategory] = useState<'ALL' | Phase2Kpi['category']>('ALL');
  const [kpiSearch, setKpiSearch] = useState('');

  const filteredRules = useMemo(() => {
    const q = ruleSearch.trim().toLowerCase();
    return PHASE2_BUSINESS_RULES.filter((r) => {
      const matchPrefix = rulePrefix === 'ALL' || r.id.startsWith(rulePrefix);
      const matchSearch =
        !q ||
        r.id.toLowerCase().includes(q) ||
        r.name.toLowerCase().includes(q) ||
        r.domain.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        r.condition.toLowerCase().includes(q) ||
        r.systemAction.toLowerCase().includes(q);
      return matchPrefix && matchSearch;
    });
  }, [rulePrefix, ruleSearch]);

  const filteredKpis = useMemo(() => {
    const q = kpiSearch.trim().toLowerCase();
    return PHASE2_KPIS.filter((k) => {
      const matchCat = kpiCategory === 'ALL' || k.category === kpiCategory;
      const matchSearch =
        !q ||
        k.id.toLowerCase().includes(q) ||
        k.name.toLowerCase().includes(q) ||
        k.category.toLowerCase().includes(q) ||
        k.definition.toLowerCase().includes(q) ||
        k.formula.toLowerCase().includes(q) ||
        k.owner.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [kpiCategory, kpiSearch]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#0064D9]">
            F2-D17 · F2-D18 · Governance Aturan & Kinerja
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-[#1D2D3E] mt-1">
            Business Rules (18) & KPI Registry (39)
          </h1>
          <p className="text-sm text-[#475E75] mt-1 max-w-[70ch]">
            Aturan blokir otomatis sistem lintas 9 prefix domain dan 39 KPI operasional dalam 8 kategori. Target angka diberi label [ASUMSI] hingga baseline historis tersedia.
          </p>
        </div>

        <div className="inline-flex border border-[#D5DADD] rounded-md bg-white p-0.5 self-start shrink-0">
          <button
            type="button"
            onClick={() => setTab('rules')}
            className={`px-3 py-1.5 text-xs font-medium rounded-sm transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'rules' ? 'bg-[#0064D9] text-white' : 'text-[#475E75] hover:text-[#1D2D3E]'
            }`}
          >
            Business Rules (18)
          </button>
          <button
            type="button"
            onClick={() => setTab('kpi')}
            className={`px-3 py-1.5 text-xs font-medium rounded-sm transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'kpi' ? 'bg-[#0064D9] text-white' : 'text-[#475E75] hover:text-[#1D2D3E]'
            }`}
          >
            KPI Registry (39)
          </button>
        </div>
      </div>

      {tab === 'rules' && (
        <div className="space-y-4">
          <div className="bg-white border border-[#D5DADD] rounded-lg p-4 space-y-3">
            <div className="flex flex-col md:flex-row md:items-center gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-[#556B82] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={ruleSearch}
                  onChange={(e) => setRuleSearch(e.target.value)}
                  placeholder="Cari kode rule, nama, kondisi, atau aksi sistem..."
                  className="w-full pl-9 pr-3 py-2 text-xs border border-[#A9B4BE] rounded-md bg-white text-[#1D2D3E] placeholder:text-[#75879A] focus:outline-none focus:border-[#0064D9]"
                />
              </div>
              <p className="text-xs text-[#556B82] tabular-nums">
                Menampilkan {filteredRules.length} dari {PHASE2_BUSINESS_RULES.length} aturan
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {RULE_PREFIXES.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setRulePrefix(p.id)}
                  className={`px-2.5 py-1 text-[11px] font-mono rounded-sm border transition-colors cursor-pointer whitespace-nowrap ${
                    rulePrefix === p.id
                      ? 'border-[#0064D9] bg-[#EBF5FF] text-[#0064D9] font-semibold'
                      : 'border-[#D5DADD] bg-white text-[#475E75] hover:bg-[#EAECEE]'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2.5">
            {filteredRules.map((rule) => {
              const isOpen = expandedRule === rule.id;
              return (
                <div
                  key={rule.id}
                  className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setExpandedRule(isOpen ? null : rule.id)}
                    className="w-full px-5 py-4 flex items-start justify-between gap-4 text-left hover:bg-[#F5F6F7] cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-[11px] font-mono text-[#0064D9]">
                        {rule.id} · {rule.domain}
                      </p>
                      <h3 className="text-sm font-semibold text-[#1D2D3E] mt-0.5">
                        {rule.name}
                      </h3>
                      <p className="text-xs text-[#475E75] mt-1">{rule.description}</p>
                    </div>
                    <span className="shrink-0 mt-1 text-[#556B82]">
                      {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </span>
                  </button>

                  {isOpen && (
                    <div className="px-5 pb-5 pt-3 border-t border-[#D5DADD] bg-[#F5F6F7] grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                      <div>
                        <p className="text-[11px] font-semibold text-[#556B82]">Trigger</p>
                        <p className="text-[#1D2D3E] mt-0.5">{rule.trigger}</p>
                      </div>
                      <div>
                        <p className="text-[11px] font-semibold text-[#556B82]">Kondisi Logika</p>
                        <p className="font-mono text-[11px] text-[#0064D9] mt-0.5 break-words">
                          {rule.condition}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] font-semibold text-[#556B82]">Aksi Sistem</p>
                        <p className="text-[#1D2D3E] mt-0.5">{rule.systemAction}</p>
                      </div>
                      <div>
                        <p className="text-[11px] font-semibold text-[#556B82]">Peran Terkait</p>
                        <p className="text-[#1D2D3E] mt-0.5">{rule.role}</p>
                      </div>
                      <div>
                        <p className="text-[11px] font-semibold text-[#556B82]">Persetujuan (Approval)</p>
                        <p className="text-[#1D2D3E] mt-0.5">{rule.approval}</p>
                      </div>
                      <div>
                        <p className="text-[11px] font-semibold text-[#556B82]">Pengecualian (Exception)</p>
                        <p className="text-[#1D2D3E] mt-0.5">{rule.exception}</p>
                      </div>
                      <div className="md:col-span-2 pt-2 border-t border-[#D5DADD]">
                        <p className="text-[11px] font-semibold text-[#556B82]">Kebutuhan Jejak Audit</p>
                        <p className="text-[#2B3C4E] mt-0.5">{rule.auditReq}</p>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            {filteredRules.length === 0 && (
              <div className="bg-white border border-[#D5DADD] rounded-lg p-8 text-center text-xs text-[#556B82]">
                Tidak ada aturan bisnis yang sesuai filter pencarian.
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'kpi' && (
        <div className="space-y-4">
          <div className="bg-white border border-[#D5DADD] rounded-lg p-4 space-y-3">
            <div className="flex flex-col md:flex-row md:items-center gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-[#556B82] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={kpiSearch}
                  onChange={(e) => setKpiSearch(e.target.value)}
                  placeholder="Cari kode KPI, nama, formula, atau owner..."
                  className="w-full pl-9 pr-3 py-2 text-xs border border-[#A9B4BE] rounded-md bg-white text-[#1D2D3E] placeholder:text-[#75879A] focus:outline-none focus:border-[#0064D9]"
                />
              </div>
              <p className="text-xs text-[#556B82] tabular-nums">
                Menampilkan {filteredKpis.length} dari {PHASE2_KPIS.length} KPI · Tanpa target angka tanpa baseline
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {KPI_CATEGORIES.map((cat) => {
                const count =
                  cat === 'ALL'
                    ? PHASE2_KPIS.length
                    : PHASE2_KPIS.filter((k) => k.category === cat).length;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setKpiCategory(cat)}
                    className={`px-2.5 py-1 text-[11px] rounded-sm border transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                      kpiCategory === cat
                        ? 'border-[#0064D9] bg-[#EBF5FF] text-[#0064D9] font-semibold'
                        : 'border-[#D5DADD] bg-white text-[#475E75] hover:bg-[#EAECEE]'
                    }`}
                  >
                    {cat === 'ALL' ? `Semua (${count})` : `${cat} (${count})`}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F5F6F7] border-b border-[#D5DADD]">
                    <th className="px-4 py-3 font-semibold text-[#1D2D3E] whitespace-nowrap">KPI</th>
                    <th className="px-4 py-3 font-semibold text-[#1D2D3E]">Definisi & Tujuan</th>
                    <th className="px-4 py-3 font-semibold text-[#1D2D3E]">Formula & Sumber</th>
                    <th className="px-4 py-3 font-semibold text-[#1D2D3E] whitespace-nowrap">Unit / Frek</th>
                    <th className="px-4 py-3 font-semibold text-[#1D2D3E]">Target & Threshold</th>
                    <th className="px-4 py-3 font-semibold text-[#1D2D3E] whitespace-nowrap">Owner / Dashboard</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D5DADD]">
                  {filteredKpis.map((k) => (
                    <tr key={k.id} className="hover:bg-[#F5F6F7] align-top">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <p className="font-mono text-[11px] text-[#0064D9]">{k.id}</p>
                        <p className="font-semibold text-[#1D2D3E] mt-0.5 whitespace-normal max-w-[180px]">
                          {k.name}
                        </p>
                        <p className="text-[11px] text-[#556B82] mt-0.5">{k.category}</p>
                      </td>
                      <td className="px-4 py-3 max-w-[240px]">
                        <p className="text-[#1D2D3E]">{k.definition}</p>
                        <p className="text-[11px] text-[#556B82] mt-1">{k.objective}</p>
                      </td>
                      <td className="px-4 py-3 max-w-[250px]">
                        <p className="font-mono text-[11px] text-[#1D2D3E] break-words">
                          {k.formula}
                        </p>
                        <p className="text-[11px] text-[#556B82] mt-1 font-mono">
                          Sumber: {k.dataSource}
                        </p>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap tabular-nums">
                        <p className="font-medium text-[#1D2D3E]">{k.unit}</p>
                        <p className="text-[11px] text-[#556B82] mt-0.5">{k.frequency}</p>
                      </td>
                      <td className="px-4 py-3 max-w-[200px]">
                        <p className="font-mono text-[11px] text-[#B44B00]">{k.target}</p>
                        <p className="text-[11px] text-[#475E75] mt-1">{k.threshold}</p>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <p className="font-medium text-[#1D2D3E]">{k.owner}</p>
                        <p className="text-[11px] text-[#556B82] mt-0.5">{k.dashboard}</p>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {filteredKpis.length === 0 && (
              <div className="p-8 text-center text-xs text-[#556B82]">
                Tidak ada KPI yang sesuai filter pencarian.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
