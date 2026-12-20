import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { BUSINESS_MODULES, PLATFORM_MODULES } from '../../data/registriesData';
import type { BusinessModule, ModuleCategory } from '../../types/bos';

const CATEGORIES: ('Semua' | ModuleCategory)[] = [
  'Semua',
  'Core',
  'Supporting',
  'Optional',
  'Advanced',
  'Future',
];

export function ModulesView() {
  const [category, setCategory] = useState<'Semua' | ModuleCategory>('Semua');
  const [search, setSearch] = useState('');
  const [expandedId, setExpandedId] = useState<string>('M03');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return BUSINESS_MODULES.filter((m) => {
      if (category !== 'Semua' && m.category !== category) return false;
      if (q) {
        return (
          m.id.toLowerCase().includes(q) ||
          m.name.toLowerCase().includes(q) ||
          m.nameId.toLowerCase().includes(q) ||
          m.owner.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [category, search]);

  const activeModule: BusinessModule | undefined = BUSINESS_MODULES.find(
    (m) => m.id === expandedId
  );

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#E4E7EC] rounded-lg p-6">
        <p className="text-xs text-[#6F3E1D] font-medium">BAB 16 · Deliverable F1-D18</p>
        <h1 className="text-xl font-bold text-[#17191C] mt-1">
          Business Module Registry (M01–M26) & Platform (P01–P06)
        </h1>
        <p className="text-xs text-[#525866] mt-1 max-w-[70ch]">
          Sistem dirancang modular agar perusahaan hanya mengaktifkan fitur sesuai skala. Hanya modul prioritas Fase 2 (MVP) yang diusulkan dibangun terlebih dahulu.
        </p>

        <div className="mt-4 flex flex-col md:flex-row md:items-center gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-[#6E7687] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari ID (M09), nama modul, atau owner..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-[#FAFAFB] border border-[#E4E7EC] rounded-md text-[#17191C] focus:outline-none focus:bg-white focus:border-[#6F3E1D]"
            />
          </div>
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F2F4F7] rounded-md self-start">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  category === cat
                    ? 'bg-white text-[#17191C]'
                    : 'text-[#525866] hover:text-[#17191C]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Table + Inspector */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#FAFAFB] border-b border-[#E4E7EC]">
                  <th className="px-4 py-2.5 font-semibold text-[#17191C]">ID</th>
                  <th className="px-4 py-2.5 font-semibold text-[#17191C]">Modul Bisnis</th>
                  <th className="px-4 py-2.5 font-semibold text-[#17191C]">Kategori</th>
                  <th className="px-4 py-2.5 font-semibold text-[#17191C]">Fase Target</th>
                  <th className="px-4 py-2.5 font-semibold text-[#17191C]">Owner</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E7EC]">
                {filtered.map((m) => {
                  const isSel = m.id === expandedId;
                  return (
                    <tr
                      key={m.id}
                      onClick={() => setExpandedId(m.id)}
                      className={`cursor-pointer transition-colors ${
                        isSel ? 'bg-[#F7F1EC]' : 'hover:bg-[#FAFAFB]'
                      }`}
                    >
                      <td className="px-4 py-2.5 font-mono font-semibold text-[#6F3E1D] whitespace-nowrap">
                        {m.id}
                      </td>
                      <td className="px-4 py-2.5">
                        <p className="font-medium text-[#17191C]">{m.name}</p>
                        <p className="text-[11px] text-[#6E7687]">{m.nameId}</p>
                      </td>
                      <td className="px-4 py-2.5 whitespace-nowrap text-[#525866]">
                        {m.category}
                      </td>
                      <td className="px-4 py-2.5 whitespace-nowrap font-medium text-[#17191C]">
                        {m.phase}
                      </td>
                      <td className="px-4 py-2.5 text-[#525866]">{m.owner}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Detail Panel */}
        <div className="xl:col-span-4 bg-white border border-[#E4E7EC] rounded-lg p-5 space-y-4">
          {activeModule ? (
            <>
              <div className="border-b border-[#E4E7EC] pb-3">
                <p className="text-xs text-[#6E7687]">
                  <span className="font-mono font-semibold text-[#6F3E1D]">{activeModule.id}</span>
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  {activeModule.category}
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  {activeModule.phase}
                </p>
                <h2 className="text-base font-bold text-[#17191C] mt-1">{activeModule.name}</h2>
                <p className="text-xs text-[#525866]">{activeModule.nameId}</p>
              </div>
              <div className="space-y-3 text-xs">
                <div>
                  <p className="font-semibold text-[#17191C]">Tujuan Bisnis</p>
                  <p className="text-[#525866] mt-0.5 leading-relaxed">{activeModule.purpose}</p>
                </div>
                <div>
                  <p className="font-semibold text-[#17191C]">Ruang Lingkup</p>
                  <p className="text-[#525866] mt-0.5 leading-relaxed">{activeModule.scope}</p>
                </div>
                <div>
                  <p className="font-semibold text-[#17191C]">Fitur Utama</p>
                  <ul className="list-disc pl-4 text-[#525866] mt-1 space-y-0.5">
                    {activeModule.features.map((f) => (
                      <li key={f}>{f}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="font-semibold text-[#17191C]">Aturan Bisnis (Business Rules)</p>
                  <ul className="text-[#525866] mt-1 space-y-1 font-mono text-[11px]">
                    {activeModule.businessRules.map((br) => (
                      <li key={br}>{br}</li>
                    ))}
                  </ul>
                </div>
                <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[#E4E7EC]">
                  <div>
                    <p className="text-[11px] text-[#6E7687]">Ketergantungan</p>
                    <p className="font-mono text-[#17191C] mt-0.5">
                      {activeModule.dependencies.join(', ')}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#6E7687]">KPI Terkait</p>
                    <p className="font-mono text-[#17191C] mt-0.5">
                      {activeModule.kpis.join(', ')}
                    </p>
                  </div>
                </div>
                <div>
                  <p className="text-[11px] text-[#6E7687]">Data Wajib</p>
                  <p className="text-[#17191C] mt-0.5">{activeModule.requiredData.join(' · ')}</p>
                </div>
              </div>
            </>
          ) : (
            <p className="text-xs text-[#6E7687]">Pilih salah satu modul di tabel.</p>
          )}
        </div>
      </div>

      {/* Cross-Functional Platform Modules */}
      <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E4E7EC]">
          <h2 className="text-base font-semibold text-[#17191C]">
            Cross-Functional Platform Modules (P01–P06)
          </h2>
          <p className="text-xs text-[#6E7687] mt-0.5">
            Fondasi teknis lintas modul yang menopang keamanan, workflow approval, audit log, dan sinkronisasi offline.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#FAFAFB] border-b border-[#E4E7EC]">
                <th className="px-4 py-2.5 font-semibold text-[#17191C]">ID</th>
                <th className="px-4 py-2.5 font-semibold text-[#17191C]">Platform Module</th>
                <th className="px-4 py-2.5 font-semibold text-[#17191C]">Tujuan</th>
                <th className="px-4 py-2.5 font-semibold text-[#17191C]">Digunakan Oleh</th>
                <th className="px-4 py-2.5 font-semibold text-[#17191C]">Owner</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E7EC]">
              {PLATFORM_MODULES.map((p) => (
                <tr key={p.id} className="hover:bg-[#FAFAFB]">
                  <td className="px-4 py-2.5 font-mono font-semibold text-[#6F3E1D] whitespace-nowrap">
                    {p.id}
                  </td>
                  <td className="px-4 py-2.5 font-medium text-[#17191C] whitespace-nowrap">
                    {p.name}
                  </td>
                  <td className="px-4 py-2.5 text-[#525866]">{p.purpose}</td>
                  <td className="px-4 py-2.5 font-mono text-[11px] text-[#525866]">{p.usedBy}</td>
                  <td className="px-4 py-2.5 text-[#525866] whitespace-nowrap">{p.owner}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
