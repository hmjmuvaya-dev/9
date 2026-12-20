import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  CheckCircle2,
  ClipboardCheck,
  RefreshCw,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { authFetch } from '../../../lib/firebase';
import type { MvpOutlet, MvpUser } from '../../../types/mvp';
import { formatIdr, formatPct, todayWib } from '../../../utils/mvpFormat';

interface Props {
  user: MvpUser;
  outlets: MvpOutlet[];
}

export function MvpFinancialControlView({ user, outlets }: Props) {
  const [periodCode, setPeriodCode] = useState(todayWib().slice(0, 7));
  const [data, setData] = useState<any>(null);
  const [transfersData, setTransfersData] = useState<any>(null);
  const [closingData, setClosingData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Forecast form
  const [fcRev, setFcRev] = useState('');
  const [fcCogs, setFcCogs] = useState('');
  const [fcLabor, setFcLabor] = useState('');
  const [fcOpex, setFcOpex] = useState('');
  const [fcNote, setFcNote] = useState('');

  // Bank transfer form
  const [fromBankId, setFromBankId] = useState('');
  const [toBankId, setToBankId] = useState('');
  const [trAmount, setTrAmount] = useState('');
  const [trNote, setTrNote] = useState('');

  const canManageAcc = user.permissions.includes('accounting.manage');
  const canPost = user.permissions.includes('accounting.post');

  const flash = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 4000);
  };

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [fcRes, trRes, clRes] = await Promise.all([
        authFetch(`/api/financial-control/overview?periodCode=${encodeURIComponent(periodCode)}`),
        authFetch('/api/accounting/transfers'),
        authFetch('/api/accounting/closing-checklists'),
      ]);
      const [fcJson, trJson, clJson] = await Promise.all([fcRes.json(), trRes.json(), clRes.json()]);
      if (!fcRes.ok) throw new Error(fcJson.error || 'Gagal memuat kontrol finansial.');
      setData(fcJson);
      if (trRes.ok) {
        setTransfersData(trJson);
        if (!fromBankId && trJson.bankAccounts?.[0]) setFromBankId(String(trJson.bankAccounts[0].id));
        if (!toBankId && trJson.bankAccounts?.[1]) setToBankId(String(trJson.bankAccounts[1].id));
      }
      if (clRes.ok) setClosingData(clJson);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data.');
    } finally {
      setLoading(false);
    }
  }, [periodCode, fromBankId, toBankId]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleEvaluateAlerts = async () => {
    setError(null);
    const res = await authFetch('/api/financial-control/evaluate-alerts', {
      method: 'POST',
      body: JSON.stringify({ periodCode }),
    });
    const json = await res.json();
    if (!res.ok) { setError(json.error || 'Gagal mengevaluasi alert.'); return; }
    flash(`Evaluasi selesai: ${json.alertsCreated} alert baru dibuat.`);
    void load();
  };

  const handleResolveAlert = async (id: number) => {
    const res = await authFetch(`/api/financial-control/alerts/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'resolved' }),
    });
    if (res.ok) {
      flash('Alert ditandai selesai.');
      void load();
    }
  };

  const handleAddForecast = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = await authFetch('/api/financial-control/forecasts', {
      method: 'POST',
      body: JSON.stringify({
        periodCode,
        outletId: outlets[0]?.id ?? null,
        projectedRevenue: Number(fcRev) || 0,
        projectedCogs: Number(fcCogs) || 0,
        projectedLabor: Number(fcLabor) || 0,
        projectedOpex: Number(fcOpex) || 0,
        assumptionNote: fcNote || undefined,
      }),
    });
    const json = await res.json();
    if (!res.ok) { setError(json.error || 'Gagal menyimpan proyeksi.'); return; }
    setFcRev(''); setFcCogs(''); setFcLabor(''); setFcOpex(''); setFcNote('');
    flash('Proyeksi arus kas tersimpan.');
    void load();
  };

  const handleTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = await authFetch('/api/accounting/transfers', {
      method: 'POST',
      body: JSON.stringify({
        fromBankAccountId: Number(fromBankId),
        toBankAccountId: Number(toBankId),
        transferDate: todayWib(),
        amount: Number(trAmount),
        notes: trNote || undefined,
      }),
    });
    const json = await res.json();
    if (!res.ok) { setError(json.error || 'Gagal mencatat transfer.'); return; }
    setTrAmount(''); setTrNote('');
    flash(`Transfer ${json.transferNumber} tercatat.`);
    void load();
  };

  const handleInitChecklist = async () => {
    if (!closingData?.activePeriodId) return;
    const res = await authFetch('/api/accounting/closing-checklists/init', {
      method: 'POST',
      body: JSON.stringify({ periodId: closingData.activePeriodId }),
    });
    if (res.ok) {
      flash('Checklist tutup buku berhasil disiapkan.');
      void load();
    }
  };

  const handleToggleChecklist = async (id: number, current: boolean) => {
    const res = await authFetch(`/api/accounting/closing-checklists/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ isCompleted: !current }),
    });
    if (res.ok) void load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#1D2D3E]">
            Financial Control &amp; Profitabilitas (M23)
          </h1>
          <p className="text-xs text-[#556B82] mt-1">
            Analisis profitabilitas cabang/produk, break-even, prime cost, alert finansial otomatis, proyeksi kas, transfer bank, &amp; checklist tutup buku.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <input type="month" value={periodCode} onChange={(e) => setPeriodCode(e.target.value)} className="px-2.5 py-1.5 text-xs bg-white border border-[#D5DADD] rounded-md" />
          <button type="button" onClick={() => void handleEvaluateAlerts()} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0064D9] rounded-md cursor-pointer">
            <AlertTriangle className="w-3.5 h-3.5" /> Evaluasi Alert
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
              <p className="text-[11px] text-[#556B82]">Laba Kotor / Gross Margin</p>
              <p className="text-lg font-bold tabular-nums mt-1">{formatIdr(data.summary.grossProfit)}</p>
              <p className="text-[11px] text-[#256F3A] mt-1">{formatPct(data.summary.grossMarginPct)}</p>
            </div>
            <div className="bg-white border border-[#D5DADD] rounded-lg p-4">
              <p className="text-[11px] text-[#556B82]">Prime Cost (COGS + Labor)</p>
              <p className="text-lg font-bold tabular-nums text-[#0064D9] mt-1">{formatPct(data.summary.primeCostPct)}</p>
              <p className="text-[11px] text-[#556B82] mt-1">Labor {formatPct(data.summary.laborRatioPct)} · Waste {formatPct(data.summary.wastePct)}</p>
            </div>
            <div className="bg-white border border-[#D5DADD] rounded-lg p-4">
              <p className="text-[11px] text-[#556B82]">Estimasi Break-Even Sales</p>
              <p className="text-lg font-bold tabular-nums mt-1">{formatIdr(data.summary.breakEvenRevenue)}</p>
              <p className="text-[11px] text-[#556B82] mt-1">Fixed Cost: {formatIdr(data.summary.laborCost + data.summary.opex)}</p>
            </div>
            <div className="bg-white border border-[#D5DADD] rounded-lg p-4">
              <p className="text-[11px] text-[#556B82]">Laba Bersih Operasional</p>
              <p className={`text-lg font-bold tabular-nums mt-1 ${data.summary.netProfit >= 0 ? 'text-[#256F3A]' : 'text-[#AA0808]'}`}>
                {formatIdr(data.summary.netProfit)}
              </p>
              <p className="text-[11px] text-[#556B82] mt-1">Varians Budget: {formatIdr(data.summary.budgetVariance)}</p>
            </div>
          </div>

          {/* Outlet Profitability Chart */}
          <div className="bg-white border border-[#D5DADD] rounded-lg p-4">
            <h2 className="text-sm font-semibold text-[#1D2D3E] mb-3 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[#0064D9]" /> Profitabilitas per Outlet ({periodCode})
            </h2>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.outletProfitability}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#D5DADD" />
                  <XAxis dataKey="code" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(val) => formatIdr(Number(val))} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="netSales" name="Net Sales" fill="#0064D9" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="grossProfit" name="Laba Kotor" fill="#256F3A" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="cogs" name="COGS" fill="#788FA6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Financial Alerts */}
            <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
              <div className="px-4 py-3 border-b border-[#D5DADD] text-sm font-semibold">Alert Finansial Otomatis</div>
              <div className="divide-y divide-[#EAECEE] text-xs max-h-72 overflow-y-auto">
                {data.alerts.length === 0 ? (
                  <p className="p-4 text-[#556B82]">Belum ada alert finansial terbuka untuk periode ini.</p>
                ) : (
                  data.alerts.map((a: any) => (
                    <div key={a.id} className="p-3.5 flex items-start justify-between gap-3">
                      <div>
                        <p className={`font-semibold ${a.severity === 'critical' ? 'text-[#AA0808]' : 'text-[#B44B00]'}`}>
                          {a.metricCode.toUpperCase()} · {a.periodCode}
                        </p>
                        <p className="text-[#475E75] mt-0.5">{a.message}</p>
                      </div>
                      {a.status === 'open' ? (
                        <button type="button" onClick={() => void handleResolveAlert(a.id)} className="px-2.5 py-1 text-[11px] border border-[#D5DADD] rounded-md hover:bg-[#EAECEE] cursor-pointer shrink-0">
                          Selesaikan
                        </button>
                      ) : (
                        <span className="text-[11px] text-[#256F3A] font-medium shrink-0">Selesai</span>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Product Profitability */}
            <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
              <div className="px-4 py-3 border-b border-[#D5DADD] text-sm font-semibold">Profitabilitas Produk</div>
              <div className="overflow-x-auto max-h-72">
                <table className="w-full text-xs">
                  <thead className="bg-[#F5F6F7] text-[#556B82] border-b border-[#D5DADD]">
                    <tr>
                      <th className="text-left px-4 py-2">Produk</th>
                      <th className="text-right px-4 py-2">Qty</th>
                      <th className="text-right px-4 py-2">Revenue</th>
                      <th className="text-right px-4 py-2">Margin</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAECEE]">
                    {data.productProfitability.map((p: any) => (
                      <tr key={p.productId}>
                        <td className="px-4 py-2 font-medium">{p.name}</td>
                        <td className="px-4 py-2 text-right tabular-nums">{p.qtySold}</td>
                        <td className="px-4 py-2 text-right tabular-nums">{formatIdr(p.revenue)}</td>
                        <td className="px-4 py-2 text-right tabular-nums text-[#256F3A] font-semibold">{formatPct(p.marginPct)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Cash Flow Forecast */}
          <form onSubmit={(e) => void handleAddForecast(e)} className="bg-white border border-[#D5DADD] rounded-lg p-4 space-y-3">
            <h3 className="text-sm font-semibold">Proyeksi Arus Kas ({periodCode})</h3>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
              <input type="number" placeholder="Proyeksi Omzet (Rp)" value={fcRev} onChange={(e) => setFcRev(e.target.value)} className="px-2.5 py-1.5 text-xs border border-[#D5DADD] rounded-md" required />
              <input type="number" placeholder="Proyeksi COGS (Rp)" value={fcCogs} onChange={(e) => setFcCogs(e.target.value)} className="px-2.5 py-1.5 text-xs border border-[#D5DADD] rounded-md" required />
              <input type="number" placeholder="Proyeksi Labor (Rp)" value={fcLabor} onChange={(e) => setFcLabor(e.target.value)} className="px-2.5 py-1.5 text-xs border border-[#D5DADD] rounded-md" required />
              <input type="number" placeholder="Proyeksi OPEX (Rp)" value={fcOpex} onChange={(e) => setFcOpex(e.target.value)} className="px-2.5 py-1.5 text-xs border border-[#D5DADD] rounded-md" required />
              <button type="submit" className="px-3 py-1.5 text-xs font-semibold text-white bg-[#0064D9] rounded-md cursor-pointer">Simpan Proyeksi</button>
            </div>
            {data.forecasts.length > 0 && (
              <div className="overflow-x-auto pt-2">
                <table className="w-full text-xs">
                  <thead className="bg-[#F5F6F7] text-[#556B82] border-b border-[#D5DADD]">
                    <tr>
                      <th className="text-left px-3 py-2">Periode</th>
                      <th className="text-right px-3 py-2">Omzet</th>
                      <th className="text-right px-3 py-2">COGS + Labor + OPEX</th>
                      <th className="text-right px-3 py-2">Net Cash Flow</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAECEE]">
                    {data.forecasts.map((f: any) => (
                      <tr key={f.id}>
                        <td className="px-3 py-2 font-mono">{f.periodCode}</td>
                        <td className="px-3 py-2 text-right tabular-nums">{formatIdr(Number(f.projectedRevenue))}</td>
                        <td className="px-3 py-2 text-right tabular-nums">{formatIdr(Number(f.projectedCogs) + Number(f.projectedLabor) + Number(f.projectedOpex))}</td>
                        <td className={`px-3 py-2 text-right tabular-nums font-semibold ${Number(f.projectedNetCashFlow) >= 0 ? 'text-[#256F3A]' : 'text-[#AA0808]'}`}>{formatIdr(Number(f.projectedNetCashFlow))}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </form>

          {/* Bank Transfers & Closing Checklist */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white border border-[#D5DADD] rounded-lg p-4 space-y-3">
              <h3 className="text-sm font-semibold flex items-center gap-2"><ArrowLeftRight className="w-4 h-4 text-[#0064D9]" /> Transfer Antar-Rekening / Kas</h3>
              {canManageAcc && transfersData?.bankAccounts?.length >= 2 && (
                <form onSubmit={(e) => void handleTransfer(e)} className="grid grid-cols-2 gap-2">
                  <select value={fromBankId} onChange={(e) => setFromBankId(e.target.value)} className="px-2.5 py-1.5 text-xs border border-[#D5DADD] rounded-md">
                    {transfersData.bankAccounts.map((b: any) => <option key={b.id} value={b.id}>Dari: {b.code} ({formatIdr(Number(b.currentBalance))})</option>)}
                  </select>
                  <select value={toBankId} onChange={(e) => setToBankId(e.target.value)} className="px-2.5 py-1.5 text-xs border border-[#D5DADD] rounded-md">
                    {transfersData.bankAccounts.map((b: any) => <option key={b.id} value={b.id}>Ke: {b.code}</option>)}
                  </select>
                  <input type="number" placeholder="Nominal (Rp)" value={trAmount} onChange={(e) => setTrAmount(e.target.value)} className="px-2.5 py-1.5 text-xs border border-[#D5DADD] rounded-md" required />
                  <button type="submit" className="px-3 py-1.5 text-xs font-semibold text-white bg-[#0064D9] rounded-md cursor-pointer">Catat Transfer</button>
                </form>
              )}
              <div className="text-xs divide-y divide-[#EAECEE] max-h-48 overflow-y-auto">
                {(transfersData?.transfers || []).map((t: any) => (
                  <div key={t.id} className="py-2 flex justify-between">
                    <span className="font-mono">{t.transferNumber} · {t.transferDate}</span>
                    <span className="font-semibold tabular-nums">{formatIdr(Number(t.amount))}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white border border-[#D5DADD] rounded-lg p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold flex items-center gap-2"><ClipboardCheck className="w-4 h-4 text-[#0064D9]" /> Checklist Tutup Buku</h3>
                {canPost && closingData?.items?.length === 0 && (
                  <button type="button" onClick={() => void handleInitChecklist()} className="px-2.5 py-1 text-[11px] font-semibold text-white bg-[#0064D9] rounded-md cursor-pointer">
                    Siapkan Checklist
                  </button>
                )}
              </div>
              <div className="divide-y divide-[#EAECEE] text-xs">
                {(closingData?.items || []).map((item: any) => (
                  <label key={item.id} className="py-2 flex items-center gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(item.isCompleted)}
                      onChange={() => void handleToggleChecklist(item.id, Boolean(item.isCompleted))}
                      disabled={!canPost}
                    />
                    <span className={item.isCompleted ? 'line-through text-[#556B82]' : 'text-[#1D2D3E]'}>
                      <span className="font-mono mr-1.5">{item.stepCode}</span>{item.title}
                    </span>
                    {item.isCompleted && <CheckCircle2 className="w-3.5 h-3.5 text-[#256F3A] ml-auto" />}
                  </label>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
