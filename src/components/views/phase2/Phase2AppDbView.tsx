import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import {
  PHASE2_DB_ENTITIES,
  PHASE2_SCREENS,
  PHASE2_SITEMAP,
  PHASE2_USER_JOURNEYS,
} from '../../../data/phase2/appDbF2';
import { PHASE2_DIAGRAMS } from '../../../data/phase2/diagramsF2';
import { MermaidDiagram } from '../../MermaidDiagram';
import type { Phase2DbEntity } from '../../../types/phase2';

type SubTab = 'screens' | 'journeys' | 'database';

const DB_GROUPS: Array<'ALL' | Phase2DbEntity['group']> = [
  'ALL',
  'Procurement',
  'Warehouse & Inventory',
  'Production',
  'Waste',
  'Operational Checklist',
  'HR & Workforce',
  'Workflow',
  'System Governance',
];

export function Phase2AppDbView() {
  const [tab, setTab] = useState<SubTab>('screens');
  const [dbGroup, setDbGroup] = useState<'ALL' | Phase2DbEntity['group']>('ALL');
  const [dbSearch, setDbSearch] = useState('');

  const erdDiagram = PHASE2_DIAGRAMS.find((d) => d.id === 'f2-erd-core')!;

  const totalModules = PHASE2_SITEMAP.reduce((acc, g) => acc + g.modules.length, 0);

  const filteredTables = useMemo(() => {
    const q = dbSearch.trim().toLowerCase();
    return PHASE2_DB_ENTITIES.filter((e) => {
      const matchGroup = dbGroup === 'ALL' || e.group === dbGroup;
      const matchSearch =
        !q ||
        e.name.toLowerCase().includes(q) ||
        e.purpose.toLowerCase().includes(q) ||
        e.attributes.toLowerCase().includes(q) ||
        e.owner.toLowerCase().includes(q);
      return matchGroup && matchSearch;
    });
  }, [dbGroup, dbSearch]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#0064D9]">
            F2-D19 – F2-D23 · Aplikasi Digital & Arsitektur Data
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-[#1D2D3E] mt-1">
            Aplikasi (22 Modul), User Journey & Database (49 Tabel)
          </h1>
          <p className="text-sm text-[#475E75] mt-1 max-w-[70ch]">
            Peta modul lintas 6 platform, blueprint layar rinci, alur pengguna 9 peran, serta skema konseptual database bermuara pada satu stock_ledger append-only.
          </p>
        </div>

        <div className="inline-flex flex-wrap border border-[#D5DADD] rounded-md bg-white p-0.5 self-start shrink-0">
          <button
            type="button"
            onClick={() => setTab('screens')}
            className={`px-3 py-1.5 text-xs font-medium rounded-sm transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'screens' ? 'bg-[#0064D9] text-white' : 'text-[#475E75] hover:text-[#1D2D3E]'
            }`}
          >
            Sitemap & Layar
          </button>
          <button
            type="button"
            onClick={() => setTab('journeys')}
            className={`px-3 py-1.5 text-xs font-medium rounded-sm transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'journeys' ? 'bg-[#0064D9] text-white' : 'text-[#475E75] hover:text-[#1D2D3E]'
            }`}
          >
            User Journey (9)
          </button>
          <button
            type="button"
            onClick={() => setTab('database')}
            className={`px-3 py-1.5 text-xs font-medium rounded-sm transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'database' ? 'bg-[#0064D9] text-white' : 'text-[#475E75] hover:text-[#1D2D3E]'
            }`}
          >
            Database (49) & ERD
          </button>
        </div>
      </div>

      {tab === 'screens' && (
        <div className="space-y-6">
          <div className="bg-white border border-[#D5DADD] rounded-lg p-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-4 border-b border-[#D5DADD]">
              <h2 className="text-base font-semibold text-[#1D2D3E]">
                Master Application Sitemap ({totalModules} Modul)
              </h2>
              <p className="text-xs text-[#556B82]">
                Web Back Office · Mobile App · Warehouse App · POS Integration · Owner Dashboard · ESS
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 mt-4">
              {PHASE2_SITEMAP.map((group) => (
                <div key={group.group} className="space-y-1.5">
                  <p className="text-xs font-semibold text-[#0064D9]">
                    {group.group} · {group.modules.length} modul
                  </p>
                  <ul className="space-y-1 text-xs text-[#2B3C4E]">
                    {group.modules.map((mod) => (
                      <li key={mod} className="py-1 border-b border-[#EAECEE]">
                        {mod}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <h2 className="text-base font-semibold text-[#1D2D3E]">
              Application Screen Blueprint ({PHASE2_SCREENS.length} Layar Utama)
            </h2>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {PHASE2_SCREENS.map((sc) => (
                <div
                  key={sc.id}
                  className="bg-white border border-[#D5DADD] rounded-lg p-5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3 border-b border-[#D5DADD] pb-3">
                    <div>
                      <p className="text-[11px] font-mono text-[#0064D9]">
                        {sc.id} · {sc.module} · {sc.platform}
                      </p>
                      <h3 className="text-sm font-semibold text-[#1D2D3E] mt-0.5">
                        {sc.name}
                      </h3>
                      <p className="text-xs text-[#475E75] mt-0.5">{sc.purpose}</p>
                    </div>
                  </div>
                  <dl className="space-y-2 text-xs">
                    <div>
                      <dt className="font-semibold text-[#556B82] text-[11px]">Peran & Izin</dt>
                      <dd className="text-[#1D2D3E]">{sc.role} — {sc.permission}</dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-[#556B82] text-[11px]">Komponen Utama</dt>
                      <dd className="text-[#2B3C4E]">{sc.components}</dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-[#556B82] text-[11px]">Form Fields</dt>
                      <dd className="text-[#2B3C4E]">{sc.formFields}</dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-[#556B82] text-[11px]">Kolom Tabel</dt>
                      <dd className="font-mono text-[11px] text-[#2B3C4E]">{sc.tableColumns}</dd>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                      <div>
                        <dt className="font-semibold text-[#556B82] text-[11px]">Filter</dt>
                        <dd className="text-[#2B3C4E]">{sc.filters}</dd>
                      </div>
                      <div>
                        <dt className="font-semibold text-[#556B82] text-[11px]">Aksi</dt>
                        <dd className="text-[#2B3C4E]">{sc.actions}</dd>
                      </div>
                    </div>
                    <div className="pt-2 border-t border-[#EAECEE] space-y-1.5">
                      <div>
                        <dt className="font-semibold text-[#556B82] text-[11px]">Workflow</dt>
                        <dd className="font-mono text-[11px] text-[#1D2D3E]">{sc.workflow}</dd>
                      </div>
                      <div>
                        <dt className="font-semibold text-[#556B82] text-[11px]">Validasi</dt>
                        <dd className="text-[#2B3C4E]">{sc.validation}</dd>
                      </div>
                      <div>
                        <dt className="font-semibold text-[#556B82] text-[11px]">Penanganan Error</dt>
                        <dd className="text-[#B44B00]">{sc.errorHandling}</dd>
                      </div>
                    </div>
                  </dl>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'journeys' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {PHASE2_USER_JOURNEYS.map((j) => (
            <div
              key={j.role}
              className="bg-white border border-[#D5DADD] rounded-lg p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <p className="text-[11px] font-mono text-[#0064D9]">{j.primaryPlatform}</p>
                <h3 className="text-base font-semibold text-[#1D2D3E] mt-1">{j.role}</h3>
                <p className="text-xs text-[#475E75] mt-1">{j.goal}</p>
                <ol className="mt-4 space-y-2 text-xs text-[#1D2D3E]">
                  {j.steps.map((step, idx) => (
                    <li key={step} className="flex gap-2.5 items-start">
                      <span className="font-mono text-[11px] text-[#0064D9] shrink-0 mt-0.5 tabular-nums">
                        {String(idx + 1).padStart(2, '0')}.
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'database' && (
        <div className="space-y-5">
          <MermaidDiagram diagram={erdDiagram} />

          <div className="bg-white border border-[#D5DADD] rounded-lg p-4 space-y-3">
            <div className="flex flex-col md:flex-row md:items-center gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-[#556B82] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={dbSearch}
                  onChange={(e) => setDbSearch(e.target.value)}
                  placeholder="Cari nama tabel, tujuan, kolom, atau owner..."
                  className="w-full pl-9 pr-3 py-2 text-xs border border-[#A9B4BE] rounded-md bg-white text-[#1D2D3E] placeholder:text-[#75879A] focus:outline-none focus:border-[#0064D9]"
                />
              </div>
              <p className="text-xs text-[#556B82] tabular-nums">
                Menampilkan {filteredTables.length} dari {PHASE2_DB_ENTITIES.length} tabel konseptual
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {DB_GROUPS.map((g) => {
                const count =
                  g === 'ALL'
                    ? PHASE2_DB_ENTITIES.length
                    : PHASE2_DB_ENTITIES.filter((e) => e.group === g).length;
                return (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setDbGroup(g)}
                    className={`px-2.5 py-1 text-[11px] rounded-sm border transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                      dbGroup === g
                        ? 'border-[#0064D9] bg-[#EBF5FF] text-[#0064D9] font-semibold'
                        : 'border-[#D5DADD] bg-white text-[#475E75] hover:bg-[#EAECEE]'
                    }`}
                  >
                    {g === 'ALL' ? `Semua (${count})` : `${g} (${count})`}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F5F6F7] border-b border-[#D5DADD]">
                    <th className="px-4 py-3 font-semibold text-[#1D2D3E] whitespace-nowrap">Tabel / Grup</th>
                    <th className="px-4 py-3 font-semibold text-[#1D2D3E]">Tujuan & Relasi</th>
                    <th className="px-4 py-3 font-semibold text-[#1D2D3E] whitespace-nowrap">PK / FK</th>
                    <th className="px-4 py-3 font-semibold text-[#1D2D3E]">Atribut Utama</th>
                    <th className="px-4 py-3 font-semibold text-[#1D2D3E]">Validasi & Audit</th>
                    <th className="px-4 py-3 font-semibold text-[#1D2D3E] whitespace-nowrap">Owner</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D5DADD]">
                  {filteredTables.map((e) => (
                    <tr key={e.name} className="hover:bg-[#F5F6F7] align-top">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <p className="font-mono font-semibold text-[#0064D9]">{e.name}</p>
                        <p className="text-[11px] text-[#556B82] mt-0.5">{e.group}</p>
                      </td>
                      <td className="px-4 py-3 max-w-[230px]">
                        <p className="text-[#1D2D3E]">{e.purpose}</p>
                        <p className="text-[11px] text-[#556B82] mt-1 font-mono">{e.relationships}</p>
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] whitespace-nowrap">
                        <p className="text-[#1D2D3E]">PK: {e.pk}</p>
                        <p className="text-[#556B82] mt-0.5 whitespace-normal max-w-[160px]">FK: {e.fk}</p>
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] text-[#2B3C4E] max-w-[260px] break-words">
                        {e.attributes}
                      </td>
                      <td className="px-4 py-3 max-w-[200px]">
                        <p className="text-[#1D2D3E]">{e.validation}</p>
                        <p className="text-[11px] text-[#556B82] mt-0.5">Audit: {e.audit}</p>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-[#2B3C4E]">
                        {e.owner}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {filteredTables.length === 0 && (
              <div className="p-8 text-center text-xs text-[#556B82]">
                Tidak ada tabel database yang sesuai filter pencarian.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
