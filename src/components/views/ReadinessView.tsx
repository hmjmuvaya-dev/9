import { ArrowRight, Download, Printer } from 'lucide-react';
import { READINESS_CHECKLIST, QUALITY_AUDIT_FINDINGS } from '../../data/governanceData';
import {
  evaluateHandoverGates,
  formatIdr,
  getEffectiveThresholds,
  REFERENCE_BLUEPRINT_AUDIT,
  SCALE_LABELS,
} from '../../utils/handoverGates';
import { DeliverableStatusText } from '../StatusText';
import type {
  AppState,
  ApprovalThresholds,
  BusinessScale,
  DeliverableStatus,
  QcFindingStatus,
} from '../../types/bos';

interface ReadinessViewProps {
  state: AppState;
  onUpdateReadiness: (id: number, status: DeliverableStatus, note: string) => void;
  onUpdateSignOff: (name: string, date: string) => void;
  onChangeScale: (scale: BusinessScale) => void;
  onToggleScaleConfirmed: (confirmed: boolean) => void;
  onUpdateThreshold: (key: keyof ApprovalThresholds, value: number) => void;
  onToggleThresholdsConfirmed: (confirmed: boolean) => void;
  onToggleMvpBudgetEvaluated: (evaluated: boolean) => void;
  onUpdateQc: (id: string, status: QcFindingStatus, note: string) => void;
  onNavigate: (tab: string) => void;
  onExport: () => void;
}

const ALL_STATUSES: DeliverableStatus[] = [
  'Not Started',
  'In Progress',
  'Completed',
  'Needs Validation',
  'Blocked',
];

const QC_STATUSES: QcFindingStatus[] = ['Open', 'Reviewed', 'Resolved'];

const THRESHOLD_FIELDS: {
  key: keyof ApprovalThresholds;
  label: string;
  role: string;
}[] = [
  { key: 'refundOutletMgr', label: 'Batas Refund Pelanggan', role: 'Outlet Manager' },
  { key: 'refundAreaMgr', label: 'Batas Refund Pelanggan', role: 'Ops / Area Manager' },
  { key: 'poOutletMgr', label: 'Pembelian Rutin / Darurat (PO)', role: 'Outlet Manager' },
  { key: 'poOpsMgr', label: 'Pembelian Rutin / Darurat (PO)', role: 'Ops / Area Manager' },
  { key: 'poGm', label: 'Pembelian Rutin / Darurat (PO)', role: 'General Manager' },
  { key: 'varianceGm', label: 'Penyesuaian Stok Opname (Variance)', role: 'General Manager' },
];

