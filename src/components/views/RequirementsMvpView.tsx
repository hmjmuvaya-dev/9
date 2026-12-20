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
      <div className="bg-white border border-[#D5DADD] rounded-lg p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-xs text-[#0064D9] font-medium">
              BAB 13, 24 & 26 · F1-D15, F1-D26, F1-D28
            </p>
            <h1 className="text-xl font-bold text-[#1D2D3E] mt-1">
              Kebutuhan Bisnis, Ruang Lingkup MVP & ADR
            </h1>
            <p className="text-xs text-[#475E75] mt-1 max-w-[70ch]">
              Prinsip MVP: Minimum Viable Product, Maximum Operational Value. Hanya fitur bernilai operasional langsung yang masuk Fase 2.
            </p>
          </div>
          <div className="inline-flex items-center gap-1 p-1 bg-[#EAECEE] rounded-md self-start shrink-0">
            <button
              type="button"
              onClick={() => setSubTab('mvp')}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                subTab === 'mvp' ? 'bg-white text-[#1D2D3E]' : 'text-[#475E75]'
              }`}
            >
              MVP Scope (12)
            </button>
            <button
              type="button"
              onClick={() => setSubTab('req')}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                subTab === 'req' ? 'bg-white text-[#1D2D3E]' : 'text-[#475E75]'
              }`}
            >
              Requirements (15)
            </button>
            <button
              type="button"
              onClick={() => setSubTab('adr')}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                subTab === 'adr' ? 'bg-white text-[#1D2D3E]' : 'text-[#475E75]'
              }`}
            >
              ADR (6)
            </button>
          </div>
        </div>
      </div>

      {subTab === 'mvp' && (
        <div className="bg-white border border-[#D5DADD] rounded-lg divide-y divide-[#D5DADD]">
          {MVP_MODULES.map((m) => (
            <div key={m.id} className="p-5 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-mono text-[#0064D9] font-medium">
                    {m.id} · Dependensi: {m.dependency}
                  </p>
                  <h3 className="text-base font-semibold text-[#1D2D3E] mt-0.5">{m.name}</h3>
                </div>
                <p className="text-xs text-[#556B82] max-w-md sm:text-right">
                  {m.businessNeed}
                </p>
              </div>
              <p className="text-xs text-[#2B3C4E] leading-relaxed">
                <strong>Ruang Lingkup MVP:</strong> {m.mvpScope}
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs pt-1">
                <div>
                  <p className="font-semibold text-[#256F3A]">Fitur Esensial (Masuk MVP)</p>
                  <ul className="list-disc pl-4 text-[#475E75] mt-1 space-y-0.5">
                    {m.essentialFeatures.map((f) => (
                      <li key={f}>{f}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="font-semibold text-[#556B82]">Di Luar Scope (Ditunda)</p>
                  <ul className="list-disc pl-4 text-[#556B82] mt-1 space-y-0.5">
                    {m.outOfScope.map((o) => (
                      <li key={o}>{o}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="font-semibold text-[#1D2D3E]">Kriteria Penerimaan & Risiko</p>
                  <p className="text-[#2B3C4E] mt-1">{m.acceptanceCriteria}</p>
                  <p className="text-[#B44B00] mt-1">Risiko: {m.risk}</p>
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
                  moscowFilter === p ? 'bg-white text-[#1D2D3E]' : 'text-[#475E75]'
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
                  <tr className="bg-[#F5F6F7] border-b border-[#D5DADD]">
                    <th className="px-4 py-2.5 font-semibold text-[#1D2D3E]">ID</th>
                    <th className="px-4 py-2.5 font-semibold text-[#1D2D3E]">Kebutuhan Bisnis</th>
                    <th className="px-4 py-2.5 font-semibold text-[#1D2D3E]">Prioritas</th>
                    <th className="px-4 py-2.5 font-semibold text-[#1D2D3E]">Modul</th>
                    <th className="px-4 py-2.5 font-semibold text-[#1D2D3E]">Acceptance Criteria</th>
                    <th className="px-4 py-2.5 font-semibold text-[#1D2D3E]">Pemilik</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D5DADD]">
                  {filteredReqs.map((r) => (
                    <tr key={r.id} className="hover:bg-[#F5F6F7] align-top">
                      <td className="px-4 py-3 font-mono font-semibold text-[#0064D9] whitespace-nowrap">
                        {r.id}
                      </td>
                      <td className="px-4 py-3 max-w-xs">
                        <p className="font-medium text-[#1D2D3E]">{r.name}</p>
                        <p className="text-[#475E75] mt-0.5">{r.description}</p>
                        <p className="text-[11px] text-[#556B82] mt-1">{r.businessValue}</p>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <PriorityText priority={r.priority} />
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] text-[#475E75] whitespace-nowrap">
                        {r.moduleRef}
                      </td>
                      <td className="px-4 py-3 text-[#2B3C4E] max-w-xs">{r.acceptanceCriteria}</td>
                      <td className="px-4 py-3 text-[#475E75] whitespace-nowrap">{r.owner}</td>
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
                className="bg-white border border-[#D5DADD] rounded-lg p-5 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#D5DADD] pb-3">
                  <div>
                    <p className="text-xs font-mono text-[#0064D9] font-semibold">{adr.id}</p>
                    <h3 className="text-base font-semibold text-[#1D2D3E] mt-0.5">{adr.title}</h3>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`text-xs font-medium whitespace-nowrap ${
                        currentStatus === 'Accepted'
                          ? 'text-[#256F3A]'
                          : currentStatus === 'Needs Review'
                          ? 'text-[#B44B00]'
                          : currentStatus === 'Superseded'
                          ? 'text-[#556B82]'
                          : 'text-[#0064D9]'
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
                      className="text-xs font-medium border border-[#A9B4BE] rounded px-2 py-1 bg-white text-[#1D2D3E] focus:outline-none focus:border-[#0064D9]"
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
                    <p className="text-[#475E75]">
                      <strong className="text-[#1D2D3E]">Konteks:</strong> {adr.context}
                    </p>
                    <p className="text-[#475E75]">
                      <strong className="text-[#1D2D3E]">Masalah:</strong> {adr.problem}
                    </p>
                    <div>
                      <p className="font-semibold text-[#1D2D3E]">Opsi yang Dipertimbangkan:</p>
                      <ul className="list-disc pl-4 text-[#475E75] mt-0.5 space-y-0.5">
                        {adr.options.map((o) => (
                          <li key={o}>{o}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <p className="text-[#1D2D3E]">
                      <strong>Keputusan:</strong> {adr.decision}
                    </p>
                    <p className="text-[#475E75]">
                      <strong className="text-[#1D2D3E]">Alasan:</strong> {adr.reasoning}
                    </p>
                    <p className="text-[#475E75]">
                      <strong className="text-[#1D2D3E]">Konsekuensi:</strong> {adr.consequences}
                    </p>
                    <p className="text-[#B44B00]">
                      <strong>Risiko:</strong> {adr.risks}
                    </p>
                  </div>
                </div>
                <div className="pt-2 border-t border-[#D5DADD]">
                  <label className="block text-[11px] text-[#556B82] mb-1">
                    Catatan Validasi / Tindak Lanjut {adr.id}
                  </label>
                  <input
                    type="text"
                    value={currentNote}
                    onChange={(e) => onUpdateAdr(adr.id, currentStatus, e.target.value)}
                    placeholder="Contoh: Menunggu audit kesiapan tim teknis & estimasi biaya cloud..."
                    className="w-full text-xs text-[#2B3C4E] bg-[#F5F6F7] border border-[#D5DADD] rounded px-2.5 py-1.5 focus:outline-none focus:bg-white focus:border-[#0064D9]"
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
