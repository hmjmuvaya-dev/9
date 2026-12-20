import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Bot,
  Building2,
  Play,
  RefreshCw,
  Search,
  Wrench,
} from 'lucide-react';
import { authFetch } from '../../../lib/firebase';
import { formatIdr, formatPct, todayWib } from '../../../utils/mvpFormat';

export function MvpAdvancedPlatformView() {
  const [periodCode, setPeriodCode] = useState(todayWib().slice(0, 7));
  const [adv, setAdv] = useState<any>(null);
  const [fr, setFr] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Business query
  const [queryText, setQueryText] = useState('Berapa omzet seluruh outlet bulan ini?');
  const [queryResult, setQueryResult] = useState<any>(null);

  // Franchise form
  const [partnerName, setPartnerName] = useState('');
  const [partnerCode, setPartnerCode] = useState('');
  const [initialFee, setInitialFee] = useState('50000000');
  const [royaltyPct, setRoyaltyPct] = useState('5');
  const [mktPct, setMktPct] = useState('2');

  const flash = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 4000);
  };

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [aRes, fRes] = await Promise.all([
        authFetch('/api/advanced/overview'),
        authFetch('/api/franchise/overview'),
      ]);
      const [aJson, fJson] = await Promise.all([aRes.json(), fRes.json()]);
      if (aRes.ok) setAdv(aJson);
      if (fRes.ok) setFr(fJson);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat platform lanjutan.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleRunQuery = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = await authFetch('/api/advanced/business-query', {
      method: 'POST',
      body: JSON.stringify({ query: queryText }),
    });
    const json = await res.json();
    if (!res.ok) { setError(json.error || 'Gagal menjalankan pertanyaan.'); return; }
    setQueryResult(json);
  };

  const handleGenerateForecasts = async () => {
    const res = await authFetch('/api/advanced/forecasts/generate', {
      method: 'POST',
      body: JSON.stringify({ periodCode, growthFactor: 1.05 }),
    });
    const json = await res.json();
    if (!res.ok) { setError(json.error || 'Gagal menghitung forecast.'); return; }
    flash(`Demand forecast dihitung untuk ${json.generated} produk.`);
    void load();
  };

  const handleRunRule = async (id: number) => {
    const res = await authFetch(`/api/advanced/automation/rules/${id}/run`, { method: 'POST' });
    const json = await res.json();
    if (!res.ok) { setError(json.error || 'Gagal menjalankan otomasi.'); return; }
    flash(json.log?.summary || 'Otomasi dijalankan.');
    void load();
  };

  const handleToggleRule = async (id: number) => {
    const res = await authFetch(`/api/advanced/automation/rules/${id}/toggle`, { method: 'PATCH' });
    if (res.ok) void load();
  };

  const handleAddPartner = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await authFetch('/api/franchise/partners', {
      method: 'POST',
      body: JSON.stringify({
        partnerCode,
        partnerName,
        initialFee: Number(initialFee) || 0,
        royaltyPct: Number(royaltyPct) || 5,
        marketingFeePct: Number(mktPct) || 2,
      }),
    });
    const json = await res.json();
    if (!res.ok) { setError(json.error || 'Gagal menambahkan mitra.'); return; }
    setPartnerCode(''); setPartnerName('');
    flash(`Mitra franchise ${json.partnerName} berhasil ditambahkan.`);
    void load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#17191C]">
            Platform Lanjutan (Tahap 5): Query Data, Forecast, Otomasi &amp; Franchise (M26)
          </h1>
          <p className="text-xs text-[#6E7687] mt-1">
            Seluruh analisis, saran reorder, kesehatan peralatan, dan kalkulasi royalti ditarik langsung dari database operasional.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <input type="month" value={periodCode} onChange={(e) => setPeriodCode(e.target.value)} className="px-2.5 py-1.5 text-xs bg-white border border-[#E4E7EC] rounded-md" />
          <button type="button" onClick={() => void load()} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-[#E4E7EC] rounded-md cursor-pointer">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Muat Ulang
          </button>
        </div>
      </div>

      {error && <div className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-md text-xs text-[#B91C1C]">{error}</div>}
      {notice && <div className="p-3 bg-[#F0FDFA] border border-[#99F6E4] rounded-md text-xs text-[#0F766E]">{notice}</div>}

      {/* Data-Driven Business Query */}
      <form onSubmit={(e) => void handleRunQuery(e)} className="bg-white border border-[#E4E7EC] rounded-lg p-4 space-y-3">
        <div className="text-sm font-semibold flex items-center gap-2"><Search className="w-4 h-4 text-[#6F3E1D]" /> Tanya Data Bisnis (Berbasis Transaksi Aktual)</div>
        <div className="flex gap-2">
          <input
            type="text"
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder="Contoh: Outlet mana margin terendah? / Berapa prime cost?"
            className="flex-1 px-3 py-2 text-xs border border-[#E4E7EC] rounded-md"
          />
          <button type="submit" className="px-4 py-2 text-xs font-semibold text-white bg-[#6F3E1D] rounded-md cursor-pointer">Tanya</button>
        </div>
        {queryResult && (
          <div className="p-3 bg-[#F7F8FA] border border-[#E4E7EC] rounded-md text-xs space-y-1">
            <p className="text-[#17191C] font-medium">{queryResult.answer}</p>
            <p className="text-[11px] text-[#6E7687]">Sumber: {queryResult.source} · Periode: {queryResult.periodCode}</p>
          </div>
        )}
      </form>

      {adv && (
        <>
          {/* Demand Forecast & Reorder Suggestions */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
              <div className="px-4 py-3 border-b border-[#E4E7EC] flex items-center justify-between">
                <span className="text-sm font-semibold flex items-center gap-2"><Activity className="w-4 h-4 text-[#6F3E1D]" /> Demand Forecast (Moving Avg)</span>
                <button type="button" onClick={() => void handleGenerateForecasts()} className="px-2.5 py-1 text-[11px] font-semibold text-white bg-[#6F3E1D] rounded-md cursor-pointer">
                  Hitung Ulang
                </button>
              </div>
              <div className="overflow-x-auto max-h-64">
                <table className="w-full text-xs">
                  <thead className="bg-[#F7F8FA] text-[#6E7687] border-b border-[#E4E7EC]">
                    <tr>
                      <th className="text-left px-3 py-2">Produk</th>
                      <th className="text-right px-3 py-2">Avg</th>
                      <th className="text-right px-3 py-2">Forecast</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F2F4F7]">
                    {adv.forecasts.length === 0 ? (
                      <tr><td colSpan={3} className="px-3 py-4 text-[#6E7687] text-center">Klik &ldquo;Hitung Ulang&rdquo; untuk membuat proyeksi dari histori.</td></tr>
                    ) : adv.forecasts.map((f: any) => (
                      <tr key={f.id}>
                        <td className="px-3 py-2 font-medium">{f.productName}</td>
                        <td className="px-3 py-2 text-right tabular-nums">{f.historicalAvgQty}</td>
                        <td className="px-3 py-2 text-right tabular-nums font-semibold text-[#6F3E1D]">{f.forecastQty}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
              <div className="px-4 py-3 border-b border-[#E4E7EC] text-sm font-semibold">Rekomendasi Reorder Bahan Baku</div>
              <div className="overflow-x-auto max-h-64">
                <table className="w-full text-xs">
                  <thead className="bg-[#F7F8FA] text-[#6E7687] border-b border-[#E4E7EC]">
                    <tr>
                      <th className="text-left px-3 py-2">Bahan</th>
                      <th className="text-right px-3 py-2">Stok</th>
                      <th className="text-right px-3 py-2">Saran Beli</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F2F4F7]">
                    {adv.reorderSuggestions.map((r: any) => (
                      <tr key={r.ingredientId}>
                        <td className="px-3 py-2 font-medium">{r.name}</td>
                        <td className={`px-3 py-2 text-right tabular-nums ${r.shouldReorder ? 'text-[#B91C1C] font-semibold' : ''}`}>{r.currentStock} / {r.minStock}</td>
                        <td className="px-3 py-2 text-right tabular-nums font-semibold">{r.shouldReorder ? r.suggestedQty : '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Automation Rules & Logs */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
              <div className="px-4 py-3 border-b border-[#E4E7EC] text-sm font-semibold flex items-center gap-2"><Bot className="w-4 h-4 text-[#6F3E1D]" /> Aturan Otomasi Operasional</div>
              <div className="divide-y divide-[#F2F4F7] text-xs">
                {adv.automationRules.map((rule: any) => (
                  <div key={rule.id} className="p-3.5 flex items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold text-[#17191C]">{rule.name}</p>
                      <p className="text-[#6E7687]">{rule.triggerType} · Status: {rule.isEnabled ? 'Aktif' : 'Nonaktif'}</p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button type="button" onClick={() => void handleToggleRule(rule.id)} className="px-2 py-1 text-[11px] border border-[#E4E7EC] rounded-md cursor-pointer">
                        {rule.isEnabled ? 'Nonaktifkan' : 'Aktifkan'}
                      </button>
                      <button type="button" onClick={() => void handleRunRule(rule.id)} className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-white bg-[#6F3E1D] rounded-md cursor-pointer">
                        <Play className="w-3 h-3" /> Jalankan
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
              <div className="px-4 py-3 border-b border-[#E4E7EC] text-sm font-semibold flex items-center gap-2"><Wrench className="w-4 h-4 text-[#6F3E1D]" /> Kesehatan Peralatan &amp; Log Otomasi</div>
              <div className="divide-y divide-[#F2F4F7] text-xs max-h-60 overflow-y-auto">
                {adv.equipmentHealth.length > 0 && adv.equipmentHealth.map((eqItem: any) => (
                  <div key={eqItem.id} className="p-3 flex justify-between">
                    <span className="font-medium">{eqItem.name} ({eqItem.code})</span>
                    <span className={eqItem.riskLevel === 'high' ? 'text-[#B91C1C] font-semibold' : 'text-[#0F766E] font-semibold'}>
                      Health {eqItem.healthScore}%
                    </span>
                  </div>
                ))}
                {adv.automationLogs.map((l: any) => (
                  <div key={l.id} className="p-3">
                    <p className="font-medium">{l.ruleName} · {l.status}</p>
                    <p className="text-[#6E7687]">{l.summary}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}

      {/* M26 Franchise Management */}
      {fr && (
        <div className="bg-white border border-[#E4E7EC] rounded-lg p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold flex items-center gap-2"><Building2 className="w-4 h-4 text-[#6F3E1D]" /> Manajemen Franchise &amp; Royalti (M26)</h2>
            <p className="text-xs text-[#6E7687]">
              Mitra Aktif: <strong>{fr.summary.activePartners}</strong> · Royalti Terutang: <strong>{formatIdr(fr.summary.totalRoyaltyDue)}</strong>
            </p>
          </div>
          <form onSubmit={(e) => void handleAddPartner(e)} className="grid grid-cols-2 md:grid-cols-6 gap-2">
            <input type="text" placeholder="Kode Mitra" value={partnerCode} onChange={(e) => setPartnerCode(e.target.value)} className="px-2.5 py-1.5 text-xs border border-[#E4E7EC] rounded-md" required />
            <input type="text" placeholder="Nama Mitra" value={partnerName} onChange={(e) => setPartnerName(e.target.value)} className="px-2.5 py-1.5 text-xs border border-[#E4E7EC] rounded-md md:col-span-2" required />
            <input type="number" placeholder="Initial Fee" value={initialFee} onChange={(e) => setInitialFee(e.target.value)} className="px-2.5 py-1.5 text-xs border border-[#E4E7EC] rounded-md" />
            <input type="number" step="0.1" placeholder="Royalti %" value={royaltyPct} onChange={(e) => setRoyaltyPct(e.target.value)} className="px-2.5 py-1.5 text-xs border border-[#E4E7EC] rounded-md" />
            <button type="submit" className="px-3 py-1.5 text-xs font-semibold text-white bg-[#6F3E1D] rounded-md cursor-pointer">Tambah Mitra</button>
          </form>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-[#F7F8FA] text-[#6E7687] border-b border-[#E4E7EC]">
                <tr>
                  <th className="text-left px-3 py-2">Kode</th>
                  <th className="text-left px-3 py-2">Nama Mitra</th>
                  <th className="text-right px-3 py-2">Initial Fee</th>
                  <th className="text-right px-3 py-2">Royalti</th>
                  <th className="text-right px-3 py-2">Marketing Fee</th>
                  <th className="text-left px-3 py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2F4F7]">
                {fr.partners.length === 0 ? (
                  <tr><td colSpan={6} className="px-3 py-3 text-[#6E7687] text-center">Belum ada mitra franchise terdaftar.</td></tr>
                ) : fr.partners.map((p: any) => (
                  <tr key={p.id}>
                    <td className="px-3 py-2 font-mono">{p.partnerCode}</td>
                    <td className="px-3 py-2 font-medium">{p.partnerName}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatIdr(Number(p.initialFee))}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatPct(Number(p.royaltyPct))}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatPct(Number(p.marketingFeePct))}</td>
                    <td className="px-3 py-2 capitalize">{p.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
