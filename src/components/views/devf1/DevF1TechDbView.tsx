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
      <div className="border-b border-[#D5DADD] pb-5">
        <p className="text-[11px] font-mono text-[#0064D9]">
          CH 06, 07, 10, 11 &amp; 13 · ARSITEKTUR, DATABASE, API &amp; KEAMANAN
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-[#1D2D3E] mt-1">
          Arsitektur Aplikasi, ERD ({DEV_F1_ENTITIES.length} Entitas), API &amp; Keamanan
        </h1>
        <p className="text-sm text-[#475E75] mt-1 max-w-[75ch]">
          Pilihan teknologi ditandai sebagai <span className="font-mono text-[#0064D9]">[REKOMENDASI TEKNIS]</span> dan wajib dievaluasi bersama kapasitas tim sebelum penguncian akhir.
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5 border-b border-[#D5DADD] pb-3">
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
                ? 'bg-[#EBF5FF] border-[#0064D9] text-[#0064D9]'
                : 'bg-white border-[#D5DADD] text-[#475E75] hover:text-[#1D2D3E]'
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
            <div className="bg-white border border-[#D5DADD] rounded-lg p-5 space-y-2">
              <h2 className="text-sm font-semibold text-[#1D2D3E]">Struktur Navigasi Utama (Sitemap)</h2>
              <pre className="p-4 bg-[#1D2D3E] text-[#EAECEE] rounded-md text-[11px] font-mono overflow-x-auto leading-relaxed">
                <code>{DEV_F1_NAV_TREE}</code>
              </pre>
            </div>

            <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[#D5DADD]">
                <h2 className="text-sm font-semibold text-[#1D2D3E]">Evaluasi Rekomendasi Stack Teknis</h2>
              </div>
              <div className="divide-y divide-[#D5DADD] text-xs">
                {DEV_F1_STACK.map((s) => (
                  <div key={s.layer} className="p-3.5 space-y-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="font-semibold text-[#1D2D3E]">
                        {s.layer}: <span className="font-mono text-[#0064D9]">{s.recommendation}</span>
                      </p>
                      <span className="font-mono text-[10px] text-[#556B82]">[{s.status}]</span>
                    </div>
                    <p className="text-[#475E75]">{s.evaluation}</p>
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

          <div className="bg-white border border-[#D5DADD] rounded-lg p-5">
            <h2 className="text-sm font-semibold text-[#1D2D3E] mb-3">12 Prinsip Database</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 text-xs text-[#475E75]">
              {DEV_F1_DB_PRINCIPLES.map((p, idx) => (
                <div key={idx} className="p-2.5 bg-[#F5F6F7] border border-[#D5DADD] rounded-md">
                  <span className="font-mono text-[#0064D9] mr-1.5">{idx + 1}.</span>
                  {p}
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-[#D5DADD] space-y-2.5">
              <h2 className="text-sm font-semibold text-[#1D2D3E]">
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
                        ? 'bg-[#1D2D3E] text-white border-[#1D2D3E]'
                        : 'bg-white text-[#475E75] border-[#D5DADD] hover:text-[#1D2D3E]'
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
                  <tr className="bg-[#F5F6F7] border-b border-[#D5DADD] text-[11px] font-semibold text-[#556B82]">
                    <th className="py-2.5 px-4">Entitas</th>
                    <th className="py-2.5 px-4">Domain</th>
                    <th className="py-2.5 px-4">PK / FK</th>
                    <th className="py-2.5 px-4">Field Kunci</th>
                    <th className="py-2.5 px-4">Aturan / Owner</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D5DADD]">
                  {filteredEntities.map((e) => (
                    <tr key={e.entity} className="hover:bg-[#F5F6F7]">
                      <td className="py-2.5 px-4 font-mono font-semibold text-[#1D2D3E] whitespace-nowrap">{e.entity}</td>
                      <td className="py-2.5 px-4 text-[#475E75] whitespace-nowrap">{e.domain}</td>
                      <td className="py-2.5 px-4 font-mono text-[11px] text-[#475E75] whitespace-nowrap">
                        PK: {e.pk}
                        <br />
                        FK: {e.fks}
                      </td>
                      <td className="py-2.5 px-4 text-[#475E75] max-w-xs">{e.keyFields}</td>
                      <td className="py-2.5 px-4 text-[11px] text-[#556B82] max-w-[200px]">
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
          <div className="bg-white border border-[#D5DADD] rounded-lg p-4 text-xs text-[#475E75]">
            Standar global API: <span className="font-mono text-[#1D2D3E]">REST /api/v1/*</span> · Pagination cursor/page-size · Filtering &amp; sorting konsisten · Versioning URL · Idempotency key untuk mutasi transaksi/pembayaran · Response error seragam (code, message, trace_id).
          </div>
          <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F5F6F7] border-b border-[#D5DADD] text-[11px] font-semibold text-[#556B82]">
                    <th className="py-2.5 px-4">Method &amp; Endpoint</th>
                    <th className="py-2.5 px-4">Tujuan</th>
                    <th className="py-2.5 px-4">Auth</th>
                    <th className="py-2.5 px-4">Validasi</th>
                    <th className="py-2.5 px-4">Idempotency</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D5DADD]">
                  {DEV_F1_APIS.map((a) => (
                    <tr key={`${a.method}-${a.endpoint}`} className="hover:bg-[#F5F6F7]">
                      <td className="py-2.5 px-4 font-mono whitespace-nowrap">
                        <span className="text-[#0064D9] font-semibold mr-2">{a.method}</span>
                        <span className="text-[#1D2D3E]">{a.endpoint}</span>
                      </td>
                      <td className="py-2.5 px-4 text-[#475E75]">{a.purpose}</td>
                      <td className="py-2.5 px-4 text-[#475E75] whitespace-nowrap">{a.auth}</td>
                      <td className="py-2.5 px-4 text-[#556B82]">{a.validation}</td>
                      <td className="py-2.5 px-4 font-mono text-[11px] text-[#1D2D3E] whitespace-nowrap">{a.idempotency}</td>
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
            <div key={item.area} className="bg-white border border-[#D5DADD] rounded-lg p-4 text-xs space-y-1">
              <p className="font-semibold text-[#1D2D3E]">{item.area}</p>
              <p className="text-[#475E75] leading-relaxed">{item.requirement}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
