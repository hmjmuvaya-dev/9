import { useState } from 'react';
import { ArrowUpRight, CheckSquare, Download, Square } from 'lucide-react';
import type {
  DevF1DeliverableStatus,
  DevF1SectionId,
  DevF1State,
} from '../../../types/devf1';
import {
  DEV_F1_BACKLOG,
  DEV_F1_DELIVERABLES,
  DEV_F1_EXIT_CRITERIA,
  DEV_F1_NFRS,
  DEV_F1_QC_ITEMS,
  DEV_F1_RISKS,
  DEV_F1_ROADMAP,
  DEV_F1_TEST_SCENARIOS,
  DEV_F1_TEST_TYPES,
} from '../../../data/devf1/deliveryDevF1';

interface DevF1DeliveryViewProps {
  df1State: DevF1State;
  onUpdateDeliverableStatus: (code: string, status: DevF1DeliverableStatus) => void;
  onToggleQc: (id: string) => void;
  onToggleExit: (id: string) => void;
  onUpdateSignOff: (role: string, name: string, date: string, approved: boolean) => void;
  onNavigate: (tab: DevF1SectionId) => void;
  onExport: () => void;
}

type Tab = 'backlog' | 'qa' | 'roadmap' | 'approval';

const STATUS_OPTS: DevF1DeliverableStatus[] = [
  'Pending Review',
  'Draft',
  'Needs Clarification',
  'Approved',
];

const SIGN_ROLES = ['Owner / Sponsor', 'Product Manager', 'Solution Architect', 'Finance / Legal Reviewer'];

