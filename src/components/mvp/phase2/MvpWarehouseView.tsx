import { useCallback, useEffect, useState } from 'react';
import { ArrowLeftRight, AlertTriangle, Layers, RefreshCw, Warehouse } from 'lucide-react';
import { authFetch } from '../../../lib/firebase';
import type { MvpIngredient, MvpUser } from '../../../types/mvp';
import { formatIdr, formatQty } from '../../../utils/mvpFormat';

interface Props {
  user: MvpUser;
}

type SubTab = 'warehouses' | 'batches' | 'transfers' | 'replenishment';

interface WhRow {
  id: number;
  code: string;
  name: string;
  type: string;
  outletName: string;
  totalValue: number;
  locations: { id: number; code: string; name: string; zone: string }[];
  balances: { ingredientId: number; ingredientCode: string; ingredientName: string; uomCode: string; currentQty: string }[];
}

interface BatchRow {
  id: number;
  batchNumber: string;
  warehouseName: string;
  ingredientName: string;
  uomCode: string;
  receivedDate: string;
  expiryDate: string | null;
  remainingQty: string;
  remainingValue: number;
  status: string;
  isExpired: boolean;
  isExpiringSoon: boolean;
}

interface TransferRow {
  id: number;
  transferNumber: string;
  fromWarehouseName: string;
  toWarehouseName: string;
  status: string;
  requestedByName: string;
  createdAt: string;
  items: { id: number; ingredientName: string; uomCode: string; requestedQty: string; dispatchedQty: string; receivedQty: string }[];
}

interface ReorderSuggestion {
  ingredientId: number;
  code: string;
  name: string;
  uomCode: string;
  currentQty: number;
  reorderPoint: number;
  recommendedQty: number;
  estimatedOrderValue: number;
  urgency: string;
}

