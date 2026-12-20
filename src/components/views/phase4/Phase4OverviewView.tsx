import { useState } from 'react';
import {
  ArrowRight,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  Download,
  Square,
} from 'lucide-react';
import type { AppState } from '../../../types/bos';
import type { Phase4SectionId, Phase4State } from '../../../types/phase4';
import {
  PHASE4_73_CHAPTER_INDEX,
  PHASE4_DOMAINS,
  PHASE4_EXEC_SUMMARY,
  PHASE4_OPEN_DECISIONS,
  PHASE4_PRINCIPLES,
  PHASE4_READINESS_ITEMS,
  PHASE4_STRATEGIC_OBJECTIVES,
} from '../../../data/phase4/strategyDomainsF4';
import { PHASE4_DELIVERABLES } from '../../../data/phase4/prdRoadmapDelivF4';

interface Phase4OverviewViewProps {
  f1State: AppState;
  p4State: Phase4State;
  onToggleReadiness: (id: string) => void;
  onUpdateDecisionNote: (id: string, note: string) => void;
  onNavigate: (tab: Phase4SectionId) => void;
  onExportF4: () => void;
}

const MARKER_COLOR = {
  ASUMSI: 'text-[#B45309]',
  VALIDASI: 'text-[#1D4ED8]',
  KEPUTUSAN: 'text-[#6F3E1D]',
};