export function DevF1DeliveryView({
  df1State,
  onUpdateDeliverableStatus,
  onToggleQc,
  onToggleExit,
  onUpdateSignOff,
  onNavigate,
  onExport,
}: DevF1DeliveryViewProps) {
  const [tab, setTab] = useState<Tab>('approval');

  const exitDone = DEV_F1_EXIT_CRITERIA.filter((_, i) =>
    Boolean(df1State.exitChecks[`EC-${i + 1}`])
  ).length;
  const qcDone = DEV_F1_QC_ITEMS.filter(
    (q) => df1State.qcChecks[q.id] ?? q.defaultChecked
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#D5DADD] pb-5">
        <div>
          <p className="text-[11px] font-mono text-[#0064D9]">
            CH 14–17 · NFR, BACKLOG, QA, ROADMAP 5 FASE &amp; APPROVAL
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-[#1D2D3E] mt-1">
            Delivery Planning, 30 Output &amp; Gate Fase 1
          </h1>
          <p className="text-sm text-[#475E75] mt-1">
            Status gerbang saat ini:{' '}
            <span className="font-mono font-semibold text-[#B44B00]">
              {exitDone === DEV_F1_EXIT_CRITERIA.length ? 'READY FOR SIGN-OFF' : 'PENDING APPROVAL'}
            </span>{' '}
            ({exitDone}/{DEV_F1_EXIT_CRITERIA.length} kriteria terpenuhi).
          </p>
        </div>

        <button
          type="button"
          onClick={onExport}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#0064D9] hover:bg-[#004FB3] rounded-md cursor-pointer whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          Ekspor .md
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5 border-b border-[#D5DADD] pb-3">
        {[
          { id: 'approval', label: `30 Output, QC (${qcDone}/${DEV_F1_QC_ITEMS.length}) & Gate` },
          { id: 'backlog', label: `NFR (10) & Backlog (${DEV_F1_BACKLOG.length})` },
          { id: 'qa', label: `QA (10 Tipe & ${DEV_F1_TEST_SCENARIOS.length} Skenario)` },
          { id: 'roadmap', label: `Roadmap 5 Fase & Risiko` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as Tab)}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md border cursor-pointer whitespace-nowrap ${
              tab === t.id
                ? 'bg-[#EBF5FF] border-[#0064D9] text-[#0064D9]'
                : 'bg-white border-[#D5DADD] text-[#475E75] hover:text-[#1D2D3E]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'backlog' && (
        <div className="space-y-6">
          <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#D5DADD]">
              <h2 className="text-sm font-semibold text-[#1D2D3E]">10 Kategori Non-Functional Requirements</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F5F6F7] border-b border-[#D5DADD] text-[11px] font-semibold text-[#556B82]">
                    <th className="py-2.5 px-4">ID</th>
                    <th className="py-2.5 px-4">Kategori</th>
                    <th className="py-2.5 px-4">Kebutuhan</th>
                    <th className="py-2.5 px-4">Pengukuran</th>
                    <th className="py-2.5 px-4">Prio</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D5DADD]">
                  {DEV_F1_NFRS.map((n) => (
                    <tr key={n.id} className="hover:bg-[#F5F6F7]">
                      <td className="py-2.5 px-4 font-mono text-[#0064D9] whitespace-nowrap">{n.id}</td>
                      <td className="py-2.5 px-4 font-semibold text-[#1D2D3E] whitespace-nowrap">{n.category}</td>
                      <td className="py-2.5 px-4 text-[#475E75]">{n.requirement}</td>
                      <td className="py-2.5 px-4 text-[#556B82]">{n.measurement}</td>
                      <td className="py-2.5 px-4 font-mono font-semibold text-[#1D2D3E]">{n.priority}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="space-y-3">
            {DEV_F1_BACKLOG.map((b) => (
              <div key={b.id} className="bg-white border border-[#D5DADD] rounded-lg p-5 space-y-2.5 text-xs">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="text-sm font-semibold text-[#1D2D3E]">
                    <span className="font-mono text-[#0064D9] mr-2">{b.id}</span>
                    {b.epic} — {b.feature}
                  </h2>
                  <span className="font-mono text-[11px] text-[#475E75]">
                    {b.priority} · {b.complexity} · {b.phase}
                  </span>
                </div>
                <p className="text-[#1D2D3E]">{b.userStory}</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-[#D5DADD]">
                  <div>
                    <p className="font-semibold text-[#1D2D3E] mb-1">Tasks</p>
                    <ul className="space-y-0.5 text-[#475E75]">
                      {b.tasks.map((task, i) => (
                        <li key={i}>· {task}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="font-semibold text-[#1D2D3E] mb-1">Acceptance Criteria</p>
                    <ul className="space-y-0.5 text-[#475E75]">
                      {b.acceptanceCriteria.map((ac, i) => (
                        <li key={i}>· {ac}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'qa' && (
        <div className="space-y-6">
          <div className="bg-white border border-[#D5DADD] rounded-lg p-5">
            <h2 className="text-sm font-semibold text-[#1D2D3E] mb-3">10 Cakupan Pengujian</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2 text-xs">
              {DEV_F1_TEST_TYPES.map((tt, idx) => (
                <div key={tt} className="p-2.5 bg-[#F5F6F7] border border-[#D5DADD] rounded-md">
                  <span className="font-mono text-[#0064D9] mr-1.5">{idx + 1}.</span>
                  {tt}
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F5F6F7] border-b border-[#D5DADD] text-[11px] font-semibold text-[#556B82]">
                    <th className="py-2.5 px-4">ID · Area</th>
                    <th className="py-2.5 px-4">Tipe</th>
                    <th className="py-2.5 px-4">Skenario Uji</th>
                    <th className="py-2.5 px-4">Hasil Diharapkan</th>
                    <th className="py-2.5 px-4">Severity</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D5DADD]">
                  {DEV_F1_TEST_SCENARIOS.map((tc) => (
                    <tr key={tc.id} className="hover:bg-[#F5F6F7]">
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <span className="font-mono text-[#0064D9] mr-1.5">{tc.id}</span>
                        <span className="font-semibold text-[#1D2D3E]">{tc.area}</span>
                      </td>
                      <td className="py-2.5 px-4 text-[#475E75] whitespace-nowrap">{tc.type}</td>
                      <td className="py-2.5 px-4 text-[#475E75] max-w-xs">{tc.scenario}</td>
                      <td className="py-2.5 px-4 text-[#1D2D3E] max-w-sm">{tc.expectedResult}</td>
                      <td className="py-2.5 px-4 font-semibold whitespace-nowrap">
                        <span className={tc.priority === 'Blocker' ? 'text-[#AA0808]' : 'text-[#B44B00]'}>
                          {tc.priority}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'roadmap' && (
        <div className="space-y-6">
          <div className="space-y-3">
            {DEV_F1_ROADMAP.map((rp) => (
              <div key={rp.phase} className="bg-white border border-[#D5DADD] rounded-lg p-5 space-y-2 text-xs">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="text-sm font-semibold text-[#1D2D3E]">
                    <span className="font-mono text-[#0064D9] mr-2">{rp.phase}</span>
                    {rp.title}
                  </h2>
                  <span className="text-[11px] text-[#556B82]">{rp.deliverables}</span>
                </div>
                <p className="text-[#475E75]">{rp.objective}</p>
                <p className="text-[#1D2D3E]">
                  <span className="font-semibold">Scope:</span> {rp.scope.join(' · ')}
                </p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2 pt-2 border-t border-[#D5DADD] text-[11px] text-[#556B82]">
                  <p><span className="font-semibold text-[#1D2D3E]">Dep:</span> {rp.dependencies}</p>
                  <p><span className="font-semibold text-[#1D2D3E]">Risiko:</span> {rp.risks}</p>
                  <p><span className="font-semibold text-[#1D2D3E]">Exit Criteria:</span> {rp.exitCriteria}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#D5DADD]">
              <h2 className="text-sm font-semibold text-[#1D2D3E]">Risk Register Awal</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F5F6F7] border-b border-[#D5DADD] text-[11px] font-semibold text-[#556B82]">
                    <th className="py-2.5 px-4">ID · Level</th>
                    <th className="py-2.5 px-4">Risiko</th>
                    <th className="py-2.5 px-4">Mitigasi</th>
                    <th className="py-2.5 px-4">Owner</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D5DADD]">
                  {DEV_F1_RISKS.map((r) => (
                    <tr key={r.id} className="hover:bg-[#F5F6F7]">
                      <td className="py-2.5 px-4 font-mono whitespace-nowrap">
                        {r.id} ·{' '}
                        <span className={r.level === 'Kritis' ? 'text-[#AA0808]' : r.level === 'Tinggi' ? 'text-[#B44B00]' : 'text-[#475E75]'}>
                          {r.level}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 font-medium text-[#1D2D3E]">{r.title}</td>
                      <td className="py-2.5 px-4 text-[#475E75]">{r.mitigation}</td>
                      <td className="py-2.5 px-4 text-[#556B82] whitespace-nowrap">{r.owner}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'approval' && (
        <div className="space-y-6">
          {/* 30 Deliverables */}
          <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#D5DADD]">
              <h2 className="text-sm font-semibold text-[#1D2D3E]">30 Output Akhir Fase 1</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F5F6F7] border-b border-[#D5DADD] text-[11px] font-semibold text-[#556B82]">
                    <th className="py-2.5 px-4">No · Kode</th>
                    <th className="py-2.5 px-4">Output</th>
                    <th className="py-2.5 px-4">File di FNB-COFFEE-BOS/</th>
                    <th className="py-2.5 px-4">Status</th>
                    <th className="py-2.5 px-4 w-20">Lihat</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D5DADD]">
                  {DEV_F1_DELIVERABLES.map((d) => {
                    const status = df1State.deliverableStatuses[d.code] ?? d.defaultStatus;
                    return (
                      <tr key={d.code} className="hover:bg-[#F5F6F7]">
                        <td className="py-2 px-4 font-mono text-[#0064D9] whitespace-nowrap">
                          {String(d.num).padStart(2, '0')} · {d.code}
                        </td>
                        <td className="py-2 px-4 font-medium text-[#1D2D3E]">{d.title}</td>
                        <td className="py-2 px-4 font-mono text-[11px] text-[#556B82] whitespace-nowrap">
                          {d.docPath}
                        </td>
                        <td className="py-2 px-4 whitespace-nowrap">
                          <select
                            value={status}
                            onChange={(e) =>
                              onUpdateDeliverableStatus(d.code, e.target.value as DevF1DeliverableStatus)
                            }
                            className="px-2 py-1 text-xs bg-white border border-[#D5DADD] rounded-md focus:outline-none focus:border-[#0064D9] cursor-pointer"
                          >
                            {STATUS_OPTS.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-2 px-4 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onNavigate(d.targetSection)}
                            className="inline-flex items-center gap-1 text-[#0064D9] hover:text-[#004FB3] font-medium cursor-pointer"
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

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Quality Control */}
            <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[#D5DADD]">
                <h2 className="text-sm font-semibold text-[#1D2D3E]">
                  Quality Control Checklist ({qcDone}/{DEV_F1_QC_ITEMS.length})
                </h2>
              </div>
              <div className="divide-y divide-[#D5DADD]">
                {DEV_F1_QC_ITEMS.map((q) => {
                  const checked = df1State.qcChecks[q.id] ?? q.defaultChecked;
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => onToggleQc(q.id)}
                      className="w-full px-5 py-2.5 flex items-start gap-2.5 text-left hover:bg-[#F5F6F7] cursor-pointer text-xs"
                    >
                      {checked ? (
                        <CheckSquare className="w-4 h-4 text-[#256F3A] shrink-0 mt-0.5" />
                      ) : (
                        <Square className="w-4 h-4 text-[#556B82] shrink-0 mt-0.5" />
                      )}
                      <div>
                        <span className="font-mono text-[10px] text-[#556B82]">{q.group}</span>
                        <p className={checked ? 'text-[#256F3A]' : 'text-[#1D2D3E]'}>{q.statement}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 15 Exit Criteria + Sign-Off */}
            <div className="space-y-6">
              <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
                <div className="px-5 py-3.5 border-b border-[#D5DADD]">
                  <h2 className="text-sm font-semibold text-[#1D2D3E]">
                    15 Kriteria Kelulusan Fase 1 ({exitDone}/{DEV_F1_EXIT_CRITERIA.length})
                  </h2>
                </div>
                <div className="divide-y divide-[#D5DADD] max-h-96 overflow-y-auto">
                  {DEV_F1_EXIT_CRITERIA.map((ec, i) => {
                    const id = `EC-${i + 1}`;
                    const checked = Boolean(df1State.exitChecks[id]);
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onToggleExit(id)}
                        className="w-full px-5 py-2.5 flex items-start gap-2.5 text-left hover:bg-[#F5F6F7] cursor-pointer text-xs"
                      >
                        {checked ? (
                          <CheckSquare className="w-4 h-4 text-[#256F3A] shrink-0 mt-0.5" />
                        ) : (
                          <Square className="w-4 h-4 text-[#556B82] shrink-0 mt-0.5" />
                        )}
                        <span className={checked ? 'text-[#256F3A]' : 'text-[#1D2D3E]'}>
                          {i + 1}. {ec}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="bg-white border border-[#D5DADD] rounded-lg p-5 space-y-3">
                <h2 className="text-sm font-semibold text-[#1D2D3E]">Lembar Sign-Off (PENDING APPROVAL)</h2>
                {SIGN_ROLES.map((role) => {
                  const sig = df1State.signOff[role] ?? { name: '', date: '', approved: false };
                  return (
                    <div key={role} className="p-3 bg-[#F5F6F7] border border-[#D5DADD] rounded-md space-y-2 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#1D2D3E]">{role}</span>
                        <button
                          type="button"
                          onClick={() => onUpdateSignOff(role, sig.name, sig.date, !sig.approved)}
                          className={`inline-flex items-center gap-1 font-medium cursor-pointer ${
                            sig.approved ? 'text-[#256F3A]' : 'text-[#556B82]'
                          }`}
                        >
                          {sig.approved ? <CheckSquare className="w-3.5 h-3.5" /> : <Square className="w-3.5 h-3.5" />}
                          {sig.approved ? 'Approved' : 'Pending'}
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={sig.name}
                          onChange={(e) => onUpdateSignOff(role, e.target.value, sig.date, sig.approved)}
                          placeholder="Nama..."
                          className="px-2.5 py-1.5 text-xs bg-white border border-[#D5DADD] rounded-md focus:outline-none focus:border-[#0064D9]"
                        />
                        <input
                          type="date"
                          value={sig.date}
                          onChange={(e) => onUpdateSignOff(role, sig.name, e.target.value, sig.approved)}
                          className="px-2.5 py-1.5 text-xs bg-white border border-[#D5DADD] rounded-md focus:outline-none focus:border-[#0064D9]"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
