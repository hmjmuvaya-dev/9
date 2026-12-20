import { useState } from 'react';
import {
  PHASE4_BUSINESS_RULES,
  PHASE4_ORG_ROLES,
  PHASE4_PROCESSES,
  PHASE4_RACI,
  PHASE4_SOPS,
} from '../../../data/phase4/orgProcessRulesSopF4';

type Tab = 'org' | 'process' | 'rules' | 'sop';

export function Phase4OrgProcessView() {
  const [tab, setTab] = useState<Tab>('org');
  const [roleLayer, setRoleLayer] = useState<string>('Semua');
  const [ruleCat, setRuleCat] = useState<string>('Semua');

  const layers = ['Semua', 'Platform SaaS', 'AI & Data', 'Keamanan & Infra', 'Franchise & Bisnis'];
  const ruleCats = ['Semua', 'SaaS', 'BIL', 'FRC', 'AI', 'AUTO', 'DATA', 'SEC', 'MNT'];

  const filteredRoles =
    roleLayer === 'Semua'
      ? PHASE4_ORG_ROLES
      : PHASE4_ORG_ROLES.filter((r) => r.layer === roleLayer);

  const filteredRules =
    ruleCat === 'Semua'
      ? PHASE4_BUSINESS_RULES
      : PHASE4_BUSINESS_RULES.filter((r) => r.category === ruleCat);

  return (
    <div className="space-y-6">
      <div className="border-b border-[#E4E7EC] pb-5">
        <p className="text-[11px] font-mono text-[#6F3E1D]">
          FASE 4 · OPERATING MODEL &amp; GOVERNANCE
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-[#17191C] mt-1">
          Organisasi, Proses, Business Rules &amp; SOP
        </h1>
        <p className="text-sm text-[#525866] mt-1 max-w-[75ch]">
          Struktur 18 role SaaS/Franchise, matriks RACI, 8 proses end-to-end ber-15 atribut, 17 aturan bisnis inti, serta 13 SOP operasional Fase 4.
        </p>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-[#E4E7EC] pb-3">
        {[
          { id: 'org', label: `Organisasi (${PHASE4_ORG_ROLES.length}) & RACI` },
          { id: 'process', label: `Proses E2E (${PHASE4_PROCESSES.length})` },
          { id: 'rules', label: `Business Rules (${PHASE4_BUSINESS_RULES.length})` },
          { id: 'sop', label: `SOP Inti (${PHASE4_SOPS.length})` },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id as Tab)}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
              tab === item.id
                ? 'bg-[#F7F1EC] border-[#6F3E1D] text-[#6F3E1D]'
                : 'bg-white border-[#E4E7EC] text-[#525866] hover:text-[#17191C]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* ORG & RACI */}
      {tab === 'org' && (
        <div className="space-y-6">
          <div className="flex flex-wrap gap-1.5">
            {layers.map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => setRoleLayer(l)}
                className={`px-2.5 py-1 text-[11px] font-medium rounded-md border cursor-pointer ${
                  roleLayer === l
                    ? 'bg-[#17191C] text-white border-[#17191C]'
                    : 'bg-white text-[#525866] border-[#E4E7EC] hover:text-[#17191C]'
                }`}
              >
                {l}
              </button>
            ))}
          </div>

          <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#FAFAFB] border-b border-[#E4E7EC] text-[11px] font-semibold text-[#6E7687]">
                    <th className="py-2.5 px-4">ID · Role</th>
                    <th className="py-2.5 px-4">Layer</th>
                    <th className="py-2.5 px-4">Tanggung Jawab</th>
                    <th className="py-2.5 px-4">Otoritas</th>
                    <th className="py-2.5 px-4">Fokus KPI</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E7EC]">
                  {filteredRoles.map((r) => (
                    <tr key={r.id} className="hover:bg-[#FAFAFB]">
                      <td className="py-3 px-4 align-top whitespace-nowrap">
                        <span className="font-mono text-[#6F3E1D] mr-1.5">{r.id}</span>
                        <span className="font-semibold text-[#17191C]">{r.role}</span>
                        <p className="text-[11px] text-[#6E7687] mt-0.5">Lapor: {r.reportsTo}</p>
                      </td>
                      <td className="py-3 px-4 align-top text-[#525866] whitespace-nowrap">{r.layer}</td>
                      <td className="py-3 px-4 align-top text-[#525866] max-w-xs">{r.responsibility}</td>
                      <td className="py-3 px-4 align-top text-[#525866] max-w-xs">{r.authority}</td>
                      <td className="py-3 px-4 align-top text-[#17191C] max-w-[200px]">{r.kpiFocus}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E4E7EC]">
              <h2 className="text-sm font-semibold text-[#17191C]">Matriks RACI Platform Fase 4</h2>
              <p className="text-[11px] text-[#6E7687] mt-0.5">
                R = Responsible · A = Accountable · C = Consulted · I = Informed
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#FAFAFB] border-b border-[#E4E7EC] text-[11px] font-semibold text-[#6E7687]">
                    <th className="py-2.5 px-4">Aktivitas</th>
                    <th className="py-2.5 px-3 text-center">Domain</th>
                    <th className="py-2.5 px-3 text-center">Owner</th>
                    <th className="py-2.5 px-3 text-center">Product</th>
                    <th className="py-2.5 px-3 text-center">Arch</th>
                    <th className="py-2.5 px-3 text-center">AI/Data</th>
                    <th className="py-2.5 px-3 text-center">Security</th>
                    <th className="py-2.5 px-3 text-center">Franchise</th>
                    <th className="py-2.5 px-3 text-center">Fin/Bill</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E7EC]">
                  {PHASE4_RACI.map((row) => (
                    <tr key={row.activity} className="hover:bg-[#FAFAFB]">
                      <td className="py-2.5 px-4 font-medium text-[#17191C]">{row.activity}</td>
                      <td className="py-2.5 px-3 text-center font-mono text-[11px] text-[#6E7687]">{row.domain}</td>
                      <td className="py-2.5 px-3 text-center font-mono font-semibold text-[#6F3E1D]">{row.platformOwner}</td>
                      <td className="py-2.5 px-3 text-center font-mono text-[#17191C]">{row.productLead}</td>
                      <td className="py-2.5 px-3 text-center font-mono text-[#17191C]">{row.techArch}</td>
                      <td className="py-2.5 px-3 text-center font-mono text-[#17191C]">{row.aiDataLead}</td>
                      <td className="py-2.5 px-3 text-center font-mono text-[#17191C]">{row.secLead}</td>
                      <td className="py-2.5 px-3 text-center font-mono text-[#17191C]">{row.franchiseLead}</td>
                      <td className="py-2.5 px-3 text-center font-mono text-[#17191C]">{row.financeBilling}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* PROCESSES */}
      {tab === 'process' && (
        <div className="space-y-4">
          {PHASE4_PROCESSES.map((proc) => (
            <div key={proc.id} className="bg-white border border-[#E4E7EC] rounded-lg p-5 space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-sm font-semibold text-[#17191C]">
                  <span className="font-mono text-[#6F3E1D] mr-2">{proc.code}</span>
                  {proc.name}
                </h2>
                <span className="text-[11px] text-[#6E7687]">
                  {proc.domain} · Owner: {proc.owner}
                  {proc.marker && <span className="font-mono text-[#1D4ED8] ml-1.5">[{proc.marker}]</span>}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs pt-2 border-t border-[#E4E7EC]">
                <p className="text-[#525866]"><span className="font-semibold text-[#17191C]">Trigger:</span> {proc.trigger}</p>
                <p className="text-[#525866]"><span className="font-semibold text-[#17191C]">Aktor:</span> {proc.actors}</p>
                <p className="text-[#525866]"><span className="font-semibold text-[#17191C]">SLA Target:</span> {proc.slaTarget}</p>
              </div>

              <ol className="space-y-1 text-xs text-[#525866] bg-[#FAFAFB] border border-[#E4E7EC] rounded-md p-3">
                {proc.steps.map((st, idx) => (
                  <li key={idx}>
                    <span className="font-mono text-[#6F3E1D] mr-2">{idx + 1}.</span>
                    {st}
                  </li>
                ))}
              </ol>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 text-[11px] text-[#6E7687]">
                <p><span className="font-semibold text-[#17191C]">Input:</span> {proc.inputs}</p>
                <p><span className="font-semibold text-[#17191C]">Output:</span> {proc.outputs}</p>
                <p><span className="font-semibold text-[#17191C]">Sistem:</span> {proc.systemTouchpoints}</p>
                <p><span className="font-semibold text-[#17191C]">Rules:</span> <span className="font-mono">{proc.businessRules}</span></p>
                <p><span className="font-semibold text-[#17191C]">Kontrol:</span> {proc.controls}</p>
                <p><span className="font-semibold text-[#17191C]">Audit:</span> {proc.auditTrail}</p>
                <p className="md:col-span-2 lg:col-span-3"><span className="font-semibold text-[#17191C]">Penanganan Pengecualian:</span> {proc.exceptions}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* BUSINESS RULES */}
      {tab === 'rules' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {ruleCats.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setRuleCat(cat)}
                className={`px-2.5 py-1 text-[11px] font-medium rounded-md border cursor-pointer ${
                  ruleCat === cat
                    ? 'bg-[#17191C] text-white border-[#17191C]'
                    : 'bg-white text-[#525866] border-[#E4E7EC] hover:text-[#17191C]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#FAFAFB] border-b border-[#E4E7EC] text-[11px] font-semibold text-[#6E7687]">
                    <th className="py-2.5 px-4">ID · Judul</th>
                    <th className="py-2.5 px-4">Aturan</th>
                    <th className="py-2.5 px-4">Penegakan Sistem</th>
                    <th className="py-2.5 px-4">Pengecualian &amp; Owner</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E7EC]">
                  {filteredRules.map((b) => (
                    <tr key={b.id} className="hover:bg-[#FAFAFB]">
                      <td className="py-3 px-4 align-top whitespace-nowrap">
                        <span className="font-mono text-[#6F3E1D]">{b.id}</span>
                        <p className="font-semibold text-[#17191C] mt-0.5">{b.title}</p>
                        {b.marker && <span className="font-mono text-[10px] text-[#1D4ED8]">[{b.marker}]</span>}
                      </td>
                      <td className="py-3 px-4 align-top text-[#525866] max-w-sm">{b.statement}</td>
                      <td className="py-3 px-4 align-top text-[#17191C] max-w-xs">{b.enforcement}</td>
                      <td className="py-3 px-4 align-top text-[#6E7687] max-w-xs">
                        <p>{b.exceptionPolicy}</p>
                        <p className="text-[11px] text-[#17191C] mt-1">Owner: {b.owner}</p>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SOPs */}
      {tab === 'sop' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {PHASE4_SOPS.map((sop) => (
            <div key={sop.id} className="bg-white border border-[#E4E7EC] rounded-lg p-5 space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-sm font-semibold text-[#17191C]">
                  <span className="font-mono text-[#6F3E1D] mr-2">{sop.id}</span>
                  {sop.title}
                </h2>
                <span className="text-[11px] text-[#6E7687]">{sop.category} · {sop.frequency}</span>
              </div>
              <p className="text-xs text-[#525866]">{sop.purpose}</p>
              <ol className="space-y-1 text-xs text-[#525866] bg-[#FAFAFB] border border-[#E4E7EC] rounded-md p-3">
                {sop.steps.map((s, idx) => (
                  <li key={idx}>
                    <span className="font-mono text-[#6F3E1D] mr-1.5">{idx + 1}.</span>
                    {s}
                  </li>
                ))}
              </ol>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-[#6E7687] pt-1">
                <p><span className="font-semibold text-[#17191C]">Owner:</span> {sop.owner}</p>
                <p><span className="font-semibold text-[#17191C]">SLA:</span> {sop.sla}</p>
                <p><span className="font-semibold text-[#17191C]">Kontrol:</span> {sop.controls}</p>
                <p><span className="font-semibold text-[#17191C]">Eskalasi:</span> {sop.escalation}</p>
                <p><span className="font-semibold text-[#17191C]">Rekaman:</span> {sop.records}</p>
                <p><span className="font-semibold text-[#17191C]">Review:</span> {sop.reviewCycle}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
