import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, ArrowRight, RefreshCw, TrendingUp } from 'lucide-react';
import { authFetch } from '../../lib/firebase';
import type { MvpDashboardData, MvpOpsDashboardData, MvpOutlet, MvpTab } from '../../types/mvp';
import { formatIdr, formatPct, formatQty, todayWib } from '../../utils/mvpFormat';

interface Props {
  outlets: MvpOutlet[];
  activeOutletId: number | null;
  onNavigate: (tab: MvpTab) => void;
}

export function MvpDashboardView({ outlets, activeOutletId, onNavigate }: Props) {
  const [startDate, setStartDate] = useState(todayWib());
  const [endDate, setEndDate] = useState(todayWib());
  const [outletFilter, setOutletFilter] = useState<string>(activeOutletId ? String(activeOutletId) : 'all');
  const [data, setData] = useState<MvpDashboardData | null>(null);
  const [opsData, setOpsData] = useState<MvpOpsDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ startDate, endDate });
      if (outletFilter !== 'all') params.set('outletId', outletFilter);
      const [resp, opsResp] = await Promise.all([
        authFetch(`/api/dashboard?${params.toString()}`),
        authFetch('/api/ops-dashboard'),
      ]);
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || 'Gagal memuat dashboard.');
      setData(json);
      if (opsResp.ok) {
        setOpsData(await opsResp.json());
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data.');
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate, outletFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  const kpis = data?.kpis;
  const maxTrend = Math.max(
    1,
    ...(data?.dailyTrend?.map((d) => d.netSales) || [0])
  );
  const maxCategory = Math.max(
    1,
    ...(data?.categorySales?.map((c) => c.revenue) || [0])
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#17191C]">
            Dashboard Pemilik
          </h1>
          <p className="text-xs text-[#6E7687] mt-1">
            Ringkasan penjualan, laba kotor, arus kas, dan stok bahan baku dari transaksi aktual.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={outletFilter}
            onChange={(e) => setOutletFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs bg-white border border-[#E4E7EC] rounded-md text-[#17191C]"
          >
            <option value="all">Semua Outlet</option>
            {outlets.map((o) => (
              <option key={o.id} value={String(o.id)}>
                {o.name}
              </option>
            ))}
          </select>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="px-2.5 py-1.5 text-xs bg-white border border-[#E4E7EC] rounded-md text-[#17191C]"
          />
          <span className="text-xs text-[#6E7687]">s/d</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="px-2.5 py-1.5 text-xs bg-white border border-[#E4E7EC] rounded-md text-[#17191C]"
          />
          <button
            type="button"
            onClick={() => void load()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-[#E4E7EC] hover:bg-[#F2F4F7] rounded-md text-[#17191C] cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Muat Ulang
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-md text-xs text-[#B91C1C]">
          {error}
        </div>
      )}

      {loading && !data ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-24 bg-white border border-[#E4E7EC] rounded-lg animate-pulse" />
          ))}
        </div>
      ) : kpis ? (
        <>
          {/* KPI Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard
              label="Penjualan Bersih"
              value={formatIdr(kpis.netSales)}
              sub={`Kotor ${formatIdr(kpis.grossSales)} · Diskon ${formatIdr(kpis.discountTotal)}`}
            />
            <KpiCard
              label="Transaksi Lunas"
              value={formatQty(kpis.transactionCount)}
              sub={`Rata-rata ${formatIdr(kpis.avgOrderValue)} / order`}
            />
            <KpiCard
              label="Laba Kotor & Margin"
              value={kpis.isCostComplete && kpis.grossProfit !== null ? formatIdr(kpis.grossProfit) : 'Belum Lengkap'}
              sub={
                kpis.transactionCount === 0
                  ? 'Belum ada transaksi pada periode ini'
                  : kpis.isCostComplete
                    ? `Margin ${formatPct(kpis.grossMarginPct)} · Food Cost ${formatPct(kpis.foodCostPct)}`
                    : 'Lengkapi biaya resep produk untuk menghitung margin'
              }
            />
            <KpiCard
              label="Estimasi Kas Shift Aktif"
              value={formatIdr(kpis.expectedCash)}
              sub={`${kpis.openShiftCount} shift terbuka · Selisih kumulatif ${formatIdr(kpis.totalCashVariance)}`}
            />
            <KpiCard
              label="Pajak Terkumpul"
              value={formatIdr(kpis.taxTotal)}
              sub="Berdasarkan konfigurasi pajak outlet"
            />
            <KpiCard
              label="Nilai Persediaan"
              value={formatIdr(kpis.stockValue)}
              sub="Berdasarkan harga pokok standar bahan"
            />
            <KpiCard
              label="Peringatan Stok Minimum"
              value={`${kpis.lowStockCount} bahan`}
              sub={kpis.lowStockCount > 0 ? 'Perlu pengisian ulang segera' : 'Seluruh bahan di atas minimum'}
              tone={kpis.lowStockCount > 0 ? 'warn' : 'ok'}
            />
            <KpiCard
              label="Nilai Waste Periode"
              value={formatIdr(kpis.wasteValue)}
              sub="Akumulasi barang rusak / tumpah / kedaluwarsa"
              tone={kpis.wasteValue > 0 ? 'warn' : 'neutral'}
            />
          </div>

          {opsData && (
            <div className="bg-white border border-[#E4E7EC] rounded-lg p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-[#17191C]">Kontrol Operasional (Fase 2)</h2>
                  <p className="text-[11px] text-[#6E7687]">Data langsung dari Procurement, Gudang, Produksi, SDM, dan Approval Engine.</p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('approvals')}
                  className="text-[11px] font-medium text-[#6F3E1D] hover:underline cursor-pointer"
                >
                  Buka Pusat Approval →
                </button>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
                <button type="button" onClick={() => onNavigate('procurement')} className="text-left p-3 rounded-md border border-[#E4E7EC] hover:border-[#D8BFA8] cursor-pointer space-y-1">
                  <p className="text-[11px] text-[#6E7687]">Procurement</p>
                  <p className="text-sm font-bold tabular-nums text-[#17191C]">{opsData.procurement.openPo} PO Terbuka</p>
                  <p className="text-[10px] text-[#6E7687]">{opsData.procurement.pendingPr} PR pending · {opsData.procurement.flaggedInvoices} selisih invoice</p>
                </button>
                <button type="button" onClick={() => onNavigate('warehouse')} className="text-left p-3 rounded-md border border-[#E4E7EC] hover:border-[#D8BFA8] cursor-pointer space-y-1">
                  <p className="text-[11px] text-[#6E7687]">Gudang & Batch</p>
                  <p className="text-sm font-bold tabular-nums text-[#17191C]">{opsData.inventory.lowStockReorderCount} Perlu Reorder</p>
                  <p className="text-[10px] text-[#6E7687]">{opsData.inventory.expiringBatches14d} exp &lt;14h · {opsData.inventory.inTransitTransfers} in transit</p>
                </button>
                <button type="button" onClick={() => onNavigate('production')} className="text-left p-3 rounded-md border border-[#E4E7EC] hover:border-[#D8BFA8] cursor-pointer space-y-1">
                  <p className="text-[11px] text-[#6E7687]">Produksi & QC</p>
                  <p className="text-sm font-bold tabular-nums text-[#17191C]">{opsData.productionQc.activeProductionOrders} Order Aktif</p>
                  <p className="text-[10px] text-[#6E7687]">{opsData.productionQc.openNonConformances} temuan NC terbuka</p>
                </button>
                <button type="button" onClick={() => onNavigate('hr')} className="text-left p-3 rounded-md border border-[#E4E7EC] hover:border-[#D8BFA8] cursor-pointer space-y-1">
                  <p className="text-[11px] text-[#6E7687]">SDM & Shift</p>
                  <p className="text-sm font-bold tabular-nums text-[#17191C]">{opsData.hrWorkforce.activeEmployees} Karyawan</p>
                  <p className="text-[10px] text-[#6E7687]">{opsData.hrWorkforce.presentToday} hadir · {opsData.hrWorkforce.pendingLeaves} cuti pending</p>
                </button>
                <button type="button" onClick={() => onNavigate('approvals')} className="text-left p-3 rounded-md border border-[#E4E7EC] hover:border-[#D8BFA8] cursor-pointer space-y-1">
                  <p className="text-[11px] text-[#6E7687]">Approval & Tugas</p>
                  <p className={`text-sm font-bold tabular-nums ${opsData.operations.pendingApprovals > 0 ? 'text-[#B45309]' : 'text-[#0F766E]'}`}>{opsData.operations.pendingApprovals} Pending</p>
                  <p className="text-[10px] text-[#6E7687]">{opsData.operations.openTasks} tugas · checklist {formatPct(opsData.operations.checklistAvgPct)}</p>
                </button>
              </div>
            </div>
          )}

          {kpis.transactionCount === 0 && (
            <div className="bg-white border border-[#E4E7EC] rounded-lg p-8 text-center space-y-3">
              <TrendingUp className="w-8 h-8 text-[#6F3E1D] mx-auto" />
              <div className="space-y-1">
                <h2 className="text-sm font-semibold text-[#17191C]">
                  Belum ada transaksi pada rentang tanggal ini
                </h2>
                <p className="text-xs text-[#6E7687] max-w-md mx-auto">
                  Data KPI, produk terlaris, dan tren harian akan terisi otomatis begitu Anda mencatat transaksi pertama melalui Kasir POS.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('pos')}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#6F3E1D] hover:bg-[#583015] rounded-md cursor-pointer"
              >
                Buka Kasir POS
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {kpis.transactionCount > 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Daily trend */}
              <div className="bg-white border border-[#E4E7EC] rounded-lg p-5">
                <h2 className="text-sm font-semibold text-[#17191C] mb-4">
                  Tren Penjualan Harian
                </h2>
                <div className="space-y-2.5">
                  {(data?.dailyTrend || []).map((row) => (
                    <div key={row.date} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono text-[#525866]">{row.date}</span>
                        <span className="font-medium text-[#17191C] tabular-nums">
                          {formatIdr(row.netSales)} ({row.orders} order)
                        </span>
                      </div>
                      <div className="h-2 bg-[#F2F4F7] rounded-sm overflow-hidden">
                        <div
                          className="h-full bg-[#6F3E1D] rounded-sm"
                          style={{ width: `${Math.max(3, (row.netSales / maxTrend) * 100)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Category sales */}
              <div className="bg-white border border-[#E4E7EC] rounded-lg p-5">
                <h2 className="text-sm font-semibold text-[#17191C] mb-4">
                  Penjualan per Kategori
                </h2>
                <div className="space-y-2.5">
                  {(data?.categorySales || []).map((cat) => (
                    <div key={cat.name} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-[#17191C] font-medium">{cat.name}</span>
                        <span className="tabular-nums text-[#525866]">{formatIdr(cat.revenue)}</span>
                      </div>
                      <div className="h-2 bg-[#F2F4F7] rounded-sm overflow-hidden">
                        <div
                          className="h-full bg-[#9A6B4A] rounded-sm"
                          style={{ width: `${Math.max(3, (cat.revenue / maxCategory) * 100)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Top Products */}
            <div className="lg:col-span-2 bg-white border border-[#E4E7EC] rounded-lg p-5">
              <h2 className="text-sm font-semibold text-[#17191C] mb-3">
                Produk Terlaris
              </h2>
              {(data?.topProducts || []).length === 0 ? (
                <p className="text-xs text-[#6E7687] py-4">Belum ada produk terjual pada periode ini.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-[#E4E7EC] text-[#6E7687] text-left">
                        <th className="py-2 font-medium">SKU</th>
                        <th className="py-2 font-medium">Produk</th>
                        <th className="py-2 font-medium text-right">Qty</th>
                        <th className="py-2 font-medium text-right">Pendapatan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F2F4F7]">
                      {(data?.topProducts || []).map((p) => (
                        <tr key={p.sku}>
                          <td className="py-2 font-mono text-[#6E7687]">{p.sku}</td>
                          <td className="py-2 font-medium text-[#17191C]">{p.name}</td>
                          <td className="py-2 text-right tabular-nums">{formatQty(p.qty)}</td>
                          <td className="py-2 text-right tabular-nums font-medium">{formatIdr(p.revenue)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Payment Breakdown & Outlet Sales */}
            <div className="space-y-6">
              <div className="bg-white border border-[#E4E7EC] rounded-lg p-5">
                <h2 className="text-sm font-semibold text-[#17191C] mb-3">
                  Metode Pembayaran
                </h2>
                {(data?.paymentBreakdown || []).length === 0 ? (
                  <p className="text-xs text-[#6E7687]">Belum ada pembayaran tercatat.</p>
                ) : (
                  <div className="space-y-2">
                    {(data?.paymentBreakdown || []).map((pm) => (
                      <div key={pm.name} className="flex items-center justify-between text-xs">
                        <span className="text-[#525866]">{pm.name}</span>
                        <span className="font-medium text-[#17191C] tabular-nums">{formatIdr(pm.amount)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-white border border-[#E4E7EC] rounded-lg p-5">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-sm font-semibold text-[#17191C]">
                    Stok di Bawah Minimum
                  </h2>
                  <button
                    type="button"
                    onClick={() => onNavigate('inventory')}
                    className="text-[11px] font-medium text-[#6F3E1D] hover:underline cursor-pointer"
                  >
                    Lihat Stok
                  </button>
                </div>
                {(data?.lowStockAlerts || []).length === 0 ? (
                  <p className="text-xs text-[#0F766E]">Semua stok bahan berada di atas batas minimum.</p>
                ) : (
                  <div className="space-y-2">
                    {(data?.lowStockAlerts || []).map((a, idx) => (
                      <div key={`${a.outletId}-${idx}`} className="flex items-start gap-2 text-xs">
                        <AlertTriangle className="w-3.5 h-3.5 text-[#B45309] shrink-0 mt-0.5" />
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-[#17191C] truncate">{a.ingredientName}</p>
                          <p className="text-[11px] text-[#6E7687] tabular-nums">
                            Sisa {formatQty(a.currentQty)} / Min {formatQty(a.minimumStock)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {(data?.outletSales || []).length > 1 && (
            <div className="bg-white border border-[#E4E7EC] rounded-lg p-5">
              <h2 className="text-sm font-semibold text-[#17191C] mb-3">
                Performa per Outlet
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-[#E4E7EC] text-[#6E7687] text-left">
                      <th className="py-2 font-medium">Outlet</th>
                      <th className="py-2 font-medium text-right">Order Lunas</th>
                      <th className="py-2 font-medium text-right">Penjualan Bersih</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F2F4F7]">
                    {(data?.outletSales || []).map((o) => (
                      <tr key={o.outletId}>
                        <td className="py-2 font-medium text-[#17191C]">{o.name}</td>
                        <td className="py-2 text-right tabular-nums">{formatQty(o.orders)}</td>
                        <td className="py-2 text-right tabular-nums font-medium">{formatIdr(o.netSales)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
          <div className="bg-white border border-[#E4E7EC] rounded-lg p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#17191C]">
                Modul Enterprise (Fase 3)
              </h2>
              <span className="text-[11px] text-[#6E7687]">Terhubung langsung ke PostgreSQL</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
              {[
                { id: 'accounting' as MvpTab, title: 'Akuntansi GL', sub: 'CoA, Jurnal, P&L & AP/AR' },
                { id: 'payroll' as MvpTab, title: 'Payroll', sub: 'Kompensasi & Slip Gaji' },
                { id: 'crm' as MvpTab, title: 'CRM & Loyalty', sub: 'Member, Poin & Voucher' },
                { id: 'roastery' as MvpTab, title: 'Roastery', sub: 'Lot Bean & Yield Sangrai' },
                { id: 'bi' as MvpTab, title: 'Multi-Outlet BI', sub: 'Budget vs Actual & KPI' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className="text-left p-3 border border-[#E4E7EC] rounded-md bg-[#F7F8FA] hover:bg-[#F7F1EC] hover:border-[#6F3E1D]/30 transition-colors cursor-pointer"
                >
                  <p className="text-xs font-semibold text-[#17191C]">{item.title}</p>
                  <p className="text-[11px] text-[#6E7687] mt-0.5">{item.sub}</p>
                </button>
              ))}
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}

function KpiCard({
  label,
  value,
  sub,
  tone = 'neutral',
}: {
  label: string;
  value: string;
  sub: string;
  tone?: 'neutral' | 'warn' | 'ok';
}) {
  const toneClass =
    tone === 'warn'
      ? 'text-[#B45309]'
      : tone === 'ok'
        ? 'text-[#0F766E]'
        : 'text-[#17191C]';
  return (
    <div className="bg-white border border-[#E4E7EC] rounded-lg p-4 space-y-1.5">
      <p className="text-[11px] font-medium text-[#6E7687]">{label}</p>
      <p className={`text-lg font-bold tracking-tight tabular-nums ${toneClass}`}>{value}</p>
      <p className="text-[11px] text-[#6E7687] leading-snug">{sub}</p>
    </div>
  );
}
