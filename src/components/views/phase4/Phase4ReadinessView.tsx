import { useState } from 'react';
import {
  ArrowUpRight,
  CheckSquare,
  Download,
  Printer,
  Square,
} from 'lucide-react';
import type {
  Phase4DeliverableStatus,
  Phase4SectionId,
  Phase4State,
} from '../../../types/phase4';
import {
  PHASE4_DELIVERABLES,
  PHASE4_EXIT_CRITERIA,
  PHASE4_QC_CHECKS,
} from '../../../data/phase4/prdRoadmapDelivF4';
import { PHASE4_EXEC_SUMMARY } from '../../../data/phase4/strategyDomainsF4';

interface Phase4ReadinessViewProps {
  p4State: Phase4State;
  onUpdateDeliverableStatus: (code: string, status: Phase4DeliverableStatus) => void;
  onToggleExitCheck: (id: string) => void;
  onUpdateSignOff: (role: string, name: string, date: string, approved: boolean) => void;
  onNavigate: (tab: Phase4SectionId) => void;
  onExportF4: () => void;
}

const STATUS_OPTIONS: Phase4DeliverableStatus[] = [
  'Belum Dimulai',
  'Draft',
  'Dalam Review',
  'Disetujui',
];

const SIGN_OFF_ROLES = [
  'Platform Sponsor / CEO',
  'Chief Architect / Security Lead',
  'Finance Controller & Billing Ops',
  'Legal & Tax Compliance Advisor',
];

const QC_COLOR = {
  PASS: 'text-[#166534] font-semibold',
  PARTIAL: 'text-[#B45309] font-semibold',
  FAIL: 'text-[#B91C1C] font-semibold',
  'NOT APPLICABLE': 'text-[#6E7687] font-medium',
};

