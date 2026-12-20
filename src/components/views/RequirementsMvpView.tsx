import { useState } from 'react';
import { BUSINESS_REQUIREMENTS } from '../../data/registriesData';
import { MVP_MODULES, ADR_RECORDS } from '../../data/governanceData';
import { PriorityText } from '../StatusText';
import type { AdrItem, AppState, PriorityLevel } from '../../types/bos';

interface RequirementsMvpViewProps {
  state: AppState;
  onUpdateAdr: (id: string, status: AdrItem['status'], note: string) => void;
}

const ADR_STATUS_OPTIONS: AdrItem['status'][] = [
  'Proposed',
  'Accepted',
  'Needs Review',
  'Superseded',
];

export function RequirementsMvpView({ state, onUpdateAdr }: RequirementsMvpViewProps) {
  const [subTab, setSubTab] = useState<'req' | 'mvp' | 'adr'>('mvp');
  const [moscowFilter, setMoscowFilter] = useState<'Semua' | PriorityLevel>('Semua');

  const filteredReqs = BUSINESS_REQUIREMENTS.filter(
    (r) => moscowFilter === 'Semua' || r.priority === moscowFilter
  );

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#E4E7EC] rounded-lg p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-xs text-[#6F3E1D] font-medium">
              BAB 13, 24 & 26 · F1-D15, F1-D26, F1-D28
            </p>
            <h1 className="text-xl font-bold text-[#17191C] mt-1">
              Kebutuhan Bisnis, Ruang Lingkup MVP & ADR
            </h1>
            <p className="text-xs text-[#525866] mt-1 max-w-[70ch]">
              Prinsip MVP: Minimum Viable Product, Maximum Operational Value. Hanya fitur bernilai operasional langsung yang masuk Fase 2.
            </p>
          </div>
          <div className="inline-flex items-center gap-1 p-1 bg-[#F2F4F7] rounded-md self-start shrink-0">
            <button
              type="button"
              onClick={() => setSubTab('mvp')}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                subTab === 'mvp' ? 'bg-white text-[#17191C]' : 'text-[#525866]'
              }`}
            >
              MVP Scope (12)
            </button>
            <button
              type="button"
              onClick={() => setSubTab('req')}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                subTab === 'req' ? 'bg-white text-[#17191C]' : 'text-[#525866]'
              }`}
            >
              Requirements (15)
            </button>
            <button
              type="button"
              onClick={() => setSubTab('adr')}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                subTab === 'adr' ? 'bg-white text-[#17191C]' : 'text-[#525866]'
              }`}
            >
              ADR (6)
            </button>
          </div>
        </div>
      </div>

      {subTab === 'mvp' && (
        <div className="bg-white border border-[#E4E7EC] rounded-lg divide-y divide-[#E4E7EC]">
          {MVP_MODULES.map((m) => (
            <div key={m.id} className="p-5 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-mono text-[#6F3E1D] font-medium">
                    {m.id} · Dependensi: {m.dependency}
                  </p>
                  <h3 className="text-base font-semibold text-[#17191C] mt-0.5">{m.name}</h3>
                </div>
                <p className="text-xs text-[#6E7687] max-w-md sm:text-right">
                  {m.businessNeed}
                </p>
              </div>
              <p className="text-xs text-[#374151] leading-relaxed">
                <strong>Ruang Lingkup MVP:</strong> {m.mvpScope}
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs pt-1">
                <div>
                  <p className="font-semibold text-[#166534]">Fitur Esensial (Masuk MVP)</p>
                  <ul className="list-disc pl-4 text-[#525866] mt-1 space-y-0.5">
                    {m.essentialFeatures.map((f) => (
                      <li key={f}>{f}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="font-semibold text-[#6E7687]">Di Luar Scope (Ditunda)</p>
                  <ul className="list-disc pl-4 text-[#6E7687] mt-1 space-y-0.5">
                    {m.outOfScope.map((o) => (
                      <li key={o}>{o}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="font-semibold text-[#17191C]">Kriteria Penerimaan & Risiko</p>
                  <p className="text-[#374151] mt-1">{m.acceptanceCriteria}</p>
                  <p className="text-[#B45309] mt-1">Risiko: {m.risk}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {subTab === 'req' && (
        <div className="space-y-4">
          <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#EFEFEF] rounded-md">
            {(
              ['Semua', 'Must Have', 'Should Have', 'Could Have', "Won't Have Yet"] as const
            ).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setMoscowFilter(p)}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  moscowFilter === p ? 'bg-white text-[#17191C]' : 'text-[#525866]'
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
                  <tr className="bg-[#FAFAFB] border-b border-[#E4E7EC]">
                    <th className="px-4 py-2.5 font-semibold text-[#17191C]">ID</th>
                    <th className="px-4 py-2.5 font-semibold text-[#17191C]">Kebutuhan Bisnis</th>
                    <th className="px-4 py-2.5 font-semibold text-[#17191C]">Prioritas</th>
                    <th className="px-4 py-2.5 font-semibold text-[#17191C]">Modul</th>
                    <th className="px-4 py-2.5 font-semibold text-[#17191C]">Acceptance Criteria</th>
                    <th className="px-4 py-2.5 font-semibold text-[#17191C]">Pemilik</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E7EC]">
                  {filteredReqs.map((r) => (
                    <tr key={r.id} className="hover:bg-[#FAFAFB] align-top">
                      <td className="px-4 py-3 font-mono font-semibold text-[#6F3E1D] whitespace-nowrap">
                        {r.id}
                      </td>
                      <td className="px-4 py-3 max-w-xs">
                        <p className="font-medium text-[#17191C]">{r.name}</p>
                        <p className="text-[#525866] mt-0.5">{r.description}</p>
                        <p className="text-[11px] text-[#6E7687] mt-1">{r.businessValue}</p>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <PriorityText priority={r.priority} />
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] text-[#525866] whitespace-nowrap">
                        {r.moduleRef}
                      </td>
                      <td className="px-4 py-3 text-[#374151] max-w-xs">{r.acceptanceCriteria}</td>
                      <td className="px-4 py-3 text-[#525866] whitespace-nowrap">{r.owner}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {subTab === 'adr' && (
        <div className="space-y-4">
          {ADR_RECORDS.map((adr) => {
            const currentStatus = state.adrStatuses?.[adr.id] || adr.status;
            const currentNote = state.adrNotes?.[adr.id] || '';
            return (
              <div
                key={adr.id}
                className="bg-white border border-[#E4E7EC] rounded-lg p-5 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#E4E7EC] pb-3">
                  <div>
                    <p className="text-xs font-mono text-[#6F3E1D] font-semibold">{adr.id}</p>
                    <h3 className="text-base font-semibold text-[#17191C] mt-0.5">{adr.title}</h3>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`text-xs font-medium whitespace-nowrap ${
                        currentStatus === 'Accepted'
                          ? 'text-[#166534]'
                          : currentStatus === 'Needs Review'
                          ? 'text-[#B45309]'
                          : currentStatus === 'Superseded'
                          ? 'text-[#6E7687]'
                          : 'text-[#1D4ED8]'
                      }`}
                    >
                      Status:
                    </span>
                    <select
                      aria-label={`Status ${adr.id}`}
                      value={currentStatus}
                      onChange={(e) =>
                        onUpdateAdr(adr.id, e.target.value as AdrItem['status'], currentNote)
                      }
                      className="text-xs font-medium border border-[#CBD2D9] rounded px-2 py-1 bg-white text-[#17191C] focus:outline-none focus:border-[#6F3E1D]"
                    >
                      {ADR_STATUS_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="space-y-2">
                    <p className="text-[#525866]">
                      <strong className="text-[#17191C]">Konteks:</strong> {adr.context}
                    </p>
                    <p className="text-[#525866]">
                      <strong className="text-[#17191C]">Masalah:</strong> {adr.problem}
                    </p>
                    <div>
                      <p className="font-semibold text-[#17191C]">Opsi yang Dipertimbangkan:</p>
                      <ul className="list-disc pl-4 text-[#525866] mt-0.5 space-y-0.5">
                        {adr.options.map((o) => (
                          <li key={o}>{o}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <p className="text-[#17191C]">
                      <strong>Keputusan:</strong> {adr.decision}
                    </p>
                    <p className="text-[#525866]">
                      <strong className="text-[#17191C]">Alasan:</strong> {adr.reasoning}
                    </p>
                    <p className="text-[#525866]">
                      <strong className="text-[#17191C]">Konsekuensi:</strong> {adr.consequences}
                    </p>
                    <p className="text-[#B45309]">
                      <strong>Risiko:</strong> {adr.risks}
                    </p>
                  </div>
                </div>
                <div className="pt-2 border-t border-[#E4E7EC]">
                  <label className="block text-[11px] text-[#6E7687] mb-1">
                    Catatan Validasi / Tindak Lanjut {adr.id}
                  </label>
                  <input
                    type="text"
                    value={currentNote}
                    onChange={(e) => onUpdateAdr(adr.id, currentStatus, e.target.value)}
                    placeholder="Contoh: Menunggu audit kesiapan tim teknis & estimasi biaya cloud..."
                    className="w-full text-xs text-[#374151] bg-[#FAFAFB] border border-[#E4E7EC] rounded px-2.5 py-1.5 focus:outline-none focus:bg-white focus:border-[#6F3E1D]"
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
