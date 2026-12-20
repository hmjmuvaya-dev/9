import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { DELIVERABLES_DATA } from '../../data/deliverablesData';
import { BLUEPRINT_DIAGRAMS } from '../../data/diagramsData';
import { MermaidDiagram } from '../MermaidDiagram';
import { DeliverableStatusText } from '../StatusText';
import type { AppState, DeliverableStatus } from '../../types/bos';

interface BlueprintViewProps {
  state: AppState;
  onUpdateStatus: (code: string, status: DeliverableStatus) => void;
}

const ALL_STATUSES: DeliverableStatus[] = [
  'Not Started',
  'In Progress',
  'Completed',
  'Needs Validation',
  'Blocked',
];

export function BlueprintView({ state, onUpdateStatus }: BlueprintViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('Semua');
  const [selectedCode, setSelectedCode] = useState<string>('F1-D01');

  const filteredList = useMemo(() => {
    const q = search.trim().toLowerCase();
    return DELIVERABLES_DATA.filter((d) => {
      const st = state.deliverableStatuses[d.code] || d.defaultStatus;
      if (statusFilter !== 'Semua' && st !== statusFilter) return false;
      if (q) {
        return (
          d.code.toLowerCase().includes(q) ||
          d.title.toLowerCase().includes(q) ||
          d.bab.toLowerCase().includes(q) ||
          d.stage.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [search, statusFilter, state.deliverableStatuses]);

  const active =
    DELIVERABLES_DATA.find((d) => d.code === selectedCode) || DELIVERABLES_DATA[0];
  const activeStatus = state.deliverableStatuses[active.code] || active.defaultStatus;

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#E4E7EC] rounded-lg p-6">
        <p className="text-xs text-[#6F3E1D] font-medium">Master Deliverable Registry</p>
        <h1 className="text-xl font-bold text-[#17191C] mt-1">
          30 Dokumen Deliverable Fase 1 (F1-D01 s.d. F1-D30)
        </h1>
        <p className="text-xs text-[#525866] mt-1 max-w-[70ch]">
          Pilih dokumen di panel kiri untuk membaca isi lengkap, tabel terstruktur, diagram arsitektur Mermaid, serta memperbarui status persetujuan.
        </p>

        <div className="mt-4 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-[#6E7687] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari kode (F1-D05), judul, atau bab..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-[#FAFAFB] border border-[#E4E7EC] rounded-md text-[#17191C] focus:outline-none focus:bg-white focus:border-[#6F3E1D]"
            />
          </div>
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F2F4F7] rounded-md self-start">
            {['Semua', ...ALL_STATUSES].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  statusFilter === st
                    ? 'bg-white text-[#17191C]'
                    : 'text-[#525866] hover:text-[#17191C]'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left List */}
        <div className="lg:col-span-4 bg-white border border-[#E4E7EC] rounded-lg overflow-hidden lg:max-h-[760px] lg:overflow-y-auto divide-y divide-[#E4E7EC]">
          {filteredList.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#6E7687]">
              Tidak ada dokumen yang cocok dengan filter saat ini.
            </div>
          ) : (
            filteredList.map((d) => {
              const st = state.deliverableStatuses[d.code] || d.defaultStatus;
              const isSelected = d.code === active.code;
              return (
                <button
                  key={d.code}
                  type="button"
                  onClick={() => setSelectedCode(d.code)}
                  className={`w-full text-left px-4 py-3 transition-colors cursor-pointer ${
                    isSelected ? 'bg-[#F7F1EC]' : 'hover:bg-[#FAFAFB]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-medium text-[#6F3E1D]">
                      {d.code}
                    </span>
                    <DeliverableStatusText status={st} />
                  </div>
                  <p className="text-sm font-medium text-[#17191C] mt-0.5 leading-snug">
                    {d.title}
                  </p>
                  <p className="text-[11px] text-[#6E7687] mt-0.5">
                    {d.bab} · {d.stage}
                  </p>
                </button>
              );
            })
          )}
        </div>

        {/* Right Reader */}
        <div className="lg:col-span-8 bg-white border border-[#E4E7EC] rounded-lg p-6 md:p-8 space-y-6">
          <div className="border-b border-[#E4E7EC] pb-5 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs text-[#6E7687]">
                <span className="font-mono font-medium text-[#6F3E1D]">{active.code}</span>
                <span className="mx-1.5" aria-hidden="true">·</span>
                {active.part}
                <span className="mx-1.5" aria-hidden="true">·</span>
                {active.bab}
              </p>
              <h2 className="text-2xl font-bold text-[#17191C] mt-1">{active.title}</h2>
              <p className="text-sm text-[#525866] mt-2 leading-relaxed max-w-[68ch]">
                {active.summary}
              </p>
              <p className="text-xs text-[#6E7687] mt-3">
                Tahap: {active.stage} · Pemilik: {active.owner} · Ketergantungan:{' '}
                {active.dependencies.join(', ')}
              </p>
            </div>
            <div className="shrink-0">
              <label className="block text-[11px] text-[#6E7687] mb-1">Status Dokumen</label>
              <select
                value={activeStatus}
                onChange={(e) =>
                  onUpdateStatus(active.code, e.target.value as DeliverableStatus)
                }
                className="text-xs font-medium border border-[#CBD2D9] rounded-md px-3 py-1.5 bg-white text-[#17191C] focus:outline-none focus:border-[#6F3E1D]"
              >
                {ALL_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-8">
            {active.sections.map((sec) => {
              const diagram = sec.diagramId
                ? BLUEPRINT_DIAGRAMS.find((dg) => dg.id === sec.diagramId)
                : undefined;

              return (
                <section key={sec.heading} className="space-y-4">
                  <h3 className="text-base font-semibold text-[#17191C]">{sec.heading}</h3>
                  {sec.content.map((p, idx) => (
                    <p
                      key={idx}
                      className="text-sm text-[#374151] leading-relaxed max-w-[72ch]"
                    >
                      {p}
                    </p>
                  ))}

                  {sec.callout && (
                    <div className="bg-[#FAFAFB] border border-[#E4E7EC] rounded-md p-4">
                      <p className="text-[11px] font-mono font-semibold text-[#6F3E1D] mb-1">
                        {sec.callout.label}
                      </p>
                      <p className="text-xs text-[#525866] leading-relaxed">{sec.callout.text}</p>
                    </div>
                  )}

                  {sec.table && (
                    <div className="overflow-x-auto border border-[#E4E7EC] rounded-md">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-[#FAFAFB] border-b border-[#E4E7EC]">
                            {sec.table.headers.map((h, i) => (
                              <th
                                key={h}
                                className={`px-3.5 py-2.5 font-semibold text-[#17191C] whitespace-nowrap ${
                                  sec.table?.numericCols?.includes(i) ? 'text-right' : ''
                                }`}
                              >
                                {h}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E4E7EC]">
                          {sec.table.rows.map((row, rIdx) => (
                            <tr key={rIdx} className="hover:bg-[#FAFAFB]">
                              {row.map((cell, cIdx) => (
                                <td
                                  key={cIdx}
                                  className={`px-3.5 py-2.5 text-[#374151] align-top ${
                                    sec.table?.numericCols?.includes(cIdx)
                                      ? 'text-right font-mono tabular-nums'
                                      : ''
                                  } ${cIdx === 0 ? 'font-medium text-[#17191C]' : ''}`}
                                >
                                  {cell}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {diagram && <MermaidDiagram diagram={diagram} compact />}
                </section>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
