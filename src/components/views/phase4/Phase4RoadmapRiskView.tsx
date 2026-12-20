import { useState } from 'react';
import {
  PHASE4_COSTS,
  PHASE4_EPICS,
  PHASE4_RESOURCES,
  PHASE4_RISKS,
  PHASE4_TEST_SCENARIOS,
  PHASE4_TEST_TYPES,
  PHASE4_WORKSTREAMS,
} from '../../../data/phase4/prdRoadmapDelivF4';
import { PHASE4_DIAGRAMS } from '../../../data/phase4/diagramsF4';
import { MermaidDiagram } from '../../MermaidDiagram';

type Tab = 'roadmap' | 'backlog' | 'qa' | 'cost' | 'risk';

export function Phase4RoadmapRiskView() {
  const [tab, setTab] = useState<Tab>('roadmap');
  const [selectedCell, setSelectedCell] = useState<{ i: number; l: number } | null>(null);

  const cellRisks = (impact: number, likelihood: number) =>
    PHASE4_RISKS.filter((r) => r.impact === impact && r.likelihood === likelihood);

  const displayedRisks = selectedCell
    ? cellRisks(selectedCell.i, selectedCell.l)
    : [...PHASE4_RISKS].sort((a, b) => b.impact * b.likelihood - a.impact * a.likelihood);

  return (
    <div className="space-y-6">
      <div className="border-b border-[#D5DADD] pb-5">
        <p className="text-[11px] font-mono text-[#0064D9]">
          FASE 4 · DELIVERY, QA, BIAYA &amp; MANAJEMEN RISIKO
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-[#1D2D3E] mt-1">
          Roadmap (~24+ Minggu), Backlog, QA &amp; Risk Register
        </h1>
        <p className="text-sm text-[#475E75] mt-1 max-w-[75ch]">
          Seluruh estimasi durasi, kapasitas FTE, dan kategori biaya ditandai <span className="font-mono text-[#B44B00]">[ASUMSI]</span> tanpa angka vendor rekaan hingga validasi penawaran resmi.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-[#D5DADD] pb-3">
        {[
          { id: 'roadmap', label: `Roadmap (${PHASE4_WORKSTREAMS.length} WS)` },
          { id: 'backlog', label: `Backlog (EP-01–EP-15)` },
          { id: 'qa', label: `QA (${PHASE4_TEST_TYPES.length} Tipe & ${PHASE4_TEST_SCENARIOS.length} TS)` },
          { id: 'cost', label: `Resource (${PHASE4_RESOURCES.length}) & Biaya` },
          { id: 'risk', label: `Risk Heatmap (${PHASE4_RISKS.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as Tab)}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
              tab === t.id
                ? 'bg-[#EBF5FF] border-[#0064D9] text-[#0064D9]'
                : 'bg-white border-[#D5DADD] text-[#475E75] hover:text-[#1D2D3E]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Roadmap */}
      {tab === 'roadmap' && (
        <div className="space-y-6">
          <MermaidDiagram diagram={PHASE4_DIAGRAMS['f4-gantt-24w']} />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {PHASE4_WORKSTREAMS.map((ws) => (
              <div key={ws.id} className="bg-white border border-[#D5DADD] rounded-lg p-5 space-y-2.5 text-xs">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-mono font-semibold text-[#0064D9]">{ws.id}</span>
                  <span className="text-[11px] text-[#556B82]">{ws.window}</span>
                </div>
                <h2 className="text-sm font-semibold text-[#1D2D3E]">{ws.name}</h2>
                <ul className="space-y-1 text-[#475E75]">
                  {ws.objectives.map((obj, idx) => (
                    <li key={idx}>· {obj}</li>
                  ))}
                </ul>
                <div className="pt-2 border-t border-[#D5DADD] text-[11px] text-[#556B82] space-y-0.5">
                  <p><span className="font-semibold text-[#1D2D3E]">Lead:</span> {ws.leadRole}</p>
                  <p><span className="font-semibold text-[#1D2D3E]">Epics:</span> <span className="font-mono">{ws.deliverables}</span></p>
                  <p><span className="font-semibold text-[#1D2D3E]">Gate:</span> {ws.gateCriteria}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Backlog */}
      {tab === 'backlog' && (
        <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#F5F6F7] border-b border-[#D5DADD] text-[11px] font-semibold text-[#556B82]">
                  <th className="py-2.5 px-4">Epic</th>
                  <th className="py-2.5 px-4">WS / Prio</th>
                  <th className="py-2.5 px-4">Estimasi</th>
                  <th className="py-2.5 px-4">Ruang Lingkup &amp; Dependensi</th>
                  <th className="py-2.5 px-4">Exit Criteria</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D5DADD]">
                {PHASE4_EPICS.map((ep) => (
                  <tr key={ep.id} className="hover:bg-[#F5F6F7]">
                    <td className="py-3 px-4 align-top">
                      <span className="font-mono text-[#0064D9] mr-1.5">{ep.id}</span>
                      <span className="font-semibold text-[#1D2D3E]">{ep.title}</span>
                    </td>
                    <td className="py-3 px-4 align-top whitespace-nowrap font-mono text-[11px]">
                      {ep.workstream} · <span className={ep.priority === 'P0' ? 'text-[#AA0808]' : 'text-[#0064D9]'}>{ep.priority}</span>
                    </td>
                    <td className="py-3 px-4 align-top whitespace-nowrap text-[#475E75] tabular-nums">{ep.estWeeks}</td>
                    <td className="py-3 px-4 align-top text-[#475E75] max-w-md">
                      <p>{ep.scopeSummary}</p>
                      <p className="text-[11px] text-[#556B82] mt-0.5">Dep: {ep.dependencies}</p>
                    </td>
                    <td className="py-3 px-4 align-top text-[#1D2D3E] max-w-xs">{ep.exitCriteria}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* QA */}
      {tab === 'qa' && (
        <div className="space-y-6">
          <div className="bg-white border border-[#D5DADD] rounded-lg p-5">
            <h2 className="text-sm font-semibold text-[#1D2D3E] mb-3">
              17 Tipe Pengujian Wajib Platform Fase 4
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-xs">
              {PHASE4_TEST_TYPES.map((tt, idx) => (
                <div key={tt} className="px-3 py-2 bg-[#F5F6F7] border border-[#D5DADD] rounded-md">
                  <span className="font-mono text-[#0064D9] mr-2">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span className="text-[#1D2D3E]">{tt}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#D5DADD]">
              <h2 className="text-sm font-semibold text-[#1D2D3E]">
                10 Skenario Uji Prioritas Kritis (TS-001–TS-010)
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F5F6F7] border-b border-[#D5DADD] text-[11px] font-semibold text-[#556B82]">
                    <th className="py-2.5 px-4">ID · Tipe</th>
                    <th className="py-2.5 px-4">Skenario &amp; Fokus Risiko</th>
                    <th className="py-2.5 px-4">Prakondisi</th>
                    <th className="py-2.5 px-4">Hasil Diharapkan</th>
                    <th className="py-2.5 px-4">Severity</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D5DADD]">
                  {PHASE4_TEST_SCENARIOS.map((ts) => (
                    <tr key={ts.id} className="hover:bg-[#F5F6F7]">
                      <td className="py-3 px-4 align-top whitespace-nowrap">
                        <span className="font-mono text-[#0064D9]">{ts.id}</span>
                        <p className="text-[11px] text-[#556B82]">{ts.type}</p>
                      </td>
                      <td className="py-3 px-4 align-top max-w-xs">
                        <p className="font-semibold text-[#1D2D3E]">{ts.title}</p>
                        <p className="text-[11px] text-[#556B82]">Risiko: {ts.riskFocus}</p>
                      </td>
                      <td className="py-3 px-4 align-top text-[#475E75] max-w-xs">{ts.precondition}</td>
                      <td className="py-3 px-4 align-top text-[#1D2D3E] max-w-sm">{ts.expectedResult}</td>
                      <td className="py-3 px-4 align-top whitespace-nowrap">
                        <span
                          className={`font-semibold ${
                            ts.severity === 'Blocker'
                              ? 'text-[#AA0808]'
                              : ts.severity === 'Kritis'
                                ? 'text-[#B44B00]'
                                : 'text-[#475E75]'
                          }`}
                        >
                          {ts.severity}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Resource & Cost */}
      {tab === 'cost' && (
        <div className="space-y-6">
          <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#D5DADD]">
              <h2 className="text-sm font-semibold text-[#1D2D3E]">
                Perencanaan Sumber Daya (14 Role FTE [ASUMSI])
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F5F6F7] border-b border-[#D5DADD] text-[11px] font-semibold text-[#556B82]">
                    <th className="py-2.5 px-4">Role</th>
                    <th className="py-2.5 px-4">Workstream</th>
                    <th className="py-2.5 px-4">Estimasi FTE</th>
                    <th className="py-2.5 px-4">Fokus Periode</th>
                    <th className="py-2.5 px-4">Catatan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D5DADD]">
                  {PHASE4_RESOURCES.map((r) => (
                    <tr key={r.role} className="hover:bg-[#F5F6F7]">
                      <td className="py-2.5 px-4 font-semibold text-[#1D2D3E] whitespace-nowrap">{r.role}</td>
                      <td className="py-2.5 px-4 font-mono text-[11px] text-[#0064D9] whitespace-nowrap">{r.stream}</td>
                      <td className="py-2.5 px-4 tabular-nums text-[#475E75] whitespace-nowrap">{r.fte}</td>
                      <td className="py-2.5 px-4 text-[#475E75] whitespace-nowrap">{r.phaseFocus}</td>
                      <td className="py-2.5 px-4 text-[#556B82]">{r.notes}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#D5DADD]">
              <h2 className="text-sm font-semibold text-[#1D2D3E]">
                Kategori Biaya Platform (Tanpa Angka Vendor Rekaan)
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F5F6F7] border-b border-[#D5DADD] text-[11px] font-semibold text-[#556B82]">
                    <th className="py-2.5 px-4">Kategori</th>
                    <th className="py-2.5 px-4">Komponen</th>
                    <th className="py-2.5 px-4">Pemicu Biaya</th>
                    <th className="py-2.5 px-4">Strategi Optimasi</th>
                    <th className="py-2.5 px-4">Status Estimasi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D5DADD]">
                  {PHASE4_COSTS.map((c) => (
                    <tr key={c.category} className="hover:bg-[#F5F6F7]">
                      <td className="py-3 px-4 font-semibold text-[#1D2D3E] align-top whitespace-nowrap">{c.category}</td>
                      <td className="py-3 px-4 text-[#475E75] align-top max-w-xs">{c.components}</td>
                      <td className="py-3 px-4 text-[#475E75] align-top max-w-xs">{c.driver}</td>
                      <td className="py-3 px-4 text-[#1D2D3E] align-top max-w-xs">{c.optimization}</td>
                      <td className="py-3 px-4 text-[#B44B00] align-top max-w-xs">{c.estimateNote}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Risk Heatmap & Register */}
      {tab === 'risk' && (
        <div className="space-y-6">
          <div className="bg-white border border-[#D5DADD] rounded-lg p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-[#1D2D3E]">Heatmap Risiko 5×5 (Dampak × Kemungkinan)</h2>
                <p className="text-xs text-[#556B82] mt-0.5">
                  Klik sel untuk memfilter daftar risiko di bawah.
                </p>
              </div>
              {selectedCell && (
                <button
                  type="button"
                  onClick={() => setSelectedCell(null)}
                  className="text-xs font-medium text-[#0064D9] hover:text-[#004FB3] cursor-pointer"
                >
                  Tampilkan Semua ({PHASE4_RISKS.length})
                </button>
              )}
            </div>

            <div className="overflow-x-auto">
              <div className="inline-grid grid-cols-6 gap-1.5 text-xs min-w-[440px]">
                <div className="p-2 text-[10px] font-semibold text-[#556B82] flex items-end justify-end">
                  I \ L
                </div>
                {[1, 2, 3, 4, 5].map((l) => (
                  <div key={l} className="p-2 text-center font-mono text-[11px] font-semibold text-[#475E75]">
                    L{l}
                  </div>
                ))}
                {[5, 4, 3, 2, 1].map((i) => (
                  <div key={i} className="contents">
                    <div className="p-2 flex items-center justify-end font-mono text-[11px] font-semibold text-[#475E75]">
                      I{i}
                    </div>
                    {[1, 2, 3, 4, 5].map((l) => {
                      const score = i * l;
                      const count = cellRisks(i, l).length;
                      const active = selectedCell?.i === i && selectedCell?.l === l;
                      const bg =
                        score >= 15
                          ? 'bg-[#FFF3F3] text-[#840606] border-[#F5C2C2]'
                          : score >= 10
                            ? 'bg-[#FFF8F0] text-[#8E3A00] border-[#F3C391]'
                            : 'bg-[#F5F6F7] text-[#475E75] border-[#D5DADD]';
                      return (
                        <button
                          key={`${i}-${l}`}
                          type="button"
                          onClick={() => setSelectedCell(active ? null : { i, l })}
                          className={`h-12 w-16 rounded-md border flex flex-col items-center justify-center transition-colors cursor-pointer ${bg} ${
                            active ? 'ring-2 ring-[#0064D9]' : ''
                          }`}
                        >
                          <span className="font-mono text-xs font-bold tabular-nums">
                            {count > 0 ? count : '—'}
                          </span>
                          <span className="text-[9px] opacity-75">skor {score}</span>
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F5F6F7] border-b border-[#D5DADD] text-[11px] font-semibold text-[#556B82]">
                    <th className="py-2.5 px-4">ID · Skor</th>
                    <th className="py-2.5 px-4">Risiko &amp; Kategori</th>
                    <th className="py-2.5 px-4">Mitigasi</th>
                    <th className="py-2.5 px-4">Kontinjensi</th>
                    <th className="py-2.5 px-4">Indikator Dini &amp; Owner</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D5DADD]">
                  {displayedRisks.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-6 px-4 text-center text-[#556B82]">
                        Tidak ada risiko pada kombinasi dampak dan kemungkinan ini.
                      </td>
                    </tr>
                  ) : (
                    displayedRisks.map((r) => {
                      const score = r.impact * r.likelihood;
                      return (
                        <tr key={r.id} className="hover:bg-[#F5F6F7]">
                          <td className="py-3 px-4 align-top whitespace-nowrap font-mono">
                            <span className="text-[#1D2D3E]">{r.id}</span>
                            <p
                              className={`font-semibold tabular-nums ${
                                score >= 15
                                  ? 'text-[#AA0808]'
                                  : score >= 10
                                    ? 'text-[#B44B00]'
                                    : 'text-[#256F3A]'
                              }`}
                            >
                              {score} (I{r.impact}×L{r.likelihood})
                            </p>
                          </td>
                          <td className="py-3 px-4 align-top max-w-xs">
                            <p className="font-semibold text-[#1D2D3E]">{r.title}</p>
                            <p className="text-[11px] text-[#556B82]">{r.category}</p>
                          </td>
                          <td className="py-3 px-4 align-top text-[#475E75] max-w-xs">{r.mitigation}</td>
                          <td className="py-3 px-4 align-top text-[#475E75] max-w-xs">{r.contingency}</td>
                          <td className="py-3 px-4 align-top text-[11px] text-[#556B82] max-w-xs">
                            <p>{r.earlyIndicator}</p>
                            <p className="text-[#1D2D3E] mt-1">Owner: {r.owner}</p>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
