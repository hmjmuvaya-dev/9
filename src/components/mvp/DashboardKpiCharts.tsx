import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { MvpDashboardData, MvpOpsDashboardData } from '../../types/mvp';
import { formatIdr, formatPct, formatQty } from '../../utils/mvpFormat';

// SAP Fiori Morning Horizon VizFrame qualitative palette
const HORIZON_PALETTE = [
  '#0064D9', // SAP Cobalt
  '#00A2E8', // Horizon Azure
  '#5D36FF', // Horizon Indigo
  '#256F3A', // Positive Green
  '#DF6E0C', // Critical Amber
  '#0F7C7C', // Horizon Teal
  '#6E8195', // Neutral Slate
];

const CHANNEL_LABEL: Record<string, string> = {
  pos: 'Dine-In / POS',
  takeaway: 'Takeaway',
  gofood: 'GoFood',
  grabfood: 'GrabFood',
  shopeefood: 'ShopeeFood',
  whatsapp: 'WhatsApp',
};

const CATEGORY_LABEL: Record<string, string> = {
  beverage: 'Minuman',
  pastry: 'Pastry',
  food: 'Makanan',
  snack: 'Snack',
  beans: 'Biji Kopi',
  merchandise: 'Merchandise',
};

function formatCompactIdr(val: number): string {
  const abs = Math.abs(val);
  if (abs >= 1_000_000_000) return `${(val / 1_000_000_000).toFixed(1).replace('.', ',')}M`;
  if (abs >= 1_000_000) return `${(val / 1_000_000).toFixed(1).replace('.', ',')}jt`;
  if (abs >= 1_000) return `${Math.round(val / 1_000)}rb`;
  return `${val}`;
}

function formatShortDate(dateStr: string): string {
  if (!dateStr || dateStr.length < 10) return dateStr;
  return `${dateStr.slice(8, 10)}/${dateStr.slice(5, 7)}`;
}

interface TooltipPayloadItem {
  name?: string;
  value?: number | string;
  color?: string;
  dataKey?: string;
}

