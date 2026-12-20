import { useState } from 'react';
import { ArrowRight, Download, FolderOpen } from 'lucide-react';
import type { DevF1SectionId, DevF1State } from '../../../types/devf1';
import {
  DEV_F1_CHAPTERS,
  DEV_F1_FOLDER_FILES,
  DEV_F1_META,
  DEV_F1_OPEN_QUESTIONS,
  DEV_F1_STEPS,
} from '../../../data/devf1/foundationDevF1';
import {
  DEV_F1_DELIVERABLES,
  DEV_F1_EXIT_CRITERIA,
} from '../../../data/devf1/deliveryDevF1';

interface DevF1OverviewViewProps {
  df1State: DevF1State;
  onUpdateDecisionNote: (id: string, note: string) => void;
  onNavigate: (tab: DevF1SectionId) => void;
  onExport: () => void;
}

const TAG_COLOR = {
  ASUMSI: 'text-[#B45309]',
  VALIDASI: 'text-[#1D4ED8]',
  'REKOMENDASI TEKNIS': 'text-[#6F3E1D]',
  KONFIRMASI: 'text-[#B91C1C]',
};

export function DevF1OverviewView({
  df1State,
  onUpdateDecisionNote,
  onNavigate,
  onExport,
}: DevF1OverviewViewProps) {
  const [selectedFolder, setSelectedFolder] = useState<string>('Semua');

  const folders = ['Semua', ...Array.from(new Set(DEV_F1_FOLDER_FILES.map((f) => f.folder)))];
  const filteredFiles =
    selectedFolder === 'Semua'
      ? DEV_F1_FOLDER_FILES
      : DEV_F1_FOLDER_FILES.filter((f) => f.folder === selectedFolder);

  const exitDone = DEV_F1_EXIT_CRITERIA.filter((_, i) =>
    Boolean(df1State.exitChecks[`EC-${i + 1}`])
  ).length;
  const approvedDeliv = DEV_F1_DELIVERABLES.filter(
    (d) => (df1State.deliverableStatuses[d.code] ?? d.defaultStatus) === 'Approved'
  ).length;

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E4E7EC] pb-6">
        <div className="space-y-2 max-w-[74ch]">
          <p className="text-[11px] font-mono text-[#6F3E1D] tracking-wide">
            {DEV_F1_META.phaseLabel.toUpperCase()} · ENTERPRISE SOFTWARE PLANNING
          </p>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-[#17191C]">
            System Foundation &amp; Product Design
          </h1>
          <p className="text-sm text-[#525866] leading-relaxed">{DEV_F1_META.summary}</p>
          <p className="text-xs text-[#6E7687]">
            Filosofi: <span className="font-semibold text-[#17191C]">{DEV_F1_META.philosophy}</span>
            <span className="mx-2" aria-hidden="true">·</span>
            Status Resmi:{' '}
            <span className="font-mono font-semibold text-[#B45309]">
              {exitDone === DEV_F1_EXIT_CRITERIA.length ? 'READY FOR SIGN-OFF' : DEV_F1_META.status}
            </span>
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('df1-delivery')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#17191C] bg-white border border-[#E4E7EC] hover:bg-[#F2F4F7] rounded-md cursor-pointer whitespace-nowrap"
          >
            QC &amp; Sign-Off
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onExport}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#6F3E1D] hover:bg-[#583015] rounded-md cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Unduh .md
          </button>
        </div>
      </div>

      {/* Notice */}
      <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-lg px-4 py-3 text-xs text-[#92400E]">
        {DEV_F1_META.notice}
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E4E7EC] rounded-lg p-4">
          <p className="text-xs text-[#6E7687]">Bab Perencanaan</p>
          <p className="text-2xl font-bold text-[#17191C] tabular-nums mt-1">
            {DEV_F1_CHAPTERS.length}
          </p>
          <p className="text-[11px] text-[#6E7687] mt-1">Chapter 1–17 terstruktur</p>
        </div>
        <div className="bg-white border border-[#E4E7EC] rounded-lg p-4">
          <p className="text-xs text-[#6E7687]">File Dokumentasi</p>
          <p className="text-2xl font-bold text-[#17191C] tabular-nums mt-1">
            {DEV_F1_FOLDER_FILES.length}
          </p>
          <p className="text-[11px] text-[#6E7687] mt-1">Di folder FNB-COFFEE-BOS/</p>
        </div>
        <div className="bg-white border border-[#E4E7EC] rounded-lg p-4">
          <p className="text-xs text-[#6E7687]">Output Disetujui</p>
          <p className="text-2xl font-bold text-[#17191C] tabular-nums mt-1">
            {approvedDeliv}/{DEV_F1_DELIVERABLES.length}
          </p>
          <p className="text-[11px] text-[#6E7687] mt-1">Dari 30 deliverable akhir</p>
        </div>
        <div className="bg-white border border-[#E4E7EC] rounded-lg p-4">
          <p className="text-xs text-[#6E7687]">Kriteria Kelulusan</p>
          <p className="text-2xl font-bold text-[#17191C] tabular-nums mt-1">
            {exitDone}/{DEV_F1_EXIT_CRITERIA.length}
          </p>
          <p className="text-[11px] font-mono text-[#B45309] mt-1">{DEV_F1_META.status}</p>
        </div>
      </div>

      {/* 9-Step Methodology */}
      <div className="bg-white border border-[#E4E7EC] rounded-lg p-5 space-y-4">
        <div>
          <h2 className="text-sm font-semibold text-[#17191C]">
            Metodologi Pengerjaan (STEP 1 — Source Analysis s/d STEP 9 — Sign-Off)
          </h2>
          <p className="text-xs text-[#6E7687] mt-0.5">
            Sumber utama: {DEV_F1_META.sourceBlueprint}
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {DEV_F1_STEPS.map((st) => (
            <div key={st.step} className="p-3 bg-[#FAFAFB] border border-[#E4E7EC] rounded-md text-xs space-y-1">
              <p className="font-mono text-[11px] font-semibold text-[#6F3E1D]">{st.step}</p>
              <p className="font-semibold text-[#17191C]">{st.title}</p>
              <p className="text-[#525866] leading-relaxed">{st.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Open Questions for Sponsor Confirmation */}
      <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#E4E7EC]">
          <h2 className="text-sm font-semibold text-[#17191C]">
            Pertanyaan &amp; Keputusan yang Perlu Dikonfirmasi Sebelum Coding Fase 2
          </h2>
          <p className="text-xs text-[#6E7687] mt-0.5">
            Data perusahaan aktual tidak dikarang. Isi catatan konfirmasi lokal di bawah ini.
          </p>
        </div>
        <div className="divide-y divide-[#E4E7EC]">
          {DEV_F1_OPEN_QUESTIONS.map((q) => (
            <div key={q.id} className="p-4 space-y-2 text-xs">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-semibold text-[#17191C]">
                  <span className="font-mono text-[#6F3E1D] mr-2">{q.id}</span>
                  {q.topic}
                </p>
                <span className={`font-mono text-[11px] font-medium ${TAG_COLOR[q.tag]}`}>
                  [{q.tag}]
                </span>
              </div>
              <p className="text-[#17191C]">{q.question}</p>
              <p className="text-[#6E7687]">Dampak: {q.impact}</p>
              <input
                type="text"
                value={df1State.decisionNotes[q.id] ?? ''}
                onChange={(e) => onUpdateDecisionNote(q.id, e.target.value)}
                placeholder="Catat jawaban / keputusan manajemen..."
                className="w-full max-w-2xl px-3 py-1.5 text-xs bg-white border border-[#E4E7EC] rounded-md focus:outline-none focus:border-[#6F3E1D]"
              />
            </div>
          ))}
        </div>
      </div>

      {/* 17 Chapters Index */}
      <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#E4E7EC]">
          <h2 className="text-sm font-semibold text-[#17191C]">Indeks 17 Chapter Fase 1</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 p-4">
          {DEV_F1_CHAPTERS.map((ch) => (
            <button
              key={ch.num}
              type="button"
              onClick={() => onNavigate(ch.targetSection)}
              className="text-left p-3 bg-[#FAFAFB] hover:bg-white border border-[#E4E7EC] hover:border-[#6F3E1D] rounded-md transition-colors cursor-pointer space-y-1 text-xs"
            >
              <p className="font-mono text-[11px] text-[#6F3E1D]">
                CH {String(ch.num).padStart(2, '0')} · {ch.docFile}
              </p>
              <p className="font-semibold text-[#17191C]">{ch.title}</p>
              <p className="text-[#525866] leading-relaxed">{ch.summary}</p>
            </button>
          ))}
        </div>
      </div>

      {/* 12-Folder Repository Structure */}
      <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E4E7EC] space-y-3">
          <div className="flex items-center gap-2">
            <FolderOpen className="w-4 h-4 text-[#6F3E1D]" />
            <h2 className="text-sm font-semibold text-[#17191C]">
              Struktur Folder Dokumentasi FNB-COFFEE-BOS/ ({DEV_F1_FOLDER_FILES.length} Dokumen)
            </h2>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {folders.map((fld) => (
              <button
                key={fld}
                type="button"
                onClick={() => setSelectedFolder(fld)}
                className={`px-2.5 py-1 text-[11px] font-mono rounded-md border cursor-pointer ${
                  selectedFolder === fld
                    ? 'bg-[#17191C] text-white border-[#17191C]'
                    : 'bg-white text-[#525866] border-[#E4E7EC] hover:text-[#17191C]'
                }`}
              >
                {fld}
              </button>
            ))}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#FAFAFB] border-b border-[#E4E7EC] text-[11px] font-semibold text-[#6E7687]">
                <th className="py-2.5 px-4">Path File</th>
                <th className="py-2.5 px-4">Ringkasan Isi</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E7EC]">
              {filteredFiles.map((f) => (
                <tr key={f.path} className="hover:bg-[#FAFAFB]">
                  <td className="py-2.5 px-4 font-mono text-[11px] text-[#17191C] whitespace-nowrap">
                    {f.path}
                  </td>
                  <td className="py-2.5 px-4 text-[#525866]">{f.description}</td>
                  <td className="py-2.5 px-4 text-[#166534] whitespace-nowrap">{f.phaseNote}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
