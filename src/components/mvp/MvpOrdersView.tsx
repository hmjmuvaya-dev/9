import { useCallback, useEffect, useState } from 'react';
import { Printer, RefreshCw, X } from 'lucide-react';
import { authFetch } from '../../lib/firebase';
import type { MvpOrder, MvpOutlet, MvpShift, MvpUser } from '../../types/mvp';
import { formatDateTime, formatIdr, formatQty } from '../../utils/mvpFormat';
import {
  getSavedThermalWidth,
  printThermalReceipt,
  saveThermalWidth,
  type ThermalWidth,
} from '../../utils/printTemplates';

interface Props {
  user: MvpUser;
  outlet: MvpOutlet;
}

export function MvpOrdersView({ user, outlet }: Props) {
  const [tab, setTab] = useState<'orders' | 'shifts'>('orders');
  const [orders, setOrders] = useState<MvpOrder[]>([]);
  const [shifts, setShifts] = useState<MvpShift[]>([]);
  const [dateFilter, setDateFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<MvpOrder | null>(null);
  const [actionType, setActionType] = useState<'void' | 'refund' | null>(null);
  const [reason, setReason] = useState('');
  const [pin, setPin] = useState('');
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [thermalWidth, setThermalWidth] = useState<ThermalWidth>(() => getSavedThermalWidth());

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const ordUrl = `/api/orders?outletId=${outlet.id}${dateFilter ? `&date=${encodeURIComponent(dateFilter)}` : ''}`;
      const [ordResp, shResp] = await Promise.all([
        authFetch(ordUrl),
        authFetch(`/api/shifts?outletId=${outlet.id}`),
      ]);
      if (ordResp.ok) {
        const j = await ordResp.json();
        setOrders(j.orders || []);
      }
      if (shResp.ok) {
        const j = await shResp.json();
        setShifts(j.shifts || []);
      }
    } finally {
      setLoading(false);
    }
  }, [outlet.id, dateFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleVoidRefund = async () => {
    if (!selected || !actionType) return;
    setMessage(null);
    try {
      const resp = await authFetch(`/api/orders/${selected.id}/${actionType}`, {
        method: 'POST',
        body: JSON.stringify({ reason, supervisorPin: pin || undefined }),
      });
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || 'Aksi gagal.');
      setMessage({
        type: 'ok',
        text: `${selected.orderNumber} berhasil di-${actionType} dan pembalikan stok dicatat ke ledger.`,
      });
      setActionType(null);
      setSelected(null);
      setReason('');
      setPin('');
      void load();
    } catch (err) {
      setMessage({ type: 'err', text: err instanceof Error ? err.message : 'Gagal memproses.' });
    }
  };

  const canVoid = user.permissions.includes('pos.void');
  const canRefund = user.permissions.includes('pos.refund');

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#1D2D3E]">
            Riwayat Transaksi & Shift
          </h1>
          <p className="text-xs text-[#556B82] mt-1">
            Pembatalan (void) dan refund tercatat permanen dengan pembalikan stok otomatis.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex border border-[#D5DADD] rounded-md bg-white p-0.5">
            <button
              type="button"
              onClick={() => setTab('orders')}
              className={`px-3 py-1 text-xs font-medium rounded-sm cursor-pointer ${
                tab === 'orders' ? 'bg-[#EBF5FF] text-[#0064D9]' : 'text-[#475E75]'
              }`}
            >
              Order ({orders.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('shifts')}
              className={`px-3 py-1 text-xs font-medium rounded-sm cursor-pointer ${
                tab === 'shifts' ? 'bg-[#EBF5FF] text-[#0064D9]' : 'text-[#475E75]'
              }`}
            >
              Shift ({shifts.length})
            </button>
          </div>
          {tab === 'orders' && (
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs bg-white border border-[#D5DADD] rounded-md"
            />
          )}
          <button
            type="button"
            onClick={() => void load()}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs bg-white border border-[#D5DADD] rounded-md cursor-pointer hover:bg-[#EAECEE]"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {message && (
        <div
          className={`p-3 text-xs rounded-md border ${
            message.type === 'ok'
              ? 'bg-[#F5FAF5] border-[#C2DEC8] text-[#256F3A]'
              : 'bg-[#FFF3F3] border-[#F5C2C2] text-[#AA0808]'
          }`}
        >
          {message.text}
        </div>
      )}

      {tab === 'orders' ? (
        <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-[#F5F6F7] border-b border-[#D5DADD] text-[#556B82] text-left">
                <tr>
                  <th className="px-4 py-2.5 font-medium">No. Order</th>
                  <th className="px-4 py-2.5 font-medium">Waktu</th>
                  <th className="px-4 py-2.5 font-medium">Kasir</th>
                  <th className="px-4 py-2.5 font-medium">Pembayaran</th>
                  <th className="px-4 py-2.5 font-medium">Status</th>
                  <th className="px-4 py-2.5 font-medium text-right">Total</th>
                  <th className="px-4 py-2.5 font-medium text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAECEE]">
                {orders.map((o) => (
                  <tr key={o.id} className="hover:bg-[#F5F6F7]">
                    <td className="px-4 py-2.5 font-mono text-[#1D2D3E]">
                      {o.orderNumber}
                      {o.isOfflineOrigin && (
                        <span className="ml-1.5 text-[10px] font-sans text-[#B44B00]">[Offline]</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-[#475E75] whitespace-nowrap">{formatDateTime(o.createdAt)}</td>
                    <td className="px-4 py-2.5 text-[#475E75]">{o.cashierName}</td>
                    <td className="px-4 py-2.5 text-[#475E75]">{o.payments[0]?.paymentNameSnapshot || '-'}</td>
                    <td className="px-4 py-2.5 font-medium">
                      <span
                        className={
                          o.orderStatus === 'paid'
                            ? 'text-[#256F3A]'
                            : o.orderStatus === 'refunded'
                              ? 'text-[#B44B00]'
                              : 'text-[#AA0808]'
                        }
                      >
                        {o.orderStatus === 'paid' ? 'Lunas' : o.orderStatus === 'refunded' ? 'Refund' : 'Void'}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-right font-semibold tabular-nums">{formatIdr(o.grandTotal)}</td>
                    <td className="px-4 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => setSelected(o)}
                        className="text-[#0064D9] font-medium hover:underline cursor-pointer"
                      >
                        Detail
                      </button>
                    </td>
                  </tr>
                ))}
                {orders.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-[#556B82]">
                      Belum ada transaksi tercatat di outlet ini.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-[#F5F6F7] border-b border-[#D5DADD] text-[#556B82] text-left">
                <tr>
                  <th className="px-4 py-2.5 font-medium">No. Shift</th>
                  <th className="px-4 py-2.5 font-medium">Kasir</th>
                  <th className="px-4 py-2.5 font-medium">Status</th>
                  <th className="px-4 py-2.5 font-medium text-right">Modal Awal</th>
                  <th className="px-4 py-2.5 font-medium text-right">Tunai / Non-Tunai</th>
                  <th className="px-4 py-2.5 font-medium text-right">Estimasi / Aktual</th>
                  <th className="px-4 py-2.5 font-medium text-right">Selisih</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAECEE]">
                {shifts.map((s) => (
                  <tr key={s.id}>
                    <td className="px-4 py-2.5 font-mono">{s.shiftNumber}</td>
                    <td className="px-4 py-2.5">{s.cashierName}</td>
                    <td className={`px-4 py-2.5 font-medium ${s.status === 'open' ? 'text-[#256F3A]' : 'text-[#475E75]'}`}>
                      {s.status === 'open' ? 'Terbuka' : 'Ditutup'}
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums">{formatIdr(s.openingCash)}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums">
                      {formatIdr(s.cashSales)} / {formatIdr(s.nonCashSales)}
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums">
                      {formatIdr(s.expectedCash)} / {s.actualCash != null ? formatIdr(s.actualCash) : '—'}
                    </td>
                    <td className={`px-4 py-2.5 text-right tabular-nums font-semibold ${Number(s.cashVariance) !== 0 ? 'text-[#AA0808]' : 'text-[#256F3A]'}`}>
                      {s.cashVariance != null ? formatIdr(s.cashVariance) : '—'}
                    </td>
                  </tr>
                ))}
                {shifts.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-[#556B82]">
                      Belum ada riwayat shift.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-[#1D2D3E]/40" onClick={() => { setSelected(null); setActionType(null); }} />
          <div className="relative bg-white border border-[#D5DADD] rounded-lg w-full max-w-lg max-h-[90vh] overflow-y-auto p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-[#D5DADD] pb-3">
              <div>
                <h3 className="text-sm font-semibold text-[#1D2D3E]">{selected.orderNumber}</h3>
                <p className="text-[11px] text-[#556B82]">{formatDateTime(selected.createdAt)}</p>
              </div>
              <button type="button" onClick={() => { setSelected(null); setActionType(null); }} className="cursor-pointer">
                <X className="w-4 h-4 text-[#556B82]" />
              </button>
            </div>

            <div className="space-y-2 text-xs">
              {selected.items.map((it) => (
                <div key={it.id} className="flex justify-between">
                  <span>{formatQty(it.quantity)}x {it.productNameSnapshot}</span>
                  <span className="tabular-nums font-medium">{formatIdr(it.lineTotal)}</span>
                </div>
              ))}
              <div className="border-t border-[#D5DADD] pt-2 space-y-1">
                <div className="flex justify-between text-[#475E75]"><span>Subtotal</span><span className="tabular-nums">{formatIdr(selected.subtotal)}</span></div>
                <div className="flex justify-between text-[#475E75]"><span>Diskon</span><span className="tabular-nums">-{formatIdr(selected.discountAmount)}</span></div>
                <div className="flex justify-between text-[#475E75]"><span>Pajak ({selected.taxRatePercent}%)</span><span className="tabular-nums">{formatIdr(selected.taxAmount)}</span></div>
                <div className="flex justify-between font-bold text-sm"><span>Total</span><span className="tabular-nums">{formatIdr(selected.grandTotal)}</span></div>
              </div>
              {selected.voidReason && <p className="text-[#AA0808]">Alasan Void: {selected.voidReason}</p>}
              {selected.refundReason && <p className="text-[#B44B00]">Alasan Refund: {selected.refundReason}</p>}
              {selected.conflictNote && <p className="text-[#B44B00]">Catatan Konflik: {selected.conflictNote}</p>}
            </div>

            {!actionType && (
              <div className="space-y-2 pt-2 border-t border-[#D5DADD]">
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex rounded-md border border-[#D4DCE4] bg-[#F3F5F8] p-0.5">
                    {(['58mm', '80mm'] as ThermalWidth[]).map((w) => (
                      <button
                        key={w}
                        type="button"
                        onClick={() => {
                          setThermalWidth(w);
                          saveThermalWidth(w);
                        }}
                        className={`px-2 py-0.5 text-[10.5px] font-semibold rounded cursor-pointer ${
                          thermalWidth === w
                            ? 'bg-white text-[#0052B3] border border-[#CBD5E1]'
                            : 'text-[#556B82]'
                        }`}
                      >
                        {w}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const pay = selected.payments[0];
                      printThermalReceipt(
                        {
                          orderNumber: selected.orderNumber,
                          outletName: selected.outletName || outlet.name,
                          outletAddress: outlet.address,
                          outletPhone: outlet.phone,
                          receiptHeader: outlet.receiptHeader,
                          customerName: selected.customerName,
                          cashierName: selected.cashierName,
                          paymentName: pay?.paymentNameSnapshot || 'Pembayaran',
                          subtotal: Number(selected.subtotal),
                          discountAmount: Number(selected.discountAmount),
                          taxAmount: Number(selected.taxAmount),
                          taxRatePercent: selected.taxRatePercent,
                          grandTotal: Number(selected.grandTotal),
                          amountTendered: Number(pay?.amountTendered ?? selected.grandTotal),
                          changeAmount: Number(pay?.changeAmount ?? 0),
                          createdAt: selected.createdAt,
                          isOfflineQueued: selected.isOfflineOrigin && selected.syncStatus !== 'synced',
                          items: selected.items.map((it) => ({
                            name: it.productNameSnapshot,
                            qty: Number(it.quantity),
                            mods: it.notes || undefined,
                            total: Number(it.lineTotal),
                          })),
                          footer: outlet.receiptFooter || 'Terima kasih!',
                        },
                        thermalWidth
                      );
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium sap-btn-default cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    Cetak Struk {thermalWidth}
                  </button>
                </div>

                {selected.orderStatus === 'paid' && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setActionType('void')}
                      className="flex-1 py-2 text-xs font-medium border border-[#F5C2C2] text-[#AA0808] rounded-md cursor-pointer hover:bg-[#FFF3F3]"
                    >
                      Void Order
                    </button>
                    <button
                      type="button"
                      onClick={() => setActionType('refund')}
                      className="flex-1 py-2 text-xs font-medium border border-[#F6CFA6] text-[#B44B00] rounded-md cursor-pointer hover:bg-[#FFF8F0]"
                    >
                      Refund Order
                    </button>
                  </div>
                )}
              </div>
            )}

            {actionType && (
              <div className="space-y-2.5 pt-2 border-t border-[#D5DADD]">
                <p className="text-xs font-semibold text-[#1D2D3E]">
                  Konfirmasi {actionType === 'void' ? 'Void' : 'Refund'}
                </p>
                <input
                  type="text"
                  placeholder="Alasan wajib diisi..."
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-[#D5DADD] rounded-md"
                />
                {((actionType === 'void' && !canVoid) || (actionType === 'refund' && !canRefund)) && (
                  <input
                    type="password"
                    inputMode="numeric"
                    placeholder="PIN otorisasi Supervisor/Manajer"
                    value={pin}
                    onChange={(e) => setPin(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[#F6CFA6] rounded-md"
                  />
                )}
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setActionType(null)}
                    className="px-3 py-2 text-xs border border-[#D5DADD] rounded-md cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleVoidRefund()}
                    className="flex-1 py-2 text-xs font-semibold text-white bg-[#AA0808] rounded-md cursor-pointer"
                  >
                    Konfirmasi {actionType === 'void' ? 'Void' : 'Refund'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