export function Phase4ReadinessView({
  p4State,
  onUpdateDeliverableStatus,
  onToggleExitCheck,
  onUpdateSignOff,
  onNavigate,
  onExportF4,
}: Phase4ReadinessViewProps) {
  const [catFilter, setCatFilter] = useState<string>('Semua');

  const categories = [
    'Semua',
    ...Array.from(new Set(PHASE4_DELIVERABLES.map((d) => d.category))),
  ];

  const filteredDeliverables =
    catFilter === 'Semua'
      ? PHASE4_DELIVERABLES
      : PHASE4_DELIVERABLES.filter((d) => d.category === catFilter);

  const countPass = PHASE4_QC_CHECKS.filter((q) => q.status === 'PASS').length;
  const countPartial = PHASE4_QC_CHECKS.filter((q) => q.status === 'PARTIAL').length;
  const countFail = PHASE4_QC_CHECKS.filter((q) => q.status === 'FAIL').length;
  const exitDone = PHASE4_EXIT_CRITERIA.filter((ec) => Boolean(p4State.exitChecks[ec.id])).length;
  const approvedDeliv = PHASE4_DELIVERABLES.filter(
    (d) => (p4State.deliverableStatus[d.code] ?? d.defaultStatus) === 'Disetujui'
  ).length;

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E4E7EC] pb-5">
        <div>
          <p className="text-[11px] font-mono text-[#6F3E1D]">
            FASE 4 · PHASE GATE, QC 18 POIN &amp; HANDOVER
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-[#17191C] mt-1">
            40 Final Deliverables, Evaluasi QC &amp; Exit Criteria
          </h1>
          <p className="text-sm text-[#525866] mt-1 max-w-[75ch]">
            {PHASE4_EXEC_SUMMARY.readinessAssessment.detail}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 no-print">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#17191C] bg-white border border-[#E4E7EC] hover:bg-[#F2F4F7] rounded-md cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            Cetak
          </button>
          <button
            type="button"
            onClick={onExportF4}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#6F3E1D] hover:bg-[#583015] rounded-md cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Ekspor .md
          </button>
        </div>
      </div>

      {/* Honest QC Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E4E7EC] rounded-lg p-4">
          <p className="text-xs text-[#6E7687]">Deliverable Disetujui</p>
          <p className="text-2xl font-bold text-[#17191C] tabular-nums mt-1">
            {approvedDeliv}/{PHASE4_DELIVERABLES.length}
          </p>
          <p className="text-[11px] text-[#6E7687] mt-1">Status dapat diedit langsung</p>
        </div>
        <div className="bg-white border border-[#E4E7EC] rounded-lg p-4">
          <p className="text-xs text-[#6E7687]">QC Pass / Partial / Fail</p>
          <p className="text-2xl font-bold text-[#17191C] tabular-nums mt-1">
            <span className="text-[#166534]">{countPass}</span> /{' '}
            <span className="text-[#B45309]">{countPartial}</span> /{' '}
            <span className="text-[#B91C1C]">{countFail}</span>
          </p>
          <p className="text-[11px] text-[#6E7687] mt-1">1 N/A (IoT opsional)</p>
        </div>
        <div className="bg-white border border-[#E4E7EC] rounded-lg p-4">
          <p className="text-xs text-[#6E7687]">Exit Criteria Gate</p>
          <p className="text-2xl font-bold text-[#17191C] tabular-nums mt-1">
            {exitDone}/{PHASE4_EXIT_CRITERIA.length}
          </p>
          <p className="text-[11px] text-[#6E7687] mt-1">7 kriteria wajib produksi</p>
        </div>
        <div className="bg-white border border-[#E4E7EC] rounded-lg p-4">
          <p className="text-xs text-[#6E7687]">Status Kesiapan Resmi</p>
          <p className="text-sm font-bold text-[#B91C1C] mt-1.5">Belum Siap Produksi</p>
          <p className="text-[11px] text-[#6E7687] mt-1">Tahap desain &amp; validasi</p>
        </div>
      </div>

      {/* 18-Point QC Table */}
      <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#E4E7EC]">
          <h2 className="text-sm font-semibold text-[#17191C]">
            Tabel Evaluasi Quality Control (18 Poin)
          </h2>
          <p className="text-xs text-[#6E7687] mt-0.5">
            Evaluasi jujur memisahkan kelengkapan desain blueprint dari bukti pengujian produksi nyata.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#FAFAFB] border-b border-[#E4E7EC] text-[11px] font-semibold text-[#6E7687]">
                <th className="py-2.5 px-4">ID · Kriteria</th>
                <th className="py-2.5 px-4 w-32">Status</th>
                <th className="py-2.5 px-4">Bukti / Dasar</th>
                <th className="py-2.5 px-4">Gap</th>
                <th className="py-2.5 px-4">Rekomendasi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E7EC]">
              {PHASE4_QC_CHECKS.map((q) => (
                <tr key={q.id} className="hover:bg-[#FAFAFB]">
                  <td className="py-2.5 px-4 align-top">
                    <span className="font-mono text-[#6F3E1D] mr-1.5">{q.id}</span>
                    <span className="font-medium text-[#17191C]">{q.criterion}</span>
                  </td>
                  <td className="py-2.5 px-4 align-top whitespace-nowrap font-mono text-[11px]">
                    <span className={QC_COLOR[q.status]}>{q.status}</span>
                  </td>
                  <td className="py-2.5 px-4 align-top text-[#525866] max-w-xs">{q.evidence}</td>
                  <td className="py-2.5 px-4 align-top text-[#6E7687] max-w-xs">{q.gap}</td>
                  <td className="py-2.5 px-4 align-top text-[#17191C] max-w-xs">{q.recommendation}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 40 Final Deliverables */}
      <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E4E7EC] space-y-3">
          <div>
            <h2 className="text-sm font-semibold text-[#17191C]">
              40 Final Deliverables (F4-D01–F4-D40)
            </h2>
            <p className="text-xs text-[#6E7687] mt-0.5">
              Ubah status review secara lokal atau lompat langsung ke tampilan terkait.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCatFilter(cat)}
                className={`px-2.5 py-1 text-[11px] font-medium rounded-md border cursor-pointer ${
                  catFilter === cat
                    ? 'bg-[#17191C] text-white border-[#17191C]'
                    : 'bg-white text-[#525866] border-[#E4E7EC] hover:text-[#17191C]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#FAFAFB] border-b border-[#E4E7EC] text-[11px] font-semibold text-[#6E7687]">
                <th className="py-2.5 px-4">Kode</th>
                <th className="py-2.5 px-4">Kategori</th>
                <th className="py-2.5 px-4">Deliverable</th>
                <th className="py-2.5 px-4">Owner</th>
                <th className="py-2.5 px-4">Status</th>
                <th className="py-2.5 px-4 w-20">Lihat</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E7EC]">
              {filteredDeliverables.map((d) => {
                const status = p4State.deliverableStatus[d.code] ?? d.defaultStatus;
                return (
                  <tr key={d.code} className="hover:bg-[#FAFAFB]">
                    <td className="py-2.5 px-4 font-mono text-[#6F3E1D] whitespace-nowrap">{d.code}</td>
                    <td className="py-2.5 px-4 text-[#525866] whitespace-nowrap">{d.category}</td>
                    <td className="py-2.5 px-4">
                      <p className="font-medium text-[#17191C]">{d.title}</p>
                      <p className="text-[11px] text-[#6E7687]">{d.format}</p>
                    </td>
                    <td className="py-2.5 px-4 text-[#525866] whitespace-nowrap">{d.owner}</td>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <select
                        value={status}
                        onChange={(e) =>
                          onUpdateDeliverableStatus(d.code, e.target.value as Phase4DeliverableStatus)
                        }
                        className="px-2 py-1 text-xs bg-white border border-[#E4E7EC] rounded-md focus:outline-none focus:border-[#6F3E1D] cursor-pointer"
                        aria-label={`Status ${d.code}`}
                      >
                        {STATUS_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onNavigate(d.targetSection)}
                        className="inline-flex items-center gap-1 text-[#6F3E1D] hover:text-[#583015] font-medium cursor-pointer"
                      >
                        Buka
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

      {/* Exit Criteria & Sign-Off */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#E4E7EC]">
            <h2 className="text-sm font-semibold text-[#17191C]">
              Checklist Exit Criteria / Kesiapan Go-Live
            </h2>
          </div>
          <div className="divide-y divide-[#E4E7EC]">
            {PHASE4_EXIT_CRITERIA.map((ec) => {
              const checked = Boolean(p4State.exitChecks[ec.id]);
              return (
                <button
                  key={ec.id}
                  type="button"
                  onClick={() => onToggleExitCheck(ec.id)}
                  className="w-full px-5 py-3 flex items-start gap-3 text-left hover:bg-[#FAFAFB] cursor-pointer transition-colors"
                >
                  {checked ? (
                    <CheckSquare className="w-4 h-4 text-[#166534] shrink-0 mt-0.5" />
                  ) : (
                    <Square className="w-4 h-4 text-[#6E7687] shrink-0 mt-0.5" />
                  )}
                  <div className="text-xs">
                    <p className={`font-semibold ${checked ? 'text-[#166534]' : 'text-[#17191C]'}`}>
                      <span className="font-mono mr-1.5">{ec.id}</span>
                      {ec.gate}
                      {ec.mandatory && (
                        <span className="text-[#B91C1C] font-normal ml-1.5">· Wajib</span>
                      )}
                    </p>
                    <p className="text-[#525866] mt-0.5">{ec.description}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="bg-white border border-[#E4E7EC] rounded-lg p-5 space-y-4">
          <div>
            <h2 className="text-sm font-semibold text-[#17191C]">Persetujuan &amp; Sign-Off</h2>
            <p className="text-xs text-[#6E7687] mt-0.5">
              Catat nama penanggung jawab dan tanggal persetujuan sebelum melangkah ke pilot produksi.
            </p>
          </div>
          <div className="space-y-3">
            {SIGN_OFF_ROLES.map((role) => {
              const sig = p4State.signOff[role] ?? { name: '', date: '', approved: false };
              return (
                <div key={role} className="p-3 bg-[#FAFAFB] border border-[#E4E7EC] rounded-md space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#17191C]">{role}</span>
                    <button
                      type="button"
                      onClick={() => onUpdateSignOff(role, sig.name, sig.date, !sig.approved)}
                      className={`inline-flex items-center gap-1 font-medium cursor-pointer ${
                        sig.approved ? 'text-[#166534]' : 'text-[#6E7687]'
                      }`}
                    >
                      {sig.approved ? (
                        <CheckSquare className="w-3.5 h-3.5" />
                      ) : (
                        <Square className="w-3.5 h-3.5" />
                      )}
                      {sig.approved ? 'Disetujui' : 'Menunggu'}
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={sig.name}
                      onChange={(e) =>
                        onUpdateSignOff(role, e.target.value, sig.date, sig.approved)
                      }
                      placeholder="Nama pejabat..."
                      className="px-2.5 py-1.5 text-xs bg-white border border-[#E4E7EC] rounded-md focus:outline-none focus:border-[#6F3E1D]"
                    />
                    <input
                      type="date"
                      value={sig.date}
                      onChange={(e) =>
                        onUpdateSignOff(role, sig.name, e.target.value, sig.approved)
                      }
                      className="px-2.5 py-1.5 text-xs bg-white border border-[#E4E7EC] rounded-md focus:outline-none focus:border-[#6F3E1D]"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
