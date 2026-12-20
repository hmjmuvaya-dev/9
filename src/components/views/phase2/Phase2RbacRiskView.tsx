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
  if (lower === 'tidak') return 'text-[#75879A]';
  if (lower === 'ya' || lower.startsWith('semua')) return 'text-[#256F3A] font-medium';
  return 'text-[#1D2D3E]';
}

function heatCellClass(impact: number, likelihood: number) {
  const score = impact * likelihood;
  if (score >= 16) return 'bg-[#FFE4E4] text-[#840606]';
  if (score >= 10) return 'bg-[#FFF2E2] text-[#8E3A00]';
  if (score >= 5) return 'bg-[#EBF5FF] text-[#0064D9]';
  return 'bg-[#EAECEE] text-[#475E75]';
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
          <p className="text-xs font-medium text-[#0064D9]">
            F2-D24 – F2-D29 · Kontrol Akses, Risiko, Roadmap & QA/UAT
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-[#1D2D3E] mt-1">
            RBAC (17 Peran), Risiko (18), Roadmap 22 Minggu & UAT
          </h1>
          <p className="text-sm text-[#475E75] mt-1 max-w-[70ch]">
            Matriks pemisahan tugas lintas 17 peran, peta panas risiko 5×5 dengan kontrol preventif/detektif/korektif, jadwal implementasi [ASUMSI] 22 minggu, serta 12 skenario UAT.
          </p>
        </div>

        <div className="inline-flex flex-wrap border border-[#D5DADD] rounded-md bg-white p-0.5 self-start shrink-0">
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
                tab === item.id ? 'bg-[#0064D9] text-white' : 'text-[#475E75] hover:text-[#1D2D3E]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'rbac' && (
        <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-[#D5DADD]">
            <h2 className="text-base font-semibold text-[#1D2D3E]">
              Matriks RBAC & Segregation of Duties (17 Peran)
            </h2>
            <p className="text-xs text-[#556B82] mt-0.5">
              Cakupan aksi: Create · Read · Update · Delete · Submit · Approve · Reject · Export · Configure. System Admin dilarang menghapus audit_logs atau mengubah transaksi.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#F5F6F7] border-b border-[#D5DADD]">
                  <th className="sticky left-0 z-10 bg-[#F5F6F7] px-4 py-3 font-semibold text-[#1D2D3E] border-r border-[#D5DADD] whitespace-nowrap">
                    Peran (Role)
                  </th>
                  <th className="px-3 py-3 font-semibold text-[#1D2D3E] whitespace-nowrap">Scope</th>
                  <th className="px-3 py-3 font-semibold text-[#1D2D3E] whitespace-nowrap">Create</th>
                  <th className="px-3 py-3 font-semibold text-[#1D2D3E] whitespace-nowrap">Read</th>
                  <th className="px-3 py-3 font-semibold text-[#1D2D3E] whitespace-nowrap">Update</th>
                  <th className="px-3 py-3 font-semibold text-[#1D2D3E] whitespace-nowrap">Delete</th>
                  <th className="px-3 py-3 font-semibold text-[#1D2D3E] whitespace-nowrap">Submit</th>
                  <th className="px-3 py-3 font-semibold text-[#1D2D3E] whitespace-nowrap">Approve</th>
                  <th className="px-3 py-3 font-semibold text-[#1D2D3E] whitespace-nowrap">Reject</th>
                  <th className="px-3 py-3 font-semibold text-[#1D2D3E] whitespace-nowrap">Export</th>
                  <th className="px-3 py-3 font-semibold text-[#1D2D3E] whitespace-nowrap">Configure</th>
                  <th className="px-4 py-3 font-semibold text-[#1D2D3E] whitespace-nowrap">Batasan SoD</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D5DADD]">
                {PHASE2_RBAC_MATRIX.map((r) => (
                  <tr key={r.role} className="hover:bg-[#F5F6F7]">
                    <td className="sticky left-0 z-10 bg-white px-4 py-2.5 font-semibold text-[#1D2D3E] border-r border-[#D5DADD] whitespace-nowrap">
                      {r.role}
                    </td>
                    <td className="px-3 py-2.5 text-[#475E75] whitespace-nowrap">{r.scope}</td>
                    <td className={`px-3 py-2.5 whitespace-nowrap ${permClass(r.create)}`}>{r.create}</td>
                    <td className={`px-3 py-2.5 whitespace-nowrap ${permClass(r.read)}`}>{r.read}</td>
                    <td className={`px-3 py-2.5 whitespace-nowrap ${permClass(r.update)}`}>{r.update}</td>
                    <td className={`px-3 py-2.5 whitespace-nowrap ${permClass(r.delete)}`}>{r.delete}</td>
                    <td className={`px-3 py-2.5 whitespace-nowrap ${permClass(r.submit)}`}>{r.submit}</td>
                    <td className={`px-3 py-2.5 whitespace-nowrap ${permClass(r.approve)}`}>{r.approve}</td>
                    <td className={`px-3 py-2.5 whitespace-nowrap ${permClass(r.reject)}`}>{r.reject}</td>
                    <td className={`px-3 py-2.5 whitespace-nowrap ${permClass(r.export)}`}>{r.export}</td>
                    <td className={`px-3 py-2.5 whitespace-nowrap ${permClass(r.configure)}`}>{r.configure}</td>
                    <td className="px-4 py-2.5 text-[#0064D9] whitespace-nowrap">{r.note}</td>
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
          <div className="bg-white border border-[#D5DADD] rounded-lg p-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
              <div>
                <h2 className="text-base font-semibold text-[#1D2D3E]">
                  Peta Panas Risiko 5×5 (Dampak × Kemungkinan)
                </h2>
                <p className="text-xs text-[#556B82] mt-0.5">
                  Klik sel berangka untuk memfilter daftar risiko di bawah.
                </p>
              </div>
              {selectedRiskCell && (
                <button
                  type="button"
                  onClick={() => setSelectedRiskCell(null)}
                  className="text-xs font-medium text-[#0064D9] hover:underline self-start cursor-pointer"
                >
                  Tampilkan semua (18)
                </button>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="border-collapse text-xs">
                <thead>
                  <tr>
                    <th className="p-2 text-[11px] font-medium text-[#556B82] text-right pr-3">
                      Dampak \ Peluang
                    </th>
                    {[1, 2, 3, 4, 5].map((l) => (
                      <th key={l} className="w-20 p-2 text-center font-mono text-[11px] text-[#475E75]">
                        L{l}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[5, 4, 3, 2, 1].map((i) => (
                    <tr key={i}>
                      <td className="p-2 pr-3 text-right font-mono text-[11px] text-[#475E75] font-medium">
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
                                  ? 'border-[#1D2D3E] ring-1 ring-[#1D2D3E]'
                                  : 'border-[#D5DADD]'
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
          <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-[#D5DADD] flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#1D2D3E]">
                Risk Register & Internal Control Matrix ({displayedRisks.length} Risiko)
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F5F6F7] border-b border-[#D5DADD]">
                    <th className="px-4 py-3 font-semibold text-[#1D2D3E] whitespace-nowrap">ID / Level</th>
                    <th className="px-4 py-3 font-semibold text-[#1D2D3E]">Risiko & Akar Masalah</th>
                    <th className="px-3 py-3 font-semibold text-[#1D2D3E] text-center whitespace-nowrap">I × L</th>
                    <th className="px-4 py-3 font-semibold text-[#1D2D3E]">Kontrol Preventif</th>
                    <th className="px-4 py-3 font-semibold text-[#1D2D3E]">Kontrol Detektif</th>
                    <th className="px-4 py-3 font-semibold text-[#1D2D3E]">Tindakan Korektif</th>
                    <th className="px-4 py-3 font-semibold text-[#1D2D3E] whitespace-nowrap">Owner / KPI</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D5DADD]">
                  {displayedRisks.map((r) => (
                    <tr key={r.id} className="hover:bg-[#F5F6F7] align-top">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <p className="font-mono text-[11px] text-[#0064D9]">{r.id}</p>
                        <div className="mt-0.5">
                          <RiskLevelText level={r.level} />
                        </div>
                      </td>
                      <td className="px-4 py-3 max-w-[230px]">
                        <p className="font-medium text-[#1D2D3E]">{r.description}</p>
                        <p className="text-[11px] text-[#556B82] mt-0.5">Akar: {r.rootCause}</p>
                      </td>
                      <td className="px-3 py-3 text-center font-mono tabular-nums whitespace-nowrap text-[#1D2D3E]">
                        {r.impact} × {r.likelihood}
                      </td>
                      <td className="px-4 py-3 text-[#2B3C4E] max-w-[180px]">{r.preventive}</td>
                      <td className="px-4 py-3 text-[#2B3C4E] max-w-[180px]">{r.detective}</td>
                      <td className="px-4 py-3 text-[#2B3C4E] max-w-[180px]">{r.corrective}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <p className="text-[#1D2D3E]">{r.owner}</p>
                        <p className="font-mono text-[11px] text-[#0064D9] mt-0.5">{r.monitoringKpi}</p>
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
                className="bg-white border border-[#D5DADD] rounded-lg p-5 space-y-3"
              >
                <div className="border-b border-[#D5DADD] pb-3">
                  <p className="text-[11px] font-mono text-[#0064D9]">
                    {w.id} · {w.weeks}
                  </p>
                  <h3 className="text-base font-semibold text-[#1D2D3E] mt-0.5">{w.name}</h3>
                  <p className="text-xs text-[#475E75] mt-1">{w.objective}</p>
                </div>
                <dl className="space-y-2.5 text-xs">
                  <div>
                    <dt className="text-[11px] font-semibold text-[#556B82]">Ruang Lingkup</dt>
                    <dd className="text-[#1D2D3E] mt-0.5">{w.scope.join(' · ')}</dd>
                  </div>
                  <div>
                    <dt className="text-[11px] font-semibold text-[#556B82]">Aktivitas Utama</dt>
                    <dd className="mt-0.5">
                      <ul className="list-disc list-inside text-[#2B3C4E] space-y-0.5">
                        {w.activities.map((a) => (
                          <li key={a}>{a}</li>
                        ))}
                      </ul>
                    </dd>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <dt className="text-[11px] font-semibold text-[#556B82]">Ketergantungan</dt>
                      <dd className="text-[#2B3C4E] mt-0.5">{w.dependencies}</dd>
                    </div>
                    <div>
                      <dt className="text-[11px] font-semibold text-[#556B82]">Tim</dt>
                      <dd className="text-[#2B3C4E] mt-0.5">{w.team}</dd>
                    </div>
                  </div>
                  <div>
                    <dt className="text-[11px] font-semibold text-[#556B82]">Deliverables</dt>
                    <dd className="text-[#1D2D3E] mt-0.5">{w.deliverables.join(' · ')}</dd>
                  </div>
                  <div className="pt-2 border-t border-[#EAECEE] space-y-1.5">
                    <div>
                      <dt className="text-[11px] font-semibold text-[#556B82]">Risiko</dt>
                      <dd className="text-[#B44B00]">{w.risks}</dd>
                    </div>
                    <div>
                      <dt className="text-[11px] font-semibold text-[#556B82]">Pengujian</dt>
                      <dd className="text-[#2B3C4E]">{w.testing}</dd>
                    </div>
                    <div>
                      <dt className="text-[11px] font-semibold text-[#556B82]">Kriteria Diterima</dt>
                      <dd className="text-[#256F3A]">{w.acceptance}</dd>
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
          <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-[#D5DADD]">
              <h2 className="text-base font-semibold text-[#1D2D3E]">
                QA & UAT Test Scenarios (12 Skenario Kritis)
              </h2>
              <p className="text-xs text-[#556B82] mt-0.5">
                Seluruh skenario wajib lulus pada pilot outlet sebelum go-live menyeluruh.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F5F6F7] border-b border-[#D5DADD]">
                    <th className="px-4 py-3 font-semibold text-[#1D2D3E] whitespace-nowrap">ID / Modul</th>
                    <th className="px-4 py-3 font-semibold text-[#1D2D3E] whitespace-nowrap">Tipe Uji</th>
                    <th className="px-4 py-3 font-semibold text-[#1D2D3E]">Skenario</th>
                    <th className="px-4 py-3 font-semibold text-[#1D2D3E]">Langkah Pengujian</th>
                    <th className="px-4 py-3 font-semibold text-[#1D2D3E]">Hasil yang Diharapkan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D5DADD]">
                  {PHASE2_UAT_SCENARIOS.map((u) => (
                    <tr key={u.id} className="hover:bg-[#F5F6F7] align-top">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <p className="font-mono font-semibold text-[#0064D9]">{u.id}</p>
                        <p className="text-[11px] text-[#556B82] mt-0.5 font-mono">{u.module}</p>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-[#475E75]">{u.testType}</td>
                      <td className="px-4 py-3 font-medium text-[#1D2D3E] max-w-[200px]">{u.scenario}</td>
                      <td className="px-4 py-3 text-[#2B3C4E] max-w-[240px]">{u.steps}</td>
                      <td className="px-4 py-3 text-[#256F3A] max-w-[240px]">{u.expectedResult}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-[#D5DADD]">
              <h2 className="text-base font-semibold text-[#1D2D3E]">
                Development Backlog Fase 2 ({PHASE2_BACKLOG.length} Item)
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F5F6F7] border-b border-[#D5DADD]">
                    <th className="px-4 py-3 font-semibold text-[#1D2D3E] whitespace-nowrap">ID</th>
                    <th className="px-4 py-3 font-semibold text-[#1D2D3E] whitespace-nowrap">Epic</th>
                    <th className="px-4 py-3 font-semibold text-[#1D2D3E]">Item Backlog</th>
                    <th className="px-4 py-3 font-semibold text-[#1D2D3E] whitespace-nowrap">Tier</th>
                    <th className="px-4 py-3 font-semibold text-[#1D2D3E] whitespace-nowrap">Workstream / Dep</th>
                    <th className="px-4 py-3 font-semibold text-[#1D2D3E]">Kriteria Selesai</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D5DADD]">
                  {PHASE2_BACKLOG.map((b) => (
                    <tr key={b.id} className="hover:bg-[#F5F6F7] align-top">
                      <td className="px-4 py-3 font-mono text-[#0064D9] whitespace-nowrap">{b.id}</td>
                      <td className="px-4 py-3 whitespace-nowrap text-[#475E75]">{b.epic}</td>
                      <td className="px-4 py-3 font-medium text-[#1D2D3E]">{b.item}</td>
                      <td className="px-4 py-3 whitespace-nowrap font-mono text-[11px] text-[#2B3C4E]">{b.tier}</td>
                      <td className="px-4 py-3 whitespace-nowrap font-mono text-[11px] text-[#556B82]">
                        {b.workstream} · {b.dependency}
                      </td>
                      <td className="px-4 py-3 text-[#2B3C4E]">{b.criteria}</td>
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