export function Phase4OverviewView({
  f1State,
  p4State,
  onToggleReadiness,
  onUpdateDecisionNote,
  onNavigate,
  onExportF4,
}: Phase4OverviewViewProps) {
  const [expandedPart, setExpandedPart] = useState<string>('PART I');
  const [showAllDecisions, setShowAllDecisions] = useState<boolean>(true);

  const entityName = f1State.discoveryFields['D01']?.value?.trim() || 'Entitas belum diisi (D01)';
  const verifiedCount = PHASE4_READINESS_ITEMS.filter(
    (r) => p4State.readinessVerified[r.id] ?? r.defaultVerified
  ).length;
  const approvedDeliv = PHASE4_DELIVERABLES.filter(
    (d) => (p4State.deliverableStatus[d.code] ?? d.defaultStatus) === 'Disetujui'
  ).length;
  const totalChapters = PHASE4_73_CHAPTER_INDEX.reduce(
    (acc, part) => acc + part.chapters.length,
    0
  );

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E4E7EC] pb-6">
        <div className="space-y-2 max-w-[72ch]">
          <p className="text-[11px] font-mono text-[#6F3E1D] tracking-wide">
            FASE 4 · ADVANCED PLATFORM · BAB 1 EXECUTIVE SUMMARY
          </p>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-[#17191C]">
            Blueprint Platform SaaS, Franchise &amp; AI
          </h1>
          <p className="text-sm text-[#525866] leading-relaxed">
            {PHASE4_EXEC_SUMMARY.position}
          </p>
          <p className="text-xs text-[#6E7687]">
            Referensi Entitas: <span className="font-medium text-[#17191C]">{entityName}</span>
            <span className="mx-2" aria-hidden="true">·</span>
            Status:{' '}
            <span className="font-medium text-[#B91C1C]">
              {PHASE4_EXEC_SUMMARY.readinessAssessment.label}
            </span>
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('f4-readiness')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#17191C] bg-white border border-[#E4E7EC] hover:bg-[#F2F4F7] rounded-md transition-colors cursor-pointer whitespace-nowrap"
          >
            Evaluasi QC &amp; Gate
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onExportF4}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#6F3E1D] hover:bg-[#583015] rounded-md transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Unduh .md
          </button>
        </div>
      </div>

      {/* Summary Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E4E7EC] rounded-lg p-4">
          <p className="text-xs text-[#6E7687]">Prasyarat F3 Terverifikasi</p>
          <p className="text-2xl font-bold text-[#17191C] tabular-nums mt-1">
            {verifiedCount}/{PHASE4_READINESS_ITEMS.length}
          </p>
          <p className="text-[11px] text-[#6E7687] mt-1">Wajib tutup Blocker sebelum produksi</p>
        </div>
        <div className="bg-white border border-[#E4E7EC] rounded-lg p-4">
          <p className="text-xs text-[#6E7687]">Domain Strategis</p>
          <p className="text-2xl font-bold text-[#17191C] tabular-nums mt-1">
            {PHASE4_DOMAINS.length}
          </p>
          <p className="text-[11px] text-[#6E7687] mt-1">Domain A–H · {totalChapters} bab terindeks</p>
        </div>
        <div className="bg-white border border-[#E4E7EC] rounded-lg p-4">
          <p className="text-xs text-[#6E7687]">Deliverable Disetujui</p>
          <p className="text-2xl font-bold text-[#17191C] tabular-nums mt-1">
            {approvedDeliv}/{PHASE4_DELIVERABLES.length}
          </p>
          <p className="text-[11px] text-[#6E7687] mt-1">Dari F4-D01 hingga F4-D40</p>
        </div>
        <div className="bg-white border border-[#E4E7EC] rounded-lg p-4">
          <p className="text-xs text-[#6E7687]">Estimasi Durasi</p>
          <p className="text-2xl font-bold text-[#17191C] tabular-nums mt-1">24+ mg</p>
          <p className="text-[11px] font-mono text-[#B45309] mt-1">[ASUMSI] 6 Workstreams</p>
        </div>
      </div>

      {/* Executive Decision Summary & Vision */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-[#E4E7EC] rounded-lg p-5 space-y-4">
          <div>
            <h2 className="text-sm font-semibold text-[#17191C]">Ringkasan Keputusan Eksekutif</h2>
            <p className="text-sm text-[#525866] leading-relaxed mt-1.5">
              {PHASE4_EXEC_SUMMARY.executiveDecisionSummary}
            </p>
          </div>
          <div className="pt-3 border-t border-[#E4E7EC]">
            <h3 className="text-xs font-semibold text-[#17191C] mb-1.5">Visi Platform</h3>
            <p className="text-xs text-[#525866] leading-relaxed">{PHASE4_EXEC_SUMMARY.vision}</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-[#E4E7EC]">
            <div>
              <h3 className="text-xs font-semibold text-[#17191C] mb-1.5">Nilai Bisnis Utama</h3>
              <ul className="space-y-1.5 text-xs text-[#525866]">
                {PHASE4_EXEC_SUMMARY.businessValue.map((v, idx) => (
                  <li key={idx} className="leading-relaxed">· {v}</li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="text-xs font-semibold text-[#17191C] mb-1.5">Risiko Tertinggi</h3>
              <ul className="space-y-1.5 text-xs text-[#525866]">
                {PHASE4_EXEC_SUMMARY.topRisksSummary.map((v, idx) => (
                  <li key={idx} className="leading-relaxed">· {v}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="bg-white border border-[#E4E7EC] rounded-lg p-5 space-y-4">
          <div>
            <h2 className="text-sm font-semibold text-[#17191C]">Urutan Prioritas Eksekusi</h2>
            <p className="text-xs text-[#6E7687] mt-0.5">Tidak disarankan membangun 8 domain serentak.</p>
          </div>
          <ol className="space-y-3">
            {PHASE4_EXEC_SUMMARY.strategicPriorities.map((p) => (
              <li key={p.rank} className="text-xs border-b border-[#E4E7EC] last:border-0 pb-2.5 last:pb-0">
                <p className="font-semibold text-[#17191C]">
                  <span className="font-mono text-[#6F3E1D] mr-1.5">0{p.rank}</span>
                  {p.label}
                </p>
                <p className="text-[#525866] mt-0.5 leading-relaxed">{p.rationale}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>

      {/* F3 Prerequisites Interactive Checklist */}
      <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E4E7EC] flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-[#17191C]">
              Checklist Prasyarat Fase 3 (Wajib Sebelum Produksi Fase 4)
            </h2>
            <p className="text-xs text-[#6E7687] mt-0.5">
              Klik baris untuk menandai verifikasi lokal pada perangkat Anda.
            </p>
          </div>
          <span className="text-xs font-mono text-[#525866] tabular-nums">
            {verifiedCount} dari {PHASE4_READINESS_ITEMS.length} terverifikasi
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#FAFAFB] border-b border-[#E4E7EC] text-[11px] font-semibold text-[#6E7687]">
                <th className="py-2.5 px-4 w-12">Cek</th>
                <th className="py-2.5 px-4">ID · Kategori</th>
                <th className="py-2.5 px-4">Prasyarat</th>
                <th className="py-2.5 px-4">Bukti yang Diharapkan</th>
                <th className="py-2.5 px-4 w-24">Tingkat</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E7EC] text-xs">
              {PHASE4_READINESS_ITEMS.map((item) => {
                const checked = p4State.readinessVerified[item.id] ?? item.defaultVerified;
                return (
                  <tr
                    key={item.id}
                    onClick={() => onToggleReadiness(item.id)}
                    className="hover:bg-[#FAFAFB] cursor-pointer transition-colors"
                  >
                    <td className="py-3 px-4 align-top">
                      {checked ? (
                        <CheckSquare className="w-4 h-4 text-[#166534]" />
                      ) : (
                        <Square className="w-4 h-4 text-[#6E7687]" />
                      )}
                    </td>
                    <td className="py-3 px-4 align-top whitespace-nowrap">
                      <span className="font-mono text-[#17191C]">{item.id}</span>
                      <span className="text-[#6E7687]"> · {item.category}</span>
                    </td>
                    <td className={`py-3 px-4 align-top ${checked ? 'text-[#166534]' : 'text-[#17191C]'}`}>
                      {item.requirement}
                    </td>
                    <td className="py-3 px-4 align-top text-[#525866]">{item.evidenceExpected}</td>
                    <td className="py-3 px-4 align-top whitespace-nowrap">
                      <span
                        className={`font-medium ${
                          item.severity === 'Blocker'
                            ? 'text-[#B91C1C]'
                            : item.severity === 'Kritis'
                              ? 'text-[#B45309]'
                              : 'text-[#525866]'
                        }`}
                      >
                        {item.severity}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* 7 Principles & 10 Strategic Objectives */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#E4E7EC] rounded-lg p-5">
          <h2 className="text-sm font-semibold text-[#17191C] mb-3">7 Prinsip Pengembangan Fase 4</h2>
          <div className="divide-y divide-[#E4E7EC]">
            {PHASE4_PRINCIPLES.map((p) => (
              <div key={p.code} className="py-2.5 first:pt-0 last:pb-0">
                <p className="text-xs font-semibold text-[#17191C]">
                  <span className="font-mono text-[#6F3E1D] mr-2">{p.code}</span>
                  {p.title}
                </p>
                <p className="text-xs text-[#525866] mt-0.5 leading-relaxed">{p.detail}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-[#E4E7EC] rounded-lg p-5">
          <h2 className="text-sm font-semibold text-[#17191C] mb-3">10 Tujuan Strategis Platform</h2>
          <div className="divide-y divide-[#E4E7EC]">
            {PHASE4_STRATEGIC_OBJECTIVES.map((o) => (
              <div key={o.id} className="py-2.5 first:pt-0 last:pb-0">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-xs font-semibold text-[#17191C]">
                    <span className="font-mono text-[#6F3E1D] mr-1.5">{o.id}</span>
                    {o.title}
                  </p>
                  <span className="text-[11px] text-[#6E7687] whitespace-nowrap">{o.domainRef}</span>
                </div>
                <p className="text-xs text-[#525866] mt-0.5">{o.description}</p>
                <p className="text-[11px] text-[#6E7687] mt-0.5">Ukuran: {o.outcomeMeasure}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 8 Domains Summary Grid */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#17191C]">Ringkasan 8 Domain (A–H)</h2>
          <button
            type="button"
            onClick={() => onNavigate('f4-domains')}
            className="text-xs font-medium text-[#6F3E1D] hover:text-[#583015] inline-flex items-center gap-1 cursor-pointer"
          >
            Buka Eksplorer Domain
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {PHASE4_DOMAINS.map((dom) => (
            <button
              key={dom.id}
              type="button"
              onClick={() => onNavigate('f4-domains')}
              className="text-left bg-white border border-[#E4E7EC] hover:border-[#6F3E1D] rounded-lg p-4 transition-colors cursor-pointer"
            >
              <p className="text-[11px] font-mono text-[#6F3E1D]">
                DOMAIN {dom.id} · {dom.complexity}
              </p>
              <h3 className="text-sm font-semibold text-[#17191C] mt-1">{dom.title}</h3>
              <p className="text-xs text-[#525866] mt-1 line-clamp-2">{dom.subtitle}</p>
              <p className="text-[11px] text-[#6E7687] mt-2">
                {dom.capabilities.length} kapabilitas utama
              </p>
            </button>
          ))}
        </div>
      </div>

      {/* Open Decisions */}
      <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E4E7EC] flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-[#17191C]">
              Keputusan Terbuka (Open Decisions &amp; Trade-Offs)
            </h2>
            <p className="text-xs text-[#6E7687] mt-0.5">
              Catatan keputusan Anda tersimpan lokal &amp; ikut diekspor ke file Markdown.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAllDecisions((prev) => !prev)}
            className="text-xs font-medium text-[#525866] hover:text-[#17191C] cursor-pointer"
          >
            {showAllDecisions ? 'Ringkas' : 'Tampilkan Semua'}
          </button>
        </div>
        {showAllDecisions && (
          <div className="divide-y divide-[#E4E7EC]">
            {PHASE4_OPEN_DECISIONS.map((dec) => (
              <div key={dec.id} className="p-5 space-y-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-sm font-semibold text-[#17191C]">
                    <span className="font-mono text-[#6F3E1D] mr-2">{dec.id}</span>
                    {dec.topic}
                  </h3>
                  <span className={`font-mono text-[11px] font-medium ${MARKER_COLOR[dec.tag]}`}>
                    [{dec.tag}] · Owner: {dec.owner}
                  </span>
                </div>
                <p className="text-xs text-[#525866]">{dec.context}</p>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {dec.options.map((opt) => (
                    <div key={opt.label} className="bg-[#FAFAFB] border border-[#E4E7EC] rounded-md p-3 text-xs space-y-1">
                      <p className="font-semibold text-[#17191C]">{opt.label}</p>
                      <p className="text-[#525866]">+ {opt.pros}</p>
                      <p className="text-[#6E7687]">− {opt.cons}</p>
                      <p className="text-[11px] text-[#525866] pt-1">
                        Risiko:{' '}
                        <span
                          className={
                            opt.risk === 'Tinggi'
                              ? 'text-[#B91C1C] font-medium'
                              : opt.risk === 'Sedang'
                                ? 'text-[#B45309] font-medium'
                                : 'text-[#166534] font-medium'
                          }
                        >
                          {opt.risk}
                        </span>
                      </p>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-[#17191C]">
                  <span className="font-semibold">Rekomendasi:</span> {dec.recommendation}
                </p>
                <input
                  type="text"
                  value={p4State.decisionNotes[dec.id] ?? ''}
                  onChange={(e) => onUpdateDecisionNote(dec.id, e.target.value)}
                  placeholder="Tambah catatan keputusan final atau tanggal review..."
                  className="w-full max-w-xl px-3 py-1.5 text-xs bg-white border border-[#E4E7EC] rounded-md focus:outline-none focus:border-[#6F3E1D]"
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Initial Assumptions & Dependencies */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-[#E4E7EC] rounded-lg p-5">
          <h2 className="text-sm font-semibold text-[#17191C] mb-2">Asumsi Awal</h2>
          <ul className="space-y-1.5 text-xs text-[#525866]">
            {PHASE4_EXEC_SUMMARY.initialAssumptions.map((a, i) => (
              <li key={i} className="leading-relaxed">· {a}</li>
            ))}
          </ul>
        </div>
        <div className="bg-white border border-[#E4E7EC] rounded-lg p-5">
          <h2 className="text-sm font-semibold text-[#17191C] mb-2">Target Pengguna &amp; Dependensi</h2>
          <div className="space-y-3 text-xs text-[#525866]">
            <div>
              <p className="font-semibold text-[#17191C] mb-1">Pengguna Utama</p>
              <ul className="space-y-1">
                {PHASE4_EXEC_SUMMARY.targetUsers.map((u, i) => (
                  <li key={i}>· {u}</li>
                ))}
              </ul>
            </div>
            <div className="pt-2 border-t border-[#E4E7EC]">
              <p className="font-semibold text-[#17191C] mb-1">Dependensi Kunci</p>
              <ul className="space-y-1">
                {PHASE4_EXEC_SUMMARY.dependencies.map((d, i) => (
                  <li key={i}>· {d}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* 73-Chapter Structural Index */}
      <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E4E7EC]">
          <h2 className="text-sm font-semibold text-[#17191C]">
            Indeks Struktural Lengkap ({totalChapters} Bab · PART I–XI)
          </h2>
          <p className="text-xs text-[#6E7687] mt-0.5">
            Klik bagian untuk membuka daftar bab dan melompat langsung ke tampilan terkait.
          </p>
        </div>
        <div className="divide-y divide-[#E4E7EC]">
          {PHASE4_73_CHAPTER_INDEX.map((part) => {
            const isOpen = expandedPart === part.part;
            return (
              <div key={part.part}>
                <button
                  type="button"
                  onClick={() => setExpandedPart(isOpen ? '' : part.part)}
                  className="w-full px-5 py-3 flex items-center justify-between gap-3 text-left hover:bg-[#FAFAFB] transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {isOpen ? (
                      <ChevronDown className="w-4 h-4 text-[#6F3E1D] shrink-0" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-[#6E7687] shrink-0" />
                    )}
                    <span className="font-mono text-xs text-[#6F3E1D] whitespace-nowrap">
                      {part.part}
                    </span>
                    <span className="text-xs font-semibold text-[#17191C] truncate">
                      {part.title}
                    </span>
                  </div>
                  <span className="text-[11px] text-[#6E7687] whitespace-nowrap tabular-nums">
                    {part.chapters.length} bab
                  </span>
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 pt-1 bg-[#FAFAFB] grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                    {part.chapters.map((ch) => (
                      <button
                        key={ch.num}
                        type="button"
                        onClick={() => onNavigate(ch.targetSection)}
                        className="text-left px-3 py-2 bg-white border border-[#E4E7EC] hover:border-[#6F3E1D] rounded-md text-xs transition-colors cursor-pointer"
                      >
                        <span className="font-mono text-[#6E7687] mr-2">Bab {ch.num}</span>
                        <span className="text-[#17191C]">{ch.title}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
