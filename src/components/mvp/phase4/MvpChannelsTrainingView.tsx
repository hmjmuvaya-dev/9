import { useCallback, useEffect, useState } from 'react';
import { Award, GraduationCap, RefreshCw, Share2 } from 'lucide-react';
import { authFetch } from '../../../lib/firebase';
import { formatIdr, formatPct } from '../../../utils/mvpFormat';

export function MvpChannelsTrainingView() {
  const [chData, setChData] = useState<any>(null);
  const [trData, setTrData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Channel mapping form
  const [mapChannelId, setMapChannelId] = useState('');
  const [mapProductId, setMapProductId] = useState('');
  const [mapPrice, setMapPrice] = useState('');

  // Training enrollment form
  const [enProgramId, setEnProgramId] = useState('');
  const [enEmployeeId, setEnEmployeeId] = useState('');

  const flash = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 4000);
  };

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [cRes, tRes] = await Promise.all([
        authFetch('/api/channels'),
        authFetch('/api/training/overview'),
      ]);
      const [cJson, tJson] = await Promise.all([cRes.json(), tRes.json()]);
      if (cRes.ok) {
        setChData(cJson);
        if (!mapChannelId && cJson.channels?.[0]) setMapChannelId(String(cJson.channels[0].id));
        if (!mapProductId && cJson.products?.[0]) setMapProductId(String(cJson.products[0].id));
      }
      if (tRes.ok) {
        setTrData(tJson);
        if (!enProgramId && tJson.programs?.[0]) setEnProgramId(String(tJson.programs[0].id));
        if (!enEmployeeId && tJson.employees?.[0]) setEnEmployeeId(String(tJson.employees[0].id));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data.');
    } finally {
      setLoading(false);
    }
  }, [mapChannelId, mapProductId, enProgramId, enEmployeeId]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleMapProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await authFetch('/api/channels/mappings', {
      method: 'POST',
      body: JSON.stringify({
        channelId: Number(mapChannelId),
        productId: Number(mapProductId),
        channelPrice: Number(mapPrice),
      }),
    });
    const json = await res.json();
    if (!res.ok) { setError(json.error || 'Gagal menyimpan mapping harga.'); return; }
    setMapPrice('');
    flash('Harga kanal berhasil diperbarui.');
    void load();
  };

  const handleEnroll = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await authFetch('/api/training/enrollments', {
      method: 'POST',
      body: JSON.stringify({
        programId: Number(enProgramId),
        employeeId: Number(enEmployeeId),
      }),
    });
    const json = await res.json();
    if (!res.ok) { setError(json.error || 'Gagal mendaftarkan peserta.'); return; }
    flash('Karyawan berhasil ditugaskan ke program training.');
    void load();
  };

  const handleScore = async (id: number) => {
    const res = await authFetch(`/api/training/enrollments/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ score: 90 }),
    });
    if (res.ok) {
      flash('Nilai kelulusan 90 dicatat dan sertifikat diterbitkan.');
      void load();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#17191C]">
            Sales Channels (M21) &amp; Training Karyawan (M17)
          </h1>
          <p className="text-xs text-[#6E7687] mt-1">
            Pengelolaan kanal penjualan (Direct &amp; Delivery), komisi platform, mapping harga bersih, serta kurikulum sertifikasi kompetensi.
          </p>
        </div>
        <button type="button" onClick={() => void load()} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-[#E4E7EC] rounded-md cursor-pointer self-start">
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Muat Ulang
        </button>
      </div>

      {error && <div className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-md text-xs text-[#B91C1C]">{error}</div>}
      {notice && <div className="p-3 bg-[#F0FDFA] border border-[#99F6E4] rounded-md text-xs text-[#0F766E]">{notice}</div>}

      {/* M21 Sales Channels */}
      {chData && (
        <div className="space-y-4">
          <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
            <div className="px-4 py-3 border-b border-[#E4E7EC] text-sm font-semibold flex items-center gap-2">
              <Share2 className="w-4 h-4 text-[#6F3E1D]" /> Daftar Kanal Penjualan &amp; Komisi (M21)
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-[#F7F8FA] text-[#6E7687] border-b border-[#E4E7EC]">
                  <tr>
                    <th className="text-left px-4 py-2.5">Kode</th>
                    <th className="text-left px-4 py-2.5">Nama Kanal</th>
                    <th className="text-left px-4 py-2.5">Tipe</th>
                    <th className="text-right px-4 py-2.5">Komisi</th>
                    <th className="text-right px-4 py-2.5">Markup</th>
                    <th className="text-left px-4 py-2.5">Adapter</th>
                    <th className="text-right px-4 py-2.5">Produk Terpetakan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2F4F7]">
                  {chData.channels.map((ch: any) => (
                    <tr key={ch.id}>
                      <td className="px-4 py-2.5 font-mono text-[11px]">{ch.code}</td>
                      <td className="px-4 py-2.5 font-medium">{ch.name}</td>
                      <td className="px-4 py-2.5 capitalize">{ch.channelType}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums">{formatPct(Number(ch.commissionPct))}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums">{formatPct(Number(ch.markupPct))}</td>
                      <td className="px-4 py-2.5 capitalize text-[#525866]">{ch.adapterStatus}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums">{ch.mappedCount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <form onSubmit={(e) => void handleMapProduct(e)} className="bg-white border border-[#E4E7EC] rounded-lg p-4 flex flex-wrap items-end gap-3">
            <div className="text-xs font-semibold w-full">Mapping Harga Produk per Kanal</div>
            <select value={mapChannelId} onChange={(e) => setMapChannelId(e.target.value)} className="px-2.5 py-1.5 text-xs border border-[#E4E7EC] rounded-md">
              {chData.channels.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <select value={mapProductId} onChange={(e) => setMapProductId(e.target.value)} className="px-2.5 py-1.5 text-xs border border-[#E4E7EC] rounded-md">
              {chData.products.map((p: any) => <option key={p.id} value={p.id}>{p.sku} · {p.name} ({formatIdr(Number(p.sellingPrice))})</option>)}
            </select>
            <input type="number" placeholder="Harga Kanal (Rp)" value={mapPrice} onChange={(e) => setMapPrice(e.target.value)} className="px-2.5 py-1.5 text-xs border border-[#E4E7EC] rounded-md" required />
            <button type="submit" className="px-3 py-1.5 text-xs font-semibold text-white bg-[#6F3E1D] rounded-md cursor-pointer">Simpan Mapping</button>
          </form>
        </div>
      )}

      {/* M17 Training & Competency */}
      {trData && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white border border-[#E4E7EC] rounded-lg p-4">
              <p className="text-[11px] text-[#6E7687]">Program Aktif</p>
              <p className="text-lg font-bold tabular-nums mt-1">{trData.summary.totalPrograms}</p>
            </div>
            <div className="bg-white border border-[#E4E7EC] rounded-lg p-4">
              <p className="text-[11px] text-[#6E7687]">Total Peserta</p>
              <p className="text-lg font-bold tabular-nums mt-1">{trData.summary.totalEnrollments}</p>
            </div>
            <div className="bg-white border border-[#E4E7EC] rounded-lg p-4">
              <p className="text-[11px] text-[#6E7687]">Tersertifikasi</p>
              <p className="text-lg font-bold tabular-nums text-[#0F766E] mt-1">{trData.summary.passedCount}</p>
            </div>
            <div className="bg-white border border-[#E4E7EC] rounded-lg p-4">
              <p className="text-[11px] text-[#6E7687]">Completion Rate</p>
              <p className="text-lg font-bold tabular-nums text-[#6F3E1D] mt-1">{formatPct(trData.summary.completionRatePct)}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
              <div className="px-4 py-3 border-b border-[#E4E7EC] text-sm font-semibold flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-[#6F3E1D]" /> Program Kurikulum (M17)
              </div>
              <div className="divide-y divide-[#F2F4F7] text-xs">
                {trData.programs.map((p: any) => (
                  <div key={p.id} className="p-3.5">
                    <p className="font-semibold text-[#17191C]">{p.title}</p>
                    <p className="text-[#6E7687] mt-0.5">{p.code} · {p.category} · {p.durationHours} jam · Lulus ≥ {p.passingScore}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white border border-[#E4E7EC] rounded-lg p-4 space-y-3">
              <h3 className="text-sm font-semibold flex items-center gap-2"><Award className="w-4 h-4 text-[#6F3E1D]" /> Penugasan &amp; Sertifikasi Karyawan</h3>
              {trData.employees.length > 0 ? (
                <form onSubmit={(e) => void handleEnroll(e)} className="flex flex-wrap gap-2">
                  <select value={enProgramId} onChange={(e) => setEnProgramId(e.target.value)} className="px-2.5 py-1.5 text-xs border border-[#E4E7EC] rounded-md">
                    {trData.programs.map((p: any) => <option key={p.id} value={p.id}>{p.title}</option>)}
                  </select>
                  <select value={enEmployeeId} onChange={(e) => setEnEmployeeId(e.target.value)} className="px-2.5 py-1.5 text-xs border border-[#E4E7EC] rounded-md">
                    {trData.employees.map((em: any) => <option key={em.id} value={em.id}>{em.fullName}</option>)}
                  </select>
                  <button type="submit" className="px-3 py-1.5 text-xs font-semibold text-white bg-[#6F3E1D] rounded-md cursor-pointer">Tugaskan</button>
                </form>
              ) : (
                <p className="text-xs text-[#6E7687]">Tambahkan data karyawan di modul HRIS terlebih dahulu untuk menugaskan pelatihan.</p>
              )}
              <div className="divide-y divide-[#F2F4F7] text-xs max-h-48 overflow-y-auto">
                {trData.enrollments.map((en: any) => (
                  <div key={en.id} className="py-2 flex items-center justify-between gap-2">
                    <div>
                      <p className="font-medium">{en.employeeName}</p>
                      <p className="text-[#6E7687]">{en.programTitle} · {en.certificateNo || en.status}</p>
                    </div>
                    {en.status !== 'passed' && (
                      <button type="button" onClick={() => void handleScore(en.id)} className="px-2 py-1 text-[11px] border border-[#E4E7EC] rounded-md cursor-pointer">
                        Tandai Lulus
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
