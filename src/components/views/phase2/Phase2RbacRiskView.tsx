import { useState } from 'react';
import { PHASE2_RBAC_MATRIX } from '../../../data/phase2/appDbF2';
import {
  PHASE2_BACKLOG,
  PHASE2_RISKS,
  PHASE2_UAT_SCENARIOS,
  PHASE2_WORKSTREAMS,
} from '../../../data/phase2/riskRoadmapF2';
import { PHASE2_DIAGRAMS } from '../../../data/phase2/diagramsF2';
import { MermaidDiagram } from '../../MermaidDiagram';
import { RiskLevelText } from '../../StatusText';

type SubTab = 'rbac' | 'risk' | 'roadmap' | 'uat';

function permClass(val: string) {
  const lower = val.toLowerCase();
  if (lower === 'tidak') return 'text-[#98A2B3]';
  if (lower === 'ya' || lower.startsWith('semua')) return 'text-[#166534] font-medium';
  return 'text-[#17191C]';
}

function heatCellClass(impact: number, likelihood: number) {
  const score = impact * likelihood;
  if (score >= 16) return 'bg-[#FEE2E2] text-[#991B1B]';
  if (score >= 10) return 'bg-[#FEF3C7] text-[#92400E]';
  if (score >= 5) return 'bg-[#F7F1EC] text-[#6F3E1D]';
  return 'bg-[#F2F4F7] text-[#525866]';
}

