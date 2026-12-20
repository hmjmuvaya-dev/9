import { ArrowUpRight, Download, Printer } from 'lucide-react';
import { PHASE2_EXIT_CRITERIA, PHASE3_TRANSITION_ITEMS } from '../../../data/phase2/domainsF2';
import { PHASE2_DELIVERABLES, PHASE2_QC_AUDIT } from '../../../data/phase2/riskRoadmapF2';
import { DeliverableStatusText } from '../../StatusText';
import type { DeliverableStatus } from '../../../types/bos';
import type { Phase2State } from '../../../types/phase2';

interface Phase2ReadinessViewProps {
  p2State: Phase2State;
  onUpdateDeliverableStatus: (code: string, status: DeliverableStatus) => void;
  onToggleExitCriterion: (id: number) => void;
  onUpdateSignOff: (name: string, date: string) => void;
  onNavigate: (tab: string) => void;
  onExportF2: () => void;
}

const DELIVERABLE_STATUS_OPTIONS: DeliverableStatus[] = [
  'Completed',
  'In Progress',
  'Needs Validation',
  'Blocked',
  'Not Started',
];

export function Phase2ReadinessView({
  p2State,
  onUpdateDeliverableStatus,
  onToggleExitCriterion,
  onUpdateSignOff,
  onNavigate,
  onExportF2,
}: Phase2ReadinessViewProps) {
  const officialCriteria = PHASE2_EXIT_CRITERIA.filter((c) => c.official);
  const officialChecked = officialCriteria.filter((c) => !!p2State.exitCriteriaStatuses[c.id]).length;
  const totalChecked = PHASE2_EXIT_CRITERIA.filter((c) => !!p2State.exitCriteriaStatuses[c.id]).length;
  const allOfficialDone = officialChecked === officialCriteria.length;
  const hasSignOff = p2State.f2ApprovalName.trim().length > 0;
  const readyForPhase3 = allOfficialDone && hasSignOff;

  const completedDeliv = PHASE2_DELIVERABLES.filter(
    (d) => (p2State.deliverableStatuses[d.code] || d.defaultStatus) === 'Completed'
  ).length;

  return (
    <div className="space-y-8">
      {/* Header & Gate Summary */}
      <div className="bg-white border border-[#E4E7EC] rounded-lg p-6">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
          <div>
            <p className="text-xs font-medium text-[#6F3E1D]">
              Phase Gate 2 → 3 · 30 Deliverable, QC Audit & Exit Criteria
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-[#17191C] mt-1">
              Readiness & Transisi menuju Fase 3
            </h1>
            <p className="text-sm text-[#525866] mt-1 max-w-[68ch]">
              Kelola status 30 deliverable Fase 2, tinjau temuan audit kualitas/overengineering, dan verifikasi seluruh Exit Criteria resmi sebelum membuka pengembangan Fase 3.
            </p>
          </div>

          <div className="shrink-0 lg:w-72 border-t lg:border-t-0 lg:border-l border-[#E4E7EC] pt-4 lg:pt-0 lg:pl-6 space-y-2 text-xs">
            <div className="flex justify-between gap-4">
              <span className="text-[#6E7687]">Deliverable Completed</span>
              <span className="font-mono font-semibold text-[#17191C] tabular-nums">
                {completedDeliv} / {PHASE2_DELIVERABLES.length}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#6E7687]">Exit Criteria Resmi</span>
              <span className={`font-mono font-semibold tabular-nums ${allOfficialDone ? 'text-[#166534]' : 'text-[#B45309]'}`}>
                {officialChecked} / {officialCriteria.length}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#6E7687]">Total Indikator Lulus</span>
              <span className="font-mono font-semibold text-[#17191C] tabular-nums">
                {totalChecked} / {PHASE2_EXIT_CRITERIA.length}
              </span>
            </div>
            <div className="flex justify-between gap-4 pt-2 border-t border-[#E4E7EC]">
              <span className="text-[#6E7687]">Keputusan Gate</span>
              <span className={`font-semibold ${readyForPhase3 ? 'text-[#166534]' : 'text-[#B91C1C]'}`}>
                {readyForPhase3 ? 'SIAP FASE 3' : 'BELUM SIAP'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 30 Deliverables Registry */}
      <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E4E7EC]">
          <h2 className="text-base font-semibold text-[#17191C]">
            Registry 30 Deliverable Fase 2 (F2-D01 – F2-D30)
          </h2>
          <p className="text-xs text-[#6E7687] mt-0.5">
            Ubah status deliverable seiring validasi lintas departemen; klik ikon tautan untuk membuka tampilan terkait.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#FAFAFB] border-b border-[#E4E7EC]">
                <th className="px-4 py-3 font-semibold text-[#17191C] whitespace-nowrap">Kode</th>
                <th className="px-4 py-3 font-semibold text-[#17191C]">Deliverable & Ringkasan</th>
                <th className="px-4 py-3 font-semibold text-[#17191C] whitespace-nowrap">Bagian / Tier</th>
                <th className="px-4 py-3 font-semibold text-[#17191C] whitespace-nowrap">Owner</th>
                <th className="px-4 py-3 font-semibold text-[#17191C] whitespace-nowrap">Status</th>
                <th className="px-4 py-3 font-semibold text-[#17191C] whitespace-nowrap text-right">Buka</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E7EC]">
              {PHASE2_DELIVERABLES.map((d) => {
                const status = p2State.deliverableStatuses[d.code] || d.defaultStatus;
                return (
                  <tr key={d.code} className="hover:bg-[#FAFAFB] align-top">
                    <td className="px-4 py-3 font-mono font-semibold text-[#6F3E1D] whitespace-nowrap">
                      {d.code}
                    </td>
                    <td className="px-4 py-3 max-w-[340px]">
                      <p className="font-semibold text-[#17191C]">{d.title}</p>
                      <p className="text-[11px] text-[#525866] mt-0.5">{d.summary}</p>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-[#525866]">
                      <p>{d.section}</p>
                      <p className="font-mono text-[11px] text-[#6E7687] mt-0.5">{d.tier}</p>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-[#374151]">{d.owner}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="flex flex-col gap-1">
                        <DeliverableStatusText status={status} />
                        <select
                          aria-label={`Status ${d.code}`}
                          value={status}
                          onChange={(e) =>
                            onUpdateDeliverableStatus(d.code, e.target.value as DeliverableStatus)
                          }
                          className="text-[11px] border border-[#CBD2D9] rounded-sm px-2 py-1 bg-white text-[#17191C] focus:outline-none focus:border-[#6F3E1D] cursor-pointer"
                        >
                          {DELIVERABLE_STATUS_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-right">
                      <button
                        type="button"
                        onClick={() => onNavigate(d.linkedTab)}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-[#6F3E1D] hover:underline cursor-pointer"
                      >
                        Lihat
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Quality Control & Overengineering Audit */}
      <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E4E7EC]">
          <h2 className="text-base font-semibold text-[#17191C]">
            Quality Control & Audit Overengineering (6 Temuan Kritis)
          </h2>
          <p className="text-xs text-[#6E7687] mt-0.5">
            Tinjauan kritis untuk mencegah kompleksitas berlebih, bottleneck persetujuan, duplikasi data, dan scope creep Fase 3.
          </p>
        </div>
        <div className="divide-y divide-[#E4E7EC]">
          {PHASE2_QC_AUDIT.map((q) => (
            <div key={q.id} className="p-5 grid grid-cols-1 md:grid-cols-12 gap-3 text-xs">
              <div className="md:col-span-2">
                <p className="font-mono font-semibold text-[#6F3E1D]">{q.id}</p>
                <p className="text-[#525866] mt-0.5">{q.category}</p>
              </div>
              <div className="md:col-span-5">
                <p className="text-[11px] font-semibold text-[#6E7687]">Temuan Risiko</p>
                <p className="text-[#17191C] mt-0.5">{q.issue}</p>
              </div>
              <div className="md:col-span-5">
                <p className="text-[11px] font-semibold text-[#6E7687]">Rekomendasi</p>
                <p className="text-[#166534] mt-0.5">{q.recommendation}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 18 Exit Criteria */}
      <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E4E7EC]">
          <h2 className="text-base font-semibold text-[#17191C]">
            Exit Criteria Fase 2 (18 Indikator · {officialCriteria.length} Kriteria Resmi Wajib)
          </h2>
          <p className="text-xs text-[#6E7687] mt-0.5">
            Status SIAP FASE 3 hanya aktif bila seluruh kriteria bertanda Resmi dicentang dan nama pengesah telah diisi.
          </p>
        </div>
        <div className="divide-y divide-[#E4E7EC]">
          {PHASE2_EXIT_CRITERIA.map((c) => {
            const checked = !!p2State.exitCriteriaStatuses[c.id];
            return (
              <label
                key={c.id}
                className="px-5 py-3 flex items-start gap-3 hover:bg-[#FAFAFB] cursor-pointer text-xs"
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => onToggleExitCriterion(c.id)}
                  className="mt-0.5 h-4 w-4 accent-[#6F3E1D] rounded-sm cursor-pointer"
                />
                <div className="flex-1 min-w-0">
                  <span className={checked ? 'text-[#17191C] line-through opacity-75' : 'text-[#17191C]'}>
                    <span className="font-mono text-[#6E7687] mr-2">
                      {String(c.id).padStart(2, '0')}.
                    </span>
                    {c.text}
                  </span>
                </div>
                {c.official && (
                  <span className="shrink-0 font-mono text-[11px] text-[#6F3E1D] font-medium whitespace-nowrap">
                    Resmi
                  </span>
                )}
              </label>
            );
          })}
        </div>
      </div>

      {/* Phase 3 Transition Table */}
      <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E4E7EC]">
          <h2 className="text-base font-semibold text-[#17191C]">
            Transisi menuju Fase 3 — 10 Area yang Sengaja Ditunda
          </h2>
          <p className="text-xs text-[#6E7687] mt-0.5">
            Daftar kapabilitas enterprise yang tidak dimasukkan ke Fase 2 beserta fondasi yang disiapkan agar transisi mulus.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#FAFAFB] border-b border-[#E4E7EC]">
                <th className="px-4 py-2.5 font-semibold text-[#17191C] w-14">No</th>
                <th className="px-4 py-2.5 font-semibold text-[#17191C]">Area Fase 3</th>
                <th className="px-4 py-2.5 font-semibold text-[#17191C]">Kesiapan Data dari Fase 2</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E7EC]">
              {PHASE3_TRANSITION_ITEMS.map((t) => (
                <tr key={t.no} className="hover:bg-[#FAFAFB]">
                  <td className="px-4 py-2.5 font-mono text-[#6F3E1D] tabular-nums">
                    {String(t.no).padStart(2, '0')}
                  </td>
                  <td className="px-4 py-2.5 font-medium text-[#17191C] whitespace-nowrap">
                    {t.area}
                  </td>
                  <td className="px-4 py-2.5 text-[#525866]">{t.readinessFromF2}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Sign-off & Export */}
      <div className="bg-white border border-[#E4E7EC] rounded-lg p-6 space-y-5">
        <div>
          <h2 className="text-base font-semibold text-[#17191C]">
            Pengesahan Blueprint Fase 2
          </h2>
          <p className="text-xs text-[#6E7687] mt-0.5">
            {readyForPhase3
              ? 'Seluruh Exit Criteria resmi terpenuhi dan pengesahan telah tercatat. Proyek siap memasuki Fase 3.'
              : 'Lengkapi seluruh Exit Criteria bertanda Resmi dan isi nama pengesah untuk mengaktifkan status SIAP FASE 3.'}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-2xl">
          <div>
            <label htmlFor="f2-approver-name" className="block text-xs font-medium text-[#374151] mb-1">
              Nama & Jabatan Pengesah (Owner / GM)
            </label>
            <input
              id="f2-approver-name"
              type="text"
              value={p2State.f2ApprovalName}
              onChange={(e) => onUpdateSignOff(e.target.value, p2State.f2ApprovalDate)}
              placeholder="Contoh: Budi Santoso — Business Owner"
              className="w-full px-3 py-2 text-xs border border-[#CBD2D9] rounded-md bg-white text-[#17191C] placeholder:text-[#98A2B3] focus:outline-none focus:border-[#6F3E1D]"
            />
          </div>
          <div>
            <label htmlFor="f2-approver-date" className="block text-xs font-medium text-[#374151] mb-1">
              Tanggal Pengesahan
            </label>
            <input
              id="f2-approver-date"
              type="date"
              value={p2State.f2ApprovalDate}
              onChange={(e) => onUpdateSignOff(p2State.f2ApprovalName, e.target.value)}
              className="w-full px-3 py-2 text-xs border border-[#CBD2D9] rounded-md bg-white text-[#17191C] focus:outline-none focus:border-[#6F3E1D]"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#E4E7EC]">
          <button
            type="button"
            onClick={onExportF2}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#6F3E1D] hover:bg-[#583015] rounded-md transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Ekspor Blueprint Fase 2 (.md)
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#17191C] bg-white border border-[#CBD2D9] hover:bg-[#F2F4F7] rounded-md transition-colors cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Cetak Ringkasan
          </button>
        </div>
      </div>
    </div>
  );
}
