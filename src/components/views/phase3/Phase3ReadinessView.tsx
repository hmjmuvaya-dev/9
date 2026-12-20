import { ArrowUpRight, Download, Printer } from 'lucide-react';
import {
  PHASE3_EXIT_CRITERIA,
  PHASE4_HANDOVER_ITEMS,
} from '../../../data/phase3/foundationF3';
import {
  PHASE3_DELIVERABLES,
  PHASE3_QC_CHECKLIST,
} from '../../../data/phase3/roadmapDeliverablesF3';
import { DeliverableStatusText } from '../../StatusText';
import type { DeliverableStatus } from '../../../types/bos';
import type { Phase3State } from '../../../types/phase3';

interface Phase3ReadinessViewProps {
  p3State: Phase3State;
  onUpdateDeliverableStatus: (code: string, status: DeliverableStatus) => void;
  onToggleExitCriterion: (id: number) => void;
  onUpdateSignOff: (name: string, date: string) => void;
  onNavigate: (tab: string) => void;
  onExportF3: () => void;
}

const STATUS_OPTIONS: DeliverableStatus[] = [
  'Completed',
  'In Progress',
  'Needs Validation',
  'Blocked',
  'Not Started',
];

export function Phase3ReadinessView({
  p3State,
  onUpdateDeliverableStatus,
  onToggleExitCriterion,
  onUpdateSignOff,
  onNavigate,
  onExportF3,
}: Phase3ReadinessViewProps) {
  const officialCriteria = PHASE3_EXIT_CRITERIA.filter((c) => c.official);
  const officialDone = officialCriteria.filter((c) => !!p3State.exitCriteriaStatuses[c.id]).length;
  const totalDone = PHASE3_EXIT_CRITERIA.filter((c) => !!p3State.exitCriteriaStatuses[c.id]).length;
  const completedDeliv = PHASE3_DELIVERABLES.filter(
    (d) => (p3State.deliverableStatuses[d.code] || d.defaultStatus) === 'Completed'
  ).length;
  const allOfficialDone = officialDone === officialCriteria.length;
  const readyForPhase4 = allOfficialDone && p3State.f3ApprovalName.trim().length > 0;

  return (
    <div className="space-y-8">
      {/* Gate Header */}
      <div className="bg-white border border-[#D5DADD] rounded-lg p-6">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
          <div>
            <p className="text-xs font-medium text-[#0064D9]">
              PART XIV (Bab 110–121) · Phase Gate 3 → 4
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-[#1D2D3E] mt-1">
              28 Master Deliverables, QC (20 Poin) & Handover Fase 4
            </h1>
            <p className="text-sm text-[#475E75] mt-1 max-w-[68ch]">
              Kelola status seluruh artefak Fase 3, tinjau pemeriksaan kualitas 20 pertanyaan wajib, dan verifikasi Exit Criteria resmi sebelum membuka Fase 4 (Advanced Platform).
            </p>
          </div>
          <div className="shrink-0 lg:w-72 border-t lg:border-t-0 lg:border-l border-[#D5DADD] pt-4 lg:pt-0 lg:pl-6 space-y-2 text-xs">
            <div className="flex justify-between gap-4">
              <span className="text-[#556B82]">Deliverables Completed</span>
              <span className="font-mono font-semibold tabular-nums">{completedDeliv} / 28</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#556B82]">Exit Criteria Resmi</span>
              <span className={`font-mono font-semibold tabular-nums ${allOfficialDone ? 'text-[#256F3A]' : 'text-[#B44B00]'}`}>
                {officialDone} / {officialCriteria.length}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#556B82]">Total Indikator Lulus</span>
              <span className="font-mono font-semibold tabular-nums">{totalDone} / 18</span>
            </div>
            <div className="flex justify-between gap-4 pt-2 border-t border-[#D5DADD]">
              <span className="text-[#556B82]">Keputusan Gate</span>
              <span className={`font-semibold ${readyForPhase4 ? 'text-[#256F3A]' : 'text-[#AA0808]'}`}>
                {readyForPhase4 ? 'SIAP FASE 4' : 'BELUM SIAP'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 28 Master Deliverables */}
      <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#D5DADD]">
          <h2 className="text-base font-semibold text-[#1D2D3E]">
            Master Deliverables Registry — Fase 3 (F3-D01 s.d. F3-D28)
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#F5F6F7] border-b border-[#D5DADD]">
                <th className="px-4 py-3 font-semibold text-[#1D2D3E] whitespace-nowrap">Kode</th>
                <th className="px-4 py-3 font-semibold text-[#1D2D3E]">Deliverable & Ringkasan</th>
                <th className="px-4 py-3 font-semibold text-[#1D2D3E] whitespace-nowrap">Output / Tier</th>
                <th className="px-4 py-3 font-semibold text-[#1D2D3E] whitespace-nowrap">Owner</th>
                <th className="px-4 py-3 font-semibold text-[#1D2D3E] whitespace-nowrap">Status</th>
                <th className="px-4 py-3 font-semibold text-[#1D2D3E] text-right">Buka</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D5DADD]">
              {PHASE3_DELIVERABLES.map((d) => {
                const status = p3State.deliverableStatuses[d.code] || d.defaultStatus;
                return (
                  <tr key={d.code} className="hover:bg-[#F5F6F7] align-top">
                    <td className="px-4 py-3 font-mono font-semibold text-[#0064D9] whitespace-nowrap">{d.code}</td>
                    <td className="px-4 py-3 max-w-[320px]">
                      <p className="font-semibold text-[#1D2D3E]">{d.title}</p>
                      <p className="text-[11px] text-[#475E75] mt-0.5">{d.summary}</p>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <p className="text-[#475E75]">{d.outputType}</p>
                      <p className="font-mono text-[11px] text-[#556B82]">{d.tier}</p>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-[#2B3C4E]">{d.owner}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="flex flex-col gap-1">
                        <DeliverableStatusText status={status} />
                        <select
                          aria-label={`Status ${d.code}`}
                          value={status}
                          onChange={(e) => onUpdateDeliverableStatus(d.code, e.target.value as DeliverableStatus)}
                          className="text-[11px] border border-[#A9B4BE] rounded-sm px-2 py-1 bg-white text-[#1D2D3E] cursor-pointer"
                        >
                          {STATUS_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>{opt}</option>
                          ))}
                        </select>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onNavigate(d.linkedTab)}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-[#0064D9] hover:underline cursor-pointer"
                      >
                        Lihat <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* 20-Point QC Audit */}
      <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#D5DADD]">
          <h2 className="text-base font-semibold text-[#1D2D3E]">
            Quality Control Checklist (20 Pertanyaan Wajib — Bagian 15)
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#F5F6F7] border-b border-[#D5DADD]">
                <th className="px-4 py-2.5 font-semibold text-[#1D2D3E] w-12">No</th>
                <th className="px-4 py-2.5 font-semibold text-[#1D2D3E]">Pertanyaan Validasi</th>
                <th className="px-4 py-2.5 font-semibold text-[#1D2D3E] whitespace-nowrap">Status</th>
                <th className="px-4 py-2.5 font-semibold text-[#1D2D3E]">Bukti</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D5DADD]">
              {PHASE3_QC_CHECKLIST.map((q) => (
                <tr key={q.no} className="hover:bg-[#F5F6F7]">
                  <td className="px-4 py-2 font-mono text-[#556B82] tabular-nums">{String(q.no).padStart(2, '0')}</td>
                  <td className="px-4 py-2 text-[#1D2D3E] font-medium">{q.question}</td>
                  <td className={`px-4 py-2 whitespace-nowrap font-medium ${q.status === 'Terpenuhi' ? 'text-[#256F3A]' : 'text-[#B44B00]'}`}>
                    {q.status}
                  </td>
                  <td className="px-4 py-2 text-[#475E75]">{q.evidence}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 18 Success/Exit Criteria */}
      <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#D5DADD]">
          <h2 className="text-base font-semibold text-[#1D2D3E]">
            Success & Exit Criteria Fase 3 (18 Indikator · {officialCriteria.length} Resmi)
          </h2>
        </div>
        <div className="divide-y divide-[#D5DADD]">
          {PHASE3_EXIT_CRITERIA.map((c) => {
            const checked = !!p3State.exitCriteriaStatuses[c.id];
            return (
              <label key={c.id} className="px-5 py-3 flex items-start gap-3 hover:bg-[#F5F6F7] cursor-pointer text-xs">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => onToggleExitCriterion(c.id)}
                  className="mt-0.5 h-4 w-4 accent-[#0064D9] rounded-sm cursor-pointer"
                />
                <div className="flex-1 min-w-0">
                  <span className={checked ? 'line-through opacity-75 text-[#1D2D3E]' : 'text-[#1D2D3E]'}>
                    <span className="font-mono text-[#556B82] mr-2">{String(c.id).padStart(2, '0')}.</span>
                    <span className="font-medium text-[#475E75] mr-1.5">[{c.category}]</span>
                    {c.text}
                  </span>
                </div>
                {c.official && (
                  <span className="shrink-0 font-mono text-[11px] font-medium text-[#0064D9]">Resmi</span>
                )}
              </label>
            );
          })}
        </div>
      </div>

      {/* Phase 4 Handover */}
      <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#D5DADD]">
          <h2 className="text-base font-semibold text-[#1D2D3E]">
            Arah Handover menuju Fase 4 — Advanced Platform
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#F5F6F7] border-b border-[#D5DADD]">
                <th className="px-4 py-2.5 font-semibold text-[#1D2D3E] w-12">No</th>
                <th className="px-4 py-2.5 font-semibold text-[#1D2D3E]">Area Fase 4</th>
                <th className="px-4 py-2.5 font-semibold text-[#1D2D3E]">Kesiapan Data dari Fase 3</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D5DADD]">
              {PHASE4_HANDOVER_ITEMS.map((h) => (
                <tr key={h.no} className="hover:bg-[#F5F6F7]">
                  <td className="px-4 py-2.5 font-mono text-[#0064D9]">{String(h.no).padStart(2, '0')}</td>
                  <td className="px-4 py-2.5 font-medium text-[#1D2D3E] whitespace-nowrap">{h.area}</td>
                  <td className="px-4 py-2.5 text-[#475E75]">{h.readinessFromF3}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Sign-off & Export */}
      <div className="bg-white border border-[#D5DADD] rounded-lg p-6 space-y-5">
        <div>
          <h2 className="text-base font-semibold text-[#1D2D3E]">Pengesahan Blueprint Fase 3</h2>
          <p className="text-xs text-[#556B82] mt-0.5">
            {readyForPhase4
              ? 'Seluruh Exit Criteria resmi terpenuhi dan pengesahan tercatat. Siap memasuki evaluasi Fase 4.'
              : 'Lengkapi seluruh Exit Criteria bertanda Resmi dan isi nama pengesah untuk mengaktifkan status SIAP FASE 4.'}
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-2xl">
          <div>
            <label htmlFor="f3-approver-name" className="block text-xs font-medium text-[#2B3C4E] mb-1">
              Nama & Jabatan Pengesah (Owner / CEO / CFO)
            </label>
            <input
              id="f3-approver-name"
              type="text"
              value={p3State.f3ApprovalName}
              onChange={(e) => onUpdateSignOff(e.target.value, p3State.f3ApprovalDate)}
              placeholder="Contoh: Budi Santoso — CEO"
              className="w-full px-3 py-2 text-xs border border-[#A9B4BE] rounded-md bg-white text-[#1D2D3E] focus:outline-none focus:border-[#0064D9]"
            />
          </div>
          <div>
            <label htmlFor="f3-approver-date" className="block text-xs font-medium text-[#2B3C4E] mb-1">
              Tanggal Pengesahan
            </label>
            <input
              id="f3-approver-date"
              type="date"
              value={p3State.f3ApprovalDate}
              onChange={(e) => onUpdateSignOff(p3State.f3ApprovalName, e.target.value)}
              className="w-full px-3 py-2 text-xs border border-[#A9B4BE] rounded-md bg-white text-[#1D2D3E] focus:outline-none focus:border-[#0064D9]"
            />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#D5DADD]">
          <button
            type="button"
            onClick={onExportF3}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#0064D9] hover:bg-[#004FB3] rounded-md transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Ekspor Blueprint Fase 3 (.md)
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#1D2D3E] bg-white border border-[#A9B4BE] hover:bg-[#EAECEE] rounded-md transition-colors cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Cetak Ringkasan
          </button>
        </div>
      </div>
    </div>
  );
}
