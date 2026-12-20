import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Award,
  BarChart3,
  BookMarked,
  Banknote,
  ChevronRight,
  Cpu,
  Database,
  Flame,
  GraduationCap,
  RefreshCw,
  ShoppingCart,
  TrendingUp,
  X,
} from 'lucide-react';
import { authFetch } from '../../lib/firebase';
import { HorizonHeaderArt } from '../ui5/HorizonHeaderArt';
import { DashboardKpiCharts, type KpiDrillDownTarget } from './DashboardKpiCharts';
import { DemoDataModal } from './DemoDataControl';
import type { MvpDashboardData, MvpOpsDashboardData, MvpOrder, MvpOutlet, MvpTab } from '../../types/mvp';
import { formatDateTime, formatIdr, formatPct, formatQty, todayWib } from '../../utils/mvpFormat';

function daysAgoWib(days: number): string {
  const wibMs = Date.now() + 7 * 3600 * 1000 - days * 86400 * 1000;
  return new Date(wibMs).toISOString().slice(0, 10);
}

interface Props {
  outlets: MvpOutlet[];
  activeOutletId: number | null;
  onNavigate: (tab: MvpTab) => void;
  onRefreshContext?: () => void;
  canManageDemo?: boolean;
}

export function MvpDashboardView({ outlets, activeOutletId: _activeOutletId, onNavigate, onRefreshContext, canManageDemo = false }: Props) {
  const [startDate, setStartDate] = useState(() => daysAgoWib(6));
  const [endDate, setEndDate] = useState(() => todayWib());
  const [outletFilter, setOutletFilter] = useState<string>('all');
  const [data, setData] = useState<MvpDashboardData | null>(null);
  const [opsData, setOpsData] = useState<MvpOpsDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [demoModalOpen, setDemoModalOpen] = useState(false);
  const [drillTarget, setDrillTarget] = useState<KpiDrillDownTarget | null>(null);
  const [drillOrders, setDrillOrders] = useState<MvpOrder[]>([]);
  const [drillLoading, setDrillLoading] = useState(false);
  const [drillError, setDrillError] = useState<string | null>(null);

  const openDrillDown = useCallback(
    async (target: KpiDrillDownTarget) => {
      setDrillTarget(target);
      setDrillOrders([]);
      setDrillError(null);
      setDrillLoading(true);
      try {
        const params = new URLSearchParams();
        if (target.type === 'outlet') {
          params.set('outletId', target.value);
        } else if (outletFilter !== 'all') {
          params.set('outletId', outletFilter);
        }
        if (target.type === 'date') {
          params.set('date', target.value);
        }
        const resp = await authFetch(`/api/orders?${params.toString()}`);
        const json = await resp.json();
        if (!resp.ok) throw new Error(json.error || 'Gagal memuat detail order.');
        const all = ((json.orders || []) as MvpOrder[]).filter(
          (o) =>
            o.orderStatus === 'paid' &&
            (target.type === 'date' || (o.businessDate >= startDate && o.businessDate <= endDate))
        );
        const filtered = all.filter((o) => {
          if (target.type === 'payment') {
            return o.payments.some((p) => p.paymentNameSnapshot === target.value);
          }
          if (target.type === 'category') {
            return o.items.some((i) => i.categoryNameSnapshot === target.value);
          }
          if (target.type === 'channel') {
            return (o.channel || 'pos') === target.value;
          }
          return true;
        });
        setDrillOrders(filtered);
      } catch (err) {
        setDrillError(err instanceof Error ? err.message : 'Gagal memuat drill-down.');
      } finally {
        setDrillLoading(false);
      }
    },
    [outletFilter, startDate, endDate]
  );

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
  const activePreset =
    endDate === todayWib()
      ? startDate === todayWib()
        ? '1d'
        : startDate === daysAgoWib(6)
          ? '7d'
          : startDate === daysAgoWib(29)
            ? '30d'
            : null
      : null;

  const applyPreset = (days: number) => {
    setStartDate(daysAgoWib(days - 1));
    setEndDate(todayWib());
  };

  return (
    <div className="space-y-4">
      {/* SAP Fiori Morning Horizon Compact Hero Header + Docked FilterBar */}
      <section className="sap-card overflow-hidden">
        <div className="sap-hero-header-docked px-5 py-4">
          <HorizonHeaderArt />
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="min-w-0 space-y-0.5">
              <p className="text-[11px] font-medium text-white/80">
                Operasional Inti · Ringkasan Eksekutif
              </p>
              <h1 className="text-[21px] font-bold tracking-tight text-white">
                Dashboard Pemilik
              </h1>
              <p className="text-[12px] text-white/85">
                Penjualan, laba kotor, arus kas, dan stok bahan baku aktual
                <span className="mx-1.5 opacity-60" aria-hidden="true">·</span>
                <span className="tabular-nums">{startDate} s/d {endDate}</span>
                {data?.comparison && (
                  <span className="ml-1.5 text-white/70 tabular-nums">
                    (pembanding {data.comparison.prevPeriod.startDate} s/d {data.comparison.prevPeriod.endDate})
                  </span>
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onNavigate('pos')}
                className="inline-flex items-center gap-1.5 h-8 px-3 text-xs sap-btn-hero-primary cursor-pointer whitespace-nowrap"
              >
                <ShoppingCart className="w-3.5 h-3.5" />
                Buka Kasir POS
              </button>
              <button
                type="button"
                onClick={() => setDemoModalOpen(true)}
                className="inline-flex items-center gap-1.5 h-8 px-3 text-xs sap-btn-hero-ghost cursor-pointer whitespace-nowrap"
              >
                <Database className="w-3.5 h-3.5" />
                Data Demo
              </button>
              <button
                type="button"
                onClick={() => void load()}
                disabled={loading}
                className="inline-flex items-center gap-1.5 h-8 px-3 text-xs sap-btn-hero-ghost cursor-pointer whitespace-nowrap disabled:opacity-60"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                Muat Ulang
              </button>
            </div>
          </div>
        </div>

        <div className="px-5 py-2.5 bg-white border-t border-[#E2E8F0] flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <label className="text-[11.5px] font-medium text-[#435A70] whitespace-nowrap">
              Outlet
            </label>
            <select
              value={outletFilter}
              onChange={(e) => setOutletFilter(e.target.value)}
              className="h-8 min-w-[165px] px-2.5 text-xs sap-input"
            >
              <option value="all">Semua Outlet</option>
              {outlets.map((o) => (
                <option key={o.id} value={String(o.id)}>
                  {o.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-2">
            <label className="text-[11.5px] font-medium text-[#435A70] whitespace-nowrap">
              Periode
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="h-8 px-2 text-xs sap-input"
            />
            <span className="text-[11px] text-[#556B82]">s/d</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="h-8 px-2 text-xs sap-input"
            />
          </div>
          <div className="inline-flex items-center rounded-md border border-[#D5DADD] bg-[#F5F6F7] p-0.5 ml-auto">
            {[
              { id: '1d', label: 'Hari Ini', days: 1 },
              { id: '7d', label: '7 Hari', days: 7 },
              { id: '30d', label: '30 Hari', days: 30 },
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => applyPreset(p.days)}
                className={`h-6.5 px-2.5 text-[11px] font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
                  activePreset === p.id
                    ? 'bg-white text-[#0064D9] shadow-2xs border border-[#D5DADD]'
                    : 'text-[#475E75] hover:text-[#1D2D3E] border border-transparent'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {error && (
        <div className="p-3.5 bg-[#FFF3F3] border border-[#F5C2C2] rounded-xl text-xs text-[#AA0808] flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading && !data ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-[118px] sap-card animate-pulse" />
          ))}
        </div>
      ) : kpis ? (
        <>
          {/* SAP Horizon Compact KPI Tiles */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <HorizonKpiTile
              label="Penjualan Bersih"
              value={formatIdr(kpis.netSales)}
              sub={`Kotor ${formatIdr(kpis.grossSales)} · Diskon ${formatIdr(kpis.discountTotal)}`}
              footer="Pendapatan aktual periode"
              deltaPct={data?.comparison?.deltas.netSalesPct}
            />
            <HorizonKpiTile
              label="Transaksi Lunas"
              value={formatQty(kpis.transactionCount)}
              sub={`Rata-rata ${formatIdr(kpis.avgOrderValue)} / order`}
              footer="Order selesai dibayar"
              deltaPct={data?.comparison?.deltas.transactionCountPct}
            />
            <HorizonKpiTile
              label="Laba Kotor & Margin"
              value={
                kpis.isCostComplete && kpis.grossProfit !== null
                  ? formatIdr(kpis.grossProfit)
                  : 'Belum Lengkap'
              }
              sub={
                kpis.transactionCount === 0
                  ? 'Belum ada transaksi pada periode ini'
                  : kpis.isCostComplete
                    ? `Margin ${formatPct(kpis.grossMarginPct)} · Food Cost ${formatPct(kpis.foodCostPct)}`
                    : 'Lengkapi biaya resep produk untuk margin'
              }
              footer="Analisis profitabilitas"
              tone={kpis.isCostComplete && kpis.grossProfit !== null ? 'positive' : 'neutral'}
              deltaPct={data?.comparison?.deltas.grossProfitPct}
            />
            <HorizonKpiTile
              label="Estimasi Kas Shift Aktif"
              value={formatIdr(kpis.expectedCash)}
              sub={`${kpis.openShiftCount} shift terbuka · Selisih ${formatIdr(kpis.totalCashVariance)}`}
              footer="Posisi kas operasional"
            />
            <HorizonKpiTile
              label="Pajak Terkumpul"
              value={formatIdr(kpis.taxTotal)}
              sub="Berdasarkan konfigurasi pajak outlet"
              footer="Kewajiban pajak periode"
            />
            <HorizonKpiTile
              label="Nilai Persediaan"
              value={formatIdr(kpis.stockValue)}
              sub="Berdasarkan harga pokok standar bahan"
              footer="Aset stok berjalan"
            />
            <HorizonKpiTile
              label="Peringatan Stok Minimum"
              value={`${kpis.lowStockCount} bahan`}
              sub={
                kpis.lowStockCount > 0
                  ? 'Perlu pengisian ulang segera'
                  : 'Seluruh bahan di atas minimum'
              }
              footer={kpis.lowStockCount > 0 ? 'Status: Perlu Tindakan' : 'Status: Aman'}
              tone={kpis.lowStockCount > 0 ? 'critical' : 'positive'}
            />
            <HorizonKpiTile
              label="Nilai Waste Periode"
              value={formatIdr(kpis.wasteValue)}
              sub="Barang rusak, tumpah, atau kedaluwarsa"
              footer={kpis.wasteValue > 0 ? 'Status: Perlu Dipantau' : 'Status: Bersih'}
              tone={kpis.wasteValue > 0 ? 'critical' : 'neutral'}
              deltaPct={data?.comparison?.deltas.wasteValuePct}
              invertDelta
            />
          </div>

          {/* Operational Control Launchpad Tiles (Fase 2) */}
          {opsData && (
            <section className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
                <div>
                  <h2 className="text-[14px] font-bold text-[#1D2D3E]">
                    Kontrol Operasional (Fase 2)
                  </h2>
                  <p className="text-[11px] text-[#556B82]">
                    Ringkasan langsung Procurement, Gudang, Produksi, SDM, dan Approval Engine
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('approvals')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#0064D9] hover:text-[#004FB3] hover:underline cursor-pointer whitespace-nowrap"
                >
                  Pusat Approval
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2.5">
                <button
                  type="button"
                  onClick={() => onNavigate('procurement')}
                  className="sap-tile px-3 py-2.5 text-left flex flex-col justify-between gap-2 cursor-pointer"
                >
                  <div>
                    <p className="text-[11px] font-semibold text-[#475E75]">Procurement</p>
                    <p className="text-[18px] leading-tight font-bold tabular-nums text-[#1D2D3E] mt-1">
                      {opsData.procurement.openPo}
                    </p>
                    <p className="text-[10.5px] text-[#556B82] mt-0.5">PO Terbuka</p>
                  </div>
                  <p className="text-[10.5px] text-[#556B82] pt-1.5 border-t border-[#EAECEE]">
                    {opsData.procurement.pendingPr} PR pending · {opsData.procurement.flaggedInvoices} selisih
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('warehouse')}
                  className="sap-tile px-3 py-2.5 text-left flex flex-col justify-between gap-2 cursor-pointer"
                >
                  <div>
                    <p className="text-[11px] font-semibold text-[#475E75]">Gudang & Batch</p>
                    <p className="text-[18px] leading-tight font-bold tabular-nums text-[#1D2D3E] mt-1">
                      {opsData.inventory.lowStockReorderCount}
                    </p>
                    <p className="text-[10.5px] text-[#556B82] mt-0.5">Perlu Reorder</p>
                  </div>
                  <p className="text-[10.5px] text-[#556B82] pt-1.5 border-t border-[#EAECEE]">
                    {opsData.inventory.expiringBatches14d} exp &lt;14h · {opsData.inventory.inTransitTransfers} transit
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('production')}
                  className="sap-tile px-3 py-2.5 text-left flex flex-col justify-between gap-2 cursor-pointer"
                >
                  <div>
                    <p className="text-[11px] font-semibold text-[#475E75]">Produksi & QC</p>
                    <p className="text-[18px] leading-tight font-bold tabular-nums text-[#1D2D3E] mt-1">
                      {opsData.productionQc.activeProductionOrders}
                    </p>
                    <p className="text-[10.5px] text-[#556B82] mt-0.5">Order Aktif</p>
                  </div>
                  <p className="text-[10.5px] text-[#556B82] pt-1.5 border-t border-[#EAECEE]">
                    {opsData.productionQc.openNonConformances} temuan NC terbuka
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('hr')}
                  className="sap-tile px-3 py-2.5 text-left flex flex-col justify-between gap-2 cursor-pointer"
                >
                  <div>
                    <p className="text-[11px] font-semibold text-[#475E75]">SDM & Shift</p>
                    <p className="text-[18px] leading-tight font-bold tabular-nums text-[#1D2D3E] mt-1">
                      {opsData.hrWorkforce.activeEmployees}
                    </p>
                    <p className="text-[10.5px] text-[#556B82] mt-0.5">Karyawan Aktif</p>
                  </div>
                  <p className="text-[10.5px] text-[#556B82] pt-1.5 border-t border-[#EAECEE]">
                    {opsData.hrWorkforce.presentToday} hadir · {opsData.hrWorkforce.pendingLeaves} cuti
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('approvals')}
                  className="sap-tile px-3 py-2.5 text-left flex flex-col justify-between gap-2 cursor-pointer"
                >
                  <div>
                    <p className="text-[11px] font-semibold text-[#475E75]">Approval & Tugas</p>
                    <p
                      className={`text-[18px] leading-tight font-bold tabular-nums mt-1 ${
                        opsData.operations.pendingApprovals > 0
                          ? 'text-[#B44B00]'
                          : 'text-[#256F3A]'
                      }`}
                    >
                      {opsData.operations.pendingApprovals}
                    </p>
                    <p className="text-[10.5px] text-[#556B82] mt-0.5">Pending Approval</p>
                  </div>
                  <p className="text-[10.5px] text-[#556B82] pt-1.5 border-t border-[#EAECEE]">
                    {opsData.operations.openTasks} tugas · checklist {formatPct(opsData.operations.checklistAvgPct)}
                  </p>
                </button>
              </div>
            </section>
          )}

          {kpis.transactionCount === 0 && (
            <div className="sap-card p-7 text-center space-y-2.5">
              <div className="w-10 h-10 rounded-lg bg-[#EBF5FF] text-[#0064D9] flex items-center justify-center mx-auto">
                <TrendingUp className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h2 className="text-[13px] font-bold text-[#1D2D3E]">
                  Belum ada transaksi pada rentang tanggal ini
                </h2>
                <p className="text-xs text-[#556B82] max-w-md mx-auto leading-relaxed">
                  Grafik penjualan harian, produk terlaris, dan analisis margin akan tampil otomatis setelah transaksi pertama dicatat melalui Kasir POS.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => onNavigate('pos')}
                  className="inline-flex items-center gap-1.5 h-8 px-3.5 text-xs sap-btn-emphasized cursor-pointer"
                >
                  Buka Kasir POS
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setDemoModalOpen(true)}
                  className="inline-flex items-center gap-1.5 h-8 px-3.5 text-xs sap-btn-default cursor-pointer"
                >
                  <Database className="w-3.5 h-3.5" />
                  Muat Full Data Demo
                </button>
              </div>
            </div>
          )}

          {data && kpis.transactionCount > 0 && (
            <DashboardKpiCharts
              data={data}
              opsData={opsData}
              onDrillDown={(target) => void openDrillDown(target)}
            />
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
            {/* Top Products UI5 Table */}
            <div className="lg:col-span-2 sap-card overflow-hidden">
              <div className="px-3.5 py-2.5 border-b border-[#EAECEE]">
                <h2 className="text-[13px] font-bold text-[#1D2D3E]">Produk Terlaris</h2>
              </div>
              {(data?.topProducts || []).length === 0 ? (
                <p className="text-xs text-[#556B82] p-4">
                  Belum ada produk terjual pada periode ini.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-[#D5DADD] text-left">
                        <th className="py-1.5 px-3.5 font-semibold">SKU</th>
                        <th className="py-1.5 px-2.5 font-semibold">Produk</th>
                        <th className="py-1.5 px-2.5 font-semibold text-right">Qty</th>
                        <th className="py-1.5 px-3.5 font-semibold text-right">Pendapatan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EAECEE]">
                      {(data?.topProducts || []).map((p) => (
                        <tr key={p.sku}>
                          <td className="py-1.5 px-3.5 font-mono text-[#556B82]">{p.sku}</td>
                          <td className="py-1.5 px-2.5 font-medium text-[#1D2D3E]">{p.name}</td>
                          <td className="py-1.5 px-2.5 text-right tabular-nums">{formatQty(p.qty)}</td>
                          <td className="py-1.5 px-3.5 text-right tabular-nums font-semibold text-[#1D2D3E]">
                            {formatIdr(p.revenue)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="space-y-3.5">
              <div className="sap-card p-3.5">
                <h2 className="text-[13px] font-bold text-[#1D2D3E] mb-2">
                  Metode Pembayaran
                </h2>
                {(data?.paymentBreakdown || []).length === 0 ? (
                  <p className="text-xs text-[#556B82]">Belum ada pembayaran tercatat.</p>
                ) : (
                  <div className="divide-y divide-[#EAECEE]">
                    {(data?.paymentBreakdown || []).map((pm) => (
                      <div key={pm.name} className="flex items-center justify-between py-1.5 text-xs">
                        <span className="text-[#475E75]">{pm.name}</span>
                        <span className="font-semibold text-[#1D2D3E] tabular-nums">
                          {formatIdr(pm.amount)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="sap-card p-3.5">
                <div className="flex items-center justify-between mb-2">
                  <h2 className="text-[13px] font-bold text-[#1D2D3E]">
                    Stok di Bawah Minimum
                  </h2>
                  <button
                    type="button"
                    onClick={() => onNavigate('inventory')}
                    className="text-xs font-semibold text-[#0064D9] hover:text-[#004FB3] hover:underline cursor-pointer"
                  >
                    Lihat Stok
                  </button>
                </div>
                {(data?.lowStockAlerts || []).length === 0 ? (
                  <p className="text-xs text-[#256F3A]">
                    Semua stok bahan berada di atas batas minimum.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {(data?.lowStockAlerts || []).map((a, idx) => (
                      <div key={`${a.outletId}-${idx}`} className="flex items-start gap-2 text-xs">
                        <AlertTriangle className="w-3.5 h-3.5 text-[#B44B00] shrink-0 mt-0.5" />
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-[#1D2D3E] truncate">
                            {a.ingredientName}
                          </p>
                          <p className="text-[11px] text-[#556B82] tabular-nums">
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
            <div className="sap-card overflow-hidden">
              <div className="px-3.5 py-2.5 border-b border-[#EAECEE]">
                <h2 className="text-[13px] font-bold text-[#1D2D3E]">Performa per Outlet</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-[#D5DADD] text-left">
                      <th className="py-1.5 px-3.5 font-semibold">Outlet</th>
                      <th className="py-1.5 px-2.5 font-semibold text-right">Order Lunas</th>
                      <th className="py-1.5 px-3.5 font-semibold text-right">Penjualan Bersih</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAECEE]">
                    {(data?.outletSales || []).map((o) => (
                      <tr key={o.outletId}>
                        <td className="py-1.5 px-3.5 font-medium text-[#1D2D3E]">{o.name}</td>
                        <td className="py-1.5 px-2.5 text-right tabular-nums">{formatQty(o.orders)}</td>
                        <td className="py-1.5 px-3.5 text-right tabular-nums font-semibold">
                          {formatIdr(o.netSales)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Enterprise & Advanced Launchpad Tiles */}
          <section className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
              <h2 className="text-[14px] font-bold text-[#1D2D3E]">
                Modul Enterprise & Lanjutan
              </h2>
              <span className="text-[11px] text-[#556B82]">Akses cepat ruang kerja SAP-style</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
              {[
                { id: 'accounting' as MvpTab, title: 'Akuntansi GL', sub: 'CoA, Jurnal, P&L & AP/AR', icon: BookMarked },
                { id: 'payroll' as MvpTab, title: 'Payroll', sub: 'Kompensasi & Slip Gaji', icon: Banknote },
                { id: 'crm' as MvpTab, title: 'CRM & Loyalty', sub: 'Member, Poin & Voucher', icon: Award },
                { id: 'roastery' as MvpTab, title: 'Roastery', sub: 'Lot Bean & Yield Sangrai', icon: Flame },
                { id: 'bi' as MvpTab, title: 'Multi-Outlet BI', sub: 'Budget vs Actual & KPI', icon: BarChart3 },
                { id: 'financial_control' as MvpTab, title: 'Financial Control', sub: 'Margin, Alert & Arus Kas', icon: TrendingUp },
                { id: 'channels_training' as MvpTab, title: 'Channels & Training', sub: 'Channel Jual & Kompetensi', icon: GraduationCap },
                { id: 'advanced_platform' as MvpTab, title: 'Platform Lanjutan', sub: 'Forecast, Reorder & Franchise', icon: Cpu },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onNavigate(item.id)}
                    className="sap-tile p-3 text-left flex flex-col justify-between gap-2 cursor-pointer"
                  >
                    <div className="flex items-start gap-2.5">
                      <div className="w-7 h-7 rounded-md bg-[#EBF5FF] text-[#0064D9] flex items-center justify-center shrink-0">
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[12.5px] font-bold text-[#1D2D3E] truncate">{item.title}</p>
                        <p className="text-[11px] text-[#556B82] mt-0.5 leading-snug">{item.sub}</p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </>
      ) : null}

      {drillTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Drill-down ${drillTarget.label}`}
        >
          <div
            className="fixed inset-0 bg-[#1D2D3E]/45 backdrop-blur-[1px]"
            onClick={() => setDrillTarget(null)}
          />
          <div className="relative bg-white border border-[#CBD5E1] rounded-xl shadow-[0_18px_48px_rgba(29,45,62,0.22)] w-full max-w-3xl max-h-[85vh] flex flex-col overflow-hidden">
            <div className="px-4 py-3 border-b border-[#E2E8F0] flex items-center justify-between gap-3 bg-[#F8FAFC]">
              <div>
                <h3 className="text-[13.5px] font-bold text-[#1D2D3E]">
                  Drill-Down KPI · {drillTarget.label}
                </h3>
                <p className="text-[11px] text-[#556B82] tabular-nums">
                  Periode {startDate} s/d {endDate}
                  {drillTarget.summary ? ` · ${drillTarget.summary}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDrillTarget(null)}
                className="p-1.5 rounded-md text-[#556B82] hover:bg-[#EAEFF4] hover:text-[#1D2D3E] cursor-pointer"
                aria-label="Tutup drill-down"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              {drillLoading ? (
                <p className="py-10 text-center text-xs text-[#556B82]">
                  Memuat daftar transaksi terkait...
                </p>
              ) : drillError ? (
                <div className="p-3 rounded-lg bg-[#FFF2F2] border border-[#F4C0C0] text-xs text-[#AA0808]">
                  {drillError}
                </div>
              ) : drillOrders.length === 0 ? (
                <p className="py-10 text-center text-xs text-[#556B82]">
                  Tidak ada transaksi lunas yang cocok dengan irisan ini.
                </p>
              ) : (
                <div className="overflow-x-auto border border-[#DCE3EA] rounded-lg">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="bg-[#EEF2F7] text-left">
                        <th className="px-3 py-2 font-semibold">No. Order</th>
                        <th className="px-2.5 py-2 font-semibold">Waktu</th>
                        <th className="px-2.5 py-2 font-semibold">Outlet</th>
                        <th className="px-2.5 py-2 font-semibold">Bayar</th>
                        <th className="px-2.5 py-2 font-semibold">Item</th>
                        <th className="px-3 py-2 font-semibold text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EAEFF4]">
                      {drillOrders.map((o) => (
                        <tr key={o.id} className="hover:bg-[#F5F9FF]">
                          <td className="px-3 py-2 font-mono text-[#1D2D3E] whitespace-nowrap">
                            {o.orderNumber}
                          </td>
                          <td className="px-2.5 py-2 text-[#435A70] whitespace-nowrap tabular-nums">
                            {formatDateTime(o.createdAt)}
                          </td>
                          <td className="px-2.5 py-2 text-[#435A70] truncate max-w-[140px]">
                            {o.outletName || '-'}
                          </td>
                          <td className="px-2.5 py-2 text-[#435A70] whitespace-nowrap">
                            {o.payments[0]?.paymentNameSnapshot || '-'}
                          </td>
                          <td className="px-2.5 py-2 text-[#556B82] truncate max-w-[190px]">
                            {o.items.map((it) => `${formatQty(it.quantity)}x ${it.productNameSnapshot}`).join(', ')}
                          </td>
                          <td className="px-3 py-2 text-right font-semibold tabular-nums whitespace-nowrap">
                            {formatIdr(o.grandTotal)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="px-4 py-2.5 border-t border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-between gap-2 text-xs">
              <span className="text-[#556B82] tabular-nums">
                {drillOrders.length} transaksi ditampilkan · Total{' '}
                <strong className="text-[#1D2D3E]">
                  {formatIdr(drillOrders.reduce((s, o) => s + Number(o.grandTotal || 0), 0))}
                </strong>
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setDrillTarget(null);
                    onNavigate('orders');
                  }}
                  className="px-3 py-1.5 text-xs sap-btn-default cursor-pointer"
                >
                  Buka Riwayat Order
                </button>
                <button
                  type="button"
                  onClick={() => setDrillTarget(null)}
                  className="px-3 py-1.5 text-xs sap-btn-emphasized cursor-pointer"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <DemoDataModal
        open={demoModalOpen}
        onClose={() => setDemoModalOpen(false)}
        canManage={canManageDemo}
        onDataChanged={() => {
          setOutletFilter('all');
          void load();
          onRefreshContext?.();
        }}
      />
    </div>
  );
}

function HorizonKpiTile({
  label,
  value,
  sub,
  footer,
  tone = 'neutral',
  deltaPct,
  invertDelta = false,
}: {
  label: string;
  value: string;
  sub: string;
  footer: string;
  tone?: 'neutral' | 'critical' | 'positive';
  deltaPct?: number | null;
  invertDelta?: boolean;
}) {
  const valueClass =
    tone === 'critical'
      ? 'text-[#B44B00]'
      : tone === 'positive'
        ? 'text-[#256F3A]'
        : 'text-[#1D2D3E]';
  const footerClass =
    tone === 'critical'
      ? 'text-[#B44B00] font-semibold'
      : tone === 'positive'
        ? 'text-[#256F3A] font-medium'
        : 'text-[#556B82]';

  const hasDelta = deltaPct !== null && deltaPct !== undefined && Number.isFinite(deltaPct);
  const isPositiveMove = hasDelta ? (invertDelta ? deltaPct <= 0 : deltaPct >= 0) : false;

  return (
    <div className="sap-card px-3.5 py-3 flex flex-col justify-between gap-2">
      <div className="space-y-0.5">
        <div className="flex items-center justify-between gap-1.5">
          <p className="text-[11px] font-semibold text-[#435A70] truncate">{label}</p>
          {hasDelta && (
            <span
              title="Perubahan dibanding periode sebelumnya yang setara"
              className={`inline-flex items-center gap-0.5 text-[10px] font-bold tabular-nums shrink-0 ${
                isPositiveMove ? 'text-[#256F3A]' : 'text-[#AA0808]'
              }`}
            >
              {deltaPct >= 0 ? (
                <ArrowUpRight className="w-3 h-3" />
              ) : (
                <ArrowDownRight className="w-3 h-3" />
              )}
              {deltaPct > 0 ? '+' : ''}
              {deltaPct.toFixed(1).replace('.', ',')}%
            </span>
          )}
        </div>
        <p className={`sap-kpi-value text-[20px] leading-[1.2] font-bold tracking-[-0.02em] ${valueClass}`}>
          {value}
        </p>
        <p className="text-[11px] text-[#556B82] leading-snug truncate" title={sub}>
          {sub}
        </p>
      </div>
      <div className={`pt-1.5 border-t border-[#EAEFF4] text-[10.5px] ${footerClass}`}>
        {footer}
      </div>
    </div>
  );
}
