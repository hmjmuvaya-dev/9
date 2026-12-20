import { useCallback, useEffect, useState } from 'react';
import { BarChart3, Building2, Download, RefreshCw, Target } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { authFetch } from '../../../lib/firebase';
import type { MvpOutlet, MvpUser } from '../../../types/mvp';
import { formatIdr, formatPct, formatQty, todayWib } from '../../../utils/mvpFormat';

interface Props {
  user: MvpUser;
  outlets: MvpOutlet[];
}

export function MvpBiMultiOutletView({ user, outlets }: Props) {
  const [periodCode, setPeriodCode] = useState(todayWib().slice(0, 7));
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [bOutletId, setBOutletId] = useState(outlets[0] ? String(outlets[0].id) : '');
  const [bSales, setBSales] = useState('');
  const [bOpex, setBOpex] = useState('');

  const canBudget = user.permissions.includes('accounting.manage');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await authFetch(`/api/bi/dashboard?periodCode=${encodeURIComponent(periodCode)}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Gagal memuat dashboard BI.');
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat BI.');
    } finally {
      setLoading(false);
    }
  }, [periodCode]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSaveBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = await authFetch('/api/bi/budgets', {
      method: 'PUT',
      body: JSON.stringify({
        outletId: Number(bOutletId),
        periodCode,
        salesTarget: Number(bSales) || 0,
        opexBudget: Number(bOpex) || 0,
      }),
    });
    const json = await res.json();
    if (!res.ok) { setError(json.error || 'Gagal menyimpan target.'); return; }
    setBSales(''); setBOpex('');
    setNotice('Target & budget outlet berhasil disimpan.');
    setTimeout(() => setNotice(null), 4000);
    void load();
  };

  const handleExportCsv = () => {
    if (!data?.outletComparison?.length) return;
    const rows = [
      ['Outlet', 'Order', 'Net Sales', 'Target Sales', 'Pencapaian %', 'Food Cost %', 'Waste'],
      ...data.outletComparison.map((o: any) => [
        `${o.code} ${o.name}`, o.orders, o.netSales, o.budgetSalesTarget, o.achievementPct, o.foodCostPct, o.wasteValue,
      ]),
    ];
    const csv = rows.map((r) => r.map((v: any) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bi-multi-outlet-${periodCode}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#1D2D3E]">Multi-Outlet &amp; Business Intelligence (M24)</h1>
          <p className="text-xs text-[#556B82] mt-1">
            Analisis eksekutif lintas departemen, perbandingan kinerja cabang, budget vs actual, dan kamus definisi KPI.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <input type="month" value={periodCode} onChange={(e) => setPeriodCode(e.target.value)} className="px-2.5 py-1.5 text-xs bg-white border border-[#D5DADD] rounded-md" />
          <button type="button" onClick={handleExportCsv} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-[#D5DADD] rounded-md cursor-pointer">
            <Download className="w-3.5 h-3.5" /> CSV
          </button>
          <button type="button" onClick={() => void load()} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-[#D5DADD] rounded-md cursor-pointer">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Muat Ulang
          </button>
        </div>
      </div>

      {error && <div className="p-3 bg-[#FFF3F3] border border-[#F5C2C2] rounded-md text-xs text-[#AA0808]">{error}</div>}
      {notice && <div className="p-3 bg-[#F5FAF5] border border-[#C2DEC8] rounded-md text-xs text-[#256F3A]">{notice}</div>}

      {data && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-[#D5DADD] rounded-lg p-4">
              <p className="text-[11px] text-[#556B82]">Net Sales ({data.periodCode})</p>
              <p className="text-xl font-bold tabular-nums mt-1">{formatIdr(data.executive.netSales)}</p>
              <p className="text-[11px] text-[#556B82] mt-1">{data.executive.totalOrders} transaksi · AOV {formatIdr(data.executive.avgOrderValue)}</p>
            </div>
            <div className="bg-white border border-[#D5DADD] rounded-lg p-4">
              <p className="text-[11px] text-[#556B82]">Gross Margin</p>
              <p className="text-xl font-bold tabular-nums text-[#256F3A] mt-1">{formatPct(data.executive.grossMarginPct)}</p>
              <p className="text-[11px] text-[#556B82] mt-1">Food Cost {formatPct(data.finance.foodCostPct)}</p>
            </div>
            <div className="bg-white border border-[#D5DADD] rounded-lg p-4">
              <p className="text-[11px] text-[#556B82]">Prime Cost (COGS + Labor)</p>
              <p className="text-xl font-bold tabular-nums text-[#0064D9] mt-1">{formatPct(data.executive.primeCostPct)}</p>
              <p className="text-[11px] text-[#556B82] mt-1">Labor Ratio {formatPct(data.hr.laborRatioPct)}</p>
            </div>
            <div className="bg-white border border-[#D5DADD] rounded-lg p-4">
              <p className="text-[11px] text-[#556B82]">Laba Operasional</p>
              <p className={`text-xl font-bold tabular-nums mt-1 ${data.executive.operatingProfit >= 0 ? 'text-[#256F3A]' : 'text-[#AA0808]'}`}>
                {formatIdr(data.executive.operatingProfit)}
              </p>
              <p className="text-[11px] text-[#556B82] mt-1">OPEX {formatIdr(data.finance.opexApproved)} · Waste {formatIdr(data.finance.wasteValue)}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white border border-[#D5DADD] rounded-lg p-4 space-y-1.5 text-xs">
              <p className="font-semibold text-[#1D2D3E] flex items-center gap-1.5"><BarChart3 className="w-4 h-4 text-[#0064D9]" /> HR &amp; Produktivitas</p>
              <p className="flex justify-between"><span>Karyawan Aktif</span><span className="tabular-nums font-medium">{data.hr.activeEmployees}</span></p>
              <p className="flex justify-between"><span>Log Absensi Bulan Ini</span><span className="tabular-nums font-medium">{data.hr.attendanceLogs}</span></p>
              <p className="flex justify-between"><span>Keterlambatan</span><span className="tabular-nums font-medium">{data.hr.lateLogs}</span></p>
              <p className="flex justify-between"><span>Beban Gaji (Payroll)</span><span className="tabular-nums font-medium">{formatIdr(data.hr.laborCost)}</span></p>
            </div>
            <div className="bg-white border border-[#D5DADD] rounded-lg p-4 space-y-1.5 text-xs">
              <p className="font-semibold text-[#1D2D3E]">CRM &amp; Marketing ROI</p>
              <p className="flex justify-between"><span>Member Aktif</span><span className="tabular-nums font-medium">{data.marketing.activeMembers}</span></p>
              <p className="flex justify-between"><span>Repeat Customer Rate</span><span className="tabular-nums font-medium">{formatPct(data.marketing.repeatRatePct)}</span></p>
              <p className="flex justify-between"><span>Attributed Sales</span><span className="tabular-nums font-medium">{formatIdr(data.marketing.totalAttributedSales)}</span></p>
              <p className="flex justify-between"><span>ROI Kampanye</span><span className="tabular-nums font-medium text-[#256F3A]">{formatPct(data.marketing.marketingRoiPct)}</span></p>
            </div>
            <div className="bg-white border border-[#D5DADD] rounded-lg p-4 space-y-1.5 text-xs">
              <p className="font-semibold text-[#1D2D3E]">Roastery &amp; Produksi</p>
              <p className="flex justify-between"><span>Batch Sangrai Bulan Ini</span><span className="tabular-nums font-medium">{data.roasteryProduction.roastBatchesCount}</span></p>
              <p className="flex justify-between"><span>Total Kopi Disangrai</span><span className="tabular-nums font-medium">{formatQty(data.roasteryProduction.totalRoastedKg)} kg</span></p>
              <p className="flex justify-between"><span>Avg Roast Yield</span><span className="tabular-nums font-medium text-[#256F3A]">{formatPct(data.roasteryProduction.avgRoastYieldPct)}</span></p>
              <p className="flex justify-between"><span>Order Produksi Selesai</span><span className="tabular-nums font-medium">{data.roasteryProduction.completedProductionOrders} / {data.roasteryProduction.productionOrdersCount}</span></p>
            </div>
          </div>

          {canBudget && (
            <form onSubmit={(e) => void handleSaveBudget(e)} className="bg-white border border-[#D5DADD] rounded-lg p-4 flex flex-wrap items-end gap-3">
              <div className="flex items-center gap-2 text-xs font-semibold w-full"><Target className="w-4 h-4 text-[#0064D9]" /> Tetapkan Target &amp; Budget Outlet ({periodCode})</div>
              <select value={bOutletId} onChange={(e) => setBOutletId(e.target.value)} className="px-2.5 py-1.5 text-xs border border-[#D5DADD] rounded-md">
                {outlets.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
              </select>
              <input type="number" placeholder="Target Penjualan (Rp)" value={bSales} onChange={(e) => setBSales(e.target.value)} className="px-2.5 py-1.5 text-xs border border-[#D5DADD] rounded-md" required />
              <input type="number" placeholder="Budget OPEX (Rp)" value={bOpex} onChange={(e) => setBOpex(e.target.value)} className="px-2.5 py-1.5 text-xs border border-[#D5DADD] rounded-md" />
              <button type="submit" className="px-3 py-1.5 text-xs font-semibold text-white bg-[#0064D9] rounded-md cursor-pointer">Simpan Target</button>
            </form>
          )}

          <div className="bg-white border border-[#D5DADD] rounded-lg p-4">
            <div className="text-sm font-semibold mb-3 flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-[#0064D9]" /> Grafik Net Sales vs Target Cabang ({periodCode})
            </div>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.outletComparison}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#D5DADD" />
                  <XAxis dataKey="code" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(val) => formatIdr(Number(val))} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="netSales" name="Net Sales" fill="#0064D9" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="budgetSalesTarget" name="Target Budget" fill="#788FA6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
            <div className="px-4 py-3 border-b border-[#D5DADD] flex items-center gap-2 text-sm font-semibold">
              <Building2 className="w-4 h-4 text-[#0064D9]" /> Perbandingan Multi-Outlet &amp; Pencapaian Budget
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-[#F5F6F7] text-[#556B82] border-b border-[#D5DADD]">
                  <tr>
                    <th className="text-left px-4 py-2.5">Outlet</th>
                    <th className="text-right px-4 py-2.5">Order</th>
                    <th className="text-right px-4 py-2.5">Net Sales</th>
                    <th className="text-right px-4 py-2.5">Target Sales</th>
                    <th className="text-right px-4 py-2.5">Pencapaian</th>
                    <th className="text-right px-4 py-2.5">Food Cost</th>
                    <th className="text-right px-4 py-2.5">Waste</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAECEE]">
                  {data.outletComparison.map((o: any) => (
                    <tr key={o.outletId}>
                      <td className="px-4 py-2.5 font-medium">{o.code} · {o.name}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums">{o.orders}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums font-semibold">{formatIdr(o.netSales)}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-[#556B82]">{formatIdr(o.budgetSalesTarget)}</td>
                      <td className={`px-4 py-2.5 text-right tabular-nums font-semibold ${o.achievementPct >= 100 ? 'text-[#256F3A]' : 'text-[#B44B00]'}`}>
                        {o.budgetSalesTarget > 0 ? formatPct(o.achievementPct) : '-'}
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums">{formatPct(o.foodCostPct)}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-[#AA0808]">{formatIdr(o.wasteValue)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
            <div className="px-4 py-3 border-b border-[#D5DADD] text-sm font-semibold">Kamus Definisi KPI (Single Source of Truth)</div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-[#F5F6F7] text-[#556B82] border-b border-[#D5DADD]">
                  <tr>
                    <th className="text-left px-4 py-2">Kode / Domain</th>
                    <th className="text-left px-4 py-2">Nama KPI</th>
                    <th className="text-left px-4 py-2">Rumus Standar</th>
                    <th className="text-left px-4 py-2">Target / Catatan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAECEE]">
                  {data.kpiDefinitions.map((k: any) => (
                    <tr key={k.id}>
                      <td className="px-4 py-2 font-mono text-[11px]">{k.code} <span className="text-[#556B82] uppercase block text-[9px]">{k.domain}</span></td>
                      <td className="px-4 py-2 font-medium">{k.name}</td>
                      <td className="px-4 py-2 text-[#475E75]">{k.formula}</td>
                      <td className="px-4 py-2 text-[#556B82]">{k.targetNote || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
