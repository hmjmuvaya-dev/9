import { useState } from 'react';
import {
  DEV_F1_ROLE_MATRIX,
  DEV_F1_RULES,
  DEV_F1_SCREENS,
  DEV_F1_WORKFLOWS,
} from '../../../data/devf1/techControlUxDevF1';
import { DEV_F1_DIAGRAMS } from '../../../data/devf1/diagramsDevF1';
import { MermaidDiagram } from '../../MermaidDiagram';

type Tab = 'rbac' | 'workflow' | 'ux';

export function DevF1ControlUxView() {
  const [tab, setTab] = useState<Tab>('rbac');

  return (
    <div className="space-y-6">
      <div className="border-b border-[#E4E7EC] pb-5">
        <p className="text-[11px] font-mono text-[#6F3E1D]">
          CH 08, 09 &amp; 12 · RBAC, WORKFLOW, BUSINESS RULES &amp; UI/UX
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-[#17191C] mt-1">
          Matriks Izin, Alur Persetujuan &amp; 15 Screen Blueprint
        </h1>
        <p className="text-sm text-[#525866] mt-1 max-w-[75ch]">
          Seluruh batas nominal approval ditandai <span className="font-mono text-[#B45309]">[ASUMSI]</span> dan wajib dikonfigurasi serta disetujui manajemen sebelum implementasi.
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5 border-b border-[#E4E7EC] pb-3">
        {[
          { id: 'rbac', label: `Role & Permission (${DEV_F1_ROLE_MATRIX.length})` },
          { id: 'workflow', label: `Workflow (${DEV_F1_WORKFLOWS.length}) & Rules (${DEV_F1_RULES.length})` },
          { id: 'ux', label: `Design System & Wireframe (${DEV_F1_SCREENS.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as Tab)}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md border cursor-pointer whitespace-nowrap ${
              tab === t.id
                ? 'bg-[#F7F1EC] border-[#6F3E1D] text-[#6F3E1D]'
                : 'bg-white border-[#E4E7EC] text-[#525866] hover:text-[#17191C]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'rbac' && (
        <div className="space-y-4">
          <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E4E7EC]">
              <h2 className="text-sm font-semibold text-[#17191C]">
                Role–Permission Matrix (Contoh Awal — Wajib Validasi)
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#FAFAFB] border-b border-[#E4E7EC] text-[11px] font-semibold text-[#6E7687]">
                    <th className="py-2.5 px-4">Role</th>
                    <th className="py-2.5 px-3">Dashboard</th>
                    <th className="py-2.5 px-3">POS</th>
                    <th className="py-2.5 px-3">Inventory</th>
                    <th className="py-2.5 px-3">Finance</th>
                    <th className="py-2.5 px-3">Settings</th>
                    <th className="py-2.5 px-4">Data Scope</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E7EC]">
                  {DEV_F1_ROLE_MATRIX.map((r) => (
                    <tr key={r.role} className="hover:bg-[#FAFAFB]">
                      <td className="py-2.5 px-4 font-semibold text-[#17191C] whitespace-nowrap">{r.role}</td>
                      <td className="py-2.5 px-3 text-[#525866]">{r.dashboard}</td>
                      <td className="py-2.5 px-3 text-[#525866]">{r.pos}</td>
                      <td className="py-2.5 px-3 text-[#525866]">{r.inventory}</td>
                      <td className="py-2.5 px-3 text-[#525866]">{r.finance}</td>
                      <td className="py-2.5 px-3 text-[#525866]">{r.settings}</td>
                      <td className="py-2.5 px-4 text-[#6E7687] whitespace-nowrap">{r.scope}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white border border-[#E4E7EC] rounded-lg p-5 text-xs text-[#525866] space-y-1.5">
            <p className="font-semibold text-[#17191C]">Prinsip Segregation of Duties (SoD)</p>
            <p>· Pembuat transaksi POS (Cashier) tidak boleh menyetujui refund miliknya sendiri.</p>
            <p>· Pencatat stock count/adjustment (Warehouse) tidak boleh menyetujui adjustment di atas toleransi.</p>
            <p>· System Administrator mengelola akses/konfigurasi tetapi tidak otomatis memiliki hak mengubah transaksi finansial.</p>
          </div>
        </div>
      )}

      {tab === 'workflow' && (
        <div className="space-y-6">
          <MermaidDiagram diagram={DEV_F1_DIAGRAMS['df1-workflow-approval']} />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {DEV_F1_WORKFLOWS.map((w) => (
              <div key={w.id} className="bg-white border border-[#E4E7EC] rounded-lg p-4 space-y-2 text-xs">
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="text-sm font-semibold text-[#17191C]">
                    <span className="font-mono text-[#6F3E1D] mr-2">{w.id}</span>
                    {w.name}
                  </h2>
                  <span className="font-mono text-[11px] text-[#6E7687]">{w.ruleRef}</span>
                </div>
                <p className="text-[#525866]"><span className="font-semibold text-[#17191C]">Alur:</span> {w.initiator} → {w.approver} ({w.levels})</p>
                <p className="text-[#525866]"><span className="font-semibold text-[#17191C]">Kondisi:</span> {w.condition}</p>
                <p className="text-[#6E7687]"><span className="font-semibold text-[#17191C]">Penolakan:</span> {w.rejection}</p>
                <p className="text-[#6E7687]"><span className="font-semibold text-[#17191C]">Eskalasi / SLA:</span> {w.escalation} · {w.sla}</p>
              </div>
            ))}
          </div>

          <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E4E7EC]">
              <h2 className="text-sm font-semibold text-[#17191C]">
                Business Rules Registry ({DEV_F1_RULES.length} Aturan)
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#FAFAFB] border-b border-[#E4E7EC] text-[11px] font-semibold text-[#6E7687]">
                    <th className="py-2.5 px-4">ID · Domain</th>
                    <th className="py-2.5 px-4">Aturan Bisnis</th>
                    <th className="py-2.5 px-4">Kontrol Sistem</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E7EC]">
                  {DEV_F1_RULES.map((b) => (
                    <tr key={b.id} className="hover:bg-[#FAFAFB]">
                      <td className="py-2.5 px-4 whitespace-nowrap font-mono">
                        <span className="text-[#6F3E1D]">{b.id}</span>
                        <p className="text-[11px] text-[#6E7687] font-sans">{b.domain}</p>
                      </td>
                      <td className="py-2.5 px-4">
                        <p className="font-semibold text-[#17191C]">
                          {b.title}
                          {b.tag && <span className="font-mono text-[10px] text-[#B45309] ml-1.5">[{b.tag}]</span>}
                        </p>
                        <p className="text-[#525866] mt-0.5">{b.statement}</p>
                      </td>
                      <td className="py-2.5 px-4 text-[#525866] max-w-xs">{b.control}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'ux' && (
        <div className="space-y-6">
          <div className="bg-white border border-[#E4E7EC] rounded-lg p-5 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div>
              <p className="font-semibold text-[#17191C] mb-1">Palet Warna &amp; Tipografi</p>
              <p className="text-[#525866]">Canvas #F7F8FA · Surface #FFFFFF · Border #E4E7EC · Ink #17191C · Accent Roasted Coffee #6F3E1D · Plus Jakarta Sans &amp; IBM Plex Mono (tabular-nums).</p>
            </div>
            <div>
              <p className="font-semibold text-[#17191C] mb-1">7 Dashboard Peran</p>
              <p className="text-[#525866]">Owner · Director · Area Manager · Outlet Manager · Finance · Inventory · HR.</p>
            </div>
            <div>
              <p className="font-semibold text-[#17191C] mb-1">Karakter Desain</p>
              <p className="text-[#525866]">Modern, minimalis, desktop back-office, tablet-first POS, mobile-responsive, mudah dipelajari kasir.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {DEV_F1_SCREENS.map((scr) => (
              <div key={scr.id} className="bg-white border border-[#E4E7EC] rounded-lg p-4 space-y-2 text-xs">
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="text-sm font-semibold text-[#17191C]">
                    <span className="font-mono text-[#6F3E1D] mr-2">{scr.id}</span>
                    {scr.title}
                  </h2>
                  <span className="text-[11px] text-[#6E7687] whitespace-nowrap">{scr.app}</span>
                </div>
                <p className="text-[#525866]">{scr.purpose}</p>
                <div className="p-2.5 bg-[#17191C] text-[#F2F4F7] font-mono text-[10px] rounded-md overflow-x-auto">
                  {scr.wireframe}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px] text-[#6E7687]">
                  <p><span className="font-semibold text-[#17191C]">Role:</span> {scr.roles}</p>
                  <p><span className="font-semibold text-[#17191C]">Aksi:</span> {scr.actions}</p>
                  <p><span className="font-semibold text-[#17191C]">Empty:</span> {scr.emptyState}</p>
                  <p><span className="font-semibold text-[#17191C]">Error:</span> {scr.errorState}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
