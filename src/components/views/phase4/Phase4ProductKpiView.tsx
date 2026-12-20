import { useState } from 'react';
import {
  PHASE4_FEATURES,
  PHASE4_KPIS,
  PHASE4_SCREENS,
  PHASE4_USER_JOURNEYS,
} from '../../../data/phase4/techDataKpiF4';
import {
  PHASE4_REQUIREMENTS,
  PHASE4_USER_STORIES,
} from '../../../data/phase4/prdRoadmapDelivF4';

type Tab = 'features' | 'ux' | 'prd' | 'kpi';

const PRIORITY_FILTER = ['Semua', 'P0', 'P1', 'P2', 'P3'];
const KPI_CATS = [
  'Semua',
  'AI & Forecasting',
  'Customer Analytics',
  'Franchise',
  'SaaS Unit Economics',
  'Platform Reliability',
];

export function Phase4ProductKpiView() {
  const [tab, setTab] = useState<Tab>('features');
  const [priority, setPriority] = useState<string>('Semua');
  const [kpiCat, setKpiCat] = useState<string>('Semua');

  const filteredFeatures =
    priority === 'Semua'
      ? PHASE4_FEATURES
      : PHASE4_FEATURES.filter((f) => f.priority === priority);

  const filteredKpis =
    kpiCat === 'Semua'
      ? PHASE4_KPIS
      : PHASE4_KPIS.filter((k) => k.category === kpiCat);

  const surfaces = ['Super Admin Console', 'Tenant Business App', 'Franchise Portal'] as const;

  return (
    <div className="space-y-6">
      <div className="border-b border-[#D5DADD] pb-5">
        <p className="text-[11px] font-mono text-[#0064D9]">
          FASE 4 · PRODUK, UX, PRD &amp; UNIT ECONOMICS
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-[#1D2D3E] mt-1">
          Fitur, Sitemap 3 Aplikasi, PRD/NFR &amp; KPI SaaS
        </h1>
        <p className="text-sm text-[#475E75] mt-1 max-w-[75ch]">
          Registri 20 fitur (Core Platform hingga Future), 10 user journeys, blueprint 9 layar lintas 3 permukaan aplikasi, 12 FR &amp; 11 NFR, 10 user stories Given–When–Then, serta 29 KPI termasuk rumus SaaS Unit Economics.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-[#D5DADD] pb-3">
        {[
          { id: 'features', label: `Feature Registry (${PHASE4_FEATURES.length})` },
          { id: 'ux', label: `Journeys (${PHASE4_USER_JOURNEYS.length}) & Sitemap (3 Apps)` },
          { id: 'prd', label: `PRD / FRS / NFR (${PHASE4_REQUIREMENTS.length}) & Stories` },
          { id: 'kpi', label: `KPI & Unit Economics (${PHASE4_KPIS.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as Tab)}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
              tab === t.id
                ? 'bg-[#EBF5FF] border-[#0064D9] text-[#0064D9]'
                : 'bg-white border-[#D5DADD] text-[#475E75] hover:text-[#1D2D3E]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Features */}
      {tab === 'features' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {PRIORITY_FILTER.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPriority(p)}
                className={`px-2.5 py-1 text-[11px] font-medium rounded-md border cursor-pointer ${
                  priority === p
                    ? 'bg-[#1D2D3E] text-white border-[#1D2D3E]'
                    : 'bg-white text-[#475E75] border-[#D5DADD] hover:text-[#1D2D3E]'
                }`}
              >
                {p}
              </button>
            ))}
          </div>

          <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F5F6F7] border-b border-[#D5DADD] text-[11px] font-semibold text-[#556B82]">
                    <th className="py-2.5 px-4">ID · Nama Fitur</th>
                    <th className="py-2.5 px-4">Tier</th>
                    <th className="py-2.5 px-4">Prioritas</th>
                    <th className="py-2.5 px-4">Persona</th>
                    <th className="py-2.5 px-4">Ringkasan &amp; Dependensi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D5DADD]">
                  {filteredFeatures.map((f) => (
                    <tr key={f.id} className="hover:bg-[#F5F6F7]">
                      <td className="py-3 px-4 align-top whitespace-nowrap">
                        <span className="font-mono text-[#0064D9] mr-1.5">{f.id}</span>
                        <span className="font-semibold text-[#1D2D3E]">{f.name}</span>
                        <p className="text-[11px] text-[#556B82]">Domain {f.domain}</p>
                      </td>
                      <td className="py-3 px-4 align-top text-[#475E75] whitespace-nowrap">{f.tier}</td>
                      <td className="py-3 px-4 align-top font-mono font-semibold whitespace-nowrap">
                        <span
                          className={
                            f.priority === 'P0'
                              ? 'text-[#AA0808]'
                              : f.priority === 'P1'
                                ? 'text-[#0064D9]'
                                : 'text-[#475E75]'
                          }
                        >
                          {f.priority}
                        </span>
                      </td>
                      <td className="py-3 px-4 align-top text-[#475E75] whitespace-nowrap">{f.targetPersona}</td>
                      <td className="py-3 px-4 align-top text-[#475E75] max-w-md">
                        <p>{f.summary}</p>
                        <p className="text-[11px] text-[#556B82] mt-0.5">Dep: {f.dependency}</p>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* UX: Journeys + 3-Surface Sitemap & Screen Blueprints */}
      {tab === 'ux' && (
        <div className="space-y-8">
          <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#D5DADD]">
              <h2 className="text-sm font-semibold text-[#1D2D3E]">10 User Journeys Lintas Persona</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F5F6F7] border-b border-[#D5DADD] text-[11px] font-semibold text-[#556B82]">
                    <th className="py-2.5 px-4">ID · Persona</th>
                    <th className="py-2.5 px-4">Aplikasi</th>
                    <th className="py-2.5 px-4">Tujuan</th>
                    <th className="py-2.5 px-4">Tahapan Alur</th>
                    <th className="py-2.5 px-4">Ukuran Sukses</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D5DADD]">
                  {PHASE4_USER_JOURNEYS.map((j) => (
                    <tr key={j.id} className="hover:bg-[#F5F6F7]">
                      <td className="py-3 px-4 align-top whitespace-nowrap">
                        <span className="font-mono text-[#0064D9] mr-1.5">{j.id}</span>
                        <span className="font-semibold text-[#1D2D3E]">{j.persona}</span>
                      </td>
                      <td className="py-3 px-4 align-top text-[#475E75] whitespace-nowrap">{j.touchpoint}</td>
                      <td className="py-3 px-4 align-top text-[#475E75] max-w-xs">{j.goal}</td>
                      <td className="py-3 px-4 align-top text-[#1D2D3E] max-w-sm">
                        {j.stages.join(' → ')}
                      </td>
                      <td className="py-3 px-4 align-top text-[#556B82] max-w-[200px]">{j.successMetric}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* 3-Part Sitemap & Screen Specs */}
          <div className="space-y-6">
            {surfaces.map((surface) => {
              const screens = PHASE4_SCREENS.filter((s) => s.appSurface === surface);
              return (
                <div key={surface} className="space-y-3">
                  <h2 className="text-sm font-semibold text-[#1D2D3E]">
                    Permukaan Aplikasi: <span className="text-[#0064D9]">{surface}</span>
                  </h2>
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                    {screens.map((scr) => (
                      <div key={scr.id} className="bg-white border border-[#D5DADD] rounded-lg p-4 space-y-2.5 text-xs">
                        <div>
                          <p className="font-mono text-[11px] text-[#0064D9]">
                            {scr.id} · {scr.route}
                          </p>
                          <h3 className="text-sm font-semibold text-[#1D2D3E] mt-0.5">{scr.title}</h3>
                          <p className="text-[#475E75] mt-1">{scr.purpose}</p>
                        </div>
                        <div className="pt-2 border-t border-[#D5DADD] space-y-1">
                          <p className="font-semibold text-[#1D2D3E]">Widget Utama</p>
                          <ul className="text-[#475E75] space-y-0.5">
                            {scr.keyWidgets.map((w, i) => (
                              <li key={i}>· {w}</li>
                            ))}
                          </ul>
                        </div>
                        <div className="pt-2 border-t border-[#D5DADD] space-y-1 text-[11px]">
                          <p className="text-[#1D2D3E]">
                            <span className="font-semibold">Aksi:</span> {scr.actions.join(' · ')}
                          </p>
                          <p className="text-[#556B82]">
                            <span className="font-semibold text-[#1D2D3E]">Empty State:</span> {scr.emptyState}
                          </p>
                          <p className="text-[#556B82]">
                            <span className="font-semibold text-[#1D2D3E]">Error State:</span> {scr.errorState}
                          </p>
                          <p className="text-[#475E75]">Role: {scr.roles}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* PRD / FRS / NFR & User Stories */}
      {tab === 'prd' && (
        <div className="space-y-8">
          <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#D5DADD]">
              <h2 className="text-sm font-semibold text-[#1D2D3E]">
                Functional &amp; Non-Functional Requirements (12 FR + 11 Dimensi NFR)
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F5F6F7] border-b border-[#D5DADD] text-[11px] font-semibold text-[#556B82]">
                    <th className="py-2.5 px-4">ID · Tipe</th>
                    <th className="py-2.5 px-4">Dimensi</th>
                    <th className="py-2.5 px-4">Kebutuhan</th>
                    <th className="py-2.5 px-4">Kriteria / Metrik</th>
                    <th className="py-2.5 px-4">Prio</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D5DADD]">
                  {PHASE4_REQUIREMENTS.map((req) => (
                    <tr key={req.id} className="hover:bg-[#F5F6F7]">
                      <td className="py-2.5 px-4 whitespace-nowrap font-mono">
                        <span className={req.type === 'FR' ? 'text-[#0064D9]' : 'text-[#0064D9]'}>
                          {req.id}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-[#475E75] whitespace-nowrap">{req.dimension}</td>
                      <td className="py-2.5 px-4 max-w-md">
                        <p className="font-semibold text-[#1D2D3E]">{req.title}</p>
                        <p className="text-[#475E75] mt-0.5">{req.description}</p>
                      </td>
                      <td className="py-2.5 px-4 text-[#475E75] max-w-xs">
                        {req.metricOrCriteria}
                        {req.marker && (
                          <span className="font-mono text-[10px] text-[#B44B00] ml-1.5">[{req.marker}]</span>
                        )}
                      </td>
                      <td className="py-2.5 px-4 font-mono font-semibold text-[#1D2D3E] whitespace-nowrap">
                        {req.priority}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#D5DADD]">
              <h2 className="text-sm font-semibold text-[#1D2D3E]">
                User Stories &amp; Acceptance Criteria (Given–When–Then)
              </h2>
            </div>
            <div className="divide-y divide-[#D5DADD]">
              {PHASE4_USER_STORIES.map((us) => (
                <div key={us.id} className="p-4 space-y-2 text-xs">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="font-mono text-[#0064D9] font-semibold">
                      {us.id} · {us.acId} · Epic {us.epicRef}
                    </p>
                  </div>
                  <p className="text-[#1D2D3E]">
                    <span className="font-semibold">As a</span> {us.asA},{' '}
                    <span className="font-semibold">I want</span> {us.iWant},{' '}
                    <span className="font-semibold">so that</span> {us.soThat}.
                  </p>
                  <div className="bg-[#F5F6F7] border border-[#D5DADD] rounded-md p-3 text-[#475E75] grid grid-cols-1 md:grid-cols-3 gap-2">
                    <p><span className="font-mono font-semibold text-[#1D2D3E]">GIVEN</span> {us.given}</p>
                    <p><span className="font-mono font-semibold text-[#1D2D3E]">WHEN</span> {us.when}</p>
                    <p><span className="font-mono font-semibold text-[#1D2D3E]">THEN</span> {us.then}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* KPIs */}
      {tab === 'kpi' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {KPI_CATS.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setKpiCat(cat)}
                className={`px-2.5 py-1 text-[11px] font-medium rounded-md border cursor-pointer ${
                  kpiCat === cat
                    ? 'bg-[#1D2D3E] text-white border-[#1D2D3E]'
                    : 'bg-white text-[#475E75] border-[#D5DADD] hover:text-[#1D2D3E]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F5F6F7] border-b border-[#D5DADD] text-[11px] font-semibold text-[#556B82]">
                    <th className="py-2.5 px-4">ID · Nama KPI</th>
                    <th className="py-2.5 px-4">Kategori</th>
                    <th className="py-2.5 px-4">Formula Standar</th>
                    <th className="py-2.5 px-4">Target / Catatan</th>
                    <th className="py-2.5 px-4">Cadence &amp; Owner</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D5DADD]">
                  {filteredKpis.map((k) => (
                    <tr key={k.id} className="hover:bg-[#F5F6F7]">
                      <td className="py-2.5 px-4 align-top whitespace-nowrap">
                        <span className="font-mono text-[#0064D9] mr-1.5">{k.id}</span>
                        <span className="font-semibold text-[#1D2D3E]">{k.name}</span>
                        <p className="text-[11px] text-[#556B82]">Satuan: {k.unit}</p>
                      </td>
                      <td className="py-2.5 px-4 align-top text-[#475E75] whitespace-nowrap">{k.category}</td>
                      <td className="py-2.5 px-4 align-top font-mono text-[11px] text-[#1D2D3E] max-w-sm">
                        {k.formula}
                      </td>
                      <td className="py-2.5 px-4 align-top text-[#475E75] max-w-xs">{k.target}</td>
                      <td className="py-2.5 px-4 align-top text-[11px] text-[#556B82] whitespace-nowrap">
                        {k.cadence}
                        <br />
                        {k.owner}
                      </td>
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
