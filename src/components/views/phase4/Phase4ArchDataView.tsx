import { useState } from 'react';
import { Search } from 'lucide-react';
import {
  PHASE4_API_REGISTRY,
  PHASE4_ARCH_LAYERS,
  PHASE4_ARCH_OPTIONS,
  PHASE4_DB_ENTITIES,
} from '../../../data/phase4/techDataKpiF4';
import { PHASE4_DIAGRAMS } from '../../../data/phase4/diagramsF4';
import { MermaidDiagram } from '../../MermaidDiagram';

const DB_GROUPS = [
  'Semua',
  'SaaS Multi-Tenant',
  'Franchise',
  'AI & Analytics',
  'Automation & Event',
  'Maintenance',
  'Platform Ops',
];

export function Phase4ArchDataView() {
  const [group, setGroup] = useState<string>('Semua');
  const [query, setQuery] = useState<string>('');

  const filteredEntities = PHASE4_DB_ENTITIES.filter((e) => {
    const matchGroup = group === 'Semua' || e.group === group;
    const q = query.trim().toLowerCase();
    const matchQuery =
      !q ||
      e.name.toLowerCase().includes(q) ||
      e.keyAttributes.toLowerCase().includes(q) ||
      e.owner.toLowerCase().includes(q);
    return matchGroup && matchQuery;
  });

  return (
    <div className="space-y-8">
      <div className="border-b border-[#E4E7EC] pb-5">
        <p className="text-[11px] font-mono text-[#6F3E1D]">
          FASE 4 · SOFTWARE ARCHITECTURE, DATA &amp; API
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-[#17191C] mt-1">
          Arsitektur Platform, {PHASE4_DB_ENTITIES.length} Entitas DB &amp; API Registry
        </h1>
        <p className="text-sm text-[#525866] mt-1 max-w-[75ch]">
          Evaluasi pola arsitektur software, 10 layer platform SaaS, diagram isolasi tenant &amp; event bus, registri entitas database ber-isolasi tenant_id/RLS, serta kontrak endpoint utama.
        </p>
      </div>

      {/* Main Architecture Diagrams */}
      <div className="space-y-6">
        <MermaidDiagram diagram={PHASE4_DIAGRAMS['f4-saas-arch']} />
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <MermaidDiagram diagram={PHASE4_DIAGRAMS['f4-tenant-isolation']} compact />
          <MermaidDiagram diagram={PHASE4_DIAGRAMS['f4-event-automation']} compact />
        </div>
        <MermaidDiagram diagram={PHASE4_DIAGRAMS['f4-data-ml-pipeline']} compact />
      </div>

      {/* Architecture Pattern Evaluation */}
      <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#E4E7EC]">
          <h2 className="text-sm font-semibold text-[#17191C]">Evaluasi Pola Arsitektur Software</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#FAFAFB] border-b border-[#E4E7EC] text-[11px] font-semibold text-[#6E7687]">
                <th className="py-2.5 px-4">Pola</th>
                <th className="py-2.5 px-4">Status</th>
                <th className="py-2.5 px-4">Kelebihan</th>
                <th className="py-2.5 px-4">Kekurangan</th>
                <th className="py-2.5 px-4">Catatan Keputusan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E7EC]">
              {PHASE4_ARCH_OPTIONS.map((opt) => (
                <tr key={opt.pattern} className="hover:bg-[#FAFAFB]">
                  <td className="py-3 px-4 font-semibold text-[#17191C] align-top whitespace-nowrap">{opt.pattern}</td>
                  <td className="py-3 px-4 align-top whitespace-nowrap">
                    <span
                      className={`font-medium ${
                        opt.fit === 'Direkomendasikan'
                          ? 'text-[#166534]'
                          : opt.fit === 'Alternatif'
                            ? 'text-[#B45309]'
                            : 'text-[#B91C1C]'
                      }`}
                    >
                      {opt.fit}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-[#525866] align-top max-w-xs">{opt.pros}</td>
                  <td className="py-3 px-4 text-[#525866] align-top max-w-xs">{opt.cons}</td>
                  <td className="py-3 px-4 text-[#17191C] align-top max-w-xs">{opt.decisionNote}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 10 Architecture Layers */}
      <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#E4E7EC]">
          <h2 className="text-sm font-semibold text-[#17191C]">10 Layer Arsitektur Platform</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#FAFAFB] border-b border-[#E4E7EC] text-[11px] font-semibold text-[#6E7687]">
                <th className="py-2.5 px-4 w-12">Lyr</th>
                <th className="py-2.5 px-4">Nama Layer</th>
                <th className="py-2.5 px-4">Komponen Utama</th>
                <th className="py-2.5 px-4">Tanggung Jawab</th>
                <th className="py-2.5 px-4">Teknologi Referensi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E7EC]">
              {PHASE4_ARCH_LAYERS.map((lyr) => (
                <tr key={lyr.layer} className="hover:bg-[#FAFAFB]">
                  <td className="py-2.5 px-4 font-mono text-[#6F3E1D] tabular-nums">L{lyr.layer}</td>
                  <td className="py-2.5 px-4 font-semibold text-[#17191C] whitespace-nowrap">{lyr.name}</td>
                  <td className="py-2.5 px-4 text-[#525866] max-w-xs">{lyr.components}</td>
                  <td className="py-2.5 px-4 text-[#525866] max-w-sm">{lyr.responsibility}</td>
                  <td className="py-2.5 px-4 font-mono text-[11px] text-[#17191C]">{lyr.keyTech}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Database Entity Registry */}
      <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E4E7EC] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-[#17191C]">
                Database Entity Registry ({filteredEntities.length}/{PHASE4_DB_ENTITIES.length} Entitas)
              </h2>
              <p className="text-xs text-[#6E7687] mt-0.5">
                Seluruh tabel bisnis mengikat isolasi tenant_id / company_id melalui PostgreSQL RLS.
              </p>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-[#6E7687] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari entitas atau atribut..."
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-[#E4E7EC] rounded-md focus:outline-none focus:border-[#6F3E1D]"
              />
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {DB_GROUPS.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGroup(g)}
                className={`px-2.5 py-1 text-[11px] font-medium rounded-md border cursor-pointer ${
                  group === g
                    ? 'bg-[#17191C] text-white border-[#17191C]'
                    : 'bg-white text-[#525866] border-[#E4E7EC] hover:text-[#17191C]'
                }`}
              >
                {g}
              </button>
            ))}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#FAFAFB] border-b border-[#E4E7EC] text-[11px] font-semibold text-[#6E7687]">
                <th className="py-2.5 px-4">Entitas</th>
                <th className="py-2.5 px-4">Grup</th>
                <th className="py-2.5 px-4">Isolasi Tenant</th>
                <th className="py-2.5 px-4">PK / FK</th>
                <th className="py-2.5 px-4">Atribut Kunci</th>
                <th className="py-2.5 px-4">Audit &amp; Retensi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E7EC]">
              {filteredEntities.map((ent) => (
                <tr key={ent.name} className="hover:bg-[#FAFAFB]">
                  <td className="py-2.5 px-4 font-mono font-medium text-[#17191C] whitespace-nowrap">{ent.name}</td>
                  <td className="py-2.5 px-4 text-[#525866] whitespace-nowrap">{ent.group}</td>
                  <td className="py-2.5 px-4 whitespace-nowrap">
                    <span
                      className={`font-mono text-[11px] ${
                        ent.tenantScope === 'Global Platform' ? 'text-[#6F3E1D]' : 'text-[#166534]'
                      }`}
                    >
                      {ent.tenantScope}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 text-[11px] text-[#525866] align-top">
                    <span className="font-mono text-[#17191C]">PK: {ent.primaryKey}</span>
                    <br />
                    FK: {ent.foreignKeys}
                  </td>
                  <td className="py-2.5 px-4 text-[#525866] max-w-xs">{ent.keyAttributes}</td>
                  <td className="py-2.5 px-4 text-[11px] text-[#6E7687] whitespace-nowrap">
                    {ent.auditLevel}
                    <br />
                    {ent.retention} · {ent.owner}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* API Registry */}
      <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#E4E7EC]">
          <h2 className="text-sm font-semibold text-[#17191C]">
            API &amp; Integration Registry ({PHASE4_API_REGISTRY.length} Endpoint Inti)
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#FAFAFB] border-b border-[#E4E7EC] text-[11px] font-semibold text-[#6E7687]">
                <th className="py-2.5 px-4">Method &amp; Endpoint</th>
                <th className="py-2.5 px-4">Domain</th>
                <th className="py-2.5 px-4">Tujuan</th>
                <th className="py-2.5 px-4">Auth &amp; Scope</th>
                <th className="py-2.5 px-4">Rate Limit &amp; Idempotency</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E7EC]">
              {PHASE4_API_REGISTRY.map((api) => (
                <tr key={`${api.method}-${api.endpoint}`} className="hover:bg-[#FAFAFB]">
                  <td className="py-2.5 px-4 whitespace-nowrap font-mono">
                    <span className="text-[#6F3E1D] font-semibold mr-2">{api.method}</span>
                    <span className="text-[#17191C]">{api.endpoint}</span>
                  </td>
                  <td className="py-2.5 px-4 text-[#525866] whitespace-nowrap">{api.domain}</td>
                  <td className="py-2.5 px-4 text-[#525866] max-w-xs">{api.purpose}</td>
                  <td className="py-2.5 px-4 text-[11px] text-[#525866] whitespace-nowrap">
                    {api.auth}
                    <br />
                    Scope: <span className="font-mono text-[#17191C]">{api.tenantScope}</span>
                  </td>
                  <td className="py-2.5 px-4 text-[11px] text-[#6E7687] whitespace-nowrap">
                    {api.rateLimit}
                    <br />
                    {api.idempotency}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
