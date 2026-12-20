import { ArrowRight, Download } from 'lucide-react';
import {
  PHASE3_CHAPTER_INDEX,
  PHASE3_EXIT_CRITERIA,
  PHASE3_GAP_REGISTER,
  PHASE3_READINESS_ITEMS,
} from '../../../data/phase3/foundationF3';
import { PHASE3_DIAGRAMS } from '../../../data/phase3/diagramsF3';
import { PHASE3_DELIVERABLES } from '../../../data/phase3/roadmapDeliverablesF3';
import { MermaidDiagram } from '../../MermaidDiagram';
import { RiskLevelText } from '../../StatusText';
import type { AppState } from '../../../types/bos';
import type { Phase3State } from '../../../types/phase3';

interface Phase3OverviewViewProps {
  f1State: AppState;
  p3State: Phase3State;
  onToggleReadiness: (id: string) => void;
  onChangeGapStatus: (id: string, status: 'Open' | 'In Progress' | 'Resolved') => void;
  onNavigate: (tab: string) => void;
  onExportF3: () => void;
}

const CAPABILITIES = [
  { no: '01', title: 'Financial Management', desc: 'P&L outlet & konsolidasi, HPP, Prime Cost, EBITDA, kas, AP/AR & closing.' },
  { no: '02', title: 'Human Capital & Payroll', desc: 'Kompensasi, lembur, insentif, pajak/BPJS [VALIDASI] & labor cost per outlet.' },
  { no: '03', title: 'CRM & Data Privacy', desc: 'Profil 360, consent UU PDP, segmentasi RFM, keluhan, retensi & CLV.' },
  { no: '04', title: 'Loyalty & Membership', desc: 'Poin, tier, voucher, referral, fraud check & loyalty liability GL 2150.' },
  { no: '05', title: 'Marketing Management', desc: 'Kalender, kampanye, anggaran, margin floor promo & ROI berbasis margin.' },
  { no: '06', title: 'Business Intelligence', desc: '5 dashboard berbasis peran, 36 KPI baku & deteksi penyimpangan dini.' },
  { no: '07', title: 'Enterprise Operations', desc: 'Multi-outlet, konsolidasi internal, central kitchen & roastery modular.' },
];

