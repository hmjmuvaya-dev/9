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
          <p className="text-xs font-medium text-[#6F3E1D]">
            F2-D17 · F2-D18 · Governance Aturan & Kinerja
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-[#17191C] mt-1">
            Business Rules (18) & KPI Registry (39)
          </h1>
          <p className="text-sm text-[#525866] mt-1 max-w-[70ch]">
            Aturan blokir otomatis sistem lintas 9 prefix domain dan 39 KPI operasional dalam 8 kategori. Target angka diberi label [ASUMSI] hingga baseline historis tersedia.
          </p>
        </div>

        <div className="inline-flex border border-[#E4E7EC] rounded-md bg-white p-0.5 self-start shrink-0">
          <button
            type="button"
            onClick={() => setTab('rules')}
            className={`px-3 py-1.5 text-xs font-medium rounded-sm transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'rules' ? 'bg-[#6F3E1D] text-white' : 'text-[#525866] hover:text-[#17191C]'
            }`}
          >
            Business Rules (18)
          </button>
          <button
            type="button"
            onClick={() => setTab('kpi')}
            className={`px-3 py-1.5 text-xs font-medium rounded-sm transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'kpi' ? 'bg-[#6F3E1D] text-white' : 'text-[#525866] hover:text-[#17191C]'
            }`}
          >
            KPI Registry (39)
          </button>
        </div>
      </div>

      {tab === 'rules' && (
        <div className="space-y-4">
          <div className="bg-white border border-[#E4E7EC] rounded-lg p-4 space-y-3">
            <div className="flex flex-col md:flex-row md:items-center gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-[#6E7687] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={ruleSearch}
                  onChange={(e) => setRuleSearch(e.target.value)}
                  placeholder="Cari kode rule, nama, kondisi, atau aksi sistem..."
                  className="w-full pl-9 pr-3 py-2 text-xs border border-[#CBD2D9] rounded-md bg-white text-[#17191C] placeholder:text-[#98A2B3] focus:outline-none focus:border-[#6F3E1D]"
                />
              </div>
              <p className="text-xs text-[#6E7687] tabular-nums">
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
                      ? 'border-[#6F3E1D] bg-[#F7F1EC] text-[#6F3E1D] font-semibold'
                      : 'border-[#E4E7EC] bg-white text-[#525866] hover:bg-[#F2F4F7]'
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
                  className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setExpandedRule(isOpen ? null : rule.id)}
                    className="w-full px-5 py-4 flex items-start justify-between gap-4 text-left hover:bg-[#FAFAFB] cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-[11px] font-mono text-[#6F3E1D]">
                        {rule.id} · {rule.domain}
                      </p>
                      <h3 className="text-sm font-semibold text-[#17191C] mt-0.5">
                        {rule.name}
                      </h3>
                      <p className="text-xs text-[#525866] mt-1">{rule.description}</p>
                    </div>
                    <span className="shrink-0 mt-1 text-[#6E7687]">
                      {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </span>
                  </button>

                  {isOpen && (
                    <div className="px-5 pb-5 pt-3 border-t border-[#E4E7EC] bg-[#FAFAFB] grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                      <div>
                        <p className="text-[11px] font-semibold text-[#6E7687]">Trigger</p>
                        <p className="text-[#17191C] mt-0.5">{rule.trigger}</p>
                      </div>
                      <div>
                        <p className="text-[11px] font-semibold text-[#6E7687]">Kondisi Logika</p>
                        <p className="font-mono text-[11px] text-[#6F3E1D] mt-0.5 break-words">
                          {rule.condition}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] font-semibold text-[#6E7687]">Aksi Sistem</p>
                        <p className="text-[#17191C] mt-0.5">{rule.systemAction}</p>
                      </div>
                      <div>
                        <p className="text-[11px] font-semibold text-[#6E7687]">Peran Terkait</p>
                        <p className="text-[#17191C] mt-0.5">{rule.role}</p>
                      </div>
                      <div>
                        <p className="text-[11px] font-semibold text-[#6E7687]">Persetujuan (Approval)</p>
                        <p className="text-[#17191C] mt-0.5">{rule.approval}</p>
                      </div>
                      <div>
                        <p className="text-[11px] font-semibold text-[#6E7687]">Pengecualian (Exception)</p>
                        <p className="text-[#17191C] mt-0.5">{rule.exception}</p>
                      </div>
                      <div className="md:col-span-2 pt-2 border-t border-[#E4E7EC]">
                        <p className="text-[11px] font-semibold text-[#6E7687]">Kebutuhan Jejak Audit</p>
                        <p className="text-[#374151] mt-0.5">{rule.auditReq}</p>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            {filteredRules.length === 0 && (
              <div className="bg-white border border-[#E4E7EC] rounded-lg p-8 text-center text-xs text-[#6E7687]">
                Tidak ada aturan bisnis yang sesuai filter pencarian.
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'kpi' && (
        <div className="space-y-4">
          <div className="bg-white border border-[#E4E7EC] rounded-lg p-4 space-y-3">
            <div className="flex flex-col md:flex-row md:items-center gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-[#6E7687] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={kpiSearch}
                  onChange={(e) => setKpiSearch(e.target.value)}
                  placeholder="Cari kode KPI, nama, formula, atau owner..."
                  className="w-full pl-9 pr-3 py-2 text-xs border border-[#CBD2D9] rounded-md bg-white text-[#17191C] placeholder:text-[#98A2B3] focus:outline-none focus:border-[#6F3E1D]"
                />
              </div>
              <p className="text-xs text-[#6E7687] tabular-nums">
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
                        ? 'border-[#6F3E1D] bg-[#F7F1EC] text-[#6F3E1D] font-semibold'
                        : 'border-[#E4E7EC] bg-white text-[#525866] hover:bg-[#F2F4F7]'
                    }`}
                  >
                    {cat === 'ALL' ? `Semua (${count})` : `${cat} (${count})`}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#FAFAFB] border-b border-[#E4E7EC]">
                    <th className="px-4 py-3 font-semibold text-[#17191C] whitespace-nowrap">KPI</th>
                    <th className="px-4 py-3 font-semibold text-[#17191C]">Definisi & Tujuan</th>
                    <th className="px-4 py-3 font-semibold text-[#17191C]">Formula & Sumber</th>
                    <th className="px-4 py-3 font-semibold text-[#17191C] whitespace-nowrap">Unit / Frek</th>
                    <th className="px-4 py-3 font-semibold text-[#17191C]">Target & Threshold</th>
                    <th className="px-4 py-3 font-semibold text-[#17191C] whitespace-nowrap">Owner / Dashboard</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E7EC]">
                  {filteredKpis.map((k) => (
                    <tr key={k.id} className="hover:bg-[#FAFAFB] align-top">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <p className="font-mono text-[11px] text-[#6F3E1D]">{k.id}</p>
                        <p className="font-semibold text-[#17191C] mt-0.5 whitespace-normal max-w-[180px]">
                          {k.name}
                        </p>
                        <p className="text-[11px] text-[#6E7687] mt-0.5">{k.category}</p>
                      </td>
                      <td className="px-4 py-3 max-w-[240px]">
                        <p className="text-[#17191C]">{k.definition}</p>
                        <p className="text-[11px] text-[#6E7687] mt-1">{k.objective}</p>
                      </td>
                      <td className="px-4 py-3 max-w-[250px]">
                        <p className="font-mono text-[11px] text-[#17191C] break-words">
                          {k.formula}
                        </p>
                        <p className="text-[11px] text-[#6E7687] mt-1 font-mono">
                          Sumber: {k.dataSource}
                        </p>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap tabular-nums">
                        <p className="font-medium text-[#17191C]">{k.unit}</p>
                        <p className="text-[11px] text-[#6E7687] mt-0.5">{k.frequency}</p>
                      </td>
                      <td className="px-4 py-3 max-w-[200px]">
                        <p className="font-mono text-[11px] text-[#B45309]">{k.target}</p>
                        <p className="text-[11px] text-[#525866] mt-1">{k.threshold}</p>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <p className="font-medium text-[#17191C]">{k.owner}</p>
                        <p className="text-[11px] text-[#6E7687] mt-0.5">{k.dashboard}</p>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {filteredKpis.length === 0 && (
              <div className="p-8 text-center text-xs text-[#6E7687]">
                Tidak ada KPI yang sesuai filter pencarian.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
