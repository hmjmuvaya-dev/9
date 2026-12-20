import { useState } from 'react';
import { ORG_POSITIONS, BUSINESS_PROCESSES } from '../../data/registriesData';
import { BLUEPRINT_DIAGRAMS } from '../../data/diagramsData';
import { MermaidDiagram } from '../MermaidDiagram';
import type { AppState, BusinessScale } from '../../types/bos';

interface OrganizationProcessViewProps {
  state: AppState;
  onChangeScale: (scale: BusinessScale) => void;
}

const SCALE_RANK: Record<BusinessScale, number> = {
  single: 1,
  multi: 2,
  enterprise: 3,
};

export function OrganizationProcessView({
  state,
  onChangeScale,
}: OrganizationProcessViewProps) {
  const [subTab, setSubTab] = useState<'org' | 'process'>('org');
  const [processGroup, setProcessGroup] = useState<string>('Semua');

  const activePositions = ORG_POSITIONS.filter(
    (p) => SCALE_RANK[p.minScale] <= SCALE_RANK[state.companyScale]
  );

  const orgDiagram =
    state.companyScale === 'single'
      ? BLUEPRINT_DIAGRAMS.find((d) => d.id === 'org-chart-single')!
      : BLUEPRINT_DIAGRAMS.find((d) => d.id === 'org-chart-multi')!;

  const deptDiagram = BLUEPRINT_DIAGRAMS.find((d) => d.id === 'dept-interaction')!;
  const processMapDiagram = BLUEPRINT_DIAGRAMS.find((d) => d.id === 'enterprise-process-map')!;
  const otcDiagram = BLUEPRINT_DIAGRAMS.find((d) => d.id === 'process-flowchart-otc')!;

  const filteredProcesses = BUSINESS_PROCESSES.filter(
    (p) => processGroup === 'Semua' || p.group === processGroup
  );

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#E4E7EC] rounded-lg p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-xs text-[#6F3E1D] font-medium">
              BAB 5–10 · F1-D05 s.d. F1-D11
            </p>
            <h1 className="text-xl font-bold text-[#17191C] mt-1">
              Organisasi, Wewenang & Peta Proses Bisnis
            </h1>
            <p className="text-xs text-[#525866] mt-1 max-w-[68ch]">
              Menghubungkan struktur jabatan skalabel (14 fungsi) dengan peta proses end-to-end (Management, Core, Support, Control) lengkap dengan 15 atribut wajib setiap proses.
            </p>
          </div>
          <div className="inline-flex items-center gap-1 p-1 bg-[#F2F4F7] rounded-md self-start shrink-0">
            <button
              type="button"
              onClick={() => setSubTab('org')}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                subTab === 'org' ? 'bg-white text-[#17191C]' : 'text-[#525866]'
              }`}
            >
              Organisasi & Jabatan
            </button>
            <button
              type="button"
              onClick={() => setSubTab('process')}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                subTab === 'process' ? 'bg-white text-[#17191C]' : 'text-[#525866]'
              }`}
            >
              Peta Proses (15 Atribut)
            </button>
          </div>
        </div>
      </div>

      {subTab === 'org' ? (
        <div className="space-y-6">
          <div className="bg-white border border-[#E4E7EC] rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-[#17191C]">
                Pilih Skala Bisnis (Aktif: {activePositions.length} dari 14 Jabatan)
              </p>
              <p className="text-xs text-[#6E7687]">
                Menyesuaikan bagan organisasi dan daftar uraian jabatan agar proporsional.
              </p>
            </div>
            <div className="inline-flex items-center gap-1 p-1 bg-[#F2F4F7] rounded-md self-start">
              {(
                [
                  { id: 'single', label: 'Single Outlet' },
                  { id: 'multi', label: 'Multi-Outlet' },
                  { id: 'enterprise', label: 'Enterprise' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeScale(opt.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    state.companyScale === opt.id
                      ? 'bg-white text-[#17191C]'
                      : 'text-[#525866]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <MermaidDiagram diagram={orgDiagram} compact />

          <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E4E7EC]">
              <h2 className="text-base font-semibold text-[#17191C]">
                Job Description Registry ({activePositions.length} Jabatan Aktif)
              </h2>
              <p className="text-xs text-[#6E7687] mt-0.5">
                Batas persetujuan nominal (IDR) berlabel [ASUMSI] hingga disahkan oleh Owner.
              </p>
            </div>
            <div className="divide-y divide-[#E4E7EC]">
              {activePositions.map((pos) => (
                <div key={pos.id} className="p-5 space-y-2.5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <p className="text-xs text-[#6E7687]">
                        <span className="font-mono font-medium text-[#6F3E1D]">{pos.id}</span>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        {pos.department}
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        {pos.level} Management
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        Melapor ke: {pos.reportingTo}
                      </p>
                      <h3 className="text-sm font-semibold text-[#17191C] mt-0.5">{pos.title}</h3>
                    </div>
                    <p className="text-xs font-mono text-[#17191C] tabular-nums shrink-0">
                      Approval: {pos.approvalLimitIDR}
                    </p>
                  </div>
                  <p className="text-xs text-[#525866] leading-relaxed">{pos.purpose}</p>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 text-xs">
                    <div>
                      <p className="font-semibold text-[#17191C]">Tanggung Jawab Utama</p>
                      <ul className="list-disc pl-4 text-[#525866] mt-1 space-y-0.5">
                        {pos.responsibilities.map((r) => (
                          <li key={r}>{r}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <p className="font-semibold text-[#17191C]">Wewenang & Akuntabilitas</p>
                      <p className="text-[#525866] mt-1">{pos.authority}</p>
                      <p className="text-[#6E7687] mt-1">Akuntabel atas: {pos.accountability}</p>
                    </div>
                    <div>
                      <p className="font-semibold text-[#17191C]">KPI & Kompetensi</p>
                      <p className="text-[#525866] mt-1">KPI: {pos.kpis.join(', ')}</p>
                      <p className="text-[#6E7687] mt-1">
                        Kompetensi: {pos.competencies.join(', ')}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <MermaidDiagram diagram={deptDiagram} compact />
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <MermaidDiagram diagram={processMapDiagram} compact />
            <MermaidDiagram diagram={otcDiagram} compact />
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EFEFEF] rounded-md self-start inline-flex">
            {['Semua', 'Management', 'Core', 'Support', 'Control'].map((grp) => (
              <button
                key={grp}
                type="button"
                onClick={() => setProcessGroup(grp)}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  processGroup === grp ? 'bg-white text-[#17191C]' : 'text-[#525866]'
                }`}
              >
                {grp}
              </button>
            ))}
          </div>

          <div className="space-y-4">
            {filteredProcesses.map((proc) => (
              <div
                key={proc.id}
                className="bg-white border border-[#E4E7EC] rounded-lg p-5 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 border-b border-[#E4E7EC] pb-3">
                  <div>
                    <p className="text-xs text-[#6E7687]">
                      <span className="font-mono font-semibold text-[#6F3E1D]">{proc.id}</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      {proc.group} Process
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      SOP Terkait: <span className="font-mono text-[#17191C]">{proc.relatedSop}</span>
                    </p>
                    <h3 className="text-base font-semibold text-[#17191C] mt-0.5">{proc.name}</h3>
                    <p className="text-xs text-[#525866] mt-0.5">{proc.objective}</p>
                  </div>
                  <div className="text-xs text-right shrink-0">
                    <p className="text-[#6E7687]">Process Owner</p>
                    <p className="font-semibold text-[#17191C]">{proc.owner}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                  <div>
                    <p className="font-semibold text-[#17191C]">Trigger & Input</p>
                    <p className="text-[#525866] mt-0.5">Trigger: {proc.trigger}</p>
                    <p className="text-[#6E7687] mt-1">Input: {proc.input}</p>
                  </div>
                  <div>
                    <p className="font-semibold text-[#17191C]">Aktivitas Utama</p>
                    <ol className="list-decimal pl-4 text-[#525866] mt-0.5 space-y-0.5">
                      {proc.activities.map((a) => (
                        <li key={a}>{a}</li>
                      ))}
                    </ol>
                  </div>
                  <div>
                    <p className="font-semibold text-[#17191C]">Titik Keputusan & Output</p>
                    <p className="text-[#525866] mt-0.5">{proc.decisionPoints}</p>
                    <p className="text-[#17191C] mt-1">Output: {proc.output}</p>
                    <p className="text-[#6E7687] mt-0.5">Customer: {proc.customer}</p>
                  </div>
                  <div>
                    <p className="font-semibold text-[#17191C]">Risiko, Kontrol & KPI</p>
                    <p className="text-[#B91C1C] mt-0.5">Risiko: {proc.risk}</p>
                    <p className="text-[#166534] mt-1">Kontrol: {proc.controlPoint}</p>
                    <p className="text-[#525866] mt-1 font-mono text-[11px]">{proc.kpi}</p>
                  </div>
                </div>
                <p className="text-[11px] text-[#6E7687] pt-2 border-t border-[#E4E7EC]">
                  Departemen Terkait: {proc.relatedDepartments}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