export function Phase3OverviewView({
  f1State,
  p3State,
  onToggleReadiness,
  onChangeGapStatus,
  onNavigate,
  onExportF3,
}: Phase3OverviewViewProps) {
  const archDiagram = PHASE3_DIAGRAMS.find((d) => d.id === 'f3-enterprise-arch')!;
  const companyName = f1State.discoveryFields['D01']?.value?.trim();

  const verifiedCount = PHASE3_READINESS_ITEMS.filter(
    (r) => p3State.readinessVerified[r.id] ?? r.defaultVerified
  ).length;
  const openGaps = PHASE3_GAP_REGISTER.filter(
    (g) => (p3State.gapStatuses[g.id] || g.defaultStatus) !== 'Resolved'
  ).length;
  const completedDeliv = PHASE3_DELIVERABLES.filter(
    (d) => (p3State.deliverableStatuses[d.code] || d.defaultStatus) === 'Completed'
  ).length;
  const officialTotal = PHASE3_EXIT_CRITERIA.filter((c) => c.official).length;
  const officialDone = PHASE3_EXIT_CRITERIA.filter(
    (c) => c.official && p3State.exitCriteriaStatuses[c.id]
  ).length;

  return (
    <div className="space-y-8">
      {/* Banner */}
      <div className="bg-white border border-[#D5DADD] rounded-lg p-6 md:p-8">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
          <div className="max-w-3xl">
            <p className="text-xs font-medium text-[#0064D9] mb-2">
              Fase 3 dari 5 · Enterprise Management Blueprint · Indonesia (IDR)
            </p>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-[#1D2D3E] leading-tight">
              Enterprise Management System (FnB Coffee BOS)
            </h1>
            <p className="text-sm text-[#475E75] leading-relaxed mt-3 max-w-[70ch]">
              {companyName ? `Kelanjutan langsung dari Fase 1 & 2 untuk ${companyName}. ` : 'Kelanjutan langsung dari Fase 1 & 2. '}
              Menyatukan seluruh outlet sebagai satu organisasi terintegrasi melalui kontrol keuangan penuh, payroll, CRM & loyalty, marketing ROI, BI, multi-outlet, serta produksi & roastery modular.
            </p>
            <div className="flex flex-wrap items-center gap-3 mt-6">
              <button
                type="button"
                onClick={() => onNavigate('f3-finance')}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#0064D9] hover:bg-[#004FB3] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Buka Finance & COA
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onExportF3}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#1D2D3E] bg-white border border-[#A9B4BE] hover:bg-[#EAECEE] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Ekspor Blueprint Fase 3 (.md)
              </button>
            </div>
          </div>

          <div className="shrink-0 lg:w-72 border-t lg:border-t-0 lg:border-l border-[#D5DADD] pt-5 lg:pt-0 lg:pl-6 space-y-2.5 text-xs">
            <div className="flex justify-between gap-4">
              <span className="text-[#556B82]">Kesiapan Masuk (F2)</span>
              <span className="font-mono font-semibold text-[#1D2D3E] tabular-nums">
                {verifiedCount} / {PHASE3_READINESS_ITEMS.length}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#556B82]">Gap Belum Selesai</span>
              <span className={`font-mono font-semibold tabular-nums ${openGaps === 0 ? 'text-[#256F3A]' : 'text-[#B44B00]'}`}>
                {openGaps} Gap
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#556B82]">Master Deliverables</span>
              <span className="font-mono font-semibold text-[#1D2D3E] tabular-nums">
                {completedDeliv} / 28
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#556B82]">Roadmap [ASUMSI]</span>
              <span className="font-mono font-semibold text-[#1D2D3E] tabular-nums">28 Minggu</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#556B82]">Exit Criteria Resmi</span>
              <span className={`font-mono font-semibold tabular-nums ${officialDone === officialTotal ? 'text-[#256F3A]' : 'text-[#B44B00]'}`}>
                {officialDone} / {officialTotal}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 7 Capabilities Strip */}
      <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#D5DADD]">
          <h2 className="text-base font-semibold text-[#1D2D3E]">
            7 Kemampuan Utama Enterprise (Bagian 4)
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y divide-[#D5DADD]">
          {CAPABILITIES.map((c) => (
            <div key={c.no} className="p-4 sm:border-r border-[#D5DADD]">
              <p className="font-mono text-[11px] text-[#0064D9]">{c.no}</p>
              <h3 className="text-sm font-semibold text-[#1D2D3E] mt-0.5">{c.title}</h3>
              <p className="text-xs text-[#475E75] mt-1">{c.desc}</p>
            </div>
          ))}
          <button
            type="button"
            onClick={() => onNavigate('f3-domains')}
            className="p-4 text-left hover:bg-[#F5F6F7] cursor-pointer flex flex-col justify-center"
          >
            <p className="text-xs font-semibold text-[#0064D9]">Jelajahi 8 Modul Enterprise →</p>
            <p className="text-[11px] text-[#556B82] mt-1">Spesifikasi lengkap 28 atribut tiap modul</p>
          </button>
        </div>
      </div>

      {/* STEP 1: Readiness Check */}
      <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#D5DADD]">
          <h2 className="text-base font-semibold text-[#1D2D3E]">
            STEP 1 — Validasi Kesiapan Masuk Fase 3 (Terhadap Fase 1 & 2)
          </h2>
          <p className="text-xs text-[#556B82] mt-0.5">
            Centang hanya apabila fondasi terkait benar-benar telah berjalan stabil disertai bukti lapangan.
          </p>
        </div>
        <div className="divide-y divide-[#D5DADD]">
          {PHASE3_READINESS_ITEMS.map((item) => {
            const checked = p3State.readinessVerified[item.id] ?? item.defaultVerified;
            return (
              <label
                key={item.id}
                className="px-5 py-3 flex items-start gap-3 hover:bg-[#F5F6F7] cursor-pointer text-xs"
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => onToggleReadiness(item.id)}
                  className="mt-0.5 h-4 w-4 accent-[#0064D9] rounded-sm cursor-pointer"
                />
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-[#1D2D3E]">
                    <span className="font-mono text-[#0064D9] mr-2">{item.id}</span>
                    {item.capability}
                  </p>
                  <p className="text-[11px] text-[#475E75] mt-0.5">Bukti wajib: {item.evidenceRequired}</p>
                </div>
                <span className="shrink-0 font-mono text-[11px] text-[#556B82] whitespace-nowrap">
                  {item.sourcePhase}
                </span>
              </label>
            );
          })}
        </div>
      </div>

      {/* STEP 2: Gap Analysis Register */}
      <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#D5DADD]">
          <h2 className="text-base font-semibold text-[#1D2D3E]">
            STEP 2 — Gap Register (Fase 2 → Fase 3)
          </h2>
          <p className="text-xs text-[#556B82] mt-0.5">
            Daftar kesenjangan kapabilitas utama antara pengendalian operasional (F2) dan manajemen enterprise (F3).
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#F5F6F7] border-b border-[#D5DADD]">
                <th className="px-4 py-3 font-semibold text-[#1D2D3E] whitespace-nowrap">ID / Risiko</th>
                <th className="px-4 py-3 font-semibold text-[#1D2D3E]">Gap & Dampak Bisnis</th>
                <th className="px-4 py-3 font-semibold text-[#1D2D3E]">Rekomendasi Aksi</th>
                <th className="px-4 py-3 font-semibold text-[#1D2D3E] whitespace-nowrap">Owner / Target</th>
                <th className="px-4 py-3 font-semibold text-[#1D2D3E] whitespace-nowrap">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D5DADD]">
              {PHASE3_GAP_REGISTER.map((g) => {
                const status = p3State.gapStatuses[g.id] || g.defaultStatus;
                return (
                  <tr key={g.id} className="hover:bg-[#F5F6F7] align-top">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <p className="font-mono font-semibold text-[#0064D9]">{g.id}</p>
                      <div className="mt-0.5">
                        <RiskLevelText level={g.riskLevel} />
                      </div>
                    </td>
                    <td className="px-4 py-3 max-w-[260px]">
                      <p className="font-medium text-[#1D2D3E]">{g.description}</p>
                      <p className="text-[11px] text-[#556B82] mt-1">Dampak: {g.businessImpact}</p>
                    </td>
                    <td className="px-4 py-3 text-[#2B3C4E] max-w-[240px]">{g.recommendedAction}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <p className="text-[#1D2D3E]">{g.owner}</p>
                      <p className="text-[11px] font-mono text-[#556B82] mt-0.5">{g.targetResolution}</p>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <select
                        aria-label={`Status ${g.id}`}
                        value={status}
                        onChange={(e) =>
                          onChangeGapStatus(g.id, e.target.value as 'Open' | 'In Progress' | 'Resolved')
                        }
                        className="text-[11px] border border-[#A9B4BE] rounded-sm px-2 py-1 bg-white text-[#1D2D3E] focus:outline-none focus:border-[#0064D9] cursor-pointer"
                      >
                        <option value="Open">Open</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Resolved">Resolved</option>
                      </select>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* STEP 3: Architecture Diagram */}
      <MermaidDiagram diagram={archDiagram} />

      {/* 121-Chapter Structural Index */}
      <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#D5DADD]">
          <h2 className="text-base font-semibold text-[#1D2D3E]">
            Peta Struktur 121 Bab Blueprint (PART I – PART XIV)
          </h2>
          <p className="text-xs text-[#556B82] mt-0.5">
            Klik bagian mana pun untuk membuka detail arsitektur, modul, dan artefak terkait.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y divide-[#D5DADD]">
          {PHASE3_CHAPTER_INDEX.map((p) => (
            <button
              key={p.part}
              type="button"
              onClick={() => onNavigate(p.linkedTab)}
              className="p-4 text-left hover:bg-[#F5F6F7] md:border-r border-[#D5DADD] transition-colors cursor-pointer"
            >
              <p className="text-[11px] font-mono text-[#0064D9]">
                {p.part} · {p.chapters} ({p.chapterRange})
              </p>
              <p className="text-sm font-semibold text-[#1D2D3E] mt-0.5">{p.title}</p>
              <p className="text-xs text-[#475E75] mt-0.5">{p.focus}</p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