export function ReadinessView({
  state,
  onUpdateReadiness,
  onUpdateSignOff,
  onChangeScale,
  onToggleScaleConfirmed,
  onUpdateThreshold,
  onToggleThresholdsConfirmed,
  onToggleMvpBudgetEvaluated,
  onUpdateQc,
  onNavigate,
  onExport,
}: ReadinessViewProps) {
  const gate = evaluateHandoverGates(state);
  const thresholds = getEffectiveThresholds(state);

  const passedGateCount = [
    gate.discoveryGatePassed,
    gate.scaleGatePassed,
    gate.thresholdsGatePassed,
    gate.signOffGatePassed,
  ].filter(Boolean).length;

  return (
    <div className="space-y-6">
      {/* Header Summary */}
      <div className="bg-white border border-[#D5DADD] rounded-lg p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <p className="text-xs text-[#0064D9] font-medium">
              BAB 27 & §32 · F1-D29 & F1-D30
            </p>
            <h1 className="text-xl font-bold text-[#1D2D3E] mt-1">
              Phase 1 Final Readiness Assessment & Handover Gate
            </h1>
            <p className="text-xs text-[#475E75] mt-1 max-w-[70ch]">
              Gerbang kelayakan sebelum masuk ke Fase 2 (Operational MVP). Status F1-D30 tetap Blocked sampai keempat syarat mutlak handover terpenuhi, seluruh 16 indikator berstatus Completed, dan manajemen menandatangani persetujuan.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0 no-print">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#1D2D3E] bg-white border border-[#A9B4BE] hover:bg-[#EAECEE] rounded-md whitespace-nowrap cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Cetak / PDF
            </button>
            <button
              type="button"
              onClick={onExport}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#0064D9] hover:bg-[#004FB3] rounded-md whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Unduh Handover (.md)
            </button>
          </div>
        </div>

        <div className="mt-5 pt-5 border-t border-[#D5DADD] grid grid-cols-2 md:grid-cols-5 gap-4 text-xs">
          <div>
            <p className="text-[#556B82]">Status F1-D30</p>
            <p
              className={`text-sm font-bold mt-0.5 ${
                gate.allGatesPassed ? 'text-[#256F3A]' : 'text-[#AA0808]'
              }`}
            >
              {gate.allGatesPassed ? 'SIAP FASE 2' : 'BLOCKED'}
            </p>
          </div>
          <div>
            <p className="text-[#556B82]">4 Syarat Handover</p>
            <p
              className={`text-sm font-bold font-mono tabular-nums mt-0.5 ${
                passedGateCount === 4 ? 'text-[#256F3A]' : 'text-[#B44B00]'
              }`}
            >
              {passedGateCount} / 4
            </p>
          </div>
          <div>
            <p className="text-[#556B82]">Indikator Completed</p>
            <p className="text-sm font-bold font-mono tabular-nums text-[#256F3A] mt-0.5">
              {gate.readinessCompletedCount} / {gate.readinessTotalCount}
            </p>
          </div>
          <div>
            <p className="text-[#556B82]">Needs Validation</p>
            <p className="text-sm font-bold font-mono tabular-nums text-[#B44B00] mt-0.5">
              {gate.readinessNeedsValidationCount}
            </p>
          </div>
          <div>
            <p className="text-[#556B82]">Blocked</p>
            <p className="text-sm font-bold font-mono tabular-nums text-[#AA0808] mt-0.5">
              {gate.readinessBlockedCount}
            </p>
          </div>
        </div>
      </div>

      {/* Reference Blueprint Snapshot Audit */}
      <div className="bg-white border border-[#D5DADD] rounded-lg p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
          <div>
            <p className="text-xs font-mono text-[#0064D9]">
              Snapshot Referensi · {REFERENCE_BLUEPRINT_AUDIT.exportDate}
            </p>
            <h2 className="text-base font-semibold text-[#1D2D3E] mt-0.5">
              Audit Dokumen Blueprint Fase 1 ({REFERENCE_BLUEPRINT_AUDIT.sourceFile})
            </h2>
            <p className="text-xs text-[#475E75] mt-0.5 max-w-[72ch]">
              Ringkasan kondisi aktual pada berkas blueprint yang dilampirkan. Seluruh data kosong, status Needs Validation, dan tanda tangan tetap dipertahankan apa adanya tanpa fabrikasi.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0 no-print">
            <button
              type="button"
              onClick={() => onNavigate('discovery')}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#0064D9] bg-[#EBF5FF] hover:bg-[#EFE4DB] rounded-md cursor-pointer"
            >
              Lengkapi Discovery
              <ArrowRight className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('blueprint')}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#1D2D3E] bg-[#EAECEE] hover:bg-[#D5DADD] rounded-md cursor-pointer"
            >
              30 Deliverable
            </button>
            <button
              type="button"
              onClick={() => onNavigate('requirements')}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#1D2D3E] bg-[#EAECEE] hover:bg-[#D5DADD] rounded-md cursor-pointer"
            >
              ADR & MVP
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 pt-3 border-t border-[#D5DADD] text-xs">
          <div>
            <p className="text-[#556B82]">Discovery Saat Ekspor</p>
            <p className="font-mono font-semibold text-[#1D2D3E] mt-0.5">
              {REFERENCE_BLUEPRINT_AUDIT.discoveryFilled}/{REFERENCE_BLUEPRINT_AUDIT.discoveryTotal} terisi
            </p>
            <p className="text-[#556B82] mt-0.5">{REFERENCE_BLUEPRINT_AUDIT.scaleLabel}</p>
          </div>
          <div>
            <p className="text-[#556B82]">Needs Validation (8)</p>
            <p className="font-mono text-[#B44B00] mt-0.5">
              {REFERENCE_BLUEPRINT_AUDIT.needsValidationDeliverables.join(', ')}
            </p>
          </div>
          <div>
            <p className="text-[#556B82]">In Progress / Blocked</p>
            <p className="font-mono text-[#0064D9] mt-0.5">
              {REFERENCE_BLUEPRINT_AUDIT.inProgressDeliverables.join(', ')} ·{' '}
              <span className="text-[#AA0808] font-semibold">
                {REFERENCE_BLUEPRINT_AUDIT.blockedDeliverables.join(', ')}
              </span>
            </p>
          </div>
          <div>
            <p className="text-[#556B82]">ADR Terbuka & Sign-off</p>
            <p className="text-[#1D2D3E] mt-0.5">
              {REFERENCE_BLUEPRINT_AUDIT.openAdrs.join(' · ')}
            </p>
            <p className="font-mono text-[#AA0808] mt-0.5">
              {REFERENCE_BLUEPRINT_AUDIT.signOffStatus}
            </p>
          </div>
        </div>

        <div className="pt-3 border-t border-[#D5DADD] text-xs text-[#475E75]">
          <span className="font-semibold text-[#1D2D3E]">Temuan Integritas: </span>
          {REFERENCE_BLUEPRINT_AUDIT.anomalies.join(' ')}
        </div>
      </div>

      {/* 4 Mandatory Handover Gates (F1-D30) */}
      <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#D5DADD]">
          <h2 className="text-base font-semibold text-[#1D2D3E]">
            4 Syarat Mutlak Pembuka Handover Fase 2 (F1-D30)
          </h2>
          <p className="text-xs text-[#556B82] mt-0.5">
            Handover resmi ke implementasi Fase 2 tetap diblokir hingga seluruh syarat di bawah ini diselesaikan oleh manajemen.
          </p>
        </div>

        <div className="divide-y divide-[#D5DADD]">
          {/* Gate 1: High-Priority Discovery */}
          <div className="p-5 space-y-2.5 text-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <p className="font-mono text-[#0064D9] font-medium">SYARAT 01 · DISCOVERY PRIORITAS TINGGI</p>
                <h3 className="text-sm font-semibold text-[#1D2D3E] mt-0.5">
                  Lengkapi 13 Parameter Kritis Perusahaan
                </h3>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span
                  className={`font-mono font-semibold tabular-nums ${
                    gate.discoveryGatePassed ? 'text-[#256F3A]' : 'text-[#AA0808]'
                  }`}
                >
                  {gate.requiredFilledIds.length} / {gate.requiredFilledIds.length + gate.requiredMissingIds.length} Terisi
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('discovery')}
                  className="text-xs font-medium text-[#0064D9] hover:underline cursor-pointer no-print"
                >
                  Buka Discovery
                </button>
              </div>
            </div>
            {gate.requiredMissingIds.length > 0 ? (
              <p className="text-[#475E75]">
                Belum terisi:{' '}
                <span className="font-mono text-[#1D2D3E]">
                  {gate.requiredMissingIds.join(', ')}
                </span>
              </p>
            ) : (
              <p className="text-[#256F3A]">Seluruh 13 parameter kritis Discovery sudah diisi.</p>
            )}
          </div>

          {/* Gate 2: Organization Scale */}
          <div className="p-5 space-y-3 text-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <p className="font-mono text-[#0064D9] font-medium">SYARAT 02 · SKALA ORGANISASI (F1-D05)</p>
                <h3 className="text-sm font-semibold text-[#1D2D3E] mt-0.5">
                  Tetapkan Skala Operasional Perusahaan
                </h3>
              </div>
              <span
                className={`font-mono font-semibold ${
                  gate.scaleGatePassed ? 'text-[#256F3A]' : 'text-[#B44B00]'
                }`}
              >
                {gate.scaleGatePassed ? 'TERKONFIRMASI' : 'MENUNGGU KONFIRMASI'}
              </span>
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#EAECEE] rounded-md self-start">
                {(['single', 'multi', 'enterprise'] as const).map((sc) => (
                  <button
                    key={sc}
                    type="button"
                    onClick={() => onChangeScale(sc)}
                    className={`px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer ${
                      state.companyScale === sc
                        ? 'bg-white text-[#1D2D3E] border border-[#D5DADD]'
                        : 'text-[#475E75] hover:text-[#1D2D3E]'
                    }`}
                  >
                    {SCALE_LABELS[sc]}
                  </button>
                ))}
              </div>
              <label className="inline-flex items-center gap-2 font-medium text-[#1D2D3E] cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(state.scaleConfirmed)}
                  onChange={(e) => onToggleScaleConfirmed(e.target.checked)}
                  className="rounded border-[#A9B4BE] accent-[#0064D9]"
                />
                Skala sesuai jumlah outlet aktual (D05)
              </label>
            </div>
          </div>

          {/* Gate 3: Editable IDR Approval Thresholds */}
          <div className="p-5 space-y-3 text-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <p className="font-mono text-[#0064D9] font-medium">SYARAT 03 · APPROVAL MATRIX IDR (F1-D08)</p>
                <h3 className="text-sm font-semibold text-[#1D2D3E] mt-0.5">
                  Validasi Ambang Batas Persetujuan Nominal (IDR)
                </h3>
                <p className="text-[#556B82] mt-0.5">
                  Nilai awal berlabel [ASUMSI]. Ubah sesuai kebijakan perusahaan sebelum dikonfirmasi Owner.
                </p>
              </div>
              <span
                className={`font-mono font-semibold shrink-0 ${
                  gate.thresholdsGatePassed ? 'text-[#256F3A]' : 'text-[#B44B00]'
                }`}
              >
                {gate.thresholdsGatePassed ? 'DISAHKAN' : '[ASUMSI]'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {THRESHOLD_FIELDS.map((tf) => {
                const rawVal = thresholds[tf.key];
                return (
                  <div
                    key={tf.key}
                    className="p-3 bg-[#F5F6F7] border border-[#D5DADD] rounded-md space-y-1"
                  >
                    <p className="text-[11px] text-[#556B82]">{tf.role}</p>
                    <p className="font-medium text-[#1D2D3E]">{tf.label}</p>
                    <div className="flex items-center gap-2 pt-1">
                      <span className="font-mono text-[11px] text-[#556B82]">Rp</span>
                      <input
                        type="number"
                        min={0}
                        step={50000}
                        value={rawVal}
                        aria-label={`${tf.label} - ${tf.role}`}
                        onChange={(e) => {
                          const parsed = Number(e.target.value);
                          onUpdateThreshold(tf.key, Number.isFinite(parsed) && parsed >= 0 ? parsed : 0);
                        }}
                        className="w-full text-xs font-mono tabular-nums px-2 py-1 bg-white border border-[#A9B4BE] rounded text-[#1D2D3E] focus:outline-none focus:border-[#0064D9]"
                      />
                    </div>
                    <p className="text-[11px] font-mono text-[#475E75] tabular-nums">
                      ≤ {formatIdr(rawVal)}
                    </p>
                  </div>
                );
              })}
            </div>

            <label className="inline-flex items-center gap-2 font-medium text-[#1D2D3E] cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={Boolean(state.approvalThresholdsConfirmed)}
                onChange={(e) => onToggleThresholdsConfirmed(e.target.checked)}
                className="rounded border-[#A9B4BE] accent-[#0064D9]"
              />
              Ambang nominal persetujuan IDR di atas telah disetujui manajemen
            </label>
          </div>

          {/* Gate 4: Management Sign-Off */}
          <div className="p-5 space-y-3 text-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <p className="font-mono text-[#0064D9] font-medium">SYARAT 04 · PERSETUJUAN MVP & ANGGARAN</p>
                <h3 className="text-sm font-semibold text-[#1D2D3E] mt-0.5">
                  Tanda Tangan Persetujuan Manajemen (Owner / Direktur)
                </h3>
              </div>
              <span
                className={`font-mono font-semibold ${
                  gate.signOffGatePassed ? 'text-[#256F3A]' : 'text-[#AA0808]'
                }`}
              >
                {gate.signOffGatePassed ? 'TERTANDATANGANI' : '[BELUM DITANDATANGANI]'}
              </span>
            </div>

            <label className="inline-flex items-center gap-2 font-medium text-[#1D2D3E] cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(state.mvpBudgetEvaluated)}
                onChange={(e) => onToggleMvpBudgetEvaluated(e.target.checked)}
                className="rounded border-[#A9B4BE] accent-[#0064D9]"
              />
              Ruang lingkup 12 modul MVP (F1-D26) dan kerangka anggaran awal (F1-D27) telah dievaluasi
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-2xl pt-1">
              <div>
                <label className="block text-xs font-medium text-[#1D2D3E] mb-1">
                  Nama & Jabatan Penandatangan (Owner / Direktur)
                </label>
                <input
                  type="text"
                  value={state.approvalSignOffName}
                  onChange={(e) => onUpdateSignOff(e.target.value, state.approvalSignOffDate)}
                  placeholder="Kosongkan bila belum ditandatangani"
                  className="w-full text-sm px-3 py-2 border border-[#A9B4BE] rounded-md bg-white text-[#1D2D3E] focus:outline-none focus:border-[#0064D9]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#1D2D3E] mb-1">
                  Tanggal Persetujuan
                </label>
                <input
                  type="date"
                  value={state.approvalSignOffDate}
                  onChange={(e) => onUpdateSignOff(state.approvalSignOffName, e.target.value)}
                  className="w-full text-sm font-mono px-3 py-2 border border-[#A9B4BE] rounded-md bg-white text-[#1D2D3E] focus:outline-none focus:border-[#0064D9]"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 16 Readiness Indicators */}
      <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#D5DADD]">
          <h2 className="text-base font-semibold text-[#1D2D3E]">
            Daftar Periksa Kesiapan (16 Indikator Wajib)
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#F5F6F7] border-b border-[#D5DADD]">
                <th className="px-4 py-2.5 font-semibold text-[#1D2D3E]">No</th>
                <th className="px-4 py-2.5 font-semibold text-[#1D2D3E]">Indikator Kesiapan</th>
                <th className="px-4 py-2.5 font-semibold text-[#1D2D3E]">Ref</th>
                <th className="px-4 py-2.5 font-semibold text-[#1D2D3E]">Status</th>
                <th className="px-4 py-2.5 font-semibold text-[#1D2D3E]">Catatan Validasi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D5DADD]">
              {READINESS_CHECKLIST.map((item) => {
                const st = state.readinessStatuses[item.id] || item.defaultStatus;
                const note = state.readinessNotes[item.id] ?? item.notes;
                return (
                  <tr key={item.id} className="hover:bg-[#F5F6F7] align-top">
                    <td className="px-4 py-3 font-mono tabular-nums text-[#556B82]">
                      {String(item.id).padStart(2, '0')}
                    </td>
                    <td className="px-4 py-3 font-medium text-[#1D2D3E] max-w-xs">
                      {item.indicator}
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-[#0064D9] whitespace-nowrap">
                      {item.deliverableRef}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="flex flex-col gap-1">
                        <DeliverableStatusText status={st} />
                        <select
                          aria-label={`Status indikator ${item.id}`}
                          value={st}
                          onChange={(e) =>
                            onUpdateReadiness(
                              item.id,
                              e.target.value as DeliverableStatus,
                              note
                            )
                          }
                          className="text-[11px] border border-[#A9B4BE] rounded px-2 py-1 bg-white text-[#1D2D3E] focus:outline-none focus:border-[#0064D9] no-print"
                        >
                          {ALL_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </div>
                    </td>
                    <td className="px-4 py-3 min-w-[260px]">
                      <input
                        type="text"
                        value={note}
                        onChange={(e) => onUpdateReadiness(item.id, st, e.target.value)}
                        className="w-full text-xs text-[#2B3C4E] bg-[#F5F6F7] border border-[#D5DADD] rounded px-2.5 py-1.5 focus:outline-none focus:bg-white focus:border-[#0064D9]"
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Critical Thinking & Quality Control Log (Interactive) */}
      <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#D5DADD]">
          <h2 className="text-base font-semibold text-[#1D2D3E]">
            Log Evaluasi Kritis & Anti-Overengineering (§32 · QC-01 s.d. QC-06)
          </h2>
          <p className="text-xs text-[#556B82] mt-0.5">
            Pantau status tindak lanjut setiap temuan kritis, risiko duplikasi data, dan kepatuhan pajak.
          </p>
        </div>
        <div className="divide-y divide-[#D5DADD]">
          {QUALITY_AUDIT_FINDINGS.map((q) => {
            const qStatus: QcFindingStatus = state.qcStatuses?.[q.id] || 'Open';
            const qNote = state.qcNotes?.[q.id] || '';
            return (
              <div key={q.id} className="p-5 grid grid-cols-1 md:grid-cols-12 gap-4 text-xs">
                <div className="md:col-span-3 space-y-2">
                  <div>
                    <p className="font-mono font-semibold text-[#0064D9]">{q.id}</p>
                    <p className="font-semibold text-[#1D2D3E] mt-0.5">{q.category}</p>
                  </div>
                  <select
                    aria-label={`Status ${q.id}`}
                    value={qStatus}
                    onChange={(e) => onUpdateQc(q.id, e.target.value as QcFindingStatus, qNote)}
                    className={`text-[11px] font-medium border rounded px-2 py-1 bg-white focus:outline-none focus:border-[#0064D9] no-print ${
                      qStatus === 'Resolved'
                        ? 'border-[#BBF7D0] text-[#256F3A]'
                        : qStatus === 'Reviewed'
                          ? 'border-[#B3D7FF] text-[#0064D9]'
                          : 'border-[#F3C391] text-[#B44B00]'
                    }`}
                  >
                    {QC_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="md:col-span-5 space-y-1">
                  <p className="text-[#1D2D3E] font-medium">{q.finding}</p>
                  <p className="text-[#AA0808]">Risiko: {q.risk}</p>
                </div>
                <div className="md:col-span-4 space-y-2">
                  <p className="text-[#256F3A]">
                    <strong>Rekomendasi:</strong> {q.recommendation}
                  </p>
                  <p className="text-[#556B82]">Keputusan: {q.decisionNeeded}</p>
                  <input
                    type="text"
                    value={qNote}
                    onChange={(e) => onUpdateQc(q.id, qStatus, e.target.value)}
                    placeholder="Catat keputusan tindak lanjut..."
                    className="w-full text-[11px] text-[#2B3C4E] bg-[#F5F6F7] border border-[#D5DADD] rounded px-2.5 py-1.5 focus:outline-none focus:bg-white focus:border-[#0064D9]"
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
