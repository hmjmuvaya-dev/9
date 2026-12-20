import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, CheckSquare, Factory, RefreshCw, ShieldCheck } from 'lucide-react';
import { authFetch } from '../../../lib/firebase';
import type { MvpIngredient, MvpOutlet, MvpUom, MvpUser } from '../../../types/mvp';
import { formatIdr, formatPct, formatQty } from '../../../utils/mvpFormat';

interface Props {
  user: MvpUser;
  outlet: MvpOutlet;
}

type SubTab = 'boms' | 'orders' | 'inspections' | 'nc';

interface BomRow {
  id: number;
  code: string;
  name: string;
  outputIngredientName: string;
  standardYieldQty: string;
  shelfLifeDays: number;
  items: { ingredientName: string; quantity: string; uomCode: string }[];
}

interface ProdOrderRow {
  id: number;
  prodNumber: string;
  bomName: string;
  warehouseName: string;
  status: string;
  plannedQty: string;
  actualQty: string | null;
  wasteQty: string | null;
  yieldPct: string | null;
  totalCost: string | null;
  batchNumber: string | null;
  expiryDate: string | null;
  qcStatus: string | null;
}

interface InspectionRow {
  id: number;
  inspectionNumber: string;
  refType: string;
  refId: string;
  templateName: string;
  result: string;
  notes: string | null;
  inspectedByName: string;
  inspectedAt: string;
}

interface NcRow {
  id: number;
  ncNumber: string;
  severity: string;
  description: string;
  correctiveAction: string | null;
  status: string;
  dueDate: string | null;
}

interface WhOption {
  id: number;
  name: string;
}

