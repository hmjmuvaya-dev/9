import { useState } from 'react';
import {
  INTERNAL_CONTROLS,
  RISK_REGISTER,
  KPI_REGISTRY,
} from '../../data/governanceData';
import { RiskLevelText } from '../StatusText';

export function ControlsRisksKpiView() {
  const [subTab, setSubTab] = useState<'controls' | 'risks' | 'kpi'>('controls');
  const [kpiCategory, setKpiCategory] = useState<string>('Semua');

  const filteredKpis = KPI_REGISTRY.filter(
    (k) => kpiCategory === 'Semua' || k.category === kpiCategory
  );

  const getCellRisks = (impact: number, likelihood: number) =>
    RISK_REGISTER.filter((r) => r.impact === impact && r.likelihood === likelihood);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#E4E7EC] rounded-lg p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-xs text-[#6F3E1D] font-medium">
              BAB 21–23 · F1-D23, F1-D24 & F1-D25
            </p>
            <h1 className="text-xl font-bold text-[#17191C] mt-1">
              Kontrol Internal, Risk Register & KPI Framework
            </h1>
            <p className="text-xs text-[#525866] mt-1 max-w-[70ch]">
              Pertahanan tiga lapis (Preventif, Detektif, Korektif), peta 11 risiko utama, serta 25 definisi KPI baku tanpa target angka sembarangan sebelum baseline tersedia.
            </p>
          </div>
          <div className="inline-flex items-center gap-1 p-1 bg-[#F2F4F7] rounded-md self-start shrink-0">
            <button
              type="button"
              onClick={() => setSubTab('controls')}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                subTab === 'controls' ? 'bg-white text-[#17191C]' : 'text-[#525866]'
              }`}
            >
              Kontrol Internal (10)
            </button>
            <button
              type="button"
              onClick={() => setSubTab('risks')}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                subTab === 'risks' ? 'bg-white text-[#17191C]' : 'text-[#525866]'
              }`}
            >
              Risk Register (11)
            </button>
            <button
              type="button"
              onClick={() => setSubTab('kpi')}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                subTab === 'kpi' ? 'bg-white text-[#17191C]' : 'text-[#525866]'
              }`}
            >
              KPI Registry (25)
            </button>
          </div>
        </div>
      </div>

      {subTab === 'controls' && (
        <div className="bg-white border border-[#E4E7EC] rounded-lg divide-y divide-[#E4E7EC]">
          {INTERNAL_CONTROLS.map((ctl) => (
            <div key={ctl.id} className="p-5 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-mono text-[#6F3E1D] font-semibold">
                    {ctl.id} · Pemilik: {ctl.responsible}
                  </p>
                  <h3 className="text-base font-semibold text-[#17191C] mt-0.5">{ctl.area}</h3>
                </div>
                <p className="text-xs text-[#6E7687] sm:text-right">
                  Pemantauan: {ctl.monitoring}
                </p>
              </div>
              <p className="text-xs text-[#525866]">
                <strong className="text-[#17191C]">Risiko:</strong> {ctl.risk}{' '}
                <strong className="text-[#17191C]">Tujuan:</strong> {ctl.objective}
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs pt-1">
                <div>
                  <p className="font-semibold text-[#166534]">Kontrol Preventif</p>
                  <p className="text-[#525866] mt-0.5 leading-relaxed">{ctl.preventive}</p>
                </div>
                <div>
                  <p className="font-semibold text-[#1D4ED8]">Kontrol Detektif</p>
                  <p className="text-[#525866] mt-0.5 leading-relaxed">{ctl.detective}</p>
                </div>
                <div>
                  <p className="font-semibold text-[#B45309]">Kontrol Korektif</p>
                  <p className="text-[#525866] mt-0.5 leading-relaxed">{ctl.corrective}</p>
                </div>
              </div>
              <p className="text-[11px] text-[#6E7687]">Bukti Audit: {ctl.evidence}</p>
            </div>
          ))}
        </div>
      )}

      {subTab === 'risks' && (
        <div className="space-y-6">
          {/* Compact 5x5 Heatmap */}
          <div className="bg-white border border-[#E4E7EC] rounded-lg p-5">
            <h2 className="text-sm font-semibold text-[#17191C] mb-1">
              Peta Risiko 5×5 (Dampak vs Kemungkinan)
            </h2>
            <p className="text-xs text-[#6E7687] mb-4">
              Skala 1 (Rendah) sampai 5 (Sangat Tinggi). Kode risiko ditampilkan langsung pada setiap sel.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full max-w-2xl border-collapse text-xs">
                <thead>
                  <tr>
                    <th className="p-2 text-left text-[#6E7687] font-normal">Dampak \ Peluang</th>
                    {[1, 2, 3, 4, 5].map((l) => (
                      <th key={l} className="p-2 text-center font-mono text-[#525866] border border-[#E4E7EC] bg-[#FAFAFB]">
                        L{l}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[5, 4, 3, 2, 1].map((imp) => (
                    <tr key={imp}>
                      <td className="p-2 font-mono text-[#525866] border border-[#E4E7EC] bg-[#FAFAFB] whitespace-nowrap">
                        I{imp}
                      </td>
                      {[1, 2, 3, 4, 5].map((lik) => {
                        const score = imp * lik;
                        const items = getCellRisks(imp, lik);
                        const bg =
                          score >= 20
                            ? 'bg-[#FEE2E2]'
                            : score >= 12
                            ? 'bg-[#FFEDD5]'
                            : score >= 6
                            ? 'bg-[#FEF9C3]'
                            : 'bg-[#F0FDF4]';
                        return (
                          <td
                            key={lik}
                            className={`p-2 border border-[#E4E7EC] text-center align-middle h-14 w-24 ${bg}`}
                          >
                            {items.length > 0 ? (
                              <div className="flex flex-col gap-0.5 font-mono text-[11px] font-semibold text-[#17191C]">
                                {items.map((it) => (
                                  <span key={it.id}>{it.id}</span>
                                ))}
                              </div>
                            ) : (
                              <span className="text-[#98A2B3]">—</span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#FAFAFB] border-b border-[#E4E7EC]">
                    <th className="px-4 py-2.5 font-semibold text-[#17191C]">ID</th>
                    <th className="px-4 py-2.5 font-semibold text-[#17191C]">Risiko & Penyebab</th>
                    <th className="px-4 py-2.5 font-semibold text-[#17191C] text-right">I × L</th>
                    <th className="px-4 py-2.5 font-semibold text-[#17191C]">Level</th>
                    <th className="px-4 py-2.5 font-semibold text-[#17191C]">Mitigasi</th>
                    <th className="px-4 py-2.5 font-semibold text-[#17191C]">Owner</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E7EC]">
                  {RISK_REGISTER.map((r) => (
                    <tr key={r.id} className="hover:bg-[#FAFAFB] align-top">
                      <td className="px-4 py-3 font-mono font-semibold text-[#6F3E1D] whitespace-nowrap">
                        {r.id}
                      </td>
                      <td className="px-4 py-3 max-w-xs">
                        <p className="text-[11px] text-[#6E7687]">{r.category}</p>
                        <p className="font-semibold text-[#17191C]">{r.name}</p>
                        <p className="text-[#525866] mt-0.5">{r.description}</p>
                        <p className="text-[11px] text-[#6E7687] mt-1">Akar: {r.rootCause}</p>
                      </td>
                      <td className="px-4 py-3 font-mono tabular-nums text-right text-[#17191C] whitespace-nowrap">
                        {r.impact} × {r.likelihood} = {r.impact * r.likelihood}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <RiskLevelText level={r.level} />
                      </td>
                      <td className="px-4 py-3 text-[#374151] max-w-xs">
                        {r.mitigation}
                        <p className="text-[11px] text-[#6E7687] mt-1">Pantau: {r.monitoring}</p>
                      </td>
                      <td className="px-4 py-3 text-[#525866] whitespace-nowrap">{r.owner}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {subTab === 'kpi' && (
        <div className="space-y-4">
          <div className="bg-[#FAFAFB] border border-[#E4E7EC] rounded-md px-4 py-3 text-xs text-[#525866]">
            <strong className="text-[#17191C]">Prinsip Baseline KPI:</strong> Tidak ada target angka yang dikarang pada Fase 1. Target resmi ditetapkan setelah tersedia data aktual 1–3 bulan pertama.
          </div>

          <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#EFEFEF] rounded-md">
            {[
              'Semua',
              'Sales',
              'Financial',
              'Inventory',
              'Operational',
              'Human Resource',
              'Customer',
            ].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setKpiCategory(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  kpiCategory === cat ? 'bg-white text-[#17191C]' : 'text-[#525866]'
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
                  <tr className="bg-[#FAFAFB] border-b border-[#E4E7EC]">
                    <th className="px-4 py-2.5 font-semibold text-[#17191C]">KPI ID</th>
                    <th className="px-4 py-2.5 font-semibold text-[#17191C]">Nama KPI & Definisi</th>
                    <th className="px-4 py-2.5 font-semibold text-[#17191C]">Rumus</th>
                    <th className="px-4 py-2.5 font-semibold text-[#17191C]">Sumber Data</th>
                    <th className="px-4 py-2.5 font-semibold text-[#17191C]">Frekuensi</th>
                    <th className="px-4 py-2.5 font-semibold text-[#17191C]">Owner</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E7EC]">
                  {filteredKpis.map((k) => (
                    <tr key={k.id} className="hover:bg-[#FAFAFB] align-top">
                      <td className="px-4 py-3 font-mono font-semibold text-[#6F3E1D] whitespace-nowrap">
                        {k.id}
                      </td>
                      <td className="px-4 py-3 max-w-xs">
                        <p className="text-[11px] text-[#6E7687]">{k.category} · {k.reportingLevel}</p>
                        <p className="font-semibold text-[#17191C]">{k.name}</p>
                        <p className="text-[#525866] mt-0.5">{k.definition}</p>
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] text-[#374151] max-w-xs">
                        {k.formula}
                      </td>
                      <td className="px-4 py-3 text-[#525866]">{k.dataSource}</td>
                      <td className="px-4 py-3 text-[#525866] whitespace-nowrap">{k.frequency}</td>
                      <td className="px-4 py-3 text-[#525866] whitespace-nowrap">{k.owner}</td>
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
