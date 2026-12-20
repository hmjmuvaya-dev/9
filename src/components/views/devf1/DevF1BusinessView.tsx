import { useState } from 'react';
import {
  DEV_F1_MODULES,
  DEV_F1_MVP_SCOPE,
  DEV_F1_PERSONAS,
  DEV_F1_PROCESSES,
} from '../../../data/devf1/foundationDevF1';
import { DEV_F1_DIAGRAMS } from '../../../data/devf1/diagramsDevF1';
import { MermaidDiagram } from '../../MermaidDiagram';

type Tab = 'process' | 'personas' | 'modules' | 'mvp';

export function DevF1BusinessView() {
  const [tab, setTab] = useState<Tab>('process');
  const [modFilter, setModFilter] = useState<string>('Semua');

  const filteredModules =
    modFilter === 'Semua'
      ? DEV_F1_MODULES
      : modFilter === 'MVP (F2)'
        ? DEV_F1_MODULES.filter((m) => m.phase === 'Fase 2 (MVP)')
        : DEV_F1_MODULES.filter((m) => m.group === modFilter);

  return (
    <div className="space-y-6">
      <div className="border-b border-[#D5DADD] pb-5">
        <p className="text-[11px] font-mono text-[#0064D9]">
          CH 01–05 · DISCOVERY, PROSES, PRD, MODUL &amp; MVP
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-[#1D2D3E] mt-1">
          Arsitektur Bisnis, 14 Persona, M01–M26 &amp; Batas MVP
        </h1>
        <p className="text-sm text-[#475E75] mt-1 max-w-[75ch]">
          Mempertahankan penamaan modul M01–M26 dan platform P01–P06 dengan prinsip <em>Build What Is Necessary, Not Everything at Once</em>.
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5 border-b border-[#D5DADD] pb-3">
        {[
          { id: 'process', label: `10 Proses E2E & Diagram` },
          { id: 'personas', label: `14 User Personas & Journey` },
          { id: 'modules', label: `Modul M01–M26 & P01–P06` },
          { id: 'mvp', label: `MVP Scope & POS Offline` },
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

      {tab === 'process' && (
        <div className="space-y-6">
          <MermaidDiagram diagram={DEV_F1_DIAGRAMS['df1-order-to-cash']} />
          <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F5F6F7] border-b border-[#D5DADD] text-[11px] font-semibold text-[#556B82]">
                    <th className="py-2.5 px-4">ID · Proses</th>
                    <th className="py-2.5 px-4">Owner</th>
                    <th className="py-2.5 px-4">Trigger &amp; Input</th>
                    <th className="py-2.5 px-4">Aktivitas &amp; Keputusan</th>
                    <th className="py-2.5 px-4">Output &amp; Kontrol</th>
                    <th className="py-2.5 px-4">Modul / SOP / KPI</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D5DADD]">
                  {DEV_F1_PROCESSES.map((p) => (
                    <tr key={p.id} className="hover:bg-[#F5F6F7]">
                      <td className="py-3 px-4 align-top whitespace-nowrap">
                        <span className="font-mono text-[#0064D9] mr-1.5">{p.id}</span>
                        <p className="font-semibold text-[#1D2D3E]">{p.name}</p>
                      </td>
                      <td className="py-3 px-4 align-top text-[#475E75] whitespace-nowrap">{p.owner}</td>
                      <td className="py-3 px-4 align-top text-[#475E75] max-w-[200px]">
                        <p>{p.trigger}</p>
                        <p className="text-[11px] text-[#556B82] mt-0.5">In: {p.input}</p>
                      </td>
                      <td className="py-3 px-4 align-top text-[#475E75] max-w-xs">
                        <p>{p.activity}</p>
                        <p className="text-[11px] text-[#1D2D3E] mt-0.5">Keputusan: {p.decision}</p>
                      </td>
                      <td className="py-3 px-4 align-top text-[#475E75] max-w-xs">
                        <p>{p.output}</p>
                        <p className="text-[11px] text-[#556B82] mt-0.5">Kontrol: {p.controlPoint}</p>
                      </td>
                      <td className="py-3 px-4 align-top font-mono text-[11px] text-[#475E75] whitespace-nowrap">
                        {p.relatedModule}
                        <br />
                        {p.relatedSop}
                        <br />
                        {p.relatedKpi}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'personas' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {DEV_F1_PERSONAS.map((per) => (
            <div key={per.id} className="bg-white border border-[#D5DADD] rounded-lg p-4 space-y-2 text-xs">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="text-sm font-semibold text-[#1D2D3E]">
                  <span className="font-mono text-[#0064D9] mr-2">{per.id}</span>
                  {per.role}
                </h2>
                <span className="text-[11px] text-[#556B82] whitespace-nowrap">{per.primaryApp}</span>
              </div>
              <p className="text-[#475E75]">{per.focus}</p>
              <ul className="space-y-0.5 text-[#475E75]">
                {per.keyGoals.map((g, idx) => (
                  <li key={idx}>· {g}</li>
                ))}
              </ul>
              <p className="pt-2 border-t border-[#D5DADD] text-[11px] text-[#1D2D3E]">
                <span className="font-semibold">Journey:</span> {per.journey}
              </p>
            </div>
          ))}
        </div>
      )}

      {tab === 'modules' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {['Semua', 'MVP (F2)', 'Business (M01–M26)', 'Platform (P01–P06)'].map((flt) => (
              <button
                key={flt}
                type="button"
                onClick={() => setModFilter(flt)}
                className={`px-2.5 py-1 text-[11px] font-medium rounded-md border cursor-pointer ${
                  modFilter === flt
                    ? 'bg-[#1D2D3E] text-white border-[#1D2D3E]'
                    : 'bg-white text-[#475E75] border-[#D5DADD] hover:text-[#1D2D3E]'
                }`}
              >
                {flt}
              </button>
            ))}
          </div>

          <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F5F6F7] border-b border-[#D5DADD] text-[11px] font-semibold text-[#556B82]">
                    <th className="py-2.5 px-4">ID · Modul</th>
                    <th className="py-2.5 px-4">Tier / Prio / Fase</th>
                    <th className="py-2.5 px-4">Tujuan &amp; Fitur</th>
                    <th className="py-2.5 px-4">Role &amp; Dependensi</th>
                    <th className="py-2.5 px-4">Entitas &amp; Rules</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D5DADD]">
                  {filteredModules.map((m) => (
                    <tr key={m.id} className="hover:bg-[#F5F6F7]">
                      <td className="py-2.5 px-4 align-top whitespace-nowrap">
                        <span className="font-mono font-semibold text-[#0064D9] mr-1.5">{m.id}</span>
                        <span className="font-medium text-[#1D2D3E]">{m.name}</span>
                      </td>
                      <td className="py-2.5 px-4 align-top whitespace-nowrap text-[11px]">
                        <span className="text-[#475E75]">{m.scopeTier}</span>
                        <span className="mx-1 text-[#556B82]">·</span>
                        <span className="font-mono font-semibold text-[#0064D9]">{m.priority}</span>
                        <p className="text-[#556B82] mt-0.5">{m.phase}</p>
                      </td>
                      <td className="py-2.5 px-4 align-top max-w-sm">
                        <p className="text-[#1D2D3E]">{m.businessPurpose}</p>
                        <p className="text-[11px] text-[#475E75] mt-0.5">{m.features}</p>
                      </td>
                      <td className="py-2.5 px-4 align-top text-[11px] text-[#475E75] max-w-[190px]">
                        <p>{m.userRoles}</p>
                        <p className="text-[#556B82] mt-0.5">Dep: {m.dependencies}</p>
                      </td>
                      <td className="py-2.5 px-4 align-top font-mono text-[11px] text-[#556B82] max-w-[190px]">
                        {m.entities}
                        <br />
                        <span className="text-[#1D2D3E]">{m.businessRules}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'mvp' && (
        <div className="space-y-6">
          <MermaidDiagram diagram={DEV_F1_DIAGRAMS['df1-offline-pos']} compact />
          <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#D5DADD]">
              <h2 className="text-sm font-semibold text-[#1D2D3E]">
                Batas Ruang Lingkup MVP Fase 2 vs Fase Berikutnya
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F5F6F7] border-b border-[#D5DADD] text-[11px] font-semibold text-[#556B82]">
                    <th className="py-2.5 px-4">Modul</th>
                    <th className="py-2.5 px-4">Fitur</th>
                    <th className="py-2.5 px-4">Prioritas</th>
                    <th className="py-2.5 px-4">Dependensi</th>
                    <th className="py-2.5 px-4">Fase</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D5DADD]">
                  {DEV_F1_MVP_SCOPE.map((r, idx) => (
                    <tr key={idx} className="hover:bg-[#F5F6F7]">
                      <td className="py-2.5 px-4 font-mono text-[#0064D9] whitespace-nowrap">{r.module}</td>
                      <td className="py-2.5 px-4">
                        <p className="font-medium text-[#1D2D3E]">{r.feature}</p>
                        {r.offlineNote && <p className="text-[11px] text-[#556B82] mt-0.5">{r.offlineNote}</p>}
                      </td>
                      <td className="py-2.5 px-4 font-mono font-semibold whitespace-nowrap">
                        <span className={r.priority === 'P0' ? 'text-[#AA0808]' : 'text-[#475E75]'}>
                          {r.priority}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-[#475E75]">{r.dependencies}</td>
                      <td className="py-2.5 px-4 text-[#475E75] whitespace-nowrap">{r.phase}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
