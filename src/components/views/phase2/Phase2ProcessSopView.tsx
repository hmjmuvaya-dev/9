import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { PHASE2_PROCESSES, PHASE2_SOPS } from '../../../data/phase2/processSopF2';
import { PHASE2_DIAGRAMS } from '../../../data/phase2/diagramsF2';
import { MermaidDiagram } from '../../MermaidDiagram';

export function Phase2ProcessSopView() {
  const [subTab, setSubTab] = useState<'process' | 'sop'>('process');
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('Semua');

  const p2pDiag = PHASE2_DIAGRAMS.find((d) => d.id === 'f2-procure-to-pay')!;
  const prodDiag = PHASE2_DIAGRAMS.find((d) => d.id === 'f2-production-waste')!;

  const depts = ['Semua', ...Array.from(new Set(PHASE2_SOPS.map((s) => s.department)))];

  const filteredProcesses = useMemo(() => {
    const q = search.trim().toLowerCase();
    return PHASE2_PROCESSES.filter(
      (p) =>
        !q ||
        p.id.toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q) ||
        p.owner.toLowerCase().includes(q)
    );
  }, [search]);

  const filteredSops = useMemo(() => {
    const q = search.trim().toLowerCase();
    return PHASE2_SOPS.filter((s) => {
      if (deptFilter !== 'Semua' && s.department !== deptFilter) return false;
      if (q) {
        return (
          s.id.toLowerCase().includes(q) ||
          s.name.toLowerCase().includes(q) ||
          s.owner.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [search, deptFilter]);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#D5DADD] rounded-lg p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-xs text-[#0064D9] font-medium">
              BAGIAN 5 & 6 · F2-D15 & F2-D16
            </p>
            <h1 className="text-xl font-bold text-[#1D2D3E] mt-1">
              End-to-End Process Map (14) & Master SOP Registry (24)
            </h1>
            <p className="text-xs text-[#475E75] mt-1 max-w-[70ch]">
              Seluruh proses memiliki 19 atribut lengkap dan setiap SOP ditulis sebagai prosedur operasional langkah demi langkah lengkap dengan kontrol, bukti audit, dan penanganan pengecualian.
            </p>
          </div>
          <div className="inline-flex items-center gap-1 p-1 bg-[#EAECEE] rounded-md self-start shrink-0">
            <button
              type="button"
              onClick={() => { setSubTab('process'); setSearch(''); }}
              className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap cursor-pointer ${
                subTab === 'process' ? 'bg-white text-[#1D2D3E]' : 'text-[#475E75]'
              }`}
            >
              14 Proses E2E
            </button>
            <button
              type="button"
              onClick={() => { setSubTab('sop'); setSearch(''); }}
              className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap cursor-pointer ${
                subTab === 'sop' ? 'bg-white text-[#1D2D3E]' : 'text-[#475E75]'
              }`}
            >
              24 SOP Lengkap
            </button>
          </div>
        </div>

        <div className="mt-4 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-[#556B82] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={subTab === 'process' ? 'Cari P2-01, nama proses...' : 'Cari SOP-PRC-001, judul...'}
              className="w-full pl-9 pr-3 py-2 text-xs bg-[#F5F6F7] border border-[#D5DADD] rounded-md text-[#1D2D3E] focus:outline-none focus:bg-white focus:border-[#0064D9]"
            />
          </div>
          {subTab === 'sop' && (
            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="text-xs border border-[#A9B4BE] rounded-md px-3 py-2 bg-white text-[#1D2D3E]"
            >
              {depts.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          )}
        </div>
      </div>

      {subTab === 'process' ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <MermaidDiagram diagram={p2pDiag} compact />
            <MermaidDiagram diagram={prodDiag} compact />
          </div>

          <div className="space-y-4">
            {filteredProcesses.map((p) => (
              <div key={p.id} className="bg-white border border-[#D5DADD] rounded-lg p-5 space-y-3">
                <div className="border-b border-[#D5DADD] pb-3 flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                  <div>
                    <p className="text-xs text-[#556B82]">
                      <span className="font-mono font-semibold text-[#0064D9]">{p.id}</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      {p.department}
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      {p.relatedModule}
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      SOP: <span className="font-mono text-[#1D2D3E]">{p.relatedSop}</span>
                    </p>
                    <h3 className="text-base font-semibold text-[#1D2D3E] mt-0.5">{p.name}</h3>
                    <p className="text-xs text-[#475E75] mt-0.5">{p.objective}</p>
                  </div>
                  <div className="text-xs sm:text-right shrink-0">
                    <p className="text-[#556B82]">Process Owner</p>
                    <p className="font-semibold text-[#1D2D3E]">{p.owner}</p>
                    <p className="text-[11px] text-[#556B82]">{p.role}</p>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                  <div>
                    <p className="font-semibold text-[#1D2D3E]">Trigger & Input</p>
                    <p className="text-[#475E75] mt-0.5">Trigger: {p.trigger}</p>
                    <p className="text-[#556B82] mt-1">Input: {p.input}</p>
                  </div>
                  <div>
                    <p className="font-semibold text-[#1D2D3E]">Aktivitas & Keputusan</p>
                    <ol className="list-decimal pl-4 text-[#475E75] mt-0.5 space-y-0.5">
                      {p.activities.map((a) => <li key={a}>{a}</li>)}
                    </ol>
                    <p className="text-[#1D2D3E] mt-1">Keputusan: {p.decisionPoint}</p>
                  </div>
                  <div>
                    <p className="font-semibold text-[#1D2D3E]">Output, Approval & Rules</p>
                    <p className="text-[#475E75] mt-0.5">Output: {p.output}</p>
                    <p className="text-[#0064D9] mt-1">Approval: {p.approvalReq}</p>
                    <p className="font-mono text-[11px] text-[#0064D9] mt-1">{p.businessRules.join(', ')}</p>
                  </div>
                  <div>
                    <p className="font-semibold text-[#1D2D3E]">Risiko, Kontrol & Exception</p>
                    <p className="text-[#AA0808] mt-0.5">Risiko: {p.risk}</p>
                    <p className="text-[#256F3A] mt-1">Kontrol: {p.internalControl}</p>
                    <p className="text-[#B44B00] mt-1">Exception: {p.exceptionHandling}</p>
                    <p className="font-mono text-[11px] text-[#475E75] mt-1">{p.kpi}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredSops.map((s) => (
            <div key={s.id} className="bg-white border border-[#D5DADD] rounded-lg p-5 space-y-3">
              <div className="border-b border-[#D5DADD] pb-3 flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                <div>
                  <p className="text-xs text-[#556B82]">
                    <span className="font-mono font-semibold text-[#0064D9]">{s.id}</span>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    {s.department}
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    Versi {s.version}
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    Efektif: {s.effectiveDate}
                  </p>
                  <h3 className="text-base font-semibold text-[#1D2D3E] mt-0.5">{s.name}</h3>
                  <p className="text-xs text-[#475E75] mt-0.5">{s.objective}</p>
                </div>
                <p className="text-xs text-[#556B82] shrink-0">
                  Owner: <strong className="text-[#1D2D3E]">{s.owner}</strong>
                </p>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 text-xs">
                <div className="lg:col-span-6">
                  <p className="font-semibold text-[#1D2D3E] mb-1">Prosedur Langkah demi Langkah</p>
                  <ol className="list-decimal pl-4 text-[#2B3C4E] space-y-1 leading-relaxed">
                    {s.procedure.map((step, i) => <li key={i}>{step}</li>)}
                  </ol>
                </div>
                <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <p className="font-semibold text-[#1D2D3E]">Cakupan & Peran</p>
                    <p className="text-[#475E75] mt-0.5">{s.scope}</p>
                    <p className="text-[#556B82] mt-1">Peran: {s.roles}</p>
                    <p className="text-[#556B82] mt-1">Alat: {s.tools}</p>
                  </div>
                  <div>
                    <p className="font-semibold text-[#1D2D3E]">Kontrol, Approval & Bukti</p>
                    <p className="text-[#256F3A] mt-0.5">{s.controlPoints}</p>
                    <p className="text-[#0064D9] mt-1">Approval: {s.approval}</p>
                    <p className="text-[#475E75] mt-1">Bukti: {s.evidence}</p>
                  </div>
                  <div className="sm:col-span-2 pt-2 border-t border-[#EAECEE] text-[11px] text-[#475E75]">
                    <span className="text-[#B44B00] font-medium">Exception:</span> {s.exceptionHandling}
                    <span className="mx-2">·</span>
                    <span>Dokumen: {s.documents}</span>
                    <span className="mx-2">·</span>
                    <span className="font-mono text-[#0064D9]">{s.businessRules} / {s.kpi}</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
