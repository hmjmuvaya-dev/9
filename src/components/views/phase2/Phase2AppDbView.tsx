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
          <p className="text-xs font-medium text-[#6F3E1D]">
            F2-D19 – F2-D23 · Aplikasi Digital & Arsitektur Data
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-[#17191C] mt-1">
            Aplikasi (22 Modul), User Journey & Database (49 Tabel)
          </h1>
          <p className="text-sm text-[#525866] mt-1 max-w-[70ch]">
            Peta modul lintas 6 platform, blueprint layar rinci, alur pengguna 9 peran, serta skema konseptual database bermuara pada satu stock_ledger append-only.
          </p>
        </div>

        <div className="inline-flex flex-wrap border border-[#E4E7EC] rounded-md bg-white p-0.5 self-start shrink-0">
          <button
            type="button"
            onClick={() => setTab('screens')}
            className={`px-3 py-1.5 text-xs font-medium rounded-sm transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'screens' ? 'bg-[#6F3E1D] text-white' : 'text-[#525866] hover:text-[#17191C]'
            }`}
          >
            Sitemap & Layar
          </button>
          <button
            type="button"
            onClick={() => setTab('journeys')}
            className={`px-3 py-1.5 text-xs font-medium rounded-sm transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'journeys' ? 'bg-[#6F3E1D] text-white' : 'text-[#525866] hover:text-[#17191C]'
            }`}
          >
            User Journey (9)
          </button>
          <button
            type="button"
            onClick={() => setTab('database')}
            className={`px-3 py-1.5 text-xs font-medium rounded-sm transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'database' ? 'bg-[#6F3E1D] text-white' : 'text-[#525866] hover:text-[#17191C]'
            }`}
          >
            Database (49) & ERD
          </button>
        </div>
      </div>

      {tab === 'screens' && (
        <div className="space-y-6">
          <div className="bg-white border border-[#E4E7EC] rounded-lg p-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-4 border-b border-[#E4E7EC]">
              <h2 className="text-base font-semibold text-[#17191C]">
                Master Application Sitemap ({totalModules} Modul)
              </h2>
              <p className="text-xs text-[#6E7687]">
                Web Back Office · Mobile App · Warehouse App · POS Integration · Owner Dashboard · ESS
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 mt-4">
              {PHASE2_SITEMAP.map((group) => (
                <div key={group.group} className="space-y-1.5">
                  <p className="text-xs font-semibold text-[#6F3E1D]">
                    {group.group} · {group.modules.length} modul
                  </p>
                  <ul className="space-y-1 text-xs text-[#374151]">
                    {group.modules.map((mod) => (
                      <li key={mod} className="py-1 border-b border-[#F2F4F7]">
                        {mod}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <h2 className="text-base font-semibold text-[#17191C]">
              Application Screen Blueprint ({PHASE2_SCREENS.length} Layar Utama)
            </h2>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {PHASE2_SCREENS.map((sc) => (
                <div
                  key={sc.id}
                  className="bg-white border border-[#E4E7EC] rounded-lg p-5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3 border-b border-[#E4E7EC] pb-3">
                    <div>
                      <p className="text-[11px] font-mono text-[#6F3E1D]">
                        {sc.id} · {sc.module} · {sc.platform}
                      </p>
                      <h3 className="text-sm font-semibold text-[#17191C] mt-0.5">
                        {sc.name}
                      </h3>
                      <p className="text-xs text-[#525866] mt-0.5">{sc.purpose}</p>
                    </div>
                  </div>
                  <dl className="space-y-2 text-xs">
                    <div>
                      <dt className="font-semibold text-[#6E7687] text-[11px]">Peran & Izin</dt>
                      <dd className="text-[#17191C]">{sc.role} — {sc.permission}</dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-[#6E7687] text-[11px]">Komponen Utama</dt>
                      <dd className="text-[#374151]">{sc.components}</dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-[#6E7687] text-[11px]">Form Fields</dt>
                      <dd className="text-[#374151]">{sc.formFields}</dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-[#6E7687] text-[11px]">Kolom Tabel</dt>
                      <dd className="font-mono text-[11px] text-[#374151]">{sc.tableColumns}</dd>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                      <div>
                        <dt className="font-semibold text-[#6E7687] text-[11px]">Filter</dt>
                        <dd className="text-[#374151]">{sc.filters}</dd>
                      </div>
                      <div>
                        <dt className="font-semibold text-[#6E7687] text-[11px]">Aksi</dt>
                        <dd className="text-[#374151]">{sc.actions}</dd>
                      </div>
                    </div>
                    <div className="pt-2 border-t border-[#F2F4F7] space-y-1.5">
                      <div>
                        <dt className="font-semibold text-[#6E7687] text-[11px]">Workflow</dt>
                        <dd className="font-mono text-[11px] text-[#17191C]">{sc.workflow}</dd>
                      </div>
                      <div>
                        <dt className="font-semibold text-[#6E7687] text-[11px]">Validasi</dt>
                        <dd className="text-[#374151]">{sc.validation}</dd>
                      </div>
                      <div>
                        <dt className="font-semibold text-[#6E7687] text-[11px]">Penanganan Error</dt>
                        <dd className="text-[#B45309]">{sc.errorHandling}</dd>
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
              className="bg-white border border-[#E4E7EC] rounded-lg p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <p className="text-[11px] font-mono text-[#6F3E1D]">{j.primaryPlatform}</p>
                <h3 className="text-base font-semibold text-[#17191C] mt-1">{j.role}</h3>
                <p className="text-xs text-[#525866] mt-1">{j.goal}</p>
                <ol className="mt-4 space-y-2 text-xs text-[#17191C]">
                  {j.steps.map((step, idx) => (
                    <li key={step} className="flex gap-2.5 items-start">
                      <span className="font-mono text-[11px] text-[#6F3E1D] shrink-0 mt-0.5 tabular-nums">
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

          <div className="bg-white border border-[#E4E7EC] rounded-lg p-4 space-y-3">
            <div className="flex flex-col md:flex-row md:items-center gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-[#6E7687] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={dbSearch}
                  onChange={(e) => setDbSearch(e.target.value)}
                  placeholder="Cari nama tabel, tujuan, kolom, atau owner..."
                  className="w-full pl-9 pr-3 py-2 text-xs border border-[#CBD2D9] rounded-md bg-white text-[#17191C] placeholder:text-[#98A2B3] focus:outline-none focus:border-[#6F3E1D]"
                />
              </div>
              <p className="text-xs text-[#6E7687] tabular-nums">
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
                        ? 'border-[#6F3E1D] bg-[#F7F1EC] text-[#6F3E1D] font-semibold'
                        : 'border-[#E4E7EC] bg-white text-[#525866] hover:bg-[#F2F4F7]'
                    }`}
                  >
                    {g === 'ALL' ? `Semua (${count})` : `${g} (${count})`}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#FAFAFB] border-b border-[#E4E7EC]">
                    <th className="px-4 py-3 font-semibold text-[#17191C] whitespace-nowrap">Tabel / Grup</th>
                    <th className="px-4 py-3 font-semibold text-[#17191C]">Tujuan & Relasi</th>
                    <th className="px-4 py-3 font-semibold text-[#17191C] whitespace-nowrap">PK / FK</th>
                    <th className="px-4 py-3 font-semibold text-[#17191C]">Atribut Utama</th>
                    <th className="px-4 py-3 font-semibold text-[#17191C]">Validasi & Audit</th>
                    <th className="px-4 py-3 font-semibold text-[#17191C] whitespace-nowrap">Owner</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E7EC]">
                  {filteredTables.map((e) => (
                    <tr key={e.name} className="hover:bg-[#FAFAFB] align-top">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <p className="font-mono font-semibold text-[#6F3E1D]">{e.name}</p>
                        <p className="text-[11px] text-[#6E7687] mt-0.5">{e.group}</p>
                      </td>
                      <td className="px-4 py-3 max-w-[230px]">
                        <p className="text-[#17191C]">{e.purpose}</p>
                        <p className="text-[11px] text-[#6E7687] mt-1 font-mono">{e.relationships}</p>
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] whitespace-nowrap">
                        <p className="text-[#17191C]">PK: {e.pk}</p>
                        <p className="text-[#6E7687] mt-0.5 whitespace-normal max-w-[160px]">FK: {e.fk}</p>
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] text-[#374151] max-w-[260px] break-words">
                        {e.attributes}
                      </td>
                      <td className="px-4 py-3 max-w-[200px]">
                        <p className="text-[#17191C]">{e.validation}</p>
                        <p className="text-[11px] text-[#6E7687] mt-0.5">Audit: {e.audit}</p>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-[#374151]">
                        {e.owner}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {filteredTables.length === 0 && (
              <div className="p-8 text-center text-xs text-[#6E7687]">
                Tidak ada tabel database yang sesuai filter pencarian.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
