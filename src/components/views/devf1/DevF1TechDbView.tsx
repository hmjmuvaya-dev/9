import { useState } from 'react';
import {
  DEV_F1_APIS,
  DEV_F1_DB_PRINCIPLES,
  DEV_F1_ENTITIES,
  DEV_F1_NAV_TREE,
  DEV_F1_SECURITY_ITEMS,
  DEV_F1_STACK,
} from '../../../data/devf1/techControlUxDevF1';
import { DEV_F1_DIAGRAMS } from '../../../data/devf1/diagramsDevF1';
import { MermaidDiagram } from '../../MermaidDiagram';

type Tab = 'app-arch' | 'database' | 'api' | 'security';

export function DevF1TechDbView() {
  const [tab, setTab] = useState<Tab>('app-arch');
  const [domainFilter, setDomainFilter] = useState<string>('Semua');

  const domains = ['Semua', ...Array.from(new Set(DEV_F1_ENTITIES.map((e) => e.domain)))];
  const filteredEntities =
    domainFilter === 'Semua'
      ? DEV_F1_ENTITIES
      : DEV_F1_ENTITIES.filter((e) => e.domain === domainFilter);

  return (
    <div className="space-y-6">
      <div className="border-b border-[#E4E7EC] pb-5">
        <p className="text-[11px] font-mono text-[#6F3E1D]">
          CH 06, 07, 10, 11 &amp; 13 · ARSITEKTUR, DATABASE, API &amp; KEAMANAN
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-[#17191C] mt-1">
          Arsitektur Aplikasi, ERD ({DEV_F1_ENTITIES.length} Entitas), API &amp; Keamanan
        </h1>
        <p className="text-sm text-[#525866] mt-1 max-w-[75ch]">
          Pilihan teknologi ditandai sebagai <span className="font-mono text-[#6F3E1D]">[REKOMENDASI TEKNIS]</span> dan wajib dievaluasi bersama kapasitas tim sebelum penguncian akhir.
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5 border-b border-[#E4E7EC] pb-3">
        {[
          { id: 'app-arch', label: 'App & Software Architecture' },
          { id: 'database', label: `Database & ERD (${DEV_F1_ENTITIES.length})` },
          { id: 'api', label: `API Spec (${DEV_F1_APIS.length})` },
          { id: 'security', label: `Security & Data Gov (14)` },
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

      {tab === 'app-arch' && (
        <div className="space-y-6">
          <MermaidDiagram diagram={DEV_F1_DIAGRAMS['df1-system-arch']} />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-[#E4E7EC] rounded-lg p-5 space-y-2">
              <h2 className="text-sm font-semibold text-[#17191C]">Struktur Navigasi Utama (Sitemap)</h2>
              <pre className="p-4 bg-[#17191C] text-[#F2F4F7] rounded-md text-[11px] font-mono overflow-x-auto leading-relaxed">
                <code>{DEV_F1_NAV_TREE}</code>
              </pre>
            </div>

            <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[#E4E7EC]">
                <h2 className="text-sm font-semibold text-[#17191C]">Evaluasi Rekomendasi Stack Teknis</h2>
              </div>
              <div className="divide-y divide-[#E4E7EC] text-xs">
                {DEV_F1_STACK.map((s) => (
                  <div key={s.layer} className="p-3.5 space-y-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="font-semibold text-[#17191C]">
                        {s.layer}: <span className="font-mono text-[#6F3E1D]">{s.recommendation}</span>
                      </p>
                      <span className="font-mono text-[10px] text-[#6E7687]">[{s.status}]</span>
                    </div>
                    <p className="text-[#525866]">{s.evaluation}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'database' && (
        <div className="space-y-6">
          <MermaidDiagram diagram={DEV_F1_DIAGRAMS['df1-erd-core']} />

          <div className="bg-white border border-[#E4E7EC] rounded-lg p-5">
            <h2 className="text-sm font-semibold text-[#17191C] mb-3">12 Prinsip Database</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 text-xs text-[#525866]">
              {DEV_F1_DB_PRINCIPLES.map((p, idx) => (
                <div key={idx} className="p-2.5 bg-[#FAFAFB] border border-[#E4E7EC] rounded-md">
                  <span className="font-mono text-[#6F3E1D] mr-1.5">{idx + 1}.</span>
                  {p}
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E4E7EC] space-y-2.5">
              <h2 className="text-sm font-semibold text-[#17191C]">
                Master Entity Registry ({filteredEntities.length}/{DEV_F1_ENTITIES.length})
              </h2>
              <div className="flex flex-wrap gap-1.5">
                {domains.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDomainFilter(d)}
                    className={`px-2.5 py-1 text-[11px] font-medium rounded-md border cursor-pointer ${
                      domainFilter === d
                        ? 'bg-[#17191C] text-white border-[#17191C]'
                        : 'bg-white text-[#525866] border-[#E4E7EC] hover:text-[#17191C]'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#FAFAFB] border-b border-[#E4E7EC] text-[11px] font-semibold text-[#6E7687]">
                    <th className="py-2.5 px-4">Entitas</th>
                    <th className="py-2.5 px-4">Domain</th>
                    <th className="py-2.5 px-4">PK / FK</th>
                    <th className="py-2.5 px-4">Field Kunci</th>
                    <th className="py-2.5 px-4">Aturan / Owner</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E7EC]">
                  {filteredEntities.map((e) => (
                    <tr key={e.entity} className="hover:bg-[#FAFAFB]">
                      <td className="py-2.5 px-4 font-mono font-semibold text-[#17191C] whitespace-nowrap">{e.entity}</td>
                      <td className="py-2.5 px-4 text-[#525866] whitespace-nowrap">{e.domain}</td>
                      <td className="py-2.5 px-4 font-mono text-[11px] text-[#525866] whitespace-nowrap">
                        PK: {e.pk}
                        <br />
                        FK: {e.fks}
                      </td>
                      <td className="py-2.5 px-4 text-[#525866] max-w-xs">{e.keyFields}</td>
                      <td className="py-2.5 px-4 text-[11px] text-[#6E7687] max-w-[200px]">
                        {e.constraints}
                        <br />
                        Owner: {e.owner}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'api' && (
        <div className="space-y-4">
          <div className="bg-white border border-[#E4E7EC] rounded-lg p-4 text-xs text-[#525866]">
            Standar global API: <span className="font-mono text-[#17191C]">REST /api/v1/*</span> · Pagination cursor/page-size · Filtering &amp; sorting konsisten · Versioning URL · Idempotency key untuk mutasi transaksi/pembayaran · Response error seragam (code, message, trace_id).
          </div>
          <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#FAFAFB] border-b border-[#E4E7EC] text-[11px] font-semibold text-[#6E7687]">
                    <th className="py-2.5 px-4">Method &amp; Endpoint</th>
                    <th className="py-2.5 px-4">Tujuan</th>
                    <th className="py-2.5 px-4">Auth</th>
                    <th className="py-2.5 px-4">Validasi</th>
                    <th className="py-2.5 px-4">Idempotency</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E7EC]">
                  {DEV_F1_APIS.map((a) => (
                    <tr key={`${a.method}-${a.endpoint}`} className="hover:bg-[#FAFAFB]">
                      <td className="py-2.5 px-4 font-mono whitespace-nowrap">
                        <span className="text-[#6F3E1D] font-semibold mr-2">{a.method}</span>
                        <span className="text-[#17191C]">{a.endpoint}</span>
                      </td>
                      <td className="py-2.5 px-4 text-[#525866]">{a.purpose}</td>
                      <td className="py-2.5 px-4 text-[#525866] whitespace-nowrap">{a.auth}</td>
                      <td className="py-2.5 px-4 text-[#6E7687]">{a.validation}</td>
                      <td className="py-2.5 px-4 font-mono text-[11px] text-[#17191C] whitespace-nowrap">{a.idempotency}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'security' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {DEV_F1_SECURITY_ITEMS.map((item) => (
            <div key={item.area} className="bg-white border border-[#E4E7EC] rounded-lg p-4 text-xs space-y-1">
              <p className="font-semibold text-[#17191C]">{item.area}</p>
              <p className="text-[#525866] leading-relaxed">{item.requirement}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