export function MvpWarehouseView({ user }: Props) {
  const [subTab, setSubTab] = useState<SubTab>('warehouses');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [warehouses, setWarehouses] = useState<WhRow[]>([]);
  const [batches, setBatches] = useState<BatchRow[]>([]);
  const [batchSummary, setBatchSummary] = useState({ totalActive: 0, quarantineCount: 0, expiredCount: 0, expiringSoonCount: 0 });
  const [transfers, setTransfers] = useState<TransferRow[]>([]);
  const [suggestions, setSuggestions] = useState<ReorderSuggestion[]>([]);
  const [ingredients, setIngredients] = useState<MvpIngredient[]>([]);

  // New warehouse
  const [whName, setWhName] = useState('');
  const [whType, setWhType] = useState('storage');

  // New transfer
  const [fromWhId, setFromWhId] = useState('');
  const [toWhId, setToWhId] = useState('');
  const [trfIngId, setTrfIngId] = useState('');
  const [trfQty, setTrfQty] = useState('100');

  const canManageWh = user.permissions.includes('warehouse.manage');
  const canTransfer = user.permissions.includes('transfer.manage');
  const canApproveTransfer = user.permissions.includes('transfer.approve');
  const canQa = user.permissions.includes('quality.manage');

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [wRes, bRes, tRes, rRes, cRes] = await Promise.all([
        authFetch('/api/warehouses'),
        authFetch('/api/batches?days=14'),
        authFetch('/api/stock-transfers'),
        authFetch('/api/replenishment/suggestions'),
        authFetch('/api/catalog'),
      ]);
      const [wJson, bJson, tJson, rJson, cJson] = await Promise.all([
        wRes.json(), bRes.json(), tRes.json(), rRes.json(), cRes.json(),
      ]);
      if (wRes.ok) {
        const list = (wJson.warehouses || []) as WhRow[];
        setWarehouses(list);
        if (!fromWhId && list[0]) setFromWhId(String(list[0].id));
        if (!toWhId && list[1]) setToWhId(String(list[1].id));
      }
      if (bRes.ok) { setBatches(bJson.batches || []); setBatchSummary(bJson.summary || batchSummary); }
      if (tRes.ok) setTransfers(tJson.transfers || []);
      if (rRes.ok) setSuggestions(rJson.suggestions || []);
      if (cRes.ok) {
        const list = (cJson.ingredients || []) as MvpIngredient[];
        setIngredients(list);
        if (!trfIngId && list[0]) setTrfIngId(String(list[0].id));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data gudang.');
    } finally {
      setLoading(false);
    }
  }, [fromWhId, toWhId, trfIngId]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const createWarehouse = async (e: React.FormEvent) => {
    e.preventDefault();
    const resp = await authFetch('/api/warehouses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: whName, type: whType }),
    });
    const json = await resp.json();
    if (!resp.ok) { setError(json.error); return; }
    setWhName('');
    setNotice(`Gudang ${json.warehouse.name} ditambahkan.`);
    await loadAll();
  };

  const createTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    const resp = await authFetch('/api/stock-transfers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fromWarehouseId: Number(fromWhId),
        toWarehouseId: Number(toWhId),
        submitNow: true,
        items: [{ ingredientId: Number(trfIngId), requestedQty: Number(trfQty) }],
      }),
    });
    const json = await resp.json();
    if (!resp.ok) { setError(json.error); return; }
    setNotice(`Transfer ${json.transfer.transferNumber} dibuat dan diajukan.`);
    await loadAll();
  };

  const actTransfer = async (id: number, action: 'approve' | 'dispatch' | 'receive') => {
    const resp = await authFetch(`/api/stock-transfers/${id}/action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action }),
    });
    const json = await resp.json();
    if (!resp.ok) { setError(json.error); return; }
    setNotice(`Transfer diperbarui menjadi ${json.transfer.status}.`);
    await loadAll();
  };

  const updateBatchStatus = async (id: number, status: 'available' | 'quarantine' | 'expired') => {
    const resp = await authFetch(`/api/batches/${id}/status`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    const json = await resp.json();
    if (!resp.ok) { setError(json.error); return; }
    setNotice(`Status batch diubah ke ${status}.`);
    await loadAll();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#17191C]">Gudang, Batch (FEFO) & Transfer</h1>
          <p className="text-xs text-[#6E7687] mt-1">
            Stok multi-gudang, pelacakan kedaluwarsa, karantina, transfer 2-tahap, dan rekomendasi reorder.
          </p>
        </div>
        <button type="button" onClick={() => void loadAll()} disabled={loading} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-[#E4E7EC] rounded-md cursor-pointer self-start">
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Muat Ulang
        </button>
      </div>

      <div className="flex flex-wrap gap-1 border-b border-[#E4E7EC] pb-2">
        {[
          { id: 'warehouses', label: 'Gudang & Saldo', icon: Warehouse },
          { id: 'batches', label: 'Batch & Expiry', icon: Layers },
          { id: 'transfers', label: 'Transfer 2-Tahap', icon: ArrowLeftRight },
          { id: 'replenishment', label: 'Rekomendasi Reorder', icon: AlertTriangle },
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

      {subTab === 'warehouses' && (
        <div className="space-y-6">
          {canManageWh && (
            <form onSubmit={(e) => void createWarehouse(e)} className="bg-white border border-[#E4E7EC] rounded-lg p-4 flex flex-wrap gap-2 items-center">
              <input required placeholder="Nama Gudang Baru" value={whName} onChange={(e) => setWhName(e.target.value)} className="flex-1 min-w-[200px] px-3 py-2 text-xs border border-[#E4E7EC] rounded-md" />
              <select value={whType} onChange={(e) => setWhType(e.target.value)} className="px-3 py-2 text-xs border border-[#E4E7EC] rounded-md">
                <option value="central">Pusat</option>
                <option value="outlet">Outlet</option>
                <option value="production">Produksi</option>
                <option value="storage">Penyimpanan</option>
              </select>
              <button type="submit" className="px-4 py-2 text-xs font-semibold text-white bg-[#6F3E1D] rounded-md cursor-pointer">Tambah Gudang</button>
            </form>
          )}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {warehouses.map((w) => (
              <div key={w.id} className="bg-white border border-[#E4E7EC] rounded-lg p-5 space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-[11px] font-mono text-[#6E7687]">{w.code} · {w.type.toUpperCase()}</p>
                    <h3 className="text-sm font-semibold text-[#17191C]">{w.name}</h3>
                    <p className="text-[11px] text-[#6E7687]">{w.outletName}</p>
                  </div>
                  <p className="text-sm font-bold tabular-nums text-[#6F3E1D]">{formatIdr(w.totalValue)}</p>
                </div>
                <div className="border-t border-[#F2F4F7] pt-3 space-y-1 max-h-48 overflow-y-auto">
                  {w.balances.length === 0 ? (
                    <p className="text-xs text-[#6E7687]">Belum ada saldo bahan di gudang ini.</p>
                  ) : w.balances.map((b) => (
                    <div key={b.ingredientId} className="flex justify-between text-xs">
                      <span className="text-[#525866]">{b.ingredientName}</span>
                      <span className="font-mono tabular-nums text-[#17191C]">{formatQty(b.currentQty)} {b.uomCode}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === 'batches' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-[#E4E7EC] rounded-lg p-4"><p className="text-[11px] text-[#6E7687]">Batch Aktif</p><p className="text-lg font-bold tabular-nums mt-1">{batchSummary.totalActive}</p></div>
            <div className="bg-white border border-[#E4E7EC] rounded-lg p-4"><p className="text-[11px] text-[#6E7687]">Akan Kedaluwarsa (14h)</p><p className="text-lg font-bold tabular-nums mt-1 text-[#B45309]">{batchSummary.expiringSoonCount}</p></div>
            <div className="bg-white border border-[#E4E7EC] rounded-lg p-4"><p className="text-[11px] text-[#6E7687]">Karantina</p><p className="text-lg font-bold tabular-nums mt-1 text-[#B45309]">{batchSummary.quarantineCount}</p></div>
            <div className="bg-white border border-[#E4E7EC] rounded-lg p-4"><p className="text-[11px] text-[#6E7687]">Kedaluwarsa</p><p className="text-lg font-bold tabular-nums mt-1 text-[#B91C1C]">{batchSummary.expiredCount}</p></div>
          </div>
          <div className="bg-white border border-[#E4E7EC] rounded-lg p-5 overflow-x-auto">
            {batches.length === 0 ? (
              <p className="text-xs text-[#6E7687] py-6 text-center">Batch otomatis dibuat saat Goods Receipt atau Order Produksi diposting.</p>
            ) : (
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-[#E4E7EC] text-[#6E7687] text-left">
                    <th className="py-2 font-medium">Batch</th>
                    <th className="py-2 font-medium">Bahan & Gudang</th>
                    <th className="py-2 font-medium">Kedaluwarsa</th>
                    <th className="py-2 font-medium text-right">Sisa</th>
                    <th className="py-2 font-medium">Status</th>
                    <th className="py-2 font-medium text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2F4F7]">
                  {batches.map((b) => (
                    <tr key={b.id}>
                      <td className="py-2.5 font-mono">{b.batchNumber}</td>
                      <td className="py-2.5 font-medium">{b.ingredientName}<div className="text-[11px] font-normal text-[#6E7687]">{b.warehouseName}</div></td>
                      <td className={`py-2.5 font-mono ${b.isExpired ? 'text-[#B91C1C] font-semibold' : b.isExpiringSoon ? 'text-[#B45309] font-semibold' : 'text-[#525866]'}`}>{b.expiryDate || '—'}</td>
                      <td className="py-2.5 text-right tabular-nums">{formatQty(b.remainingQty)} {b.uomCode}</td>
                      <td className="py-2.5"><span className="px-2 py-0.5 rounded bg-[#F2F4F7] text-[11px]">{b.status}</span></td>
                      <td className="py-2.5 text-right space-x-1">
                        {canQa && b.status === 'available' && (
                          <button type="button" onClick={() => void updateBatchStatus(b.id, 'quarantine')} className="px-2 py-1 text-[11px] text-[#B45309] border border-[#FCD34D] rounded cursor-pointer">Karantina</button>
                        )}
                        {canQa && b.status === 'quarantine' && (
                          <button type="button" onClick={() => void updateBatchStatus(b.id, 'available')} className="px-2 py-1 text-[11px] text-[#0F766E] border border-[#99F6E4] rounded cursor-pointer">Rilis</button>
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

      {subTab === 'transfers' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {canTransfer && (
            <form onSubmit={(e) => void createTransfer(e)} className="bg-white border border-[#E4E7EC] rounded-lg p-5 space-y-3 h-fit">
              <h2 className="text-sm font-semibold text-[#17191C]">Buat Transfer Stok</h2>
              <select required value={fromWhId} onChange={(e) => setFromWhId(e.target.value)} className="w-full px-3 py-2 text-xs border border-[#E4E7EC] rounded-md">
                {warehouses.map((w) => <option key={w.id} value={w.id}>Dari: {w.name}</option>)}
              </select>
              <select required value={toWhId} onChange={(e) => setToWhId(e.target.value)} className="w-full px-3 py-2 text-xs border border-[#E4E7EC] rounded-md">
                {warehouses.map((w) => <option key={w.id} value={w.id}>Ke: {w.name}</option>)}
              </select>
              <select required value={trfIngId} onChange={(e) => setTrfIngId(e.target.value)} className="w-full px-3 py-2 text-xs border border-[#E4E7EC] rounded-md">
                {ingredients.map((i) => <option key={i.id} value={i.id}>{i.code} · {i.name}</option>)}
              </select>
              <input required type="number" step="0.01" min="0.01" placeholder="Jumlah (satuan dasar)" value={trfQty} onChange={(e) => setTrfQty(e.target.value)} className="w-full px-3 py-2 text-xs border border-[#E4E7EC] rounded-md" />
              <button type="submit" className="w-full py-2 text-xs font-semibold text-white bg-[#6F3E1D] rounded-md cursor-pointer">Ajukan Transfer</button>
            </form>
          )}
          <div className={`${canTransfer ? 'lg:col-span-2' : 'lg:col-span-3'} bg-white border border-[#E4E7EC] rounded-lg p-5 overflow-x-auto`}>
            <h2 className="text-sm font-semibold text-[#17191C] mb-3">Riwayat Transfer ({transfers.length})</h2>
            {transfers.length === 0 ? (
              <p className="text-xs text-[#6E7687] py-6 text-center">Belum ada transfer antar gudang.</p>
            ) : (
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-[#E4E7EC] text-[#6E7687] text-left">
                    <th className="py-2 font-medium">No. Transfer</th>
                    <th className="py-2 font-medium">Rute & Item</th>
                    <th className="py-2 font-medium">Status</th>
                    <th className="py-2 font-medium text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2F4F7]">
                  {transfers.map((t) => (
                    <tr key={t.id}>
                      <td className="py-2.5 font-mono">{t.transferNumber}</td>
                      <td className="py-2.5">{t.fromWarehouseName} → {t.toWarehouseName}<div className="text-[11px] text-[#6E7687]">{t.items.map((i) => `${i.ingredientName} ${formatQty(i.requestedQty)} ${i.uomCode}`).join(', ')}</div></td>
                      <td className="py-2.5"><span className="px-2 py-0.5 rounded bg-[#F2F4F7] text-[11px]">{t.status}</span></td>
                      <td className="py-2.5 text-right space-x-1 whitespace-nowrap">
                        {canApproveTransfer && t.status === 'pending_approval' && (
                          <button type="button" onClick={() => void actTransfer(t.id, 'approve')} className="px-2 py-1 text-[11px] text-white bg-[#0F766E] rounded cursor-pointer">Setujui</button>
                        )}
                        {canTransfer && t.status === 'approved' && (
                          <button type="button" onClick={() => void actTransfer(t.id, 'dispatch')} className="px-2 py-1 text-[11px] text-[#1D4ED8] border border-[#BFDBFE] rounded cursor-pointer">Kirim</button>
                        )}
                        {canTransfer && t.status === 'in_transit' && (
                          <button type="button" onClick={() => void actTransfer(t.id, 'receive')} className="px-2 py-1 text-[11px] text-white bg-[#6F3E1D] rounded cursor-pointer">Terima</button>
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

      {subTab === 'replenishment' && (
        <div className="bg-white border border-[#E4E7EC] rounded-lg p-5 overflow-x-auto">
          <h2 className="text-sm font-semibold text-[#17191C] mb-3">Rekomendasi Pembelian Ulang ({suggestions.length})</h2>
          {suggestions.length === 0 ? (
            <p className="text-xs text-[#0F766E] py-6 text-center">Seluruh bahan baku berada di atas titik reorder.</p>
          ) : (
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#E4E7EC] text-[#6E7687] text-left">
                  <th className="py-2 font-medium">Bahan</th>
                  <th className="py-2 font-medium text-right">Stok Saat Ini</th>
                  <th className="py-2 font-medium text-right">Reorder Point</th>
                  <th className="py-2 font-medium text-right">Rekomendasi Pesan</th>
                  <th className="py-2 font-medium text-right">Est. Nilai</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2F4F7]">
                {suggestions.map((s) => (
                  <tr key={s.ingredientId}>
                    <td className="py-2.5 font-medium">{s.name}<div className="text-[11px] font-mono text-[#6E7687]">{s.code}</div></td>
                    <td className={`py-2.5 text-right tabular-nums font-medium ${s.urgency === 'critical' ? 'text-[#B91C1C]' : 'text-[#B45309]'}`}>{formatQty(s.currentQty)} {s.uomCode}</td>
                    <td className="py-2.5 text-right tabular-nums">{formatQty(s.reorderPoint)} {s.uomCode}</td>
                    <td className="py-2.5 text-right tabular-nums font-semibold text-[#6F3E1D]">{formatQty(s.recommendedQty)} {s.uomCode}</td>
                    <td className="py-2.5 text-right tabular-nums">{formatIdr(s.estimatedOrderValue)}</td>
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
