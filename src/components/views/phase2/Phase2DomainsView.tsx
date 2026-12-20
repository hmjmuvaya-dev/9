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
      <div className="bg-white border border-[#D5DADD] rounded-lg p-6">
        <p className="text-xs text-[#0064D9] font-medium">BAGIAN 4 · Domain 1–9</p>
        <h1 className="text-xl font-bold text-[#1D2D3E] mt-1">
          Arsitektur 9 Domain Operational Control System
        </h1>
        <p className="text-xs text-[#475E75] mt-1 max-w-[70ch]">
          Pilih domain untuk memeriksa ruang lingkup operasional, mekanisme kontrol internal, daftar laporan wajib, serta diagram alur terkait.
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-1 p-1 bg-[#EAECEE] rounded-md">
          {PHASE2_DOMAINS.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => setSelectedId(d.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedId === d.id
                  ? 'bg-white text-[#1D2D3E]'
                  : 'text-[#475E75] hover:text-[#1D2D3E]'
              }`}
            >
              {d.number}. {d.shortTitle}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white border border-[#D5DADD] rounded-lg p-6 md:p-8 space-y-6">
        <div className="border-b border-[#D5DADD] pb-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div>
            <p className="text-xs font-mono text-[#0064D9] font-medium">
              {active.id} · Klasifikasi: {active.tier}
            </p>
            <h2 className="text-xl font-bold text-[#1D2D3E] mt-1">
              Domain {active.number} — {active.title}
            </h2>
            <p className="text-sm text-[#475E75] mt-2 max-w-[72ch] leading-relaxed">
              {active.summary}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {active.subsections.map((sub) => (
            <div key={sub.code} className="border border-[#D5DADD] rounded-md p-4 space-y-2.5 bg-[#F5F6F7]">
              <h3 className="text-sm font-semibold text-[#1D2D3E]">
                <span className="font-mono text-[#0064D9] mr-1.5">{sub.code}</span>
                {sub.title}
              </h3>
              <ul className="list-disc pl-4 text-xs text-[#2B3C4E] space-y-1.5 leading-relaxed">
                {sub.items.map((it) => (
                  <li key={it}>{it}</li>
                ))}
              </ul>
              {sub.note && (
                <p className="text-[11px] text-[#B44B00] pt-2 border-t border-[#D5DADD]">
                  {sub.note}
                </p>
              )}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
          <div>
            <h3 className="text-sm font-semibold text-[#1D2D3E] mb-2">Kontrol Internal Utama</h3>
            <ul className="list-disc pl-4 text-xs text-[#256F3A] space-y-1.5 leading-relaxed">
              {active.keyControls.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-[#1D2D3E] mb-2">
              Laporan Wajib ({active.reports.length})
            </h3>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-[#475E75]">
              {active.reports.map((r) => (
                <li key={r} className="py-1 border-b border-[#EAECEE]">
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
