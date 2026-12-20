import { useState } from 'react';
import { PHASE2_DOMAINS } from '../../../data/phase2/domainsF2';
import { PHASE2_DIAGRAMS } from '../../../data/phase2/diagramsF2';
import { MermaidDiagram } from '../../MermaidDiagram';

export function Phase2DomainsView() {
  const [selectedId, setSelectedId] = useState<string>('DOM-1');
  const active = PHASE2_DOMAINS.find((d) => d.id === selectedId) || PHASE2_DOMAINS[0];

  const diagMap: Record<string, string> = {
    'DOM-1': 'f2-procure-to-pay',
    'DOM-4': 'f2-production-waste',
    'DOM-8': 'f2-approval-workflow',
    'DOM-9': 'f2-variance-loop',
  };
  const activeDiag = diagMap[active.id]
    ? PHASE2_DIAGRAMS.find((dg) => dg.id === diagMap[active.id])
    : undefined;

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#E4E7EC] rounded-lg p-6">
        <p className="text-xs text-[#6F3E1D] font-medium">BAGIAN 4 · Domain 1–9</p>
        <h1 className="text-xl font-bold text-[#17191C] mt-1">
          Arsitektur 9 Domain Operational Control System
        </h1>
        <p className="text-xs text-[#525866] mt-1 max-w-[70ch]">
          Pilih domain untuk memeriksa ruang lingkup operasional, mekanisme kontrol internal, daftar laporan wajib, serta diagram alur terkait.
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-1 p-1 bg-[#F2F4F7] rounded-md">
          {PHASE2_DOMAINS.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => setSelectedId(d.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedId === d.id
                  ? 'bg-white text-[#17191C]'
                  : 'text-[#525866] hover:text-[#17191C]'
              }`}
            >
              {d.number}. {d.shortTitle}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white border border-[#E4E7EC] rounded-lg p-6 md:p-8 space-y-6">
        <div className="border-b border-[#E4E7EC] pb-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div>
            <p className="text-xs font-mono text-[#6F3E1D] font-medium">
              {active.id} · Klasifikasi: {active.tier}
            </p>
            <h2 className="text-xl font-bold text-[#17191C] mt-1">
              Domain {active.number} — {active.title}
            </h2>
            <p className="text-sm text-[#525866] mt-2 max-w-[72ch] leading-relaxed">
              {active.summary}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {active.subsections.map((sub) => (
            <div key={sub.code} className="border border-[#E4E7EC] rounded-md p-4 space-y-2.5 bg-[#FAFAFB]">
              <h3 className="text-sm font-semibold text-[#17191C]">
                <span className="font-mono text-[#6F3E1D] mr-1.5">{sub.code}</span>
                {sub.title}
              </h3>
              <ul className="list-disc pl-4 text-xs text-[#374151] space-y-1.5 leading-relaxed">
                {sub.items.map((it) => (
                  <li key={it}>{it}</li>
                ))}
              </ul>
              {sub.note && (
                <p className="text-[11px] text-[#B45309] pt-2 border-t border-[#E4E7EC]">
                  {sub.note}
                </p>
              )}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
          <div>
            <h3 className="text-sm font-semibold text-[#17191C] mb-2">Kontrol Internal Utama</h3>
            <ul className="list-disc pl-4 text-xs text-[#166534] space-y-1.5 leading-relaxed">
              {active.keyControls.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-[#17191C] mb-2">
              Laporan Wajib ({active.reports.length})
            </h3>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-[#525866]">
              {active.reports.map((r) => (
                <li key={r} className="py-1 border-b border-[#F2F4F7]">
                  {r}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {activeDiag && <MermaidDiagram diagram={activeDiag} compact />}
    </div>
  );
}