export function MvpProductionQcView({ user, outlet }: Props) {
  const [subTab, setSubTab] = useState<SubTab>('orders');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [boms, setBoms] = useState<BomRow[]>([]);
  const [orders, setOrders] = useState<ProdOrderRow[]>([]);
  const [inspections, setInspections] = useState<InspectionRow[]>([]);
  const [ncs, setNcs] = useState<NcRow[]>([]);
  const [ingredients, setIngredients] = useState<MvpIngredient[]>([]);
  const [uoms, setUoms] = useState<MvpUom[]>([]);
  const [warehouses, setWarehouses] = useState<WhOption[]>([]);

  // BOM form
  const [bomName, setBomName] = useState('');
  const [bomOutIngId, setBomOutIngId] = useState('');
  const [bomYield, setBomYield] = useState('1000');
  const [bomShelfLife, setBomShelfLife] = useState('7');
  const [bomInIngId, setBomInIngId] = useState('');
  const [bomInQty, setBomInQty] = useState('500');
  const [bomInUomId, setBomInUomId] = useState('');

  // Prod order form
  const [ordBomId, setOrdBomId] = useState('');
  const [ordWhId, setOrdWhId] = useState('');
  const [ordQty, setOrdQty] = useState('1000');

  // QC inspection form
  const [qcRefType, setQcRefType] = useState('production_order');
  const [qcRefId, setQcRefId] = useState('');
  const [qcTplName, setQcTplName] = useState('Inspeksi Mutu Standar');
  const [qcResult, setQcResult] = useState('passed');
  const [qcNotes, setQcNotes] = useState('');

  const canProd = user.permissions.includes('production.manage');
  const canQa = user.permissions.includes('quality.manage');

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [bRes, oRes, iRes, nRes, cRes, wRes] = await Promise.all([
        authFetch('/api/production/boms'),
        authFetch('/api/production/orders'),
        authFetch('/api/quality/inspections'),
        authFetch('/api/quality/non-conformances'),
        authFetch('/api/catalog'),
        authFetch('/api/warehouses'),
      ]);
      const [bJson, oJson, iJson, nJson, cJson, wJson] = await Promise.all([
        bRes.json(), oRes.json(), iRes.json(), nRes.json(), cRes.json(), wRes.json(),
      ]);
      if (bRes.ok) {
        const list = (bJson.boms || []) as BomRow[];
        setBoms(list);
        if (!ordBomId && list[0]) setOrdBomId(String(list[0].id));
      }
      if (oRes.ok) setOrders(oJson.orders || []);
      if (iRes.ok) setInspections(iJson.inspections || []);
      if (nRes.ok) setNcs(nJson.nonConformances || []);
      if (cRes.ok) {
        const ingList = (cJson.ingredients || []) as MvpIngredient[];
        const uomList = (cJson.uoms || []) as MvpUom[];
        setIngredients(ingList);
        setUoms(uomList);
        if (!bomOutIngId && ingList[0]) {
          setBomOutIngId(String(ingList[0].id));
          setBomInIngId(String(ingList[0].id));
          setBomInUomId(String(ingList[0].baseUomId));
        }
      }
      if (wRes.ok) {
        const whList = (wJson.warehouses || []) as WhOption[];
        setWarehouses(whList);
        if (!ordWhId && whList[0]) setOrdWhId(String(whList[0].id));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data produksi & QC.');
    } finally {
      setLoading(false);
    }
  }, [bomOutIngId, ordBomId, ordWhId]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const createBom = async (e: React.FormEvent) => {
    e.preventDefault();
    const resp = await authFetch('/api/production/boms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: bomName,
        outputIngredientId: Number(bomOutIngId),
        standardYieldQty: Number(bomYield),
        shelfLifeDays: Number(bomShelfLife),
        items: [{ ingredientId: Number(bomInIngId), quantity: Number(bomInQty), uomId: Number(bomInUomId) }],
      }),
    });
    const json = await resp.json();
    if (!resp.ok) { setError(json.error); return; }
    setBomName('');
    setNotice(`BOM ${json.bom.name} berhasil disimpan.`);
    await loadAll();
  };

  const createOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    const resp = await authFetch('/api/production/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        bomId: Number(ordBomId),
        outletId: outlet.id,
        warehouseId: Number(ordWhId),
        plannedQty: Number(ordQty),
      }),
    });
    const json = await resp.json();
    if (!resp.ok) { setError(json.error); return; }
    setNotice(`Order produksi ${json.order.prodNumber} dibuat.`);
    await loadAll();
  };

  const completeOrder = async (order: ProdOrderRow, qcStatus: 'passed' | 'failed') => {
    const resp = await authFetch(`/api/production/orders/${order.id}/complete`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ actualQty: Number(order.plannedQty), wasteQty: 0, qcStatus }),
    });
    const json = await resp.json();
    if (!resp.ok) { setError(json.error); return; }
    setNotice(`Produksi ${order.prodNumber} selesai (${qcStatus}). Batch ${json.batch.batchNumber} tercatat.`);
    await loadAll();
  };

  const submitInspection = async (e: React.FormEvent) => {
    e.preventDefault();
    const resp = await authFetch('/api/quality/inspections', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        outletId: outlet.id,
        refType: qcRefType,
        refId: qcRefId || '-',
        templateName: qcTplName,
        result: qcResult,
        notes: qcNotes,
      }),
    });
    const json = await resp.json();
    if (!resp.ok) { setError(json.error); return; }
    setQcRefId(''); setQcNotes('');
    setNotice(`Inspeksi ${json.inspection.inspectionNumber} tersimpan.`);
    await loadAll();
  };

  const closeNc = async (id: number) => {
    const resp = await authFetch(`/api/quality/non-conformances/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'closed', correctiveAction: 'Tindakan korektif telah diverifikasi.' }),
    });
    const json = await resp.json();
    if (!resp.ok) { setError(json.error); return; }
    setNotice('Non-conformance ditutup.');
    await loadAll();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#17191C]">Produksi Sederhana & Quality Control</h1>
          <p className="text-xs text-[#6E7687] mt-1">
            BOM bahan setengah jadi, order produksi dengan pemotongan bahan otomatis, inspeksi mutu, dan non-conformance.
          </p>
        </div>
        <button type="button" onClick={() => void loadAll()} disabled={loading} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-[#E4E7EC] rounded-md cursor-pointer self-start">
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Muat Ulang
        </button>
      </div>

      <div className="flex flex-wrap gap-1 border-b border-[#E4E7EC] pb-2">
        {[
          { id: 'orders', label: 'Order Produksi', icon: Factory },
          { id: 'boms', label: 'BOM Produksi', icon: CheckSquare },
          { id: 'inspections', label: 'Inspeksi QC', icon: ShieldCheck },
          { id: 'nc', label: 'Non-Conformance', icon: AlertCircle },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button key={t.id} type="button" onClick={() => setSubTab(t.id as SubTab)} className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${subTab === t.id ? 'bg-[#F7F1EC] text-[#6F3E1D]' : 'text-[#525866] hover:bg-[#F2F4F7]'}`}>
              <Icon className="w-3.5 h-3.5" /> {t.label}
            </button>
          );
        })}
      </div>

      {error && <div className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-md text-xs text-[#B91C1C]">{error}</div>}
      {notice && <div className="p-3 bg-[#F0FDFA] border border-[#99F6E4] rounded-md text-xs text-[#0F766E]">{notice}</div>}

      {subTab === 'orders' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {canProd && (
            <form onSubmit={(e) => void createOrder(e)} className="bg-white border border-[#E4E7EC] rounded-lg p-5 space-y-3 h-fit">
              <h2 className="text-sm font-semibold text-[#17191C]">Buat Order Produksi</h2>
              <select required value={ordBomId} onChange={(e) => setOrdBomId(e.target.value)} className="w-full px-3 py-2 text-xs border border-[#E4E7EC] rounded-md">
                <option value="">Pilih BOM Produksi *</option>
                {boms.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
              <select required value={ordWhId} onChange={(e) => setOrdWhId(e.target.value)} className="w-full px-3 py-2 text-xs border border-[#E4E7EC] rounded-md">
                {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
              </select>
              <input required type="number" step="0.01" min="0.01" placeholder="Target Qty" value={ordQty} onChange={(e) => setOrdQty(e.target.value)} className="w-full px-3 py-2 text-xs border border-[#E4E7EC] rounded-md" />
              <button type="submit" disabled={!ordBomId} className="w-full py-2 text-xs font-semibold text-white bg-[#6F3E1D] disabled:opacity-50 rounded-md cursor-pointer">Jadwalkan Produksi</button>
            </form>
          )}
          <div className={`${canProd ? 'lg:col-span-2' : 'lg:col-span-3'} bg-white border border-[#E4E7EC] rounded-lg p-5 overflow-x-auto`}>
            <h2 className="text-sm font-semibold text-[#17191C] mb-3">Order Produksi ({orders.length})</h2>
            {orders.length === 0 ? (
              <p className="text-xs text-[#6E7687] py-6 text-center">Buat BOM produksi terlebih dahulu, lalu jalankan order produksi.</p>
            ) : (
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-[#E4E7EC] text-[#6E7687] text-left">
                    <th className="py-2 font-medium">No. Order</th>
                    <th className="py-2 font-medium">BOM & Gudang</th>
                    <th className="py-2 font-medium text-right">Target / Yield</th>
                    <th className="py-2 font-medium text-right">Biaya</th>
                    <th className="py-2 font-medium">Status</th>
                    <th className="py-2 font-medium text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2F4F7]">
                  {orders.map((o) => (
                    <tr key={o.id}>
                      <td className="py-2.5 font-mono">{o.prodNumber}<div className="text-[11px] text-[#6E7687]">{o.batchNumber || '-'}</div></td>
                      <td className="py-2.5 font-medium">{o.bomName}<div className="text-[11px] font-normal text-[#6E7687]">{o.warehouseName}</div></td>
                      <td className="py-2.5 text-right tabular-nums">{formatQty(o.plannedQty)}<div className="text-[11px] text-[#6E7687]">{o.yieldPct ? formatPct(o.yieldPct) : '—'}</div></td>
                      <td className="py-2.5 text-right tabular-nums">{o.totalCost ? formatIdr(o.totalCost) : '—'}</td>
                      <td className="py-2.5"><span className="px-2 py-0.5 rounded bg-[#F2F4F7] text-[11px]">{o.status}</span></td>
                      <td className="py-2.5 text-right space-x-1">
                        {canProd && o.status === 'planned' && (
                          <button type="button" onClick={() => void completeOrder(o, 'passed')} className="px-2 py-1 text-[11px] text-white bg-[#0F766E] rounded cursor-pointer">Selesai & QC Lolos</button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {subTab === 'boms' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {canProd && (
            <form onSubmit={(e) => void createBom(e)} className="bg-white border border-[#E4E7EC] rounded-lg p-5 space-y-3 h-fit">
              <h2 className="text-sm font-semibold text-[#17191C]">Tambah BOM Produksi</h2>
              <input required placeholder="Nama BOM (mis. House Syrup Batch)" value={bomName} onChange={(e) => setBomName(e.target.value)} className="w-full px-3 py-2 text-xs border border-[#E4E7EC] rounded-md" />
              <label className="block text-[11px] text-[#6E7687]">
                Bahan Hasil (Output)
                <select value={bomOutIngId} onChange={(e) => setBomOutIngId(e.target.value)} className="w-full mt-1 px-3 py-1.5 text-xs text-[#17191C] border border-[#E4E7EC] rounded-md">
                  {ingredients.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
                </select>
              </label>
              <div className="grid grid-cols-2 gap-2">
                <label className="text-[11px] text-[#6E7687]">Standar Yield<input type="number" min="1" value={bomYield} onChange={(e) => setBomYield(e.target.value)} className="w-full mt-1 px-3 py-1.5 text-xs text-[#17191C] border border-[#E4E7EC] rounded-md" /></label>
                <label className="text-[11px] text-[#6E7687]">Umur Simpan (hr)<input type="number" min="1" value={bomShelfLife} onChange={(e) => setBomShelfLife(e.target.value)} className="w-full mt-1 px-3 py-1.5 text-xs text-[#17191C] border border-[#E4E7EC] rounded-md" /></label>
              </div>
              <label className="block text-[11px] text-[#6E7687]">
                Bahan Baku Input
                <select value={bomInIngId} onChange={(e) => setBomInIngId(e.target.value)} className="w-full mt-1 px-3 py-1.5 text-xs text-[#17191C] border border-[#E4E7EC] rounded-md">
                  {ingredients.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
                </select>
              </label>
              <div className="grid grid-cols-2 gap-2">
                <input type="number" step="0.01" min="0.01" placeholder="Qty Input" value={bomInQty} onChange={(e) => setBomInQty(e.target.value)} className="w-full px-3 py-2 text-xs border border-[#E4E7EC] rounded-md" />
                <select value={bomInUomId} onChange={(e) => setBomInUomId(e.target.value)} className="w-full px-3 py-2 text-xs border border-[#E4E7EC] rounded-md">
                  {uoms.map((u) => <option key={u.id} value={u.id}>{u.code}</option>)}
                </select>
              </div>
              <button type="submit" className="w-full py-2 text-xs font-semibold text-white bg-[#6F3E1D] rounded-md cursor-pointer">Simpan BOM</button>
            </form>
          )}
          <div className={`${canProd ? 'lg:col-span-2' : 'lg:col-span-3'} bg-white border border-[#E4E7EC] rounded-lg p-5 space-y-3`}>
            <h2 className="text-sm font-semibold text-[#17191C]">Daftar BOM ({boms.length})</h2>
            {boms.length === 0 ? (
              <p className="text-xs text-[#6E7687] py-6 text-center">Belum ada BOM produksi.</p>
            ) : boms.map((b) => (
              <div key={b.id} className="border border-[#E4E7EC] rounded-md p-3 text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="font-semibold text-[#17191C]">{b.name}</span>
                  <span className="font-mono text-[#6E7687]">{b.code}</span>
                </div>
                <p className="text-[#525866]">Output: {b.outputIngredientName} (Yield {formatQty(b.standardYieldQty)}, shelf life {b.shelfLifeDays} hari)</p>
                <p className="text-[11px] text-[#6E7687]">Input: {b.items.map((it) => `${it.ingredientName} ${formatQty(it.quantity)} ${it.uomCode}`).join(', ')}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === 'inspections' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {canQa && (
            <form onSubmit={(e) => void submitInspection(e)} className="bg-white border border-[#E4E7EC] rounded-lg p-5 space-y-3 h-fit">
              <h2 className="text-sm font-semibold text-[#17191C]">Catat Inspeksi Mutu (QC)</h2>
              <select value={qcRefType} onChange={(e) => setQcRefType(e.target.value)} className="w-full px-3 py-2 text-xs border border-[#E4E7EC] rounded-md">
                <option value="goods_receipt">Goods Receipt</option>
                <option value="production_order">Order Produksi</option>
                <option value="batch">Batch Stok</option>
              </select>
              <input placeholder="No. Referensi (PO/GR/Batch)" value={qcRefId} onChange={(e) => setQcRefId(e.target.value)} className="w-full px-3 py-2 text-xs border border-[#E4E7EC] rounded-md" />
              <input placeholder="Nama Checklist QC" value={qcTplName} onChange={(e) => setQcTplName(e.target.value)} className="w-full px-3 py-2 text-xs border border-[#E4E7EC] rounded-md" />
              <select value={qcResult} onChange={(e) => setQcResult(e.target.value)} className="w-full px-3 py-2 text-xs border border-[#E4E7EC] rounded-md">
                <option value="passed">Lolos (Passed)</option>
                <option value="quarantine">Karantina</option>
                <option value="failed">Gagal (Otomatis buat NC)</option>
              </select>
              <textarea placeholder="Catatan temuan / suhu / aroma" value={qcNotes} onChange={(e) => setQcNotes(e.target.value)} className="w-full px-3 py-2 text-xs border border-[#E4E7EC] rounded-md" rows={2} />
              <button type="submit" className="w-full py-2 text-xs font-semibold text-white bg-[#6F3E1D] rounded-md cursor-pointer">Simpan Inspeksi</button>
            </form>
          )}
          <div className={`${canQa ? 'lg:col-span-2' : 'lg:col-span-3'} bg-white border border-[#E4E7EC] rounded-lg p-5 overflow-x-auto`}>
            <h2 className="text-sm font-semibold text-[#17191C] mb-3">Riwayat Inspeksi ({inspections.length})</h2>
            {inspections.length === 0 ? <p className="text-xs text-[#6E7687] py-6 text-center">Belum ada catatan inspeksi QC.</p> : (
              <table className="w-full text-xs">
                <thead><tr className="border-b border-[#E4E7EC] text-[#6E7687] text-left"><th className="py-2 font-medium">No. QC</th><th className="py-2 font-medium">Referensi</th><th className="py-2 font-medium">Hasil</th><th className="py-2 font-medium">Catatan</th></tr></thead>
                <tbody className="divide-y divide-[#F2F4F7]">
                  {inspections.map((i) => (
                    <tr key={i.id}>
                      <td className="py-2.5 font-mono">{i.inspectionNumber}</td>
                      <td className="py-2.5">{i.refType} · {i.refId}</td>
                      <td className="py-2.5"><span className={`px-2 py-0.5 rounded text-[11px] font-medium ${i.result === 'passed' ? 'bg-[#F0FDFA] text-[#0F766E]' : 'bg-[#FEF2F2] text-[#B91C1C]'}`}>{i.result}</span></td>
                      <td className="py-2.5 text-[#525866]">{i.notes || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {subTab === 'nc' && (
        <div className="bg-white border border-[#E4E7EC] rounded-lg p-5 overflow-x-auto">
          <h2 className="text-sm font-semibold text-[#17191C] mb-3">Non-Conformance & Tindakan Korektif ({ncs.length})</h2>
          {ncs.length === 0 ? <p className="text-xs text-[#0F766E] py-6 text-center">Tidak ada temuan non-conformance terbuka.</p> : (
            <table className="w-full text-xs">
              <thead><tr className="border-b border-[#E4E7EC] text-[#6E7687] text-left"><th className="py-2 font-medium">No. NC</th><th className="py-2 font-medium">Deskripsi</th><th className="py-2 font-medium">Severity</th><th className="py-2 font-medium">Status</th><th className="py-2 font-medium text-right">Aksi</th></tr></thead>
              <tbody className="divide-y divide-[#F2F4F7]">
                {ncs.map((n) => (
                  <tr key={n.id}>
                    <td className="py-2.5 font-mono">{n.ncNumber}</td>
                    <td className="py-2.5">{n.description}<div className="text-[11px] text-[#6E7687]">{n.correctiveAction || 'Belum ada tindakan korektif'}</div></td>
                    <td className="py-2.5 uppercase text-[11px] font-medium">{n.severity}</td>
                    <td className="py-2.5"><span className="px-2 py-0.5 rounded bg-[#F2F4F7] text-[11px]">{n.status}</span></td>
                    <td className="py-2.5 text-right">{canQa && n.status !== 'closed' && <button type="button" onClick={() => void closeNc(n.id)} className="px-2 py-1 text-[11px] text-white bg-[#0F766E] rounded cursor-pointer">Tutup</button>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}
