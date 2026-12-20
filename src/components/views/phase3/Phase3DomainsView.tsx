import { useState } from 'react';
import { PHASE3_MODULES } from '../../../data/phase3/domainsF3';
import { PHASE3_DIAGRAMS } from '../../../data/phase3/diagramsF3';
import { MermaidDiagram } from '../../MermaidDiagram';

export function Phase3DomainsView() {
  const [selectedId, setSelectedId] = useState<string>('ENT-01');
  const mod = PHASE3_MODULES.find((m) => m.id === selectedId) || PHASE3_MODULES[0];

  const diagMap: Record<string, string> = {
    'ENT-01': 'f3-record-to-report',
    'ENT-02': 'f3-hire-to-retire',
    'ENT-03': 'f3-customer-loyalty',
    'ENT-04': 'f3-customer-loyalty',
    'ENT-07': 'f3-multi-outlet',
    'ENT-08': 'f3-plan-to-produce',
  };
  const diag = diagMap[mod.id] ? PHASE3_DIAGRAMS.find((d) => d.id === diagMap[mod.id]) : undefined;

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#E4E7EC] rounded-lg p-6">
        <p className="text-xs font-medium text-[#6F3E1D]">
          Bagian 5 & 7 · Spesifikasi Standar 28 Atribut Tiap Modul Enterprise
        </p>
        <h1 className="text-xl font-bold text-[#17191C] mt-1">
          8 Domain & Modul Enterprise (M02–M26)
        </h1>
        <p className="text-xs text-[#525866] mt-1 max-w-[70ch]">
          Pilih modul untuk meninjau dokumentasi 28 poin lengkap mulai dari tujuan, proses bisnis, aturan, approval, kontrol internal, audit trail, hingga kriteria penerimaan.
        </p>

        <div className="mt-4 flex flex-wrap gap-1 p-1 bg-[#F2F4F7] rounded-md">
          {PHASE3_MODULES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setSelectedId(m.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedId === m.id
                  ? 'bg-white text-[#6F3E1D]'
                  : 'text-[#525866] hover:text-[#17191C]'
              }`}
            >
              {m.shortName}
            </button>
          ))}
        </div>
      </div>

      {/* Module Header */}
      <div className="bg-white border border-[#E4E7EC] rounded-lg p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 border-b border-[#E4E7EC] pb-4">
          <div>
            <p className="text-xs font-mono text-[#6F3E1D]">
              {mod.id} · Ref: {mod.refCodes} · {mod.domain} · {mod.tier} · {mod.priority}
            </p>
            <h2 className="text-xl font-bold text-[#17191C] mt-1">{mod.name}</h2>
            <p className="text-sm text-[#525866] mt-1 max-w-[72ch]">{mod.purpose}</p>
          </div>
        </div>

        {mod.validationNote && (
          <div className="border border-[#F59E0B]/40 bg-[#FFFBEB] rounded-md px-4 py-3 text-xs text-[#92400E]">
            {mod.validationNote}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 text-xs">
          <div>
            <h3 className="font-semibold text-[#17191C] mb-1.5">Business Objectives</h3>
            <ul className="list-disc list-inside text-[#374151] space-y-1">
              {mod.objectives.map((it) => <li key={it}>{it}</li>)}
            </ul>
          </div>
          <div>
            <h3 className="font-semibold text-[#17191C] mb-1.5">Problems Solved</h3>
            <ul className="list-disc list-inside text-[#374151] space-y-1">
              {mod.problemsSolved.map((it) => <li key={it}>{it}</li>)}
            </ul>
          </div>
          <div>
            <h3 className="font-semibold text-[#17191C] mb-1.5">Scope</h3>
            <ul className="list-disc list-inside text-[#374151] space-y-1">
              {mod.scope.map((it) => <li key={it}>{it}</li>)}
            </ul>
          </div>
        </div>

        <div className="border-t border-[#E4E7EC] pt-4 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div>
            <p className="text-[11px] font-semibold text-[#6E7687]">Stakeholders</p>
            <p className="text-[#17191C] mt-0.5">{mod.stakeholders}</p>
          </div>
          <div>
            <p className="text-[11px] font-semibold text-[#6E7687]">User Roles</p>
            <p className="text-[#17191C] mt-0.5">{mod.userRoles}</p>
          </div>
          <div>
            <p className="text-[11px] font-semibold text-[#6E7687]">Organization Responsibility</p>
            <p className="text-[#17191C] mt-0.5">{mod.orgResponsibility}</p>
          </div>
        </div>

        <div className="border-t border-[#E4E7EC] pt-4 space-y-3 text-xs">
          <div>
            <p className="text-[11px] font-semibold text-[#6E7687]">End-to-End Workflow</p>
            <p className="font-mono text-[11px] text-[#6F3E1D] mt-0.5">{mod.endToEndWorkflow}</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p className="text-[11px] font-semibold text-[#6E7687] mb-1">Core Functionalities</p>
              <ul className="list-disc list-inside text-[#374151] space-y-0.5">
                {mod.coreFunctionalities.map((it) => <li key={it}>{it}</li>)}
              </ul>
            </div>
            <div>
              <p className="text-[11px] font-semibold text-[#6E7687] mb-1">Business Processes & Rules</p>
              <p className="text-[#17191C]"><span className="font-medium">Proses:</span> {mod.businessProcesses.join(' · ')}</p>
              <p className="text-[#374151] mt-1"><span className="font-medium">Rules:</span> {mod.businessRules.join(' · ')}</p>
            </div>
          </div>
        </div>

        <div className="border-t border-[#E4E7EC] pt-4 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div>
            <p className="text-[11px] font-semibold text-[#6E7687]">Data Requirements</p>
            <p className="text-[#374151] mt-0.5">{mod.dataRequirements}</p>
          </div>
          <div>
            <p className="text-[11px] font-semibold text-[#6E7687]">Input</p>
            <p className="text-[#374151] mt-0.5">{mod.input}</p>
          </div>
          <div>
            <p className="text-[11px] font-semibold text-[#6E7687]">Output</p>
            <p className="text-[#374151] mt-0.5">{mod.output}</p>
          </div>
        </div>

        <div className="border-t border-[#E4E7EC] pt-4 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div>
            <p className="text-[11px] font-semibold text-[#6E7687]">KPI Utama</p>
            <p className="font-mono text-[11px] text-[#17191C] mt-0.5">{mod.kpi.join(' · ')}</p>
          </div>
          <div>
            <p className="text-[11px] font-semibold text-[#6E7687]">Reporting</p>
            <p className="text-[#374151] mt-0.5">{mod.reporting.join(' · ')}</p>
          </div>
        </div>

        <div className="border-t border-[#E4E7EC] pt-4 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div>
            <p className="text-[11px] font-semibold text-[#6E7687]">Approval Requirements</p>
            <p className="text-[#17191C] mt-0.5">{mod.approvalRequirements}</p>
            <p className="text-[11px] font-semibold text-[#6E7687] mt-3">Internal Control</p>
            <ul className="list-disc list-inside text-[#374151] mt-0.5 space-y-0.5">
              {mod.internalControl.map((ic) => <li key={ic}>{ic}</li>)}
            </ul>
          </div>
          <div className="space-y-2.5">
            <div>
              <p className="text-[11px] font-semibold text-[#6E7687]">Audit Trail</p>
              <p className="text-[#374151] mt-0.5">{mod.auditTrail}</p>
            </div>
            <div>
              <p className="text-[11px] font-semibold text-[#6E7687]">Exception Handling</p>
              <p className="text-[#B45309] mt-0.5">{mod.exceptionHandling}</p>
            </div>
            <div>
              <p className="text-[11px] font-semibold text-[#6E7687]">Risk & Mitigation</p>
              <p className="text-[#374151] mt-0.5">{mod.riskAndMitigation}</p>
            </div>
          </div>
        </div>

        <div className="border-t border-[#E4E7EC] pt-4 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div>
            <p className="text-[11px] font-semibold text-[#6E7687]">Integration Points</p>
            <p className="text-[#374151] mt-0.5">{mod.integrationPoints.join(' · ')}</p>
          </div>
          <div>
            <p className="text-[11px] font-semibold text-[#6E7687]">Digital Requirements</p>
            <p className="text-[#374151] mt-0.5">{mod.digitalRequirements}</p>
          </div>
          <div>
            <p className="text-[11px] font-semibold text-[#6E7687]">Dependencies</p>
            <p className="text-[#374151] mt-0.5">{mod.dependencies}</p>
          </div>
        </div>

        <div className="border-t border-[#E4E7EC] pt-4 text-xs">
          <p className="text-[11px] font-semibold text-[#6E7687] mb-1">Acceptance Criteria</p>
          <ul className="list-disc list-inside text-[#166534] space-y-0.5">
            {mod.acceptanceCriteria.map((ac) => <li key={ac}>{ac}</li>)}
          </ul>
        </div>
      </div>

      {diag && <MermaidDiagram diagram={diag} />}
    </div>
  );
}
