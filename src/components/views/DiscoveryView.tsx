import { useMemo, useState } from 'react';
import { DISCOVERY_FIELDS } from '../../data/discoveryData';
import { F1_D30_REQUIRED_DISCOVERY_IDS } from '../../utils/handoverGates';
import { ClassificationText } from '../StatusText';
import type { AppState, BusinessScale, FactClassification } from '../../types/bos';

interface DiscoveryViewProps {
  state: AppState;
  onUpdateField: (id: string, value: string, classification: FactClassification) => void;
  onChangeScale: (scale: BusinessScale) => void;
}

const GROUPS = [
  'Semua',
  'Profil & Skala',
  'Produk & Pasar',
  'Keuangan',
  'Operasional & Sistem',
  'Organisasi & Strategi',
] as const;

export function DiscoveryView({ state, onUpdateField, onChangeScale }: DiscoveryViewProps) {
  const [groupFilter, setGroupFilter] = useState<string>('Semua');
  const [onlyPriorityHigh, setOnlyPriorityHigh] = useState(false);

  const filtered = useMemo(() => {
    return DISCOVERY_FIELDS.filter((f) => {
      if (groupFilter !== 'Semua' && f.group !== groupFilter) return false;
      if (onlyPriorityHigh && f.priority !== 'Tinggi') return false;
      return true;
    });
  }, [groupFilter, onlyPriorityHigh]);

  const filledCount = DISCOVERY_FIELDS.filter(
    (f) => (state.discoveryFields[f.id]?.value || '').trim().length > 0
  ).length;
  const requiredFilledCount = F1_D30_REQUIRED_DISCOVERY_IDS.filter(
    (id) => (state.discoveryFields[id]?.value || '').trim().length > 0
  ).length;
  const mismatchIds = DISCOVERY_FIELDS.filter((f) => {
    const entry = state.discoveryFields[f.id];
    const val = (entry?.value || '').trim();
    const cls = entry?.classification || f.classification;
    return val.length === 0 && cls !== 'BELUM TERSEDIA';
  }).map((f) => f.id);
  const faktaCount = DISCOVERY_FIELDS.filter((f) => {
    const entry = state.discoveryFields[f.id];
    return (entry?.value || '').trim().length > 0 && (entry?.classification || f.classification) === 'FAKTA';
  }).length;
  const asumsiCount = DISCOVERY_FIELDS.filter((f) => {
    const entry = state.discoveryFields[f.id];
    return (entry?.value || '').trim().length > 0 && (entry?.classification || f.classification) === 'ASUMSI';
  }).length;
  const validasiCount = DISCOVERY_FIELDS.filter((f) => {
    const entry = state.discoveryFields[f.id];
    return (entry?.value || '').trim().length > 0 && (entry?.classification || f.classification) === 'VALIDASI';
  }).length;

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#D5DADD] rounded-lg p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <p className="text-xs text-[#0064D9] font-medium">Step 1–3 · Tahap Discovery</p>
            <h1 className="text-xl font-bold text-[#1D2D3E] mt-1">
              Kuesioner Discovery Perusahaan (20 Parameter)
            </h1>
            <p className="text-xs text-[#475E75] mt-1 max-w-[70ch]">
              Isi informasi aktual perusahaan yang tersedia. Tandai secara jujur apakah data merupakan [FAKTA], [ASUMSI], [VALIDASI], atau biarkan kosong sebagai [BELUM TERSEDIA]. Semua perubahan tersimpan otomatis di browser.
            </p>
          </div>
          <div className="text-xs text-[#475E75] flex flex-wrap gap-x-4 gap-y-1 shrink-0 font-mono tabular-nums">
            <span>Terisi: <strong className="text-[#1D2D3E]">{filledCount}/20</strong></span>
            <span>Syarat F1-D30: <strong className={requiredFilledCount === F1_D30_REQUIRED_DISCOVERY_IDS.length ? 'text-[#256F3A]' : 'text-[#AA0808]'}>{requiredFilledCount}/{F1_D30_REQUIRED_DISCOVERY_IDS.length}</strong></span>
            <span className="text-[#256F3A]">FAKTA: {faktaCount}</span>
            <span className="text-[#B44B00]">ASUMSI: {asumsiCount}</span>
            <span className="text-[#0064D9]">VALIDASI: {validasiCount}</span>
          </div>
        </div>

        {mismatchIds.length > 0 && (
          <div className="mt-4 pt-3 border-t border-[#D5DADD] flex flex-wrap items-center justify-between gap-2 text-xs">
            <p className="text-[#B44B00]">
              Inkonsistensi terdeteksi pada <span className="font-mono font-semibold">{mismatchIds.join(', ')}</span>: nilai masih kosong namun klasifikasi bukan [BELUM TERSEDIA]. Saat ekspor, sistem otomatis menetapkannya sebagai [BELUM TERSEDIA].
            </p>
            <button
              type="button"
              onClick={() => mismatchIds.forEach((id) => onUpdateField(id, '', 'BELUM TERSEDIA'))}
              className="text-xs font-medium text-[#0064D9] hover:underline whitespace-nowrap cursor-pointer"
            >
              Normalisasi ke [BELUM TERSEDIA]
            </button>
          </div>
        )}

        {/* Business Scale Selector */}
        <div className="mt-5 pt-5 border-t border-[#D5DADD] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#1D2D3E]">Konfigurasi Skala Organisasi Referensi</p>
            <p className="text-xs text-[#556B82]">
              Mempengaruhi bagan organisasi & jumlah jabatan aktif agar tidak terjadi overengineering.
            </p>
          </div>
          <div className="inline-flex items-center gap-1 p-1 bg-[#EAECEE] rounded-md self-start sm:self-auto">
            {(
              [
                { id: 'single', label: 'Single Outlet (1–2)' },
                { id: 'multi', label: 'Multi-Outlet (3–10)' },
                { id: 'enterprise', label: 'Enterprise (>10)' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeScale(opt.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  state.companyScale === opt.id
                    ? 'bg-white text-[#1D2D3E] border border-[#D5DADD]'
                    : 'text-[#475E75] hover:text-[#1D2D3E]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EFEFEF] rounded-md">
          {GROUPS.map((grp) => (
            <button
              key={grp}
              type="button"
              onClick={() => setGroupFilter(grp)}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                groupFilter === grp
                  ? 'bg-white text-[#1D2D3E]'
                  : 'text-[#475E75] hover:text-[#1D2D3E]'
              }`}
            >
              {grp}
            </button>
          ))}
        </div>
        <label className="inline-flex items-center gap-2 text-xs font-medium text-[#475E75] cursor-pointer whitespace-nowrap">
          <input
            type="checkbox"
            checked={onlyPriorityHigh}
            onChange={(e) => setOnlyPriorityHigh(e.target.checked)}
            className="rounded border-[#A9B4BE] accent-[#0064D9]"
          />
          Hanya prioritas Tinggi (berdampak langsung ke sistem)
        </label>
      </div>

      {/* Questions List */}
      <div className="bg-white border border-[#D5DADD] rounded-lg divide-y divide-[#D5DADD]">
        {filtered.map((field) => {
          const entry = state.discoveryFields[field.id];
          const val = entry?.value ?? '';
          const cls: FactClassification = entry?.classification ?? field.classification;

          return (
            <div key={field.id} className="p-5 space-y-3">
              <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#556B82]">
                    <span className="font-mono font-medium text-[#1D2D3E]">
                      {String(field.number).padStart(2, '0')}. {field.id}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{field.group}</span>
                    <span aria-hidden="true">·</span>
                    <span className={field.priority === 'Tinggi' ? 'text-[#0064D9] font-medium' : ''}>
                      Prioritas {field.priority}
                    </span>
                    <span aria-hidden="true">·</span>
                    <ClassificationText classification={cls} />
                  </div>
                  <h3 className="text-sm font-semibold text-[#1D2D3E] mt-1">{field.label}</h3>
                  <p className="text-xs text-[#475E75] mt-0.5">{field.question}</p>
                </div>

                <div className="shrink-0">
                  <select
                    aria-label={`Klasifikasi untuk ${field.label}`}
                    value={cls}
                    onChange={(e) =>
                      onUpdateField(field.id, val, e.target.value as FactClassification)
                    }
                    className="text-xs font-mono border border-[#A9B4BE] rounded-md px-2.5 py-1.5 bg-white text-[#1D2D3E] focus:outline-none focus:border-[#0064D9]"
                  >
                    <option value="BELUM TERSEDIA">[BELUM TERSEDIA]</option>
                    <option value="FAKTA">[FAKTA]</option>
                    <option value="ASUMSI">[ASUMSI]</option>
                    <option value="VALIDASI">[VALIDASI]</option>
                  </select>
                </div>
              </div>

              <textarea
                rows={2}
                value={val}
                placeholder={field.hint}
                onChange={(e) => {
                  const nextVal = e.target.value;
                  const nextCls: FactClassification =
                    nextVal.trim().length > 0 && cls === 'BELUM TERSEDIA'
                      ? 'FAKTA'
                      : nextVal.trim().length === 0
                      ? 'BELUM TERSEDIA'
                      : cls;
                  onUpdateField(field.id, nextVal, nextCls);
                }}
                className="w-full text-sm text-[#1D2D3E] placeholder:text-[#75879A] bg-[#F5F6F7] border border-[#D5DADD] rounded-md px-3 py-2 focus:outline-none focus:bg-white focus:border-[#0064D9] transition-colors"
              />

              <p className="text-[11px] text-[#556B82]">
                Dampak ke desain sistem: {field.systemImpact}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
