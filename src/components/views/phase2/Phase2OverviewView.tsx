import { ArrowRight, Download } from 'lucide-react';
import {
  PHASE2_DOMAINS,
  PHASE2_EXIT_CRITERIA,
  PHASE2_F1_DEPENDENCIES,
  PHASE2_OPERATIONAL_QUESTIONS,
} from '../../../data/phase2/domainsF2';
import { PHASE2_DIAGRAMS } from '../../../data/phase2/diagramsF2';
import { PHASE2_DELIVERABLES } from '../../../data/phase2/riskRoadmapF2';
import { MermaidDiagram } from '../../MermaidDiagram';
import type { AppState } from '../../../types/bos';
import type { Phase2State } from '../../../types/phase2';

interface Phase2OverviewViewProps {
  f1State: AppState;
  p2State: Phase2State;
  onNavigate: (tab: string) => void;
  onExportF2: () => void;
}

export function Phase2OverviewView({
  f1State,
  p2State,
  onNavigate,
  onExportF2,
}: Phase2OverviewViewProps) {
  const archDiagram = PHASE2_DIAGRAMS.find((d) => d.id === 'f2-control-architecture')!;
  const varianceDiagram = PHASE2_DIAGRAMS.find((d) => d.id === 'f2-variance-loop')!;

  const completedDeliv = PHASE2_DELIVERABLES.filter(
    (d) => (p2State.deliverableStatuses[d.code] || d.defaultStatus) === 'Completed'
  ).length;
  const exitDone = PHASE2_EXIT_CRITERIA.filter(
    (c) => p2State.exitCriteriaStatuses[c.id]
  ).length;
  const officialTotal = PHASE2_EXIT_CRITERIA.filter((c) => c.official).length;
  const officialDone = PHASE2_EXIT_CRITERIA.filter(
    (c) => c.official && p2State.exitCriteriaStatuses[c.id]
  ).length;

  const companyName = f1State.discoveryFields['D01']?.value?.trim();

  return (
    <div className="space-y-8">
      {/* Banner */}
      <div className="bg-white border border-[#D5DADD] rounded-lg p-6 md:p-8">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
          <div className="max-w-3xl">
            <p className="text-xs font-medium text-[#0064D9] mb-2">
              Fase 2 dari 5 · Operational Control System Blueprint · Indonesia (IDR)
            </p>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-[#1D2D3E] leading-tight">
              Operational Control System (ERP Fondasi Coffee & FnB)
            </h1>
            <p className="text-sm text-[#475E75] leading-relaxed mt-3 max-w-[70ch]">
              {companyName ? `Kelanjutan langsung dari Fase 1 untuk ${companyName}. ` : 'Kelanjutan langsung dari Fase 1. '}
              Mengubah bisnis yang sudah mampu mencatat transaksi menjadi bisnis yang mengendalikan penuh pembelian, gudang, inventori/batch FEFO, produksi, waste, checklist operasional, SDM/shift, serta persetujuan terpusat.
            </p>
            <div className="flex flex-wrap items-center gap-3 mt-6">
              <button
                type="button"
                onClick={() => onNavigate('f2-domains')}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#0064D9] hover:bg-[#004FB3] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Jelajahi 9 Domain
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onExportF2}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#1D2D3E] bg-white border border-[#A9B4BE] hover:bg-[#EAECEE] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Ekspor Blueprint Fase 2 (.md)
              </button>
            </div>
          </div>

          <div className="shrink-0 lg:w-72 border-t lg:border-t-0 lg:border-l border-[#D5DADD] pt-5 lg:pt-0 lg:pl-6 space-y-2.5 text-xs">
            <div className="flex justify-between gap-4">
              <span className="text-[#556B82]">Deliverable F2</span>
              <span className="font-mono font-semibold text-[#1D2D3E] tabular-nums">
                {completedDeliv} / 30 Completed
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#556B82]">SOP Prosedur</span>
              <span className="font-mono font-semibold text-[#1D2D3E] tabular-nums">24 SOP</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#556B82]">Entitas Database</span>
              <span className="font-mono font-semibold text-[#1D2D3E] tabular-nums">49 Tabel</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#556B82]">Roadmap [ASUMSI]</span>
              <span className="font-mono font-semibold text-[#1D2D3E] tabular-nums">22 Minggu</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#556B82]">Exit Criteria Resmi</span>
              <span
                className={`font-mono font-semibold tabular-nums ${
                  officialDone === officialTotal ? 'text-[#256F3A]' : 'text-[#B44B00]'
                }`}
              >
                {officialDone} / {officialTotal}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Metrics Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-[#D5DADD] rounded-lg divide-y lg:divide-y-0 lg:divide-x divide-[#D5DADD]">
        <button type="button" onClick={() => onNavigate('f2-domains')} className="p-5 text-left hover:bg-[#F5F6F7] cursor-pointer">
          <p className="text-xs text-[#556B82]">Domain Operasional</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#1D2D3E] mt-1">9 Domain</p>
          <p className="text-xs text-[#475E75] mt-1">Core & Supporting</p>
        </button>
        <button type="button" onClick={() => onNavigate('f2-process-sop')} className="p-5 text-left hover:bg-[#F5F6F7] cursor-pointer">
          <p className="text-xs text-[#556B82]">Proses & SOP</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#1D2D3E] mt-1">14 · 24</p>
          <p className="text-xs text-[#475E75] mt-1">19 atribut & langkah rinci</p>
        </button>
        <button type="button" onClick={() => onNavigate('f2-rules-kpi')} className="p-5 text-left hover:bg-[#F5F6F7] cursor-pointer">
          <p className="text-xs text-[#556B82]">Business Rules & KPI</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#1D2D3E] mt-1">18 · 39</p>
          <p className="text-xs text-[#475E75] mt-1">9 prefix · 8 kategori KPI</p>
        </button>
        <button type="button" onClick={() => onNavigate('f2-readiness')} className="p-5 text-left hover:bg-[#F5F6F7] cursor-pointer">
          <p className="text-xs text-[#556B82]">Exit Criteria Fase 2</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#1D2D3E] mt-1">
            {exitDone} / 18
          </p>
          <p className="text-xs text-[#475E75] mt-1">Uji kesiapan menuju Fase 3</p>
        </button>
      </div>

      {/* Phase 1 Dependency Table */}
      <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#D5DADD]">
          <h2 className="text-base font-semibold text-[#1D2D3E]">
            Kontinuitas & Ketergantungan terhadap Fase 1 (MVP)
          </h2>
          <p className="text-xs text-[#556B82] mt-0.5">
            Fase 2 tidak membuat ulang fondasi Fase 1 — seluruh domain terhubung langsung ke master data dan ledger tunggal yang sama.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#F5F6F7] border-b border-[#D5DADD]">
                <th className="px-4 py-2.5 font-semibold text-[#1D2D3E]">Fondasi Fase 1</th>
                <th className="px-4 py-2.5 font-semibold text-[#1D2D3E]">Referensi</th>
                <th className="px-4 py-2.5 font-semibold text-[#1D2D3E]">Integrasi di Fase 2</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D5DADD]">
              {PHASE2_F1_DEPENDENCIES.map((d) => (
                <tr key={d.item} className="hover:bg-[#F5F6F7]">
                  <td className="px-4 py-2.5 font-medium text-[#1D2D3E]">{d.item}</td>
                  <td className="px-4 py-2.5 font-mono text-[11px] text-[#0064D9] whitespace-nowrap">{d.source}</td>
                  <td className="px-4 py-2.5 text-[#475E75]">{d.requiredFor}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 9 Domains Summary Grid */}
      <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#D5DADD]">
          <h2 className="text-base font-semibold text-[#1D2D3E]">Peta 9 Domain Operational Control</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y divide-[#D5DADD]">
          {PHASE2_DOMAINS.map((dom) => (
            <button
              key={dom.id}
              type="button"
              onClick={() => onNavigate('f2-domains')}
              className="p-5 text-left hover:bg-[#F5F6F7] md:border-r border-[#D5DADD] transition-colors cursor-pointer flex flex-col justify-between gap-2"
            >
              <div>
                <p className="text-xs font-mono text-[#0064D9]">
                  Domain {dom.number} · {dom.tier}
                </p>
                <h3 className="text-sm font-semibold text-[#1D2D3E] mt-1">{dom.title}</h3>
                <p className="text-xs text-[#475E75] mt-1 line-clamp-2">{dom.summary}</p>
              </div>
              <p className="text-[11px] text-[#556B82] mt-1">
                {dom.subsections.length} sub-area · {dom.reports.length} laporan →
              </p>
            </button>
          ))}
        </div>
      </div>

      <MermaidDiagram diagram={archDiagram} />
      <MermaidDiagram diagram={varianceDiagram} compact />

      {/* 15 Key Control Questions */}
      <div className="bg-white border border-[#D5DADD] rounded-lg p-6">
        <h2 className="text-base font-semibold text-[#1D2D3E]">
          15 Pertanyaan Kendali yang Dijawab oleh Fase 2
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-2 mt-4 text-xs text-[#2B3C4E]">
          {PHASE2_OPERATIONAL_QUESTIONS.map((q, i) => (
            <p key={q} className="py-1 border-b border-[#EAECEE]">
              <span className="font-mono text-[#0064D9] mr-2">{String(i + 1).padStart(2, '0')}.</span>
              {q}
            </p>
          ))}
        </div>
      </div>
    </div>
  );
}
