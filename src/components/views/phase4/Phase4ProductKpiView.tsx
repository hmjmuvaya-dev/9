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
      <div className="border-b border-[#E4E7EC] pb-5">
        <p className="text-[11px] font-mono text-[#6F3E1D]">
          FASE 4 · PRODUK, UX, PRD &amp; UNIT ECONOMICS
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-[#17191C] mt-1">
          Fitur, Sitemap 3 Aplikasi, PRD/NFR &amp; KPI SaaS
        </h1>
        <p className="text-sm text-[#525866] mt-1 max-w-[75ch]">
          Registri 20 fitur (Core Platform hingga Future), 10 user journeys, blueprint 9 layar lintas 3 permukaan aplikasi, 12 FR &amp; 11 NFR, 10 user stories Given–When–Then, serta 29 KPI termasuk rumus SaaS Unit Economics.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-[#E4E7EC] pb-3">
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
                ? 'bg-[#F7F1EC] border-[#6F3E1D] text-[#6F3E1D]'
                : 'bg-white border-[#E4E7EC] text-[#525866] hover:text-[#17191C]'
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
                    ? 'bg-[#17191C] text-white border-[#17191C]'
                    : 'bg-white text-[#525866] border-[#E4E7EC] hover:text-[#17191C]'
                }`}
              >
                {p}
              </button>
            ))}
          </div>

          <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#FAFAFB] border-b border-[#E4E7EC] text-[11px] font-semibold text-[#6E7687]">
                    <th className="py-2.5 px-4">ID · Nama Fitur</th>
                    <th className="py-2.5 px-4">Tier</th>
                    <th className="py-2.5 px-4">Prioritas</th>
                    <th className="py-2.5 px-4">Persona</th>
                    <th className="py-2.5 px-4">Ringkasan &amp; Dependensi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E7EC]">
                  {filteredFeatures.map((f) => (
                    <tr key={f.id} className="hover:bg-[#FAFAFB]">
                      <td className="py-3 px-4 align-top whitespace-nowrap">
                        <span className="font-mono text-[#6F3E1D] mr-1.5">{f.id}</span>
                        <span className="font-semibold text-[#17191C]">{f.name}</span>
                        <p className="text-[11px] text-[#6E7687]">Domain {f.domain}</p>
                      </td>
                      <td className="py-3 px-4 align-top text-[#525866] whitespace-nowrap">{f.tier}</td>
                      <td className="py-3 px-4 align-top font-mono font-semibold whitespace-nowrap">
                        <span
                          className={
                            f.priority === 'P0'
                              ? 'text-[#B91C1C]'
                              : f.priority === 'P1'
                                ? 'text-[#6F3E1D]'
                                : 'text-[#525866]'
                          }
                        >
                          {f.priority}
                        </span>
                      </td>
                      <td className="py-3 px-4 align-top text-[#525866] whitespace-nowrap">{f.targetPersona}</td>
                      <td className="py-3 px-4 align-top text-[#525866] max-w-md">
                        <p>{f.summary}</p>
                        <p className="text-[11px] text-[#6E7687] mt-0.5">Dep: {f.dependency}</p>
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
          <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E4E7EC]">
              <h2 className="text-sm font-semibold text-[#17191C]">10 User Journeys Lintas Persona</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#FAFAFB] border-b border-[#E4E7EC] text-[11px] font-semibold text-[#6E7687]">
                    <th className="py-2.5 px-4">ID · Persona</th>
                    <th className="py-2.5 px-4">Aplikasi</th>
                    <th className="py-2.5 px-4">Tujuan</th>
                    <th className="py-2.5 px-4">Tahapan Alur</th>
                    <th className="py-2.5 px-4">Ukuran Sukses</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E7EC]">
                  {PHASE4_USER_JOURNEYS.map((j) => (
                    <tr key={j.id} className="hover:bg-[#FAFAFB]">
                      <td className="py-3 px-4 align-top whitespace-nowrap">
                        <span className="font-mono text-[#6F3E1D] mr-1.5">{j.id}</span>
                        <span className="font-semibold text-[#17191C]">{j.persona}</span>
                      </td>
                      <td className="py-3 px-4 align-top text-[#525866] whitespace-nowrap">{j.touchpoint}</td>
                      <td className="py-3 px-4 align-top text-[#525866] max-w-xs">{j.goal}</td>
                      <td className="py-3 px-4 align-top text-[#17191C] max-w-sm">
                        {j.stages.join(' → ')}
                      </td>
                      <td className="py-3 px-4 align-top text-[#6E7687] max-w-[200px]">{j.successMetric}</td>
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
                  <h2 className="text-sm font-semibold text-[#17191C]">
                    Permukaan Aplikasi: <span className="text-[#6F3E1D]">{surface}</span>
                  </h2>
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                    {screens.map((scr) => (
                      <div key={scr.id} className="bg-white border border-[#E4E7EC] rounded-lg p-4 space-y-2.5 text-xs">
                        <div>
                          <p className="font-mono text-[11px] text-[#6F3E1D]">
                            {scr.id} · {scr.route}
                          </p>
                          <h3 className="text-sm font-semibold text-[#17191C] mt-0.5">{scr.title}</h3>
                          <p className="text-[#525866] mt-1">{scr.purpose}</p>
                        </div>
                        <div className="pt-2 border-t border-[#E4E7EC] space-y-1">
                          <p className="font-semibold text-[#17191C]">Widget Utama</p>
                          <ul className="text-[#525866] space-y-0.5">
                            {scr.keyWidgets.map((w, i) => (
                              <li key={i}>· {w}</li>
                            ))}
                          </ul>
                        </div>
                        <div className="pt-2 border-t border-[#E4E7EC] space-y-1 text-[11px]">
                          <p className="text-[#17191C]">
                            <span className="font-semibold">Aksi:</span> {scr.actions.join(' · ')}
                          </p>
                          <p className="text-[#6E7687]">
                            <span className="font-semibold text-[#17191C]">Empty State:</span> {scr.emptyState}
                          </p>
                          <p className="text-[#6E7687]">
                            <span className="font-semibold text-[#17191C]">Error State:</span> {scr.errorState}
                          </p>
                          <p className="text-[#525866]">Role: {scr.roles}</p>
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
          <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E4E7EC]">
              <h2 className="text-sm font-semibold text-[#17191C]">
                Functional &amp; Non-Functional Requirements (12 FR + 11 Dimensi NFR)
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#FAFAFB] border-b border-[#E4E7EC] text-[11px] font-semibold text-[#6E7687]">
                    <th className="py-2.5 px-4">ID · Tipe</th>
                    <th className="py-2.5 px-4">Dimensi</th>
                    <th className="py-2.5 px-4">Kebutuhan</th>
                    <th className="py-2.5 px-4">Kriteria / Metrik</th>
                    <th className="py-2.5 px-4">Prio</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E7EC]">
                  {PHASE4_REQUIREMENTS.map((req) => (
                    <tr key={req.id} className="hover:bg-[#FAFAFB]">
                      <td className="py-2.5 px-4 whitespace-nowrap font-mono">
                        <span className={req.type === 'FR' ? 'text-[#6F3E1D]' : 'text-[#1D4ED8]'}>
                          {req.id}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-[#525866] whitespace-nowrap">{req.dimension}</td>
                      <td className="py-2.5 px-4 max-w-md">
                        <p className="font-semibold text-[#17191C]">{req.title}</p>
                        <p className="text-[#525866] mt-0.5">{req.description}</p>
                      </td>
                      <td className="py-2.5 px-4 text-[#525866] max-w-xs">
                        {req.metricOrCriteria}
                        {req.marker && (
                          <span className="font-mono text-[10px] text-[#B45309] ml-1.5">[{req.marker}]</span>
                        )}
                      </td>
                      <td className="py-2.5 px-4 font-mono font-semibold text-[#17191C] whitespace-nowrap">
                        {req.priority}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E4E7EC]">
              <h2 className="text-sm font-semibold text-[#17191C]">
                User Stories &amp; Acceptance Criteria (Given–When–Then)
              </h2>
            </div>
            <div className="divide-y divide-[#E4E7EC]">
              {PHASE4_USER_STORIES.map((us) => (
                <div key={us.id} className="p-4 space-y-2 text-xs">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="font-mono text-[#6F3E1D] font-semibold">
                      {us.id} · {us.acId} · Epic {us.epicRef}
                    </p>
                  </div>
                  <p className="text-[#17191C]">
                    <span className="font-semibold">As a</span> {us.asA},{' '}
                    <span className="font-semibold">I want</span> {us.iWant},{' '}
                    <span className="font-semibold">so that</span> {us.soThat}.
                  </p>
                  <div className="bg-[#FAFAFB] border border-[#E4E7EC] rounded-md p-3 text-[#525866] grid grid-cols-1 md:grid-cols-3 gap-2">
                    <p><span className="font-mono font-semibold text-[#17191C]">GIVEN</span> {us.given}</p>
                    <p><span className="font-mono font-semibold text-[#17191C]">WHEN</span> {us.when}</p>
                    <p><span className="font-mono font-semibold text-[#17191C]">THEN</span> {us.then}</p>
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
                    ? 'bg-[#17191C] text-white border-[#17191C]'
                    : 'bg-white text-[#525866] border-[#E4E7EC] hover:text-[#17191C]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#FAFAFB] border-b border-[#E4E7EC] text-[11px] font-semibold text-[#6E7687]">
                    <th className="py-2.5 px-4">ID · Nama KPI</th>
                    <th className="py-2.5 px-4">Kategori</th>
                    <th className="py-2.5 px-4">Formula Standar</th>
                    <th className="py-2.5 px-4">Target / Catatan</th>
                    <th className="py-2.5 px-4">Cadence &amp; Owner</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E7EC]">
                  {filteredKpis.map((k) => (
                    <tr key={k.id} className="hover:bg-[#FAFAFB]">
                      <td className="py-2.5 px-4 align-top whitespace-nowrap">
                        <span className="font-mono text-[#6F3E1D] mr-1.5">{k.id}</span>
                        <span className="font-semibold text-[#17191C]">{k.name}</span>
                        <p className="text-[11px] text-[#6E7687]">Satuan: {k.unit}</p>
                      </td>
                      <td className="py-2.5 px-4 align-top text-[#525866] whitespace-nowrap">{k.category}</td>
                      <td className="py-2.5 px-4 align-top font-mono text-[11px] text-[#17191C] max-w-sm">
                        {k.formula}
                      </td>
                      <td className="py-2.5 px-4 align-top text-[#525866] max-w-xs">{k.target}</td>
                      <td className="py-2.5 px-4 align-top text-[11px] text-[#6E7687] whitespace-nowrap">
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
