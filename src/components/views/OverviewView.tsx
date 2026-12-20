import { ArrowRight, Download } from 'lucide-react';
import { DISCOVERY_FIELDS, INITIAL_DISCOVERY_WARNINGS } from '../../data/discoveryData';
import { DELIVERABLES_DATA } from '../../data/deliverablesData';
import { BLUEPRINT_DIAGRAMS } from '../../data/diagramsData';
import { READINESS_CHECKLIST } from '../../data/governanceData';
import { MermaidDiagram } from '../MermaidDiagram';
import { ClassificationText } from '../StatusText';
import type { AppState } from '../../types/bos';

interface OverviewViewProps {
  state: AppState;
  onNavigate: (tab: string) => void;
  onExport: () => void;
}

export function OverviewView({ state, onNavigate, onExport }: OverviewViewProps) {
  const filledDiscovery = DISCOVERY_FIELDS.filter(
    (f) => (state.discoveryFields[f.id]?.value || '').trim().length > 0
  ).length;
  const highPriorityTotal = DISCOVERY_FIELDS.filter((f) => f.priority === 'Tinggi').length;
  const highPriorityFilled = DISCOVERY_FIELDS.filter(
    (f) => f.priority === 'Tinggi' && (state.discoveryFields[f.id]?.value || '').trim().length > 0
  ).length;

  const completedDeliverables = DELIVERABLES_DATA.filter(
    (d) => (state.deliverableStatuses[d.code] || d.defaultStatus) === 'Completed'
  ).length;
  const validationDeliverables = DELIVERABLES_DATA.filter(
    (d) => (state.deliverableStatuses[d.code] || d.defaultStatus) === 'Needs Validation'
  ).length;
  const blockedDeliverables = DELIVERABLES_DATA.filter(
    (d) => (state.deliverableStatuses[d.code] || d.defaultStatus) === 'Blocked'
  ).length;

  const readyCount = READINESS_CHECKLIST.filter(
    (r) => (state.readinessStatuses[r.id] || r.defaultStatus) === 'Completed'
  ).length;

  const conceptualDiagram = BLUEPRINT_DIAGRAMS.find((d) => d.id === 'conceptual-system')!;
  const companyName = state.discoveryFields['D01']?.value?.trim();

  const stages = [
    { num: '01', name: 'Discovery', desc: 'Profil perusahaan (D01–D20), As-Is & Gap Analysis.', target: 'discovery' },
    { num: '02', name: 'Business Foundation', desc: 'Executive Summary, BMC, Lifecycle 13 tahap & Filosofi.', target: 'blueprint' },
    { num: '03', name: 'Organization Design', desc: 'Struktur skalabel, 14 jabatan, RACI & Governance.', target: 'org-process' },
    { num: '04', name: 'Process Architecture', desc: 'Peta proses Level 0–2, SOP & Kontrol Internal.', target: 'org-process' },
    { num: '05', name: 'System Discovery', desc: 'Modul M01–M26, P01–P06, Master Data & 15 Role.', target: 'modules' },
    { num: '06', name: 'Project Planning', desc: 'MVP 12 modul, WBS, ADR & KPI Registry.', target: 'requirements' },
    { num: '07', name: 'Quality Assurance', desc: 'Audit kritis, Phase Gate (16 cek) & Handover Fase 2.', target: 'readiness' },
  ];

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <div className="bg-white border border-[#E4E7EC] rounded-lg p-6 md:p-8">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
          <div className="max-w-3xl">
            <p className="text-xs font-medium text-[#6F3E1D] mb-2">
              Fase 1 dari 5 · Business Discovery & System Design · Indonesia (IDR)
            </p>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-[#17191C] leading-tight">
              Comprehensive FnB Coffee Business Operating System
            </h1>
            <p className="text-sm text-[#525866] leading-relaxed mt-3 max-w-[68ch]">
              {companyName
                ? `Blueprint fondasi sistem manajemen dan desain awal untuk ${companyName}.`
                : 'Blueprint fondasi sistem manajemen bisnis yang menghubungkan tata kelola manajemen, proses operasional, dan rancangan sistem digital sebelum tahap pengembangan aplikasi produksi (Fase 2).'}
            </p>
            <div className="flex flex-wrap items-center gap-3 mt-6">
              <button
                type="button"
                onClick={() => onNavigate('discovery')}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#6F3E1D] hover:bg-[#583015] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Mulai Discovery Perusahaan
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onExport}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#17191C] bg-white border border-[#CBD2D9] hover:bg-[#F2F4F7] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Ekspor Blueprint (.md)
              </button>
            </div>
          </div>

          <div className="shrink-0 lg:w-72 border-t lg:border-t-0 lg:border-l border-[#E4E7EC] pt-5 lg:pt-0 lg:pl-6 space-y-3 text-xs">
            <div className="flex justify-between gap-4">
              <span className="text-[#6E7687]">Entitas</span>
              <span className="font-medium text-[#17191C] text-right truncate">
                {companyName || '[BELUM TERSEDIA]'}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#6E7687]">Skala Aktif</span>
              <span className="font-medium text-[#17191C]">
                {state.companyScale === 'single'
                  ? 'Single Outlet'
                  : state.companyScale === 'multi'
                  ? 'Multi-Outlet'
                  : 'Enterprise'}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#6E7687]">Mata Uang</span>
              <span className="font-mono font-medium text-[#17191C]">IDR (Rupiah)</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#6E7687]">Status Phase Gate</span>
              <span
                className={`font-medium ${
                  readyCount === READINESS_CHECKLIST.length && state.approvalSignOffName
                    ? 'text-[#166534]'
                    : 'text-[#B45309]'
                }`}
              >
                {readyCount === READINESS_CHECKLIST.length && state.approvalSignOffName
                  ? 'Siap Fase 2'
                  : 'Belum Final'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Live Quantitative Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-[#E4E7EC] rounded-lg divide-y lg:divide-y-0 lg:divide-x divide-[#E4E7EC]">
        <button
          type="button"
          onClick={() => onNavigate('discovery')}
          className="p-5 text-left hover:bg-[#FAFAFB] transition-colors cursor-pointer"
        >
          <p className="text-xs text-[#6E7687]">Discovery Perusahaan</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#17191C] mt-1">
            {filledDiscovery} / {DISCOVERY_FIELDS.length}
          </p>
          <p className="text-xs text-[#525866] mt-1 tabular-nums">
            Prioritas Tinggi: {highPriorityFilled}/{highPriorityTotal} terisi
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('blueprint')}
          className="p-5 text-left hover:bg-[#FAFAFB] transition-colors cursor-pointer"
        >
          <p className="text-xs text-[#6E7687]">Deliverable Selesai</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#17191C] mt-1">
            {completedDeliverables} / {DELIVERABLES_DATA.length}
          </p>
          <p className="text-xs text-[#525866] mt-1 tabular-nums">
            F1-D01 s.d. F1-D30
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('blueprint')}
          className="p-5 text-left hover:bg-[#FAFAFB] transition-colors cursor-pointer"
        >
          <p className="text-xs text-[#6E7687]">Perlu Validasi / Blocked</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#B45309] mt-1">
            {validationDeliverables} · {blockedDeliverables}
          </p>
          <p className="text-xs text-[#525866] mt-1">
            Menunggu data & approval
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('readiness')}
          className="p-5 text-left hover:bg-[#FAFAFB] transition-colors cursor-pointer"
        >
          <p className="text-xs text-[#6E7687]">Kesiapan Fase 2</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#17191C] mt-1">
            {readyCount} / {READINESS_CHECKLIST.length}
          </p>
          <p className="text-xs text-[#525866] mt-1">
            Indikator Phase Gate lulus
          </p>
        </button>
      </div>

      {/* Discovery Warnings / Assumptions & Validations */}
      <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E4E7EC] flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-[#17191C]">
              Catatan Kritis: Asumsi & Kebutuhan Validasi Awal
            </h2>
            <p className="text-xs text-[#6E7687] mt-0.5">
              Klasifikasi tegas untuk mencegah pencampuran fakta dengan asumsi sementara.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('discovery')}
            className="text-xs font-medium text-[#6F3E1D] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Lengkapi Data →
          </button>
        </div>
        <div className="divide-y divide-[#E4E7EC]">
          {INITIAL_DISCOVERY_WARNINGS.map((item) => (
            <div key={item.id} className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-5">
              <div className="flex items-center gap-2 sm:w-44 shrink-0 pt-0.5">
                <span className="font-mono text-xs text-[#6E7687]">{item.id}</span>
                <ClassificationText classification={item.type} />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-[#17191C]">{item.topic}</p>
                <p className="text-xs text-[#525866] leading-relaxed mt-0.5">{item.detail}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 7-Stage Execution Roadmap */}
      <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E4E7EC]">
          <h2 className="text-base font-semibold text-[#17191C]">
            Tahapan Eksekusi Fase 1 (Tahap 1–7)
          </h2>
          <p className="text-xs text-[#6E7687] mt-0.5">
            Klik tahapan untuk membuka ruang kerja dan deliverable terkait.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y divide-[#E4E7EC]">
          {stages.map((st) => (
            <button
              key={st.num}
              type="button"
              onClick={() => onNavigate(st.target)}
              className="p-5 text-left hover:bg-[#FAFAFB] transition-colors sm:border-r border-[#E4E7EC] cursor-pointer flex flex-col justify-between gap-2"
            >
              <div>
                <p className="font-mono text-xs text-[#6F3E1D] font-medium">Tahap {st.num}</p>
                <h3 className="text-sm font-semibold text-[#17191C] mt-1">{st.name}</h3>
                <p className="text-xs text-[#525866] leading-relaxed mt-1">{st.desc}</p>
              </div>
              <span className="text-xs font-medium text-[#6E7687] mt-1">Buka →</span>
            </button>
          ))}
        </div>
      </div>

      {/* Conceptual System Architecture */}
      <MermaidDiagram diagram={conceptualDiagram} />
    </div>
  );
}
