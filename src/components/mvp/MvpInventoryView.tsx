import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { authFetch } from '../../lib/firebase';
import type {
  MvpInventoryBalance,
  MvpLedgerEntry,
  MvpOutlet,
  MvpStockCount,
  MvpUom,
  MvpUser,
  MvpWasteRecord,
} from '../../types/mvp';
import { formatDateTime, formatIdr, formatQty } from '../../utils/mvpFormat';

interface Props {
  user: MvpUser;
  outlet: MvpOutlet;
}

export function MvpInventoryView({ user, outlet }: Props) {
  const [subTab, setSubTab] = useState<'balances' | 'ledger' | 'waste' | 'opname'>('balances');
  const [balances, setBalances] = useState<MvpInventoryBalance[]>([]);
  const [ledger, setLedger] = useState<MvpLedgerEntry[]>([]);
  const [waste, setWaste] = useState<MvpWasteRecord[]>([]);
  const [counts, setCounts] = useState<MvpStockCount[]>([]);
  const [uoms, setUoms] = useState<MvpUom[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Adjust form
  const [adjIngId, setAdjIngId] = useState('');
  const [adjType, setAdjType] = useState<'opening_balance' | 'stock_adjustment'>('stock_adjustment');
  const [adjQty, setAdjQty] = useState('');
  const [adjReason, setAdjReason] = useState('');

  // Waste form
  const [wIngId, setWIngId] = useState('');
  const [wQty, setWQty] = useState('');
  const [wReason, setWReason] = useState<'expired' | 'spillage' | 'preparation_error' | 'product_defect' | 'operational_waste' | 'other'>('spillage');
  const [wNotes, setWNotes] = useState('');

  // Opname draft inputs
  const [opnameMap, setOpnameMap] = useState<Record<number, string>>({});
  const [opnameNotes, setOpnameNotes] = useState('');

  const canManage = user.permissions.includes('inventory.manage');
  const canApprove = user.permissions.includes('inventory.approve');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [balR, ledR, wR, scR, catR] = await Promise.all([
        authFetch(`/api/inventory/balances?outletId=${outlet.id}`),
        authFetch(`/api/inventory/ledger?outletId=${outlet.id}`),
        authFetch(`/api/inventory/waste?outletId=${outlet.id}`),
        authFetch(`/api/inventory/stock-counts?outletId=${outlet.id}`),
        authFetch('/api/catalog'),
      ]);
      if (balR.ok) {
        const j = await balR.json();
        const rows = (j.balances || []) as MvpInventoryBalance[];
        setBalances(rows);
        setAdjIngId((prev) => prev || String(rows[0]?.ingredientId || ''));
        setWIngId((prev) => prev || String(rows[0]?.ingredientId || ''));
      }
      if (ledR.ok) setLedger((await ledR.json()).ledger || []);
      if (wR.ok) setWaste((await wR.json()).waste || []);
      if (scR.ok) setCounts((await scR.json()).stockCounts || []);
      if (catR.ok) setUoms((await catR.json()).uoms || []);
    } finally {
      setLoading(false);
    }
  }, [outlet.id]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    const bal = balances.find((b) => String(b.ingredientId) === adjIngId);
    if (!bal) return;
    try {
      const resp = await authFetch('/api/inventory/adjust', {
        method: 'POST',
        body: JSON.stringify({
          outletId: outlet.id,
          ingredientId: bal.ingredientId,
          transactionType: adjType,
          quantity: Number(adjQty),
          uomId: bal.baseUomId,
          reason: adjReason,
        }),
      });
      const j = await resp.json();
      if (!resp.ok) throw new Error(j.error || 'Gagal menyimpan penyesuaian stok.');
      setAdjQty('');
      setAdjReason('');
      setNotice({ type: 'ok', text: `Mutasi stok ${bal.name} tercatat ke ledger.` });
      void load();
    } catch (err) {
      setNotice({ type: 'err', text: err instanceof Error ? err.message : 'Gagal.' });
    }
  };

  const handleWaste = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    const bal = balances.find((b) => String(b.ingredientId) === wIngId);
    if (!bal) return;
    try {
      const resp = await authFetch('/api/inventory/waste', {
        method: 'POST',
        body: JSON.stringify({
          outletId: outlet.id,
          ingredientId: bal.ingredientId,
          quantity: Number(wQty),
          uomId: bal.baseUomId,
          reason: wReason,
          notes: wNotes.trim() || undefined,
        }),
      });
      const j = await resp.json();
      if (!resp.ok) throw new Error(j.error || 'Gagal mencatat waste.');
      setWQty('');
      setWNotes('');
      setNotice({ type: 'ok', text: `Waste ${bal.name} berhasil dicatat dan saldo dikurangi.` });
      void load();
    } catch (err) {
      setNotice({ type: 'err', text: err instanceof Error ? err.message : 'Gagal.' });
    }
  };

  const handleCreateOpname = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    const items = Object.entries(opnameMap)
      .filter(([, val]) => val.trim() !== '' && Number(val) >= 0)
      .map(([ingId, val]) => ({ ingredientId: Number(ingId), physicalQty: Number(val) }));
    if (items.length === 0) {
      setNotice({ type: 'err', text: 'Isi minimal 1 hasil hitung fisik bahan baku.' });
      return;
    }
    try {
      const resp = await authFetch('/api/inventory/stock-counts', {
        method: 'POST',
        body: JSON.stringify({ outletId: outlet.id, notes: opnameNotes.trim() || undefined, items }),
      });
      const j = await resp.json();
      if (!resp.ok) throw new Error(j.error || 'Gagal membuat draft opname.');
      setOpnameMap({});
      setOpnameNotes('');
      setNotice({ type: 'ok', text: `Draft opname ${j.stockCount.countNumber} dibuat.` });
      void load();
    } catch (err) {
      setNotice({ type: 'err', text: err instanceof Error ? err.message : 'Gagal.' });
    }
  };

  const handleFinalizeOpname = async (id: number) => {
    setNotice(null);
    try {
      const resp = await authFetch(`/api/inventory/stock-counts/${id}/finalize`, { method: 'POST' });
      const j = await resp.json();
      if (!resp.ok) throw new Error(j.error || 'Gagal memfinalisasi opname.');
      setNotice({ type: 'ok', text: `Opname ${j.stockCount.countNumber} difinalisasi & selisih diterapkan ke ledger.` });
      void load();
    } catch (err) {
      setNotice({ type: 'err', text: err instanceof Error ? err.message : 'Gagal.' });
    }
  };

  const uomHint = (id: string) => balances.find((b) => String(b.ingredientId) === id)?.uomCode || uoms[0]?.code || '';

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#1D2D3E]">
            Inventori & Stock Ledger · {outlet.name}
          </h1>
          <p className="text-xs text-[#556B82] mt-1">
            Setiap perubahan stok tercatat append-only melalui buku besar stok (penjualan, void, penyesuaian, waste, opname).
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex border border-[#D5DADD] rounded-md bg-white p-0.5">
            {([
              ['balances', 'Saldo Stok'],
              ['ledger', 'Stock Ledger'],
              ['waste', 'Waste'],
              ['opname', 'Stock Opname'],
            ] as const).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setSubTab(id)}
                className={`px-3 py-1 text-xs font-medium rounded-sm cursor-pointer ${
                  subTab === id ? 'bg-[#EBF5FF] text-[#0064D9]' : 'text-[#475E75]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => void load()}
            className="p-1.5 bg-white border border-[#D5DADD] rounded-md cursor-pointer hover:bg-[#EAECEE]"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {notice && (
        <div
          className={`p-3 text-xs rounded-md border ${
            notice.type === 'ok'
              ? 'bg-[#F5FAF5] border-[#C2DEC8] text-[#256F3A]'
              : 'bg-[#FFF3F3] border-[#F5C2C2] text-[#AA0808]'
          }`}
        >
          {notice.text}
        </div>
      )}

      {subTab === 'balances' && (
        <div className="space-y-5">
          {canManage && balances.length > 0 && (
            <form onSubmit={handleAdjust} className="bg-white border border-[#D5DADD] rounded-lg p-4 space-y-3">
              <h2 className="text-sm font-semibold text-[#1D2D3E]">Saldo Awal / Penyesuaian Stok</h2>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
                <select value={adjIngId} onChange={(e) => setAdjIngId(e.target.value)} className="px-2.5 py-1.5 text-xs border border-[#D5DADD] rounded-md bg-white">
                  {balances.map((b) => <option key={b.ingredientId} value={String(b.ingredientId)}>{b.name}</option>)}
                </select>
                <select value={adjType} onChange={(e) => setAdjType(e.target.value as 'opening_balance' | 'stock_adjustment')} className="px-2.5 py-1.5 text-xs border border-[#D5DADD] rounded-md bg-white">
                  <option value="stock_adjustment">Penyesuaian (+/-)</option>
                  <option value="opening_balance">Saldo Awal (+)</option>
                </select>
                <input required type="number" step="any" placeholder={`Qty (${uomHint(adjIngId)})`} value={adjQty} onChange={(e) => setAdjQty(e.target.value)} className="px-2.5 py-1.5 text-xs border border-[#D5DADD] rounded-md" />
                <input required placeholder="Alasan wajib diisi" value={adjReason} onChange={(e) => setAdjReason(e.target.value)} className="px-2.5 py-1.5 text-xs border border-[#D5DADD] rounded-md" />
                <button type="submit" className="px-3 py-1.5 text-xs font-semibold text-white bg-[#0064D9] rounded-md cursor-pointer">
                  Simpan Mutasi
                </button>
              </div>
            </form>
          )}

          <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-[#F5F6F7] border-b border-[#D5DADD] text-[#556B82] text-left">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">Kode</th>
                    <th className="px-4 py-2.5 font-medium">Bahan Baku</th>
                    <th className="px-4 py-2.5 font-medium text-right">Saldo</th>
                    <th className="px-4 py-2.5 font-medium text-right">Minimum</th>
                    <th className="px-4 py-2.5 font-medium text-right">HPP / Unit</th>
                    <th className="px-4 py-2.5 font-medium text-right">Nilai Stok</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAECEE]">
                  {balances.map((b) => (
                    <tr key={b.ingredientId} className={b.isLowStock ? 'bg-[#FFF8F0]/60' : ''}>
                      <td className="px-4 py-2.5 font-mono text-[#556B82]">{b.code}</td>
                      <td className="px-4 py-2.5 font-medium text-[#1D2D3E] flex items-center gap-1.5">
                        {b.isLowStock && <AlertTriangle className="w-3.5 h-3.5 text-[#B44B00]" />}
                        {b.name}
                      </td>
                      <td className={`px-4 py-2.5 text-right tabular-nums font-semibold ${b.isLowStock ? 'text-[#B44B00]' : ''}`}>
                        {formatQty(b.currentQty)} {b.uomCode}
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-[#475E75]">
                        {formatQty(b.minimumStock)} {b.uomCode}
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums">
                        {b.standardCost !== null ? formatIdr(b.standardCost) : 'Belum diisi'}
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums font-medium">
                        {b.stockValue !== null ? formatIdr(b.stockValue) : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {subTab === 'ledger' && (
        <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-[#F5F6F7] border-b border-[#D5DADD] text-[#556B82] text-left">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Waktu</th>
                  <th className="px-4 py-2.5 font-medium">Bahan</th>
                  <th className="px-4 py-2.5 font-medium">Jenis</th>
                  <th className="px-4 py-2.5 font-medium">Ref</th>
                  <th className="px-4 py-2.5 font-medium text-right">Perubahan</th>
                  <th className="px-4 py-2.5 font-medium text-right">Saldo Akhir</th>
                  <th className="px-4 py-2.5 font-medium">Alasan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAECEE]">
                {ledger.map((l) => {
                  const delta = Number(l.qtyDelta);
                  return (
                    <tr key={l.id}>
                      <td className="px-4 py-2 text-[#475E75] whitespace-nowrap">{formatDateTime(l.createdAt)}</td>
                      <td className="px-4 py-2 font-medium text-[#1D2D3E]">{l.ingredientName}</td>
                      <td className="px-4 py-2 font-mono text-[11px]">{l.transactionType}</td>
                      <td className="px-4 py-2 font-mono text-[11px] text-[#556B82]">{l.refId}</td>
                      <td className={`px-4 py-2 text-right tabular-nums font-semibold ${delta < 0 ? 'text-[#AA0808]' : 'text-[#256F3A]'}`}>
                        {delta > 0 ? '+' : ''}{formatQty(delta)} {l.uomCode}
                      </td>
                      <td className="px-4 py-2 text-right tabular-nums">{formatQty(l.balanceAfter)} {l.uomCode}</td>
                      <td className="px-4 py-2 text-[#475E75]">{l.reason || '-'}</td>
                    </tr>
                  );
                })}
                {ledger.length === 0 && (
                  <tr><td colSpan={7} className="px-4 py-8 text-center text-[#556B82]">Belum ada riwayat mutasi stok.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'waste' && (
        <div className="space-y-5">
          {canManage && balances.length > 0 && (
            <form onSubmit={handleWaste} className="bg-white border border-[#D5DADD] rounded-lg p-4 space-y-3">
              <h2 className="text-sm font-semibold text-[#1D2D3E]">Catat Waste / Kehilangan Bahan</h2>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
                <select value={wIngId} onChange={(e) => setWIngId(e.target.value)} className="px-2.5 py-1.5 text-xs border border-[#D5DADD] rounded-md bg-white">
                  {balances.map((b) => <option key={b.ingredientId} value={String(b.ingredientId)}>{b.name}</option>)}
                </select>
                <input required type="number" step="any" min="0.01" placeholder={`Qty (${uomHint(wIngId)})`} value={wQty} onChange={(e) => setWQty(e.target.value)} className="px-2.5 py-1.5 text-xs border border-[#D5DADD] rounded-md" />
                <select value={wReason} onChange={(e) => setWReason(e.target.value as typeof wReason)} className="px-2.5 py-1.5 text-xs border border-[#D5DADD] rounded-md bg-white">
                  <option value="spillage">Tumpah</option>
                  <option value="expired">Kedaluwarsa</option>
                  <option value="preparation_error">Salah Racik</option>
                  <option value="product_defect">Cacat Produk</option>
                  <option value="operational_waste">Waste Operasional</option>
                  <option value="other">Lainnya</option>
                </select>
                <input placeholder="Catatan tambahan" value={wNotes} onChange={(e) => setWNotes(e.target.value)} className="px-2.5 py-1.5 text-xs border border-[#D5DADD] rounded-md" />
                <button type="submit" className="px-3 py-1.5 text-xs font-semibold text-white bg-[#0064D9] rounded-md cursor-pointer">
                  Simpan Waste
                </button>
              </div>
            </form>
          )}

          <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
            <table className="w-full text-xs">
              <thead className="bg-[#F5F6F7] border-b border-[#D5DADD] text-[#556B82] text-left">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Tanggal</th>
                  <th className="px-4 py-2.5 font-medium">Bahan</th>
                  <th className="px-4 py-2.5 font-medium text-right">Qty</th>
                  <th className="px-4 py-2.5 font-medium">Alasan</th>
                  <th className="px-4 py-2.5 font-medium text-right">Estimasi Nilai</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAECEE]">
                {waste.map((w) => (
                  <tr key={w.id}>
                    <td className="px-4 py-2 font-mono">{w.wasteDate}</td>
                    <td className="px-4 py-2 font-medium">{w.ingredientName}</td>
                    <td className="px-4 py-2 text-right tabular-nums">{formatQty(w.quantity)} {w.uomCode}</td>
                    <td className="px-4 py-2 text-[#475E75]">{w.reason}{w.notes ? ` · ${w.notes}` : ''}</td>
                    <td className="px-4 py-2 text-right tabular-nums text-[#AA0808]">
                      {w.estimatedValue != null ? formatIdr(w.estimatedValue) : '—'}
                    </td>
                  </tr>
                ))}
                {waste.length === 0 && (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-[#556B82]">Belum ada pencatatan waste.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'opname' && (
        <div className="space-y-5">
          {canManage && (
            <form onSubmit={handleCreateOpname} className="bg-white border border-[#D5DADD] rounded-lg p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-[#1D2D3E]">Buat Draft Stock Opname</h2>
                <input placeholder="Catatan opname..." value={opnameNotes} onChange={(e) => setOpnameNotes(e.target.value)} className="px-2.5 py-1.5 text-xs border border-[#D5DADD] rounded-md w-56" />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {balances.map((b) => (
                  <div key={b.ingredientId} className="flex items-center justify-between gap-2 text-xs p-2 border border-[#EAECEE] rounded">
                    <div>
                      <p className="font-medium text-[#1D2D3E]">{b.name}</p>
                      <p className="text-[11px] text-[#556B82] tabular-nums">Sistem: {formatQty(b.currentQty)} {b.uomCode}</p>
                    </div>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      placeholder={`Fisik (${b.uomCode})`}
                      value={opnameMap[b.ingredientId] ?? ''}
                      onChange={(e) => setOpnameMap((prev) => ({ ...prev, [b.ingredientId]: e.target.value }))}
                      className="w-28 px-2 py-1 text-xs border border-[#D5DADD] rounded-md text-right"
                    />
                  </div>
                ))}
              </div>
              <button type="submit" className="px-4 py-1.5 text-xs font-semibold text-white bg-[#0064D9] rounded-md cursor-pointer">
                Simpan Draft Opname
              </button>
            </form>
          )}

          <div className="space-y-3">
            {counts.map((sc) => (
              <div key={sc.id} className="bg-white border border-[#D5DADD] rounded-lg p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold font-mono">{sc.countNumber}</p>
                    <p className="text-[11px] text-[#556B82]">
                      {formatDateTime(sc.createdAt)} · Status:{' '}
                      <span className={sc.status === 'finalized' ? 'text-[#256F3A] font-semibold' : 'text-[#B44B00] font-semibold'}>
                        {sc.status === 'finalized' ? 'Difinalisasi' : 'Draft'}
                      </span>
                    </p>
                  </div>
                  {sc.status === 'draft' && canApprove && (
                    <button
                      type="button"
                      onClick={() => void handleFinalizeOpname(sc.id)}
                      className="px-3 py-1.5 text-xs font-semibold text-white bg-[#256F3A] rounded-md cursor-pointer"
                    >
                      Finalisasi & Sesuaikan Ledger
                    </button>
                  )}
                </div>
                <div className="divide-y divide-[#EAECEE] text-xs">
                  {sc.items.map((it) => (
                    <div key={it.id} className="py-1 flex justify-between">
                      <span>{it.ingredientName}</span>
                      <span className="tabular-nums text-[#475E75]">
                        Sistem {formatQty(it.systemQty)} → Fisik {formatQty(it.physicalQty)} (Selisih{' '}
                        <strong className={Number(it.varianceQty) !== 0 ? 'text-[#AA0808]' : 'text-[#256F3A]'}>
                          {Number(it.varianceQty) > 0 ? '+' : ''}{formatQty(it.varianceQty)} {it.uomCode}
                        </strong>)
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
