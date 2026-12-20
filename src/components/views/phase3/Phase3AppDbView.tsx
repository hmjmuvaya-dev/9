import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import {
  PHASE3_APP_PLATFORMS,
  PHASE3_DB_ENTITIES,
  PHASE3_INTEGRATION_MAP,
  PHASE3_RBAC_MATRIX,
  PHASE3_SCREENS,
  PHASE3_USER_STORIES,
} from '../../../data/phase3/appDbGovF3';
import {
  PHASE3_BACKLOG,
  PHASE3_RISKS,
  PHASE3_WORKSTREAMS,
} from '../../../data/phase3/roadmapDeliverablesF3';
import { PHASE3_DIAGRAMS } from '../../../data/phase3/diagramsF3';
import { MermaidDiagram } from '../../MermaidDiagram';
import { RiskLevelText } from '../../StatusText';
import type { Phase3DbEntity } from '../../../types/phase3';

type SubTab = 'app' | 'db' | 'rbac' | 'roadmap';

const DB_GROUPS: Array<'ALL' | Phase3DbEntity['group']> = [
  'ALL',
  'Finance & Accounting',
  'HR & Payroll',
  'CRM & Consent',
  'Loyalty & Membership',
  'Marketing',
  'BI & Multi-Outlet',
  'Production & Roastery',
];

function heatCellClass(impact: number, likelihood: number) {
  const score = impact * likelihood;
  if (score >= 16) return 'bg-[#FEE2E2] text-[#991B1B]';
  if (score >= 10) return 'bg-[#FEF3C7] text-[#92400E]';
  if (score >= 5) return 'bg-[#F7F1EC] text-[#6F3E1D]';
  return 'bg-[#F2F4F7] text-[#525866]';
}

