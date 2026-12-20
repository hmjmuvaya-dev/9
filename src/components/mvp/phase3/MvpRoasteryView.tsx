import { useCallback, useEffect, useState } from 'react';
import { Flame, Package, RefreshCw } from 'lucide-react';
import { authFetch } from '../../../lib/firebase';
import type { MvpOutlet, MvpUser } from '../../../types/mvp';
import { formatIdr, formatPct, formatQty, todayWib } from '../../../utils/mvpFormat';

interface Props {
  user: MvpUser;
  outlet: MvpOutlet;
}

export function MvpRoasteryView({ user, outlet }: Props) {
  const [data, setData] = useState<any>({
    summary: { activeLots: 0, totalGreenKg: 0, totalBatches: 0, avgLossPct: 0, avgYieldPct: 0 },
    lots: [],
    profiles: [],
    batches: [],
    options: { suppliers: [], warehouses: [], ingredients: [] },
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [origin, setOrigin] = useState('');
  const [variety, setVariety] = useState('');
  const [process, setProcess] = useState('washed');
  const [initWt, setInitWt] = useState('');
  const [costKg, setCostKg] = useState('');
  const [moisture, setMoisture] = useState('');
  const [lotWhId, setLotWhId] = useState('');

  const [batchLotId, setBatchLotId] = useState('');
  const [batchProfId, setBatchProfId] = useState('');
  const [batchGreenWt, setBatchGreenWt] = useState('');
  const [batchRoastWt, setBatchRoastWt] = useState('');
  const [batchFee, setBatchFee] = useState('0');
  const [batchCup, setBatchCup] = useState('');
  const [batchOutIng, setBatchOutIng] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await authFetch('/api/roastery/overview');
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Gagal memuat data roastery.');
      setData(json);
      if (!lotWhId && json.options?.warehouses?.[0]) setLotWhId(String(json.options.warehouses[0].id));
      if (!batchLotId && json.lots?.[0]) setBatchLotId(String(json.lots[0].id));
      if (!batchProfId && json.profiles?.[0]) setBatchProfId(String(json.profiles[0].id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat roastery.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const flash = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 4000);
  };

  const handleAddLot = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = await authFetch('/api/roastery/lots', {
      method: 'POST',
      body: JSON.stringify({
        origin,
        variety,
        process,
        warehouseId: lotWhId ? Number(lotWhId) : null,
        initialWeightKg: Number(initWt),
        costPerKg: Number(costKg),
        moisturePct: moisture ? Number(moisture) : null,
        receivedDate: todayWib(),
      }),
    });
    const json = await res.json();
    if (!res.ok) { setError(json.error || 'Gagal menambah lot.'); return; }
    setOrigin(''); setVariety(''); setInitWt(''); setCostKg(''); setMoisture('');
    flash(`Lot green bean ${json.lot.lotNumber} ditambahkan.`);
    void load();
  };

  const handleAddBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = await authFetch('/api/roastery/batches', {
      method: 'POST',
      body: JSON.stringify({
        greenBeanLotId: Number(batchLotId),
        profileId: Number(batchProfId),
        outletId: outlet.id,
        warehouseId: lotWhId ? Number(lotWhId) : null,
        outputIngredientId: batchOutIng ? Number(batchOutIng) : null,
        roastDate: todayWib(),
        greenWeightKg: Number(batchGreenWt),
        roastedWeightKg: Number(batchRoastWt),
        roastingFeeCost: Number(batchFee) || 0,
        cuppingScore: batchCup ? Number(batchCup) : null,
      }),
    });
    const json = await res.json();
    if (!res.ok) { setError(json.error || 'Gagal mencatat batch roasting.'); return; }
    setBatchGreenWt(''); setBatchRoastWt(''); setBatchCup('');
    flash(`Batch ${json.batch.batchNumber} dicatat (yield ${json.batch.roastYieldPct}%, HPP ${formatIdr(Number(json.batch.costPerRoastedKg))}/kg).`);
    void load();
  };

  void user;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#1D2D3E]">Roastery Management</h1>
          <p className="text-xs text-[#556B82] mt-1">
            Pelacakan lot green bean, profil sangrai, weight loss %, yield %, cupping score, dan HPP roasted bean.
          </p>
        </div>
        <button type="button" onClick={() => void load()} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-[#D5DADD] rounded-md cursor-pointer">
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Muat Ulang
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#D5DADD] rounded-lg p-4">
          <p className="text-[11px] text-[#556B82] flex items-center gap-1.5"><Package className="w-3.5 h-3.5" /> Lot Green Bean Aktif</p>
          <p className="text-xl font-bold tabular-nums mt-1">{data.summary.activeLots}</p>
        </div>
        <div className="bg-white border border-[#D5DADD] rounded-lg p-4">
          <p className="text-[11px] text-[#556B82]">Sisa Green Bean</p>
          <p className="text-xl font-bold tabular-nums mt-1">{formatQty(data.summary.totalGreenKg)} kg</p>
        </div>
        <div className="bg-white border border-[#D5DADD] rounded-lg p-4">
          <p className="text-[11px] text-[#556B82] flex items-center gap-1.5"><Flame className="w-3.5 h-3.5" /> Total Batch Sangrai</p>
          <p className="text-xl font-bold tabular-nums mt-1">{data.summary.totalBatches}</p>
        </div>
        <div className="bg-white border border-[#D5DADD] rounded-lg p-4">
          <p className="text-[11px] text-[#556B82]">Rata-rata Yield / Loss</p>
          <p className="text-xl font-bold tabular-nums text-[#256F3A] mt-1">
            {formatPct(data.summary.avgYieldPct)} <span className="text-xs text-[#556B82] font-normal">/ -{formatPct(data.summary.avgLossPct)}</span>
          </p>
        </div>
      </div>

      {error && <div className="p-3 bg-[#FFF3F3] border border-[#F5C2C2] rounded-md text-xs text-[#AA0808]">{error}</div>}
      {notice && <div className="p-3 bg-[#F5FAF5] border border-[#C2DEC8] rounded-md text-xs text-[#256F3A]">{notice}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form onSubmit={(e) => void handleAddLot(e)} className="bg-white border border-[#D5DADD] rounded-lg p-5 space-y-3">
          <h2 className="text-sm font-semibold">Terima Lot Green Bean Baru</h2>
          <div className="grid grid-cols-2 gap-2.5">
            <input placeholder="Origin (cth: Gayo, Toraja)" value={origin} onChange={(e) => setOrigin(e.target.value)} className="px-2.5 py-1.5 text-xs border border-[#D5DADD] rounded-md" required />
            <input placeholder="Varietas" value={variety} onChange={(e) => setVariety(e.target.value)} className="px-2.5 py-1.5 text-xs border border-[#D5DADD] rounded-md" />
            <select value={process} onChange={(e) => setProcess(e.target.value)} className="px-2.5 py-1.5 text-xs border border-[#D5DADD] rounded-md">
              <option value="washed">Washed</option>
              <option value="natural">Natural</option>
              <option value="honey">Honey</option>
              <option value="anaerobic">Anaerobic</option>
            </select>
            <select value={lotWhId} onChange={(e) => setLotWhId(e.target.value)} className="px-2.5 py-1.5 text-xs border border-[#D5DADD] rounded-md">
              {data.options.warehouses.map((w: any) => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
            <input type="number" step="0.1" placeholder="Berat Awal (kg)" value={initWt} onChange={(e) => setInitWt(e.target.value)} className="px-2.5 py-1.5 text-xs border border-[#D5DADD] rounded-md" required />
            <input type="number" placeholder="Harga / kg (Rp)" value={costKg} onChange={(e) => setCostKg(e.target.value)} className="px-2.5 py-1.5 text-xs border border-[#D5DADD] rounded-md" required />
            <input type="number" step="0.1" placeholder="Kadar Air %" value={moisture} onChange={(e) => setMoisture(e.target.value)} className="px-2.5 py-1.5 text-xs border border-[#D5DADD] rounded-md" />
            <button type="submit" className="px-3 py-1.5 text-xs font-semibold text-white bg-[#0064D9] rounded-md cursor-pointer">Simpan Lot</button>
          </div>
        </form>

        <form onSubmit={(e) => void handleAddBatch(e)} className="bg-white border border-[#D5DADD] rounded-lg p-5 space-y-3">
          <h2 className="text-sm font-semibold">Catat Batch Roasting</h2>
          <div className="grid grid-cols-2 gap-2.5">
            <select value={batchLotId} onChange={(e) => setBatchLotId(e.target.value)} className="px-2.5 py-1.5 text-xs border border-[#D5DADD] rounded-md" required>
              <option value="">Pilih Lot Green Bean...</option>
              {data.lots.filter((l: any) => l.status === 'available').map((l: any) => (
                <option key={l.id} value={l.id}>{l.lotNumber} · {l.origin} ({formatQty(Number(l.remainingWeightKg))} kg)</option>
              ))}
            </select>
            <select value={batchProfId} onChange={(e) => setBatchProfId(e.target.value)} className="px-2.5 py-1.5 text-xs border border-[#D5DADD] rounded-md" required>
              {data.profiles.map((p: any) => <option key={p.id} value={p.id}>{p.name} ({p.roastLevel})</option>)}
            </select>
            <input type="number" step="0.1" placeholder="Berat Green (kg)" value={batchGreenWt} onChange={(e) => setBatchGreenWt(e.target.value)} className="px-2.5 py-1.5 text-xs border border-[#D5DADD] rounded-md" required />
            <input type="number" step="0.1" placeholder="Berat Roasted (kg)" value={batchRoastWt} onChange={(e) => setBatchRoastWt(e.target.value)} className="px-2.5 py-1.5 text-xs border border-[#D5DADD] rounded-md" required />
            <input type="number" placeholder="Biaya Jasa/Energi (Rp)" value={batchFee} onChange={(e) => setBatchFee(e.target.value)} className="px-2.5 py-1.5 text-xs border border-[#D5DADD] rounded-md" />
            <input type="number" step="0.25" placeholder="Cupping Score (0-100)" value={batchCup} onChange={(e) => setBatchCup(e.target.value)} className="px-2.5 py-1.5 text-xs border border-[#D5DADD] rounded-md" />
            <select value={batchOutIng} onChange={(e) => setBatchOutIng(e.target.value)} className="px-2.5 py-1.5 text-xs border border-[#D5DADD] rounded-md">
              <option value="">Output ke stok (opsional)</option>
              {data.options.ingredients.map((i: any) => <option key={i.id} value={i.id}>{i.name}</option>)}
            </select>
            <button type="submit" className="px-3 py-1.5 text-xs font-semibold text-white bg-[#256F3A] rounded-md cursor-pointer">Proses Batch</button>
          </div>
        </form>
      </div>

      <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
        <div className="px-4 py-3 border-b border-[#D5DADD] text-sm font-semibold">Riwayat Lot Green Bean</div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-[#F5F6F7] text-[#556B82] border-b border-[#D5DADD]">
              <tr>
                <th className="text-left px-4 py-2">Lot</th>
                <th className="text-left px-4 py-2">Origin / Proses</th>
                <th className="text-right px-4 py-2">Sisa / Awal (kg)</th>
                <th className="text-right px-4 py-2">Cost / kg</th>
                <th className="text-left px-4 py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAECEE]">
              {data.lots.length === 0 ? (
                <tr><td colSpan={5} className="px-4 py-5 text-center text-[#556B82]">Belum ada lot green bean.</td></tr>
              ) : data.lots.map((l: any) => (
                <tr key={l.id}>
                  <td className="px-4 py-2 font-mono text-[11px]">{l.lotNumber}</td>
                  <td className="px-4 py-2 font-medium">{l.origin} <span className="text-[#556B82] font-normal">({l.process || '-'})</span></td>
                  <td className="px-4 py-2 text-right tabular-nums">{formatQty(Number(l.remainingWeightKg))} / {formatQty(Number(l.initialWeightKg))}</td>
                  <td className="px-4 py-2 text-right tabular-nums">{formatIdr(Number(l.costPerKg))}</td>
                  <td className="px-4 py-2 uppercase text-[10px] font-medium">{l.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
        <div className="px-4 py-3 border-b border-[#D5DADD] text-sm font-semibold">Riwayat Batch Roasting</div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-[#F5F6F7] text-[#556B82] border-b border-[#D5DADD]">
              <tr>
                <th className="text-left px-4 py-2">Batch</th>
                <th className="text-left px-4 py-2">Origin / Profil</th>
                <th className="text-right px-4 py-2">Green → Roasted</th>
                <th className="text-right px-4 py-2">Loss / Yield</th>
                <th className="text-right px-4 py-2">HPP / kg</th>
                <th className="text-right px-4 py-2">Cupping</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAECEE]">
              {data.batches.length === 0 ? (
                <tr><td colSpan={6} className="px-4 py-5 text-center text-[#556B82]">Belum ada batch roasting.</td></tr>
              ) : data.batches.map((b: any) => (
                <tr key={b.id}>
                  <td className="px-4 py-2 font-mono text-[11px]">{b.batchNumber}</td>
                  <td className="px-4 py-2">{b.origin} · <span className="text-[#556B82]">{b.profileName}</span></td>
                  <td className="px-4 py-2 text-right tabular-nums">{formatQty(Number(b.greenWeightKg))} → {formatQty(Number(b.roastedWeightKg))} kg</td>
                  <td className="px-4 py-2 text-right tabular-nums"><span className="text-[#AA0808]">-{b.weightLossPct}%</span> / <span className="text-[#256F3A] font-medium">{b.roastYieldPct}%</span></td>
                  <td className="px-4 py-2 text-right tabular-nums font-semibold">{formatIdr(Number(b.costPerRoastedKg))}</td>
                  <td className="px-4 py-2 text-right tabular-nums">{b.cuppingScore || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
