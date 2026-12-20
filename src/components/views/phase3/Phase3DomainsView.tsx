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
      <div className="bg-white border border-[#D5DADD] rounded-lg p-6">
        <p className="text-xs font-medium text-[#0064D9]">
          Bagian 5 & 7 · Spesifikasi Standar 28 Atribut Tiap Modul Enterprise
        </p>
        <h1 className="text-xl font-bold text-[#1D2D3E] mt-1">
          8 Domain & Modul Enterprise (M02–M26)
        </h1>
        <p className="text-xs text-[#475E75] mt-1 max-w-[70ch]">
          Pilih modul untuk meninjau dokumentasi 28 poin lengkap mulai dari tujuan, proses bisnis, aturan, approval, kontrol internal, audit trail, hingga kriteria penerimaan.
        </p>

        <div className="mt-4 flex flex-wrap gap-1 p-1 bg-[#EAECEE] rounded-md">
          {PHASE3_MODULES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setSelectedId(m.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedId === m.id
                  ? 'bg-white text-[#0064D9]'
                  : 'text-[#475E75] hover:text-[#1D2D3E]'
              }`}
            >
              {m.shortName}
            </button>
          ))}
        </div>
      </div>

      {/* Module Header */}
      <div className="bg-white border border-[#D5DADD] rounded-lg p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 border-b border-[#D5DADD] pb-4">
          <div>
            <p className="text-xs font-mono text-[#0064D9]">
              {mod.id} · Ref: {mod.refCodes} · {mod.domain} · {mod.tier} · {mod.priority}
            </p>
            <h2 className="text-xl font-bold text-[#1D2D3E] mt-1">{mod.name}</h2>
            <p className="text-sm text-[#475E75] mt-1 max-w-[72ch]">{mod.purpose}</p>
          </div>
        </div>

        {mod.validationNote && (
          <div className="border border-[#F59E0B]/40 bg-[#FFF8F0] rounded-md px-4 py-3 text-xs text-[#8E3A00]">
            {mod.validationNote}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 text-xs">
          <div>
            <h3 className="font-semibold text-[#1D2D3E] mb-1.5">Business Objectives</h3>
            <ul className="list-disc list-inside text-[#2B3C4E] space-y-1">
              {mod.objectives.map((it) => <li key={it}>{it}</li>)}
            </ul>
          </div>
          <div>
            <h3 className="font-semibold text-[#1D2D3E] mb-1.5">Problems Solved</h3>
            <ul className="list-disc list-inside text-[#2B3C4E] space-y-1">
              {mod.problemsSolved.map((it) => <li key={it}>{it}</li>)}
            </ul>
          </div>
          <div>
            <h3 className="font-semibold text-[#1D2D3E] mb-1.5">Scope</h3>
            <ul className="list-disc list-inside text-[#2B3C4E] space-y-1">
              {mod.scope.map((it) => <li key={it}>{it}</li>)}
            </ul>
          </div>
        </div>

        <div className="border-t border-[#D5DADD] pt-4 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div>
            <p className="text-[11px] font-semibold text-[#556B82]">Stakeholders</p>
            <p className="text-[#1D2D3E] mt-0.5">{mod.stakeholders}</p>
          </div>
          <div>
            <p className="text-[11px] font-semibold text-[#556B82]">User Roles</p>
            <p className="text-[#1D2D3E] mt-0.5">{mod.userRoles}</p>
          </div>
          <div>
            <p className="text-[11px] font-semibold text-[#556B82]">Organization Responsibility</p>
            <p className="text-[#1D2D3E] mt-0.5">{mod.orgResponsibility}</p>
          </div>
        </div>

        <div className="border-t border-[#D5DADD] pt-4 space-y-3 text-xs">
          <div>
            <p className="text-[11px] font-semibold text-[#556B82]">End-to-End Workflow</p>
            <p className="font-mono text-[11px] text-[#0064D9] mt-0.5">{mod.endToEndWorkflow}</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p className="text-[11px] font-semibold text-[#556B82] mb-1">Core Functionalities</p>
              <ul className="list-disc list-inside text-[#2B3C4E] space-y-0.5">
                {mod.coreFunctionalities.map((it) => <li key={it}>{it}</li>)}
              </ul>
            </div>
            <div>
              <p className="text-[11px] font-semibold text-[#556B82] mb-1">Business Processes & Rules</p>
              <p className="text-[#1D2D3E]"><span className="font-medium">Proses:</span> {mod.businessProcesses.join(' · ')}</p>
              <p className="text-[#2B3C4E] mt-1"><span className="font-medium">Rules:</span> {mod.businessRules.join(' · ')}</p>
            </div>
          </div>
        </div>

        <div className="border-t border-[#D5DADD] pt-4 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div>
            <p className="text-[11px] font-semibold text-[#556B82]">Data Requirements</p>
            <p className="text-[#2B3C4E] mt-0.5">{mod.dataRequirements}</p>
          </div>
          <div>
            <p className="text-[11px] font-semibold text-[#556B82]">Input</p>
            <p className="text-[#2B3C4E] mt-0.5">{mod.input}</p>
          </div>
          <div>
            <p className="text-[11px] font-semibold text-[#556B82]">Output</p>
            <p className="text-[#2B3C4E] mt-0.5">{mod.output}</p>
          </div>
        </div>

        <div className="border-t border-[#D5DADD] pt-4 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div>
            <p className="text-[11px] font-semibold text-[#556B82]">KPI Utama</p>
            <p className="font-mono text-[11px] text-[#1D2D3E] mt-0.5">{mod.kpi.join(' · ')}</p>
          </div>
          <div>
            <p className="text-[11px] font-semibold text-[#556B82]">Reporting</p>
            <p className="text-[#2B3C4E] mt-0.5">{mod.reporting.join(' · ')}</p>
          </div>
        </div>

        <div className="border-t border-[#D5DADD] pt-4 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div>
            <p className="text-[11px] font-semibold text-[#556B82]">Approval Requirements</p>
            <p className="text-[#1D2D3E] mt-0.5">{mod.approvalRequirements}</p>
            <p className="text-[11px] font-semibold text-[#556B82] mt-3">Internal Control</p>
            <ul className="list-disc list-inside text-[#2B3C4E] mt-0.5 space-y-0.5">
              {mod.internalControl.map((ic) => <li key={ic}>{ic}</li>)}
            </ul>
          </div>
          <div className="space-y-2.5">
            <div>
              <p className="text-[11px] font-semibold text-[#556B82]">Audit Trail</p>
              <p className="text-[#2B3C4E] mt-0.5">{mod.auditTrail}</p>
            </div>
            <div>
              <p className="text-[11px] font-semibold text-[#556B82]">Exception Handling</p>
              <p className="text-[#B44B00] mt-0.5">{mod.exceptionHandling}</p>
            </div>
            <div>
              <p className="text-[11px] font-semibold text-[#556B82]">Risk & Mitigation</p>
              <p className="text-[#2B3C4E] mt-0.5">{mod.riskAndMitigation}</p>
            </div>
          </div>
        </div>

        <div className="border-t border-[#D5DADD] pt-4 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div>
            <p className="text-[11px] font-semibold text-[#556B82]">Integration Points</p>
            <p className="text-[#2B3C4E] mt-0.5">{mod.integrationPoints.join(' · ')}</p>
          </div>
          <div>
            <p className="text-[11px] font-semibold text-[#556B82]">Digital Requirements</p>
            <p className="text-[#2B3C4E] mt-0.5">{mod.digitalRequirements}</p>
          </div>
          <div>
            <p className="text-[11px] font-semibold text-[#556B82]">Dependencies</p>
            <p className="text-[#2B3C4E] mt-0.5">{mod.dependencies}</p>
          </div>
        </div>

        <div className="border-t border-[#D5DADD] pt-4 text-xs">
          <p className="text-[11px] font-semibold text-[#556B82] mb-1">Acceptance Criteria</p>
          <ul className="list-disc list-inside text-[#256F3A] space-y-0.5">
            {mod.acceptanceCriteria.map((ac) => <li key={ac}>{ac}</li>)}
          </ul>
        </div>
      </div>

      {diag && <MermaidDiagram diagram={diag} />}
    </div>
  );
}