function HorizonTooltip({
  active,
  payload,
  label,
  valueFormatter = (v) => formatIdr(v),
}: {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: string;
  valueFormatter?: (v: number, dataKey?: string) => string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="bg-white border border-[#D4DCE4] rounded-lg px-3 py-2 shadow-[0_8px_24px_rgba(29,45,62,0.14)] text-[11px] min-w-[155px]">
      {label && (
        <p className="font-bold text-[#1D2D3E] pb-1 mb-1 border-b border-[#EAEFF4]">
          {label}
        </p>
      )}
      <div className="space-y-1">
        {payload.map((entry, idx) => {
          const numVal = Number(entry.value ?? 0);
          return (
            <div key={idx} className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 text-[#435A70]">
                <span
                  className="w-2 h-2 rounded-[2px] shrink-0"
                  style={{ backgroundColor: entry.color || '#0064D9' }}
                />
                {entry.name}
              </span>
              <span className="font-semibold text-[#1D2D3E] tabular-nums">
                {valueFormatter(numVal, entry.dataKey)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export interface KpiDrillDownTarget {
  type: 'date' | 'payment' | 'category' | 'outlet' | 'channel';
  value: string;
  label: string;
  summary?: string;
}

interface Props {
  data: MvpDashboardData;
  opsData: MvpOpsDashboardData | null;
  onDrillDown?: (target: KpiDrillDownTarget) => void;
}

export function DashboardKpiCharts({ data, opsData, onDrillDown }: Props) {
  const kpis = data.kpis;
  const [compareMode, setCompareMode] = useState<'outlet' | 'channel'>(
    (data.outletSales?.length ?? 0) > 1 ? 'outlet' : 'channel'
  );
  const [trendMode, setTrendMode] = useState<'revenue' | 'orders'>('revenue');

  const trendChartData = useMemo(
    () =>
      (data.dailyTrend || []).map((d) => ({
        dateLabel: formatShortDate(d.date),
        fullDate: d.date,
        netSales: d.netSales,
        cogs: d.cogs ?? 0,
        grossProfit: d.grossProfit ?? 0,
        orders: d.orders,
      })),
    [data.dailyTrend]
  );

  const hasTrendProfit = useMemo(
    () => (data.dailyTrend || []).some((d) => d.grossProfit !== null && d.grossProfit !== undefined),
    [data.dailyTrend]
  );

  const profitabilitySlices = useMemo(() => {
    if (!kpis) return [];
    const items: { name: string; value: number; color: string }[] = [];
    if (kpis.isCostComplete && kpis.grossProfit !== null && kpis.totalCogs !== null) {
      if (kpis.grossProfit > 0) {
        items.push({ name: 'Laba Kotor', value: kpis.grossProfit, color: '#256F3A' });
      }
      if (kpis.totalCogs > 0) {
        items.push({ name: 'HPP / COGS', value: kpis.totalCogs, color: '#0064D9' });
      }
    } else if (kpis.netSales > 0) {
      items.push({ name: 'Penjualan Bersih', value: kpis.netSales, color: '#0064D9' });
    }
    if (kpis.discountTotal > 0) {
      items.push({ name: 'Diskon', value: kpis.discountTotal, color: '#DF6E0C' });
    }
    if (kpis.wasteValue > 0) {
      items.push({ name: 'Waste', value: kpis.wasteValue, color: '#AA0808' });
    }
    return items;
  }, [kpis]);

  const profitabilityTotal = useMemo(
    () => profitabilitySlices.reduce((s, x) => s + x.value, 0) || 1,
    [profitabilitySlices]
  );

  const paymentSlices = useMemo(
    () =>
      (data.paymentBreakdown || []).map((p, idx) => ({
        name: p.name,
        value: p.amount,
        color: HORIZON_PALETTE[idx % HORIZON_PALETTE.length],
      })),
    [data.paymentBreakdown]
  );

  const paymentTotal = useMemo(
    () => paymentSlices.reduce((s, x) => s + x.value, 0) || 1,
    [paymentSlices]
  );

  const categoryData = useMemo(
    () =>
      (data.categorySales || []).map((c, idx) => ({
        rawName: c.name,
        name: CATEGORY_LABEL[c.name] || c.name,
        revenue: c.revenue,
        color: HORIZON_PALETTE[idx % HORIZON_PALETTE.length],
      })),
    [data.categorySales]
  );

  const compareData = useMemo(() => {
    if (compareMode === 'outlet' && (data.outletSales?.length ?? 0) > 0) {
      return (data.outletSales || []).map((o) => ({
        rawId: String(o.outletId),
        fullName: o.name,
        name: o.name.replace('Kopi Nusantara — ', '').replace('Outlet Pilot 01 — ', ''),
        revenue: o.netSales,
        orders: o.orders,
      }));
    }
    return (data.channelSales || []).map((c) => ({
      rawId: c.channel,
      fullName: CHANNEL_LABEL[c.channel] || c.channel,
      name: CHANNEL_LABEL[c.channel] || c.channel,
      revenue: c.revenue,
      orders: c.orders,
    }));
  }, [compareMode, data.outletSales, data.channelSales]);

  const bulletMetrics = useMemo(() => {
    if (!kpis) return [];
    const list: {
      label: string;
      actual: number;
      target: number;
      max: number;
      targetLabel: string;
      status: 'positive' | 'warning' | 'critical' | 'neutral';
      note: string;
    }[] = [];

    if (kpis.isCostComplete && kpis.grossMarginPct !== null) {
      list.push({
        label: 'Gross Margin (%)',
        actual: kpis.grossMarginPct,
        target: 65,
        max: 100,
        targetLabel: 'Target ≥ 65%',
        status: kpis.grossMarginPct >= 65 ? 'positive' : kpis.grossMarginPct >= 55 ? 'warning' : 'critical',
        note: formatPct(kpis.grossMarginPct),
      });
    }
    if (kpis.isCostComplete && kpis.foodCostPct !== null) {
      list.push({
        label: 'Food Cost Ratio (%)',
        actual: kpis.foodCostPct,
        target: 32,
        max: 60,
        targetLabel: 'Batas ≤ 32%',
        status: kpis.foodCostPct <= 32 ? 'positive' : kpis.foodCostPct <= 38 ? 'warning' : 'critical',
        note: formatPct(kpis.foodCostPct),
      });
    }
    const wasteRatio = kpis.netSales > 0 ? (kpis.wasteValue / kpis.netSales) * 100 : 0;
    list.push({
      label: 'Rasio Waste (%)',
      actual: wasteRatio,
      target: 2,
      max: 10,
      targetLabel: 'Batas ≤ 2,0%',
      status: wasteRatio <= 2 ? 'positive' : wasteRatio <= 4 ? 'warning' : 'critical',
      note: formatPct(wasteRatio),
    });
    if (opsData && opsData.hrWorkforce.activeEmployees > 0) {
      const attPct = (opsData.hrWorkforce.presentToday / opsData.hrWorkforce.activeEmployees) * 100;
      list.push({
        label: 'Kehadiran Hari Ini',
        actual: Math.min(100, attPct),
        target: 90,
        max: 100,
        targetLabel: 'Target ≥ 90%',
        status: attPct >= 90 ? 'positive' : attPct >= 75 ? 'warning' : 'critical',
        note: `${opsData.hrWorkforce.presentToday}/${opsData.hrWorkforce.activeEmployees} (${formatPct(attPct)})`,
      });
    }
    if (opsData && opsData.operations.checklistsToday > 0) {
      list.push({
        label: 'Kepatuhan Checklist',
        actual: Math.min(100, opsData.operations.checklistAvgPct),
        target: 95,
        max: 100,
        targetLabel: 'Target ≥ 95%',
        status: opsData.operations.checklistAvgPct >= 90 ? 'positive' : 'warning',
        note: formatPct(opsData.operations.checklistAvgPct),
      });
    }
    return list;
  }, [kpis, opsData]);

  if (!kpis) return null;

  return (
    <section className="space-y-3" aria-label="Visualisasi KPI Analitik">
      <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
        <div>
          <h2 className="text-[14px] font-bold text-[#1D2D3E]">
            Visualisasi KPI &amp; Analitik Eksekutif
          </h2>
          <p className="text-[11px] text-[#556B82]">
            {onDrillDown
              ? 'Klik batang atau irisan diagram untuk membuka drill-down transaksi terkait'
              : 'Diagram performa penjualan, profitabilitas, pembayaran, kategori, kanal, dan target operasional'}
          </p>
        </div>
      </div>

      {/* Row 1: Main Combo Chart (2/3) + Profitability Donut (1/3) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
        <div className="lg:col-span-2 sap-card p-3.5 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 mb-2 border-b border-[#EAEFF4]">
            <div>
              <h3 className="text-[13px] font-bold text-[#1D2D3E]">
                {trendMode === 'revenue'
                  ? 'Tren Penjualan Bersih, HPP & Laba Kotor'
                  : 'Volume Transaksi Harian'}
              </h3>
              <p className="text-[10.5px] text-[#556B82]">
                {trendChartData.length} hari tercatat pada periode filter
              </p>
            </div>
            <div className="inline-flex items-center p-0.5 rounded-md bg-[#F3F5F8] border border-[#D4DCE4]">
              <button
                type="button"
                onClick={() => setTrendMode('revenue')}
                className={`h-6 px-2.5 text-[10.5px] font-semibold rounded transition-colors cursor-pointer ${
                  trendMode === 'revenue'
                    ? 'bg-white text-[#0052B3] shadow-xs'
                    : 'text-[#435A70] hover:text-[#1D2D3E]'
                }`}
              >
                Omzet & Laba
              </button>
              <button
                type="button"
                onClick={() => setTrendMode('orders')}
                className={`h-6 px-2.5 text-[10.5px] font-semibold rounded transition-colors cursor-pointer ${
                  trendMode === 'orders'
                    ? 'bg-white text-[#0052B3] shadow-xs'
                    : 'text-[#435A70] hover:text-[#1D2D3E]'
                }`}
              >
                Order
              </button>
            </div>
          </div>

          <div className="h-[228px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              {trendMode === 'revenue' ? (
                <ComposedChart data={trendChartData} margin={{ top: 8, right: 10, left: -8, bottom: 0 }}>
                  <CartesianGrid stroke="#E5EAF0" strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="dateLabel"
                    tick={{ fontSize: 10.5, fill: '#556B82' }}
                    axisLine={{ stroke: '#D4DCE4' }}
                    tickLine={false}
                  />
                  <YAxis
                    tickFormatter={formatCompactIdr}
                    tick={{ fontSize: 10.5, fill: '#556B82' }}
                    axisLine={false}
                    tickLine={false}
                    width={54}
                  />
                  <Tooltip
                    content={
                      <HorizonTooltip
                        valueFormatter={(v) => formatIdr(v)}
                      />
                    }
                  />
                  <Bar
                    dataKey="netSales"
                    name="Penjualan Bersih"
                    fill="#0064D9"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={28}
                    className={onDrillDown ? 'cursor-pointer' : undefined}
                    onClick={(entry) => {
                      const d = entry?.payload as { fullDate?: string; netSales?: number; orders?: number } | undefined;
                      if (onDrillDown && d?.fullDate) {
                        onDrillDown({
                          type: 'date',
                          value: d.fullDate,
                          label: `Transaksi Tanggal ${d.fullDate}`,
                          summary: `${formatIdr(d.netSales ?? 0)} · ${d.orders ?? 0} order`,
                        });
                      }
                    }}
                  />
                  {hasTrendProfit && (
                    <Bar
                      dataKey="cogs"
                      name="HPP / COGS"
                      fill="#DF6E0C"
                      radius={[4, 4, 0, 0]}
                      maxBarSize={18}
                    />
                  )}
                  {hasTrendProfit && (
                    <Line
                      type="monotone"
                      dataKey="grossProfit"
                      name="Laba Kotor"
                      stroke="#256F3A"
                      strokeWidth={2.2}
                      dot={{ r: 3.5, fill: '#FFFFFF', stroke: '#256F3A', strokeWidth: 2 }}
                      activeDot={{ r: 5, fill: '#256F3A' }}
                    />
                  )}
                </ComposedChart>
              ) : (
                <BarChart data={trendChartData} margin={{ top: 8, right: 10, left: -16, bottom: 0 }}>
                  <CartesianGrid stroke="#E5EAF0" strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="dateLabel"
                    tick={{ fontSize: 10.5, fill: '#556B82' }}
                    axisLine={{ stroke: '#D4DCE4' }}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 10.5, fill: '#556B82' }}
                    axisLine={false}
                    tickLine={false}
                    width={38}
                  />
                  <Tooltip
                    content={
                      <HorizonTooltip
                        valueFormatter={(v) => `${formatQty(v)} order`}
                      />
                    }
                  />
                  <Bar
                    dataKey="orders"
                    name="Transaksi Lunas"
                    fill="#5D36FF"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={32}
                    className={onDrillDown ? 'cursor-pointer' : undefined}
                    onClick={(entry) => {
                      const d = entry?.payload as { fullDate?: string; netSales?: number; orders?: number } | undefined;
                      if (onDrillDown && d?.fullDate) {
                        onDrillDown({
                          type: 'date',
                          value: d.fullDate,
                          label: `Transaksi Tanggal ${d.fullDate}`,
                          summary: `${d.orders ?? 0} order · ${formatIdr(d.netSales ?? 0)}`,
                        });
                      }
                    }}
                  />
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-2 mt-1 border-t border-[#F1F5F9] text-[11px] text-[#435A70]">
            {trendMode === 'revenue' ? (
              <>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-[2px] bg-[#0064D9]" />
                  Penjualan Bersih
                </span>
                {hasTrendProfit && (
                  <>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-[2px] bg-[#DF6E0C]" />
                      HPP / COGS
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-3 h-[2px] bg-[#256F3A]" />
                      Laba Kotor
                    </span>
                  </>
                )}
              </>
            ) : (
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-[2px] bg-[#5D36FF]" />
                Jumlah Order Lunas per Hari
              </span>
            )}
          </div>
        </div>

        {/* Profitability Composition Donut */}
        <div className="sap-card p-3.5 flex flex-col justify-between">
          <div className="pb-2 mb-1 border-b border-[#EAEFF4]">
            <h3 className="text-[13px] font-bold text-[#1D2D3E]">
              Komposisi Profitabilitas
            </h3>
            <p className="text-[10.5px] text-[#556B82]">
              Proporsi margin, HPP, diskon, dan waste
            </p>
          </div>

          <div className="relative h-[164px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={profitabilitySlices}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={52}
                  outerRadius={72}
                  paddingAngle={2}
                  stroke="#FFFFFF"
                  strokeWidth={2}
                >
                  {profitabilitySlices.map((s, idx) => (
                    <Cell key={idx} fill={s.color} />
                  ))}
                </Pie>
                <Tooltip content={<HorizonTooltip valueFormatter={(v) => formatIdr(v)} />} />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
              <span className="text-[10px] font-semibold text-[#556B82]">
                {kpis.isCostComplete && kpis.grossMarginPct !== null ? 'Gross Margin' : 'Omzet Bersih'}
              </span>
              <span className="text-[17px] leading-tight font-bold tabular-nums text-[#1D2D3E]">
                {kpis.isCostComplete && kpis.grossMarginPct !== null
                  ? formatPct(kpis.grossMarginPct)
                  : formatCompactIdr(kpis.netSales)}
              </span>
            </div>
          </div>

          <div className="space-y-1.5 pt-2 border-t border-[#F1F5F9]">
            {profitabilitySlices.map((s) => (
              <div key={s.name} className="flex items-center justify-between text-[11px]">
                <span className="inline-flex items-center gap-1.5 text-[#435A70]">
                  <span
                    className="w-2 h-2 rounded-[2px] shrink-0"
                    style={{ backgroundColor: s.color }}
                  />
                  {s.name}
                </span>
                <span className="tabular-nums font-semibold text-[#1D2D3E]">
                  {formatIdr(s.value)}{' '}
                  <span className="text-[#556B82] font-normal">
                    ({((s.value / profitabilityTotal) * 100).toFixed(0)}%)
                  </span>
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Row 2: Payment Donut (1/3) + Category Horizontal Bar (1/3) + Outlet/Channel Comparison (1/3) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
        {/* Payment Method Donut */}
        <div className="sap-card p-3.5 flex flex-col justify-between">
          <div className="pb-2 mb-1 border-b border-[#EAEFF4]">
            <h3 className="text-[13px] font-bold text-[#1D2D3E]">
              Metode Pembayaran
            </h3>
            <p className="text-[10.5px] text-[#556B82]">
              Distribusi pembayaran transaksi lunas
            </p>
          </div>

          <div className="relative h-[156px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={paymentSlices}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={48}
                  outerRadius={68}
                  paddingAngle={2}
                  stroke="#FFFFFF"
                  strokeWidth={2}
                  className={onDrillDown ? 'cursor-pointer' : undefined}
                  onClick={(entry) => {
                    const p = entry?.payload as { name?: string; value?: number } | undefined;
                    if (onDrillDown && p?.name) {
                      onDrillDown({
                        type: 'payment',
                        value: p.name,
                        label: `Pembayaran: ${p.name}`,
                        summary: formatIdr(p.value ?? 0),
                      });
                    }
                  }}
                >
                  {paymentSlices.map((s, idx) => (
                    <Cell key={idx} fill={s.color} />
                  ))}
                </Pie>
                <Tooltip content={<HorizonTooltip valueFormatter={(v) => formatIdr(v)} />} />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
              <span className="text-[10px] font-semibold text-[#556B82]">Total Order</span>
              <span className="text-[16px] leading-tight font-bold tabular-nums text-[#1D2D3E]">
                {formatQty(kpis.transactionCount)}
              </span>
            </div>
          </div>

          <div className="space-y-1 pt-2 border-t border-[#F1F5F9]">
            {paymentSlices.map((s) => (
              <button
                key={s.name}
                type="button"
                onClick={() =>
                  onDrillDown?.({
                    type: 'payment',
                    value: s.name,
                    label: `Pembayaran: ${s.name}`,
                    summary: formatIdr(s.value),
                  })
                }
                className="w-full flex items-center justify-between text-[11px] px-1 py-0.5 rounded hover:bg-[#F3F5F8] transition-colors cursor-pointer"
              >
                <span className="inline-flex items-center gap-1.5 text-[#435A70] truncate">
                  <span
                    className="w-2 h-2 rounded-[2px] shrink-0"
                    style={{ backgroundColor: s.color }}
                  />
                  <span className="truncate">{s.name}</span>
                </span>
                <span className="tabular-nums font-semibold text-[#1D2D3E] shrink-0 ml-2">
                  {((s.value / paymentTotal) * 100).toFixed(0)}% · {formatCompactIdr(s.value)}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Category Contribution Horizontal Bar Chart */}
        <div className="sap-card p-3.5 flex flex-col">
          <div className="pb-2 mb-2 border-b border-[#EAEFF4]">
            <h3 className="text-[13px] font-bold text-[#1D2D3E]">
              Kontribusi Kategori Produk
            </h3>
            <p className="text-[10.5px] text-[#556B82]">
              Pendapatan bersih per kelompok menu
            </p>
          </div>
          <div className="h-[210px] w-full flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={categoryData}
                layout="vertical"
                margin={{ top: 4, right: 14, left: 4, bottom: 0 }}
              >
                <CartesianGrid stroke="#E5EAF0" strokeDasharray="3 3" horizontal={false} />
                <XAxis
                  type="number"
                  tickFormatter={formatCompactIdr}
                  tick={{ fontSize: 10.5, fill: '#556B82' }}
                  axisLine={{ stroke: '#D4DCE4' }}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  tick={{ fontSize: 11, fill: '#1D2D3E', fontWeight: 500 }}
                  axisLine={false}
                  tickLine={false}
                  width={78}
                />
                <Tooltip content={<HorizonTooltip valueFormatter={(v) => formatIdr(v)} />} />
                <Bar
                  dataKey="revenue"
                  name="Pendapatan"
                  radius={[0, 4, 4, 0]}
                  maxBarSize={20}
                  className={onDrillDown ? 'cursor-pointer' : undefined}
                  onClick={(entry) => {
                    const c = entry?.payload as { rawName?: string; name?: string; revenue?: number } | undefined;
                    if (onDrillDown && c?.rawName) {
                      onDrillDown({
                        type: 'category',
                        value: c.rawName,
                        label: `Kategori: ${c.name || c.rawName}`,
                        summary: formatIdr(c.revenue ?? 0),
                      });
                    }
                  }}
                >
                  {categoryData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Outlet / Sales Channel Comparison */}
        <div className="sap-card p-3.5 flex flex-col">
          <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-[#EAEFF4]">
            <div className="min-w-0">
              <h3 className="text-[13px] font-bold text-[#1D2D3E] truncate">
                {compareMode === 'outlet' ? 'Perbandingan Outlet' : 'Performa Kanal Jual'}
              </h3>
              <p className="text-[10.5px] text-[#556B82]">
                {compareMode === 'outlet' ? 'Omzet per cabang' : 'POS, Takeaway & Delivery'}
              </p>
            </div>
            <div className="inline-flex items-center p-0.5 rounded-md bg-[#F3F5F8] border border-[#D4DCE4] shrink-0">
              <button
                type="button"
                onClick={() => setCompareMode('outlet')}
                className={`h-6 px-2 text-[10.5px] font-semibold rounded transition-colors cursor-pointer ${
                  compareMode === 'outlet'
                    ? 'bg-white text-[#0052B3] shadow-xs'
                    : 'text-[#435A70] hover:text-[#1D2D3E]'
                }`}
              >
                Outlet
              </button>
              <button
                type="button"
                onClick={() => setCompareMode('channel')}
                className={`h-6 px-2 text-[10.5px] font-semibold rounded transition-colors cursor-pointer ${
                  compareMode === 'channel'
                    ? 'bg-white text-[#0052B3] shadow-xs'
                    : 'text-[#435A70] hover:text-[#1D2D3E]'
                }`}
              >
                Kanal
              </button>
            </div>
          </div>
          <div className="h-[210px] w-full flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={compareData} margin={{ top: 6, right: 8, left: -10, bottom: 0 }}>
                <CartesianGrid stroke="#E5EAF0" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 10.5, fill: '#435A70' }}
                  axisLine={{ stroke: '#D4DCE4' }}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={formatCompactIdr}
                  tick={{ fontSize: 10.5, fill: '#556B82' }}
                  axisLine={false}
                  tickLine={false}
                  width={52}
                />
                <Tooltip content={<HorizonTooltip valueFormatter={(v) => formatIdr(v)} />} />
                <Bar
                  dataKey="revenue"
                  name="Penjualan Bersih"
                  fill="#00A2E8"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={32}
                  className={onDrillDown ? 'cursor-pointer' : undefined}
                  onClick={(entry) => {
                    const x = entry?.payload as { rawId?: string; fullName?: string; revenue?: number; orders?: number } | undefined;
                    if (onDrillDown && x?.rawId) {
                      onDrillDown({
                        type: compareMode,
                        value: x.rawId,
                        label: `${compareMode === 'outlet' ? 'Outlet' : 'Kanal'}: ${x.fullName || x.rawId}`,
                        summary: `${formatIdr(x.revenue ?? 0)} · ${x.orders ?? 0} order`,
                      });
                    }
                  }}
                >
                  {compareData.map((_, idx) => (
                    <Cell key={idx} fill={HORIZON_PALETTE[idx % HORIZON_PALETTE.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Row 3: SAP UI5 Bullet / Target Performance Gauges */}
      {bulletMetrics.length > 0 && (
        <div className="sap-card p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#EAEFF4]">
            <div>
              <h3 className="text-[13px] font-bold text-[#1D2D3E]">
                Indikator Pencapaian Target KPI (Bullet Micro Chart)
              </h3>
              <p className="text-[10.5px] text-[#556B82]">
                Garis vertikal menunjukkan ambang target operasional standar
              </p>
            </div>
            <div className="flex items-center gap-3 text-[10.5px] text-[#556B82]">
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-[2px] bg-[#256F3A]" /> Sesuai Target
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-[2px] bg-[#DF6E0C]" /> Perhatian
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-[2px] bg-[#AA0808]" /> Kritis
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
            {bulletMetrics.map((m) => {
              const barColor =
                m.status === 'positive'
                  ? '#256F3A'
                  : m.status === 'warning'
                    ? '#DF6E0C'
                    : '#AA0808';
              const fillPct = Math.min(100, Math.max(0, (m.actual / m.max) * 100));
              const targetPct = Math.min(100, Math.max(0, (m.target / m.max) * 100));
              return (
                <div
                  key={m.label}
                  className="px-3 py-2.5 rounded-md bg-[#F8FAFC] border border-[#E2E8F0] space-y-2"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-[11px] font-semibold text-[#435A70] truncate">
                      {m.label}
                    </span>
                  </div>
                  <p
                    className="text-[16px] leading-tight font-bold tabular-nums"
                    style={{ color: barColor }}
                  >
                    {m.note}
                  </p>
                  <div className="relative h-2.5 bg-[#E2E8F0] rounded-[3px] overflow-visible">
                    <div
                      className="h-full rounded-[3px] transition-all"
                      style={{ width: `${fillPct}%`, backgroundColor: barColor }}
                    />
                    <div
                      className="absolute -top-1 -bottom-1 w-[2px] bg-[#1D2D3E] rounded-full"
                      style={{ left: `${targetPct}%` }}
                      title={m.targetLabel}
                    />
                  </div>
                  <p className="text-[10px] font-medium text-[#556B82]">{m.targetLabel}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
