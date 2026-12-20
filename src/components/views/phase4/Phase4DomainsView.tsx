import { useState } from 'react';
import { PHASE4_DOMAINS } from '../../../data/phase4/strategyDomainsF4';
import { PHASE4_DIAGRAMS } from '../../../data/phase4/diagramsF4';
import { MermaidDiagram } from '../../MermaidDiagram';

const MARKER_COLOR = {
  ASUMSI: 'text-[#B45309]',
  VALIDASI: 'text-[#1D4ED8]',
  KEPUTUSAN: 'text-[#6F3E1D]',
};

export function Phase4DomainsView() {
  const [selectedId, setSelectedId] = useState<'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H'>('A');
  const activeDomain = PHASE4_DOMAINS.find((d) => d.id === selectedId) ?? PHASE4_DOMAINS[0];
  const diagram = activeDomain.diagramId ? PHASE4_DIAGRAMS[activeDomain.diagramId] : undefined;

  return (
    <div className="space-y-6">
      <div className="border-b border-[#E4E7EC] pb-5">
        <p className="text-[11px] font-mono text-[#6F3E1D]">
          FASE 4 · DOMAIN A–H · ARSITEKTUR KAPABILITAS
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-[#17191C] mt-1">
          8 Domain Platform Lanjutan
        </h1>
        <p className="text-sm text-[#525866] mt-1 max-w-[75ch]">
          Eksplorasi rinci ruang lingkup, input/output, pagar pengaman (guardrails), dan keputusan kunci setiap domain dari AI/BI, Predictive Ops, Franchise, Multi-Tenant SaaS, hingga Komersialisasi.
        </p>
      </div>

      {/* Domain Selector Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-[#E4E7EC] pb-3">
        {PHASE4_DOMAINS.map((dom) => {
          const active = dom.id === selectedId;
          return (
            <button
              key={dom.id}
              type="button"
              onClick={() => setSelectedId(dom.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-[#F7F1EC] border-[#6F3E1D] text-[#6F3E1D]'
                  : 'bg-white border-[#E4E7EC] text-[#525866] hover:text-[#17191C]'
              }`}
            >
              {dom.id} · {dom.title}
            </button>
          );
        })}
      </div>

      {/* Domain Overview Card */}
      <div className="bg-white border border-[#E4E7EC] rounded-lg p-5 space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <p className="text-[11px] font-mono text-[#6F3E1D]">
              {activeDomain.code} · Kompleksitas: {activeDomain.complexity}
            </p>
            <h2 className="text-xl font-bold text-[#17191C] mt-0.5">{activeDomain.title}</h2>
          </div>
          <span className="text-xs text-[#6E7687]">{activeDomain.subtitle}</span>
        </div>
        <p className="text-sm text-[#525866] leading-relaxed max-w-[80ch]">
          {activeDomain.summary}
        </p>
        <p className="text-xs text-[#17191C] pt-2 border-t border-[#E4E7EC]">
          <span className="font-semibold">Nilai Strategis:</span> {activeDomain.strategicValue}
        </p>
      </div>

      {/* Capabilities Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {activeDomain.capabilities.map((cap) => (
          <div key={cap.code} className="bg-white border border-[#E4E7EC] rounded-lg p-5 space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-sm font-semibold text-[#17191C]">
                <span className="font-mono text-[#6F3E1D] mr-2">{cap.code}</span>
                {cap.title}
              </h3>
              {cap.marker && (
                <span className={`font-mono text-[11px] font-medium ${MARKER_COLOR[cap.marker]}`}>
                  [{cap.marker}]
                </span>
              )}
            </div>
            <p className="text-xs text-[#525866] leading-relaxed">{cap.objective}</p>

            {cap.markerNote && (
              <p className="text-[11px] text-[#525866] bg-[#FAFAFB] border border-[#E4E7EC] rounded-md px-3 py-2">
                {cap.markerNote}
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#E4E7EC] text-xs">
              <div>
                <p className="font-semibold text-[#17191C] mb-1">Cakupan</p>
                <ul className="space-y-1 text-[#525866]">
                  {cap.scope.map((s, i) => (
                    <li key={i}>· {s}</li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="font-semibold text-[#17191C] mb-1">Guardrails &amp; Kontrol</p>
                <ul className="space-y-1 text-[#525866]">
                  {cap.guardrails.map((g, i) => (
                    <li key={i}>· {g}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#E4E7EC] text-[11px] text-[#6E7687]">
              <p>
                <span className="font-semibold text-[#17191C]">Input:</span> {cap.inputs.join(', ')}
              </p>
              <p>
                <span className="font-semibold text-[#17191C]">Output:</span> {cap.outputs.join(', ')}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Domain Key Decisions */}
      <div className="bg-white border border-[#E4E7EC] rounded-lg p-5">
        <h3 className="text-xs font-semibold text-[#17191C] mb-2">Keputusan Kunci Domain {activeDomain.id}</h3>
        <ul className="space-y-1.5 text-xs text-[#525866]">
          {activeDomain.keyDecisions.map((kd, i) => (
            <li key={i}>· {kd}</li>
          ))}
        </ul>
      </div>

      {/* Domain Diagram */}
      {diagram && <MermaidDiagram diagram={diagram} />}
    </div>
  );
}