export function Phase2RbacRiskView() {
  const [tab, setTab] = useState<SubTab>('rbac');
  const [selectedRiskCell, setSelectedRiskCell] = useState<{ i: number; l: number } | null>(null);

  const ganttDiagram = PHASE2_DIAGRAMS.find((d) => d.id === 'f2-gantt-22w')!;

  const displayedRisks = selectedRiskCell
    ? PHASE2_RISKS.filter(
        (r) => r.impact === selectedRiskCell.i && r.likelihood === selectedRiskCell.l
      )
    : PHASE2_RISKS;

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#6F3E1D]">
            F2-D24 – F2-D29 · Kontrol Akses, Risiko, Roadmap & QA/UAT
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-[#17191C] mt-1">
            RBAC (17 Peran), Risiko (18), Roadmap 22 Minggu & UAT
          </h1>
          <p className="text-sm text-[#525866] mt-1 max-w-[70ch]">
            Matriks pemisahan tugas lintas 17 peran, peta panas risiko 5×5 dengan kontrol preventif/detektif/korektif, jadwal implementasi [ASUMSI] 22 minggu, serta 12 skenario UAT.
          </p>
        </div>

        <div className="inline-flex flex-wrap border border-[#E4E7EC] rounded-md bg-white p-0.5 self-start shrink-0">
          {[
            { id: 'rbac', label: 'RBAC (17 Peran)' },
            { id: 'risk', label: 'Risiko (18)' },
            { id: 'roadmap', label: 'Roadmap 22 Minggu' },
            { id: 'uat', label: 'QA/UAT & Backlog' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as SubTab)}
              className={`px-3 py-1.5 text-xs font-medium rounded-sm transition-colors cursor-pointer whitespace-nowrap ${
                tab === item.id ? 'bg-[#6F3E1D] text-white' : 'text-[#525866] hover:text-[#17191C]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'rbac' && (
        <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E4E7EC]">
            <h2 className="text-base font-semibold text-[#17191C]">
              Matriks RBAC & Segregation of Duties (17 Peran)
            </h2>
            <p className="text-xs text-[#6E7687] mt-0.5">
              Cakupan aksi: Create · Read · Update · Delete · Submit · Approve · Reject · Export · Configure. System Admin dilarang menghapus audit_logs atau mengubah transaksi.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#FAFAFB] border-b border-[#E4E7EC]">
                  <th className="sticky left-0 z-10 bg-[#FAFAFB] px-4 py-3 font-semibold text-[#17191C] border-r border-[#E4E7EC] whitespace-nowrap">
                    Peran (Role)
                  </th>
                  <th className="px-3 py-3 font-semibold text-[#17191C] whitespace-nowrap">Scope</th>
                  <th className="px-3 py-3 font-semibold text-[#17191C] whitespace-nowrap">Create</th>
                  <th className="px-3 py-3 font-semibold text-[#17191C] whitespace-nowrap">Read</th>
                  <th className="px-3 py-3 font-semibold text-[#17191C] whitespace-nowrap">Update</th>
                  <th className="px-3 py-3 font-semibold text-[#17191C] whitespace-nowrap">Delete</th>
                  <th className="px-3 py-3 font-semibold text-[#17191C] whitespace-nowrap">Submit</th>
                  <th className="px-3 py-3 font-semibold text-[#17191C] whitespace-nowrap">Approve</th>
                  <th className="px-3 py-3 font-semibold text-[#17191C] whitespace-nowrap">Reject</th>
                  <th className="px-3 py-3 font-semibold text-[#17191C] whitespace-nowrap">Export</th>
                  <th className="px-3 py-3 font-semibold text-[#17191C] whitespace-nowrap">Configure</th>
                  <th className="px-4 py-3 font-semibold text-[#17191C] whitespace-nowrap">Batasan SoD</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E7EC]">
                {PHASE2_RBAC_MATRIX.map((r) => (
                  <tr key={r.role} className="hover:bg-[#FAFAFB]">
                    <td className="sticky left-0 z-10 bg-white px-4 py-2.5 font-semibold text-[#17191C] border-r border-[#E4E7EC] whitespace-nowrap">
                      {r.role}
                    </td>
                    <td className="px-3 py-2.5 text-[#525866] whitespace-nowrap">{r.scope}</td>
                    <td className={`px-3 py-2.5 whitespace-nowrap ${permClass(r.create)}`}>{r.create}</td>
                    <td className={`px-3 py-2.5 whitespace-nowrap ${permClass(r.read)}`}>{r.read}</td>
                    <td className={`px-3 py-2.5 whitespace-nowrap ${permClass(r.update)}`}>{r.update}</td>
                    <td className={`px-3 py-2.5 whitespace-nowrap ${permClass(r.delete)}`}>{r.delete}</td>
                    <td className={`px-3 py-2.5 whitespace-nowrap ${permClass(r.submit)}`}>{r.submit}</td>
                    <td className={`px-3 py-2.5 whitespace-nowrap ${permClass(r.approve)}`}>{r.approve}</td>
                    <td className={`px-3 py-2.5 whitespace-nowrap ${permClass(r.reject)}`}>{r.reject}</td>
                    <td className={`px-3 py-2.5 whitespace-nowrap ${permClass(r.export)}`}>{r.export}</td>
                    <td className={`px-3 py-2.5 whitespace-nowrap ${permClass(r.configure)}`}>{r.configure}</td>
                    <td className="px-4 py-2.5 text-[#6F3E1D] whitespace-nowrap">{r.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'risk' && (
        <div className="space-y-6">
          {/* 5x5 Heatmap */}
          <div className="bg-white border border-[#E4E7EC] rounded-lg p-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
              <div>
                <h2 className="text-base font-semibold text-[#17191C]">
                  Peta Panas Risiko 5×5 (Dampak × Kemungkinan)
                </h2>
                <p className="text-xs text-[#6E7687] mt-0.5">
                  Klik sel berangka untuk memfilter daftar risiko di bawah.
                </p>
              </div>
              {selectedRiskCell && (
                <button
                  type="button"
                  onClick={() => setSelectedRiskCell(null)}
                  className="text-xs font-medium text-[#6F3E1D] hover:underline self-start cursor-pointer"
                >
                  Tampilkan semua (18)
                </button>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="border-collapse text-xs">
                <thead>
                  <tr>
                    <th className="p-2 text-[11px] font-medium text-[#6E7687] text-right pr-3">
                      Dampak \ Peluang
                    </th>
                    {[1, 2, 3, 4, 5].map((l) => (
                      <th key={l} className="w-20 p-2 text-center font-mono text-[11px] text-[#525866]">
                        L{l}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[5, 4, 3, 2, 1].map((i) => (
                    <tr key={i}>
                      <td className="p-2 pr-3 text-right font-mono text-[11px] text-[#525866] font-medium">
                        I{i}
                      </td>
                      {[1, 2, 3, 4, 5].map((l) => {
                        const matches = PHASE2_RISKS.filter((r) => r.impact === i && r.likelihood === l);
                        const isSelected = selectedRiskCell?.i === i && selectedRiskCell?.l === l;
                        return (
                          <td key={`${i}-${l}`} className="p-1">
                            <button
                              type="button"
                              disabled={matches.length === 0}
                              onClick={() =>
                                setSelectedRiskCell(isSelected ? null : { i, l })
                              }
                              className={`w-20 h-12 rounded-sm border flex flex-col items-center justify-center tabular-nums transition-colors ${
                                heatCellClass(i, l)
                              } ${
                                isSelected
                                  ? 'border-[#17191C] ring-1 ring-[#17191C]'
                                  : 'border-[#E4E7EC]'
                              } ${matches.length > 0 ? 'cursor-pointer' : 'opacity-45 cursor-default'}`}
                            >
                              <span className="font-mono font-bold text-sm">
                                {matches.length || '·'}
                              </span>
                              {matches.length > 0 && (
                                <span className="text-[10px] opacity-80">
                                  {matches.length} risiko
                                </span>
                              )}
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
            <div className="px-5 py-4 border-b border-[#E4E7EC] flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#17191C]">
                Risk Register & Internal Control Matrix ({displayedRisks.length} Risiko)
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#FAFAFB] border-b border-[#E4E7EC]">
                    <th className="px-4 py-3 font-semibold text-[#17191C] whitespace-nowrap">ID / Level</th>
                    <th className="px-4 py-3 font-semibold text-[#17191C]">Risiko & Akar Masalah</th>
                    <th className="px-3 py-3 font-semibold text-[#17191C] text-center whitespace-nowrap">I × L</th>
                    <th className="px-4 py-3 font-semibold text-[#17191C]">Kontrol Preventif</th>
                    <th className="px-4 py-3 font-semibold text-[#17191C]">Kontrol Detektif</th>
                    <th className="px-4 py-3 font-semibold text-[#17191C]">Tindakan Korektif</th>
                    <th className="px-4 py-3 font-semibold text-[#17191C] whitespace-nowrap">Owner / KPI</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E7EC]">
                  {displayedRisks.map((r) => (
                    <tr key={r.id} className="hover:bg-[#FAFAFB] align-top">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <p className="font-mono text-[11px] text-[#6F3E1D]">{r.id}</p>
                        <div className="mt-0.5">
                          <RiskLevelText level={r.level} />
                        </div>
                      </td>
                      <td className="px-4 py-3 max-w-[230px]">
                        <p className="font-medium text-[#17191C]">{r.description}</p>
                        <p className="text-[11px] text-[#6E7687] mt-0.5">Akar: {r.rootCause}</p>
                      </td>
                      <td className="px-3 py-3 text-center font-mono tabular-nums whitespace-nowrap text-[#17191C]">
                        {r.impact} × {r.likelihood}
                      </td>
                      <td className="px-4 py-3 text-[#374151] max-w-[180px]">{r.preventive}</td>
                      <td className="px-4 py-3 text-[#374151] max-w-[180px]">{r.detective}</td>
                      <td className="px-4 py-3 text-[#374151] max-w-[180px]">{r.corrective}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <p className="text-[#17191C]">{r.owner}</p>
                        <p className="font-mono text-[11px] text-[#6F3E1D] mt-0.5">{r.monitoringKpi}</p>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'roadmap' && (
        <div className="space-y-6">
          <MermaidDiagram diagram={ganttDiagram} />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {PHASE2_WORKSTREAMS.map((w) => (
              <div
                key={w.id}
                className="bg-white border border-[#E4E7EC] rounded-lg p-5 space-y-3"
              >
                <div className="border-b border-[#E4E7EC] pb-3">
                  <p className="text-[11px] font-mono text-[#6F3E1D]">
                    {w.id} · {w.weeks}
                  </p>
                  <h3 className="text-base font-semibold text-[#17191C] mt-0.5">{w.name}</h3>
                  <p className="text-xs text-[#525866] mt-1">{w.objective}</p>
                </div>
                <dl className="space-y-2.5 text-xs">
                  <div>
                    <dt className="text-[11px] font-semibold text-[#6E7687]">Ruang Lingkup</dt>
                    <dd className="text-[#17191C] mt-0.5">{w.scope.join(' · ')}</dd>
                  </div>
                  <div>
                    <dt className="text-[11px] font-semibold text-[#6E7687]">Aktivitas Utama</dt>
                    <dd className="mt-0.5">
                      <ul className="list-disc list-inside text-[#374151] space-y-0.5">
                        {w.activities.map((a) => (
                          <li key={a}>{a}</li>
                        ))}
                      </ul>
                    </dd>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <dt className="text-[11px] font-semibold text-[#6E7687]">Ketergantungan</dt>
                      <dd className="text-[#374151] mt-0.5">{w.dependencies}</dd>
                    </div>
                    <div>
                      <dt className="text-[11px] font-semibold text-[#6E7687]">Tim</dt>
                      <dd className="text-[#374151] mt-0.5">{w.team}</dd>
                    </div>
                  </div>
                  <div>
                    <dt className="text-[11px] font-semibold text-[#6E7687]">Deliverables</dt>
                    <dd className="text-[#17191C] mt-0.5">{w.deliverables.join(' · ')}</dd>
                  </div>
                  <div className="pt-2 border-t border-[#F2F4F7] space-y-1.5">
                    <div>
                      <dt className="text-[11px] font-semibold text-[#6E7687]">Risiko</dt>
                      <dd className="text-[#B45309]">{w.risks}</dd>
                    </div>
                    <div>
                      <dt className="text-[11px] font-semibold text-[#6E7687]">Pengujian</dt>
                      <dd className="text-[#374151]">{w.testing}</dd>
                    </div>
                    <div>
                      <dt className="text-[11px] font-semibold text-[#6E7687]">Kriteria Diterima</dt>
                      <dd className="text-[#166534]">{w.acceptance}</dd>
                    </div>
                  </div>
                </dl>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'uat' && (
        <div className="space-y-6">
          <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E4E7EC]">
              <h2 className="text-base font-semibold text-[#17191C]">
                QA & UAT Test Scenarios (12 Skenario Kritis)
              </h2>
              <p className="text-xs text-[#6E7687] mt-0.5">
                Seluruh skenario wajib lulus pada pilot outlet sebelum go-live menyeluruh.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#FAFAFB] border-b border-[#E4E7EC]">
                    <th className="px-4 py-3 font-semibold text-[#17191C] whitespace-nowrap">ID / Modul</th>
                    <th className="px-4 py-3 font-semibold text-[#17191C] whitespace-nowrap">Tipe Uji</th>
                    <th className="px-4 py-3 font-semibold text-[#17191C]">Skenario</th>
                    <th className="px-4 py-3 font-semibold text-[#17191C]">Langkah Pengujian</th>
                    <th className="px-4 py-3 font-semibold text-[#17191C]">Hasil yang Diharapkan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E7EC]">
                  {PHASE2_UAT_SCENARIOS.map((u) => (
                    <tr key={u.id} className="hover:bg-[#FAFAFB] align-top">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <p className="font-mono font-semibold text-[#6F3E1D]">{u.id}</p>
                        <p className="text-[11px] text-[#6E7687] mt-0.5 font-mono">{u.module}</p>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-[#525866]">{u.testType}</td>
                      <td className="px-4 py-3 font-medium text-[#17191C] max-w-[200px]">{u.scenario}</td>
                      <td className="px-4 py-3 text-[#374151] max-w-[240px]">{u.steps}</td>
                      <td className="px-4 py-3 text-[#166534] max-w-[240px]">{u.expectedResult}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E4E7EC]">
              <h2 className="text-base font-semibold text-[#17191C]">
                Development Backlog Fase 2 ({PHASE2_BACKLOG.length} Item)
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#FAFAFB] border-b border-[#E4E7EC]">
                    <th className="px-4 py-3 font-semibold text-[#17191C] whitespace-nowrap">ID</th>
                    <th className="px-4 py-3 font-semibold text-[#17191C] whitespace-nowrap">Epic</th>
                    <th className="px-4 py-3 font-semibold text-[#17191C]">Item Backlog</th>
                    <th className="px-4 py-3 font-semibold text-[#17191C] whitespace-nowrap">Tier</th>
                    <th className="px-4 py-3 font-semibold text-[#17191C] whitespace-nowrap">Workstream / Dep</th>
                    <th className="px-4 py-3 font-semibold text-[#17191C]">Kriteria Selesai</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E7EC]">
                  {PHASE2_BACKLOG.map((b) => (
                    <tr key={b.id} className="hover:bg-[#FAFAFB] align-top">
                      <td className="px-4 py-3 font-mono text-[#6F3E1D] whitespace-nowrap">{b.id}</td>
                      <td className="px-4 py-3 whitespace-nowrap text-[#525866]">{b.epic}</td>
                      <td className="px-4 py-3 font-medium text-[#17191C]">{b.item}</td>
                      <td className="px-4 py-3 whitespace-nowrap font-mono text-[11px] text-[#374151]">{b.tier}</td>
                      <td className="px-4 py-3 whitespace-nowrap font-mono text-[11px] text-[#6E7687]">
                        {b.workstream} · {b.dependency}
                      </td>
                      <td className="px-4 py-3 text-[#374151]">{b.criteria}</td>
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