export function Phase3AppDbView() {
  const [tab, setTab] = useState<SubTab>('app');
  const [dbGroup, setDbGroup] = useState<'ALL' | Phase3DbEntity['group']>('ALL');
  const [dbSearch, setDbSearch] = useState('');
  const [selectedRiskCell, setSelectedRiskCell] = useState<{ i: number; l: number } | null>(null);

  const ganttDiagram = PHASE3_DIAGRAMS.find((d) => d.id === 'f3-gantt-28w')!;

  const filteredTables = useMemo(() => {
    const q = dbSearch.trim().toLowerCase();
    return PHASE3_DB_ENTITIES.filter((e) => {
      const matchG = dbGroup === 'ALL' || e.group === dbGroup;
      const matchQ =
        !q ||
        e.name.toLowerCase().includes(q) ||
        e.purpose.toLowerCase().includes(q) ||
        e.attributes.toLowerCase().includes(q);
      return matchG && matchQ;
    });
  }, [dbGroup, dbSearch]);

  const displayedRisks = selectedRiskCell
    ? PHASE3_RISKS.filter(
        (r) => r.impact === selectedRiskCell.i && r.likelihood === selectedRiskCell.l
      )
    : PHASE3_RISKS;

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#6F3E1D]">
            PART X · XI · XIII · F3-D18 – F3-D27
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-[#17191C] mt-1">
            Aplikasi (7 Platform), DB (40), RBAC (14) & Roadmap 28m
          </h1>
          <p className="text-sm text-[#525866] mt-1 max-w-[70ch]">
            Arsitektur aplikasi modular, peta integrasi lintas F1–F3, 40 tabel database konseptual, RBAC dengan SoD ketat, 7 workstream implementasi [ASUMSI], dan 14 risiko enterprise.
          </p>
        </div>

        <div className="inline-flex flex-wrap border border-[#E4E7EC] rounded-md bg-white p-0.5 self-start shrink-0">
          {[
            { id: 'app', label: 'App & Integrasi' },
            { id: 'db', label: 'Database (40)' },
            { id: 'rbac', label: 'RBAC (14)' },
            { id: 'roadmap', label: 'Roadmap & Risiko' },
          ].map((it) => (
            <button
              key={it.id}
              type="button"
              onClick={() => setTab(it.id as SubTab)}
              className={`px-3 py-1.5 text-xs font-medium rounded-sm transition-colors cursor-pointer whitespace-nowrap ${
                tab === it.id ? 'bg-[#6F3E1D] text-white' : 'text-[#525866] hover:text-[#17191C]'
              }`}
            >
              {it.label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'app' && (
        <div className="space-y-6">
          {/* 7 Platforms Sitemap */}
          <div className="bg-white border border-[#E4E7EC] rounded-lg p-5">
            <h2 className="text-base font-semibold text-[#17191C]">
              Master Application Sitemap — 7 Platform Target (F3-D19)
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mt-4 text-xs">
              {PHASE3_APP_PLATFORMS.map((p) => (
                <div key={p.platform} className="border border-[#E4E7EC] rounded-md p-3.5 bg-[#FAFAFB]">
                  <p className="font-semibold text-[#6F3E1D]">{p.platform}</p>
                  <ul className="mt-2 space-y-1 text-[#374151]">
                    {p.modules.map((m) => <li key={m}>· {m}</li>)}
                  </ul>
                </div>
              ))}
            </div>
          </div>

          {/* Screen Specs */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {PHASE3_SCREENS.map((sc) => (
              <div key={sc.id} className="bg-white border border-[#E4E7EC] rounded-lg p-5 space-y-2.5 text-xs">
                <div className="border-b border-[#E4E7EC] pb-2.5">
                  <p className="font-mono text-[11px] text-[#6F3E1D]">{sc.id} · {sc.platform} · {sc.module}</p>
                  <h3 className="text-sm font-semibold text-[#17191C] mt-0.5">{sc.name}</h3>
                  <p className="text-[#525866] mt-0.5">{sc.purpose}</p>
                </div>
                <p><span className="font-semibold text-[#6E7687]">Fields:</span> {sc.fields}</p>
                <p><span className="font-semibold text-[#6E7687]">Kolom Tabel:</span> <span className="font-mono text-[11px]">{sc.tableColumns}</span></p>
                <p><span className="font-semibold text-[#6E7687]">Filter & Aksi:</span> {sc.filters} | {sc.actions}</p>
                <p><span className="font-semibold text-[#6E7687]">Validasi:</span> <span className="text-[#B45309]">{sc.validation}</span></p>
                <p><span className="font-semibold text-[#6E7687]">Izin & Audit:</span> {sc.permissions} · {sc.audit}</p>
              </div>
            ))}
          </div>

          {/* Integration Map */}
          <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E4E7EC]">
              <h2 className="text-base font-semibold text-[#17191C]">Master Integration Map Lintas Fase 1–3 (F3-D21)</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#FAFAFB] border-b border-[#E4E7EC]">
                    <th className="px-4 py-2.5 font-semibold text-[#17191C]">Dari</th>
                    <th className="px-4 py-2.5 font-semibold text-[#17191C]">Ke</th>
                    <th className="px-4 py-2.5 font-semibold text-[#17191C]">Data Dipertukarkan</th>
                    <th className="px-4 py-2.5 font-semibold text-[#17191C] whitespace-nowrap">Frekuensi</th>
                    <th className="px-4 py-2.5 font-semibold text-[#17191C]">Kontrol Integritas</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E7EC]">
                  {PHASE3_INTEGRATION_MAP.map((it) => (
                    <tr key={`${it.from}-${it.to}`} className="hover:bg-[#FAFAFB]">
                      <td className="px-4 py-2.5 font-medium text-[#17191C] whitespace-nowrap">{it.from}</td>
                      <td className="px-4 py-2.5 font-medium text-[#6F3E1D] whitespace-nowrap">{it.to}</td>
                      <td className="px-4 py-2.5 text-[#374151]">{it.data}</td>
                      <td className="px-4 py-2.5 text-[#525866] whitespace-nowrap">{it.frequency}</td>
                      <td className="px-4 py-2.5 text-[#166534]">{it.control}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* User Stories */}
          <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E4E7EC]">
              <h2 className="text-base font-semibold text-[#17191C]">User Stories & Acceptance Criteria (F3-D23)</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#FAFAFB] border-b border-[#E4E7EC]">
                    <th className="px-4 py-2.5 font-semibold text-[#17191C] whitespace-nowrap">ID / Tier</th>
                    <th className="px-4 py-2.5 font-semibold text-[#17191C] whitespace-nowrap">Peran</th>
                    <th className="px-4 py-2.5 font-semibold text-[#17191C]">User Story</th>
                    <th className="px-4 py-2.5 font-semibold text-[#17191C]">Acceptance Criteria</th>
                    <th className="px-4 py-2.5 font-semibold text-[#17191C] whitespace-nowrap">Modul</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E7EC]">
                  {PHASE3_USER_STORIES.map((u) => (
                    <tr key={u.id} className="hover:bg-[#FAFAFB] align-top">
                      <td className="px-4 py-2.5 font-mono text-[11px] whitespace-nowrap">
                        <span className="text-[#6F3E1D] font-semibold">{u.id}</span> · <span className="text-[#6E7687]">{u.tier}</span>
                      </td>
                      <td className="px-4 py-2.5 font-medium text-[#17191C] whitespace-nowrap">{u.role}</td>
                      <td className="px-4 py-2.5 text-[#374151]">{u.story}</td>
                      <td className="px-4 py-2.5 text-[#166534]">{u.acceptanceCriteria}</td>
                      <td className="px-4 py-2.5 font-mono text-[11px] text-[#525866] whitespace-nowrap">{u.module}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'db' && (
        <div className="space-y-5">
          <div className="bg-white border border-[#E4E7EC] rounded-lg p-4 space-y-3">
            <div className="flex flex-col md:flex-row md:items-center gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-[#6E7687] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={dbSearch}
                  onChange={(e) => setDbSearch(e.target.value)}
                  placeholder="Cari nama tabel, atribut, atau tujuan..."
                  className="w-full pl-9 pr-3 py-2 text-xs border border-[#CBD2D9] rounded-md bg-white text-[#17191C] focus:outline-none focus:border-[#6F3E1D]"
                />
              </div>
              <p className="text-xs text-[#6E7687] tabular-nums">
                Menampilkan {filteredTables.length} dari {PHASE3_DB_ENTITIES.length} tabel Fase 3
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {DB_GROUPS.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setDbGroup(g)}
                  className={`px-2.5 py-1 text-[11px] rounded-sm border transition-colors cursor-pointer whitespace-nowrap ${
                    dbGroup === g
                      ? 'border-[#6F3E1D] bg-[#F7F1EC] text-[#6F3E1D] font-semibold'
                      : 'border-[#E4E7EC] bg-white text-[#525866] hover:bg-[#F2F4F7]'
                  }`}
                >
                  {g === 'ALL' ? 'Semua Grup' : g}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#FAFAFB] border-b border-[#E4E7EC]">
                    <th className="px-4 py-3 font-semibold text-[#17191C] whitespace-nowrap">Tabel / ID</th>
                    <th className="px-4 py-3 font-semibold text-[#17191C]">Tujuan & Relasi</th>
                    <th className="px-4 py-3 font-semibold text-[#17191C] whitespace-nowrap">PK / FK</th>
                    <th className="px-4 py-3 font-semibold text-[#17191C]">Atribut & Tipe</th>
                    <th className="px-4 py-3 font-semibold text-[#17191C]">Validasi & Audit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E7EC]">
                  {filteredTables.map((e) => (
                    <tr key={e.id} className="hover:bg-[#FAFAFB] align-top">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <p className="font-mono font-semibold text-[#6F3E1D]">{e.name}</p>
                        <p className="text-[11px] text-[#6E7687] mt-0.5">{e.id} · {e.group}</p>
                      </td>
                      <td className="px-4 py-3 max-w-[220px]">
                        <p className="text-[#17191C]">{e.purpose}</p>
                        <p className="font-mono text-[10px] text-[#6E7687] mt-1">{e.relationships}</p>
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] whitespace-nowrap">
                        <p>PK: {e.pk}</p>
                        <p className="text-[#6E7687] whitespace-normal max-w-[150px]">FK: {e.fk}</p>
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] text-[#374151] max-w-[250px] break-words">
                        <p>{e.attributes}</p>
                        <p className="text-[10px] text-[#6E7687] mt-0.5">{e.dataTypes}</p>
                      </td>
                      <td className="px-4 py-3 max-w-[190px]">
                        <p className="text-[#17191C]">{e.validation}</p>
                        <p className="text-[11px] text-[#6E7687] mt-0.5">Owner: {e.owner} · {e.audit}</p>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'rbac' && (
        <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E4E7EC]">
            <h2 className="text-base font-semibold text-[#17191C]">
              Enterprise RBAC & Segregation of Duties (14 Peran — F3-D20)
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#FAFAFB] border-b border-[#E4E7EC]">
                  <th className="sticky left-0 z-10 bg-[#FAFAFB] px-4 py-3 font-semibold text-[#17191C] border-r border-[#E4E7EC] whitespace-nowrap">Role</th>
                  <th className="px-3 py-3 font-semibold text-[#17191C] whitespace-nowrap">Scope</th>
                  <th className="px-3 py-3 font-semibold text-[#17191C] whitespace-nowrap">Finance</th>
                  <th className="px-3 py-3 font-semibold text-[#17191C] whitespace-nowrap">Payroll</th>
                  <th className="px-3 py-3 font-semibold text-[#17191C] whitespace-nowrap">CRM/Loyalty</th>
                  <th className="px-3 py-3 font-semibold text-[#17191C] whitespace-nowrap">Marketing</th>
                  <th className="px-3 py-3 font-semibold text-[#17191C] whitespace-nowrap">BI/Outlet</th>
                  <th className="px-3 py-3 font-semibold text-[#17191C] whitespace-nowrap">Production</th>
                  <th className="px-3 py-3 font-semibold text-[#17191C] whitespace-nowrap">Approve</th>
                  <th className="px-4 py-3 font-semibold text-[#17191C] whitespace-nowrap">Batasan SoD</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E7EC]">
                {PHASE3_RBAC_MATRIX.map((r) => (
                  <tr key={r.role} className="hover:bg-[#FAFAFB]">
                    <td className="sticky left-0 z-10 bg-white px-4 py-2.5 font-semibold text-[#17191C] border-r border-[#E4E7EC] whitespace-nowrap">{r.role}</td>
                    <td className="px-3 py-2.5 text-[#525866] whitespace-nowrap">{r.scope}</td>
                    <td className="px-3 py-2.5 whitespace-nowrap">{r.finance}</td>
                    <td className="px-3 py-2.5 whitespace-nowrap">{r.payroll}</td>
                    <td className="px-3 py-2.5 whitespace-nowrap">{r.crmLoyalty}</td>
                    <td className="px-3 py-2.5 whitespace-nowrap">{r.marketing}</td>
                    <td className="px-3 py-2.5 whitespace-nowrap">{r.biOutlet}</td>
                    <td className="px-3 py-2.5 whitespace-nowrap">{r.production}</td>
                    <td className="px-3 py-2.5 text-[#6F3E1D] font-medium whitespace-nowrap">{r.approve}</td>
                    <td className="px-4 py-2.5 text-[#525866] whitespace-nowrap">{r.sodNote}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'roadmap' && (
        <div className="space-y-6">
          <MermaidDiagram diagram={ganttDiagram} />

          {/* 7 Workstreams */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {PHASE3_WORKSTREAMS.map((w) => (
              <div key={w.id} className="bg-white border border-[#E4E7EC] rounded-lg p-5 space-y-2.5 text-xs">
                <div className="border-b border-[#E4E7EC] pb-2.5">
                  <p className="font-mono text-[11px] text-[#6F3E1D]">{w.id} · {w.weeks}</p>
                  <h3 className="text-base font-semibold text-[#17191C] mt-0.5">{w.name}</h3>
                  <p className="text-[#525866] mt-0.5">{w.objective}</p>
                </div>
                <p><span className="font-semibold text-[#6E7687]">Scope:</span> {w.scope.join(' · ')}</p>
                <p><span className="font-semibold text-[#6E7687]">Deliverables:</span> {w.deliverables.join(' · ')}</p>
                <p><span className="font-semibold text-[#6E7687]">Dep / Tim:</span> {w.dependencies} | {w.resources}</p>
                <p><span className="font-semibold text-[#6E7687]">Risiko:</span> <span className="text-[#B45309]">{w.risks}</span></p>
                <p><span className="font-semibold text-[#6E7687]">Testing & Exit:</span> {w.testing} → <span className="text-[#166534]">{w.exitCriteria}</span></p>
              </div>
            ))}
          </div>

          {/* 5x5 Risk Heatmap */}
          <div className="bg-white border border-[#E4E7EC] rounded-lg p-5">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="text-base font-semibold text-[#17191C]">Peta Panas Risiko Enterprise 5×5 (14 Risiko)</h2>
                <p className="text-xs text-[#6E7687]">Klik sel berangka untuk memfilter tabel risiko.</p>
              </div>
              {selectedRiskCell && (
                <button
                  type="button"
                  onClick={() => setSelectedRiskCell(null)}
                  className="text-xs font-medium text-[#6F3E1D] hover:underline cursor-pointer"
                >
                  Tampilkan semua (14)
                </button>
              )}
            </div>
            <div className="overflow-x-auto">
              <table className="border-collapse text-xs">
                <thead>
                  <tr>
                    <th className="p-2 text-[11px] font-medium text-[#6E7687] text-right pr-3">Dampak \ Peluang</th>
                    {[1, 2, 3, 4, 5].map((l) => (
                      <th key={l} className="w-20 p-2 text-center font-mono text-[11px] text-[#525866]">L{l}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[5, 4, 3, 2, 1].map((i) => (
                    <tr key={i}>
                      <td className="p-2 pr-3 text-right font-mono text-[11px] text-[#525866] font-medium">I{i}</td>
                      {[1, 2, 3, 4, 5].map((l) => {
                        const count = PHASE3_RISKS.filter((r) => r.impact === i && r.likelihood === l).length;
                        const active = selectedRiskCell?.i === i && selectedRiskCell?.l === l;
                        return (
                          <td key={`${i}-${l}`} className="p-1">
                            <button
                              type="button"
                              disabled={count === 0}
                              onClick={() => setSelectedRiskCell(active ? null : { i, l })}
                              className={`w-20 h-11 rounded-sm border flex items-center justify-center font-mono font-bold tabular-nums ${heatCellClass(i, l)} ${
                                active ? 'border-[#17191C] ring-1 ring-[#17191C]' : 'border-[#E4E7EC]'
                              } ${count > 0 ? 'cursor-pointer' : 'opacity-45 cursor-default'}`}
                            >
                              {count || '·'}
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Risk Table */}
          <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#FAFAFB] border-b border-[#E4E7EC]">
                    <th className="px-4 py-3 font-semibold text-[#17191C] whitespace-nowrap">ID / Level</th>
                    <th className="px-4 py-3 font-semibold text-[#17191C]">Risiko</th>
                    <th className="px-3 py-3 font-semibold text-[#17191C] text-center">I×L</th>
                    <th className="px-4 py-3 font-semibold text-[#17191C]">Preventif</th>
                    <th className="px-4 py-3 font-semibold text-[#17191C]">Detektif / Korektif</th>
                    <th className="px-4 py-3 font-semibold text-[#17191C] whitespace-nowrap">Owner</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E7EC]">
                  {displayedRisks.map((r) => (
                    <tr key={r.id} className="hover:bg-[#FAFAFB] align-top">
                      <td className="px-4 py-2.5 whitespace-nowrap">
                        <p className="font-mono text-[11px] text-[#6F3E1D]">{r.id} · {r.domain}</p>
                        <RiskLevelText level={r.level} />
                      </td>
                      <td className="px-4 py-2.5 font-medium text-[#17191C] max-w-[200px]">{r.description}</td>
                      <td className="px-3 py-2.5 text-center font-mono tabular-nums">{r.impact}×{r.likelihood}</td>
                      <td className="px-4 py-2.5 text-[#374151]">{r.preventive}</td>
                      <td className="px-4 py-2.5 text-[#374151]">{r.detective} · {r.corrective}</td>
                      <td className="px-4 py-2.5 whitespace-nowrap text-[#525866]">{r.owner}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Backlog */}
          <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E4E7EC]">
              <h2 className="text-base font-semibold text-[#17191C]">Development Backlog Fase 3 (F3-D24)</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#FAFAFB] border-b border-[#E4E7EC]">
                    <th className="px-4 py-2.5 font-semibold text-[#17191C]">ID / WS</th>
                    <th className="px-4 py-2.5 font-semibold text-[#17191C]">Epic & Item</th>
                    <th className="px-4 py-2.5 font-semibold text-[#17191C]">Tier</th>
                    <th className="px-4 py-2.5 font-semibold text-[#17191C]">Dependency</th>
                    <th className="px-4 py-2.5 font-semibold text-[#17191C]">Kriteria Selesai</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E7EC]">
                  {PHASE3_BACKLOG.map((b) => (
                    <tr key={b.id} className="hover:bg-[#FAFAFB]">
                      <td className="px-4 py-2.5 font-mono text-[11px] text-[#6F3E1D] whitespace-nowrap">{b.id} · {b.workstream}</td>
                      <td className="px-4 py-2.5"><span className="text-[#6E7687]">{b.epic}:</span> <span className="font-medium text-[#17191C]">{b.item}</span></td>
                      <td className="px-4 py-2.5 font-mono text-[11px]">{b.tier}</td>
                      <td className="px-4 py-2.5 font-mono text-[11px] text-[#525866]">{b.dependency}</td>
                      <td className="px-4 py-2.5 text-[#374151]">{b.criteria}</td>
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
