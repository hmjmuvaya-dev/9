import { useState } from 'react';
import { MASTER_DATA_ENTITIES, USER_ROLE_MATRIX } from '../../data/governanceData';
import { BLUEPRINT_DIAGRAMS } from '../../data/diagramsData';
import { MermaidDiagram } from '../MermaidDiagram';

export function DataRolesView() {
  const [subTab, setSubTab] = useState<'data' | 'roles'>('data');
  const erdDiagram = BLUEPRINT_DIAGRAMS.find((d) => d.id === 'data-erd')!;

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#E4E7EC] rounded-lg p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-xs text-[#6F3E1D] font-medium">
              BAB 17 & 19 · F1-D19 & F1-D21
            </p>
            <h1 className="text-xl font-bold text-[#17191C] mt-1">
              Initial Data Dictionary (SSOT) & Matriks 15 Peran
            </h1>
            <p className="text-xs text-[#525866] mt-1 max-w-[70ch]">
              Menjaga satu sumber kebenaran (Single Source of Truth) terutama untuk Product Master, Employee Master, dan Stock Ledger serta memisahkan hak akses berdasarkan peran.
            </p>
          </div>
          <div className="inline-flex items-center gap-1 p-1 bg-[#F2F4F7] rounded-md self-start shrink-0">
            <button
              type="button"
              onClick={() => setSubTab('data')}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                subTab === 'data' ? 'bg-white text-[#17191C]' : 'text-[#525866]'
              }`}
            >
              Master Data & ERD (15)
            </button>
            <button
              type="button"
              onClick={() => setSubTab('roles')}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                subTab === 'roles' ? 'bg-white text-[#17191C]' : 'text-[#525866]'
              }`}
            >
              Role & Permission (15)
            </button>
          </div>
        </div>
      </div>

      {subTab === 'data' ? (
        <div className="space-y-6">
          <MermaidDiagram diagram={erdDiagram} compact />

          <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E4E7EC]">
              <h2 className="text-base font-semibold text-[#17191C]">
                Master Data Registry (15 Entitas Inti)
              </h2>
              <p className="text-xs text-[#6E7687] mt-0.5">
                Entitas bertanda "Pilar SSOT" adalah sumber data tunggal yang dilarang keras diduplikasi antar-modul.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#FAFAFB] border-b border-[#E4E7EC]">
                    <th className="px-4 py-2.5 font-semibold text-[#17191C]">ID</th>
                    <th className="px-4 py-2.5 font-semibold text-[#17191C]">Master Data</th>
                    <th className="px-4 py-2.5 font-semibold text-[#17191C]">Data Owner</th>
                    <th className="px-4 py-2.5 font-semibold text-[#17191C]">Field Kunci</th>
                    <th className="px-4 py-2.5 font-semibold text-[#17191C]">Aturan Governance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E7EC]">
                  {MASTER_DATA_ENTITIES.map((md) => (
                    <tr
                      key={md.id}
                      className={md.ssotPriority ? 'bg-[#F7F1EC]/50 hover:bg-[#F7F1EC]' : 'hover:bg-[#FAFAFB]'}
                    >
                      <td className="px-4 py-3 font-mono font-semibold text-[#6F3E1D] whitespace-nowrap align-top">
                        {md.id}
                      </td>
                      <td className="px-4 py-3 align-top">
                        <p className="font-semibold text-[#17191C]">{md.name}</p>
                        {md.ssotPriority && (
                          <p className="text-[11px] font-medium text-[#6F3E1D] mt-0.5">
                            Pilar SSOT Prioritas
                          </p>
                        )}
                        <p className="text-[11px] text-[#6E7687] mt-0.5 font-mono">
                          {md.usedByModules}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-[#525866] whitespace-nowrap align-top">
                        {md.owner}
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] text-[#374151] max-w-xs align-top">
                        {md.keyFields}
                      </td>
                      <td className="px-4 py-3 text-[#525866] max-w-xs align-top">
                        {md.governanceNote}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E4E7EC]">
            <h2 className="text-base font-semibold text-[#17191C]">
              Initial Role & Permission Matrix (15 Peran Pengguna)
            </h2>
            <p className="text-xs text-[#6E7687] mt-0.5">
              Menggunakan prinsip least privilege dan pemisahan tugas kritis (Kasir vs Supervisor vs Finance vs System Admin).
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#FAFAFB] border-b border-[#E4E7EC]">
                  <th className="px-3.5 py-2.5 font-semibold text-[#17191C] sticky left-0 bg-[#FAFAFB]">
                    Role
                  </th>
                  <th className="px-3 py-2.5 font-semibold text-[#17191C] whitespace-nowrap">POS</th>
                  <th className="px-3 py-2.5 font-semibold text-[#17191C] whitespace-nowrap">Order</th>
                  <th className="px-3 py-2.5 font-semibold text-[#17191C] whitespace-nowrap">Inventory</th>
                  <th className="px-3 py-2.5 font-semibold text-[#17191C] whitespace-nowrap">Procurement</th>
                  <th className="px-3 py-2.5 font-semibold text-[#17191C] whitespace-nowrap">Finance</th>
                  <th className="px-3 py-2.5 font-semibold text-[#17191C] whitespace-nowrap">Master Data</th>
                  <th className="px-3.5 py-2.5 font-semibold text-[#17191C]">Wewenang Approval</th>
                  <th className="px-3.5 py-2.5 font-semibold text-[#17191C]">Pembatasan Tegas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E7EC]">
                {USER_ROLE_MATRIX.map((r) => (
                  <tr key={r.role} className="hover:bg-[#FAFAFB] align-top">
                    <td className="px-3.5 py-3 font-semibold text-[#17191C] whitespace-nowrap sticky left-0 bg-white">
                      {r.role}
                      <p className="font-normal text-[11px] text-[#6E7687] max-w-[180px] whitespace-normal mt-0.5">
                        {r.objective}
                      </p>
                    </td>
                    <td className="px-3 py-3 text-[#525866] whitespace-nowrap">{r.pos}</td>
                    <td className="px-3 py-3 text-[#525866] whitespace-nowrap">{r.order}</td>
                    <td className="px-3 py-3 text-[#525866] whitespace-nowrap">{r.inventory}</td>
                    <td className="px-3 py-3 text-[#525866] whitespace-nowrap">{r.procurement}</td>
                    <td className="px-3 py-3 text-[#525866] whitespace-nowrap">{r.finance}</td>
                    <td className="px-3 py-3 text-[#525866] whitespace-nowrap">{r.masterData}</td>
                    <td className="px-3.5 py-3 text-[#17191C]">{r.approvalRights}</td>
                    <td className="px-3.5 py-3 text-[#B91C1C] max-w-xs">{r.restrictions}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
