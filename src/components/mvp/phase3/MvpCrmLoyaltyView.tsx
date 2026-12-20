import { useCallback, useEffect, useState } from 'react';
import { Award, Megaphone, MessageSquareWarning, RefreshCw, Users } from 'lucide-react';
import { authFetch } from '../../../lib/firebase';
import type { MvpOutlet, MvpUser } from '../../../types/mvp';
import { formatIdr, formatPct, todayWib } from '../../../utils/mvpFormat';

interface Props {
  user: MvpUser;
  outlet: MvpOutlet;
}

type SubTab = 'customers' | 'loyalty' | 'campaigns' | 'feedback';

export function MvpCrmLoyaltyView({ user, outlet }: Props) {
  const [subTab, setSubTab] = useState<SubTab>('customers');
  const [data, setData] = useState<any>({
    tiers: [],
    customers: [],
    feedback: [],
    loyaltyLedger: [],
    loyaltySummary: { totalMembers: 0, consentCount: 0, totalOutstandingPoints: 0, loyaltyLiabilityIdr: 0 },
    campaigns: [],
    vouchers: [],
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [cName, setCName] = useState('');
  const [cPhone, setCPhone] = useState('');
  const [cEmail, setCEmail] = useState('');
  const [cConsent, setCConsent] = useState(false);

  const [ptsCustId, setPtsCustId] = useState('');
  const [ptsType, setPtsType] = useState<'earn' | 'redeem'>('earn');
  const [ptsVal, setPtsVal] = useState('');
  const [ptsSpend, setPtsSpend] = useState('');

  const [campName, setCampName] = useState('');
  const [campBudget, setCampBudget] = useState('');
  const [campEnd, setCampEnd] = useState(todayWib());

  const [vCode, setVCode] = useState('');
  const [vName, setVName] = useState('');
  const [vVal, setVVal] = useState('');

  const [fbMsg, setFbMsg] = useState('');
  const [fbType, setFbType] = useState<'feedback' | 'complaint' | 'suggestion'>('feedback');

  const canCrm = user.permissions.includes('crm.manage');
  const canLoyalty = user.permissions.includes('loyalty.manage');
  const canMkt = user.permissions.includes('marketing.manage');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await authFetch('/api/crm/overview');
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Gagal memuat CRM & Loyalty.');
      setData(json);
      if (!ptsCustId && json.customers?.[0]) setPtsCustId(String(json.customers[0].id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const flash = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 4000);
  };

  const handleAddCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = await authFetch('/api/customers', {
      method: 'POST',
      body: JSON.stringify({ fullName: cName, phone: cPhone, email: cEmail, marketingConsent: cConsent }),
    });
    const json = await res.json();
    if (!res.ok) { setError(json.error || 'Gagal menambah pelanggan.'); return; }
    setCName(''); setCPhone(''); setCEmail(''); setCConsent(false);
    flash(`Member ${json.customer.fullName} ditambahkan.`);
    void load();
  };

  const handleAnonymize = async (id: number) => {
    const res = await authFetch(`/api/customers/${id}/anonymize`, { method: 'POST' });
    if (res.ok) { flash('Data pribadi pelanggan dianonimkan.'); void load(); }
  };

  const handleLoyalty = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = await authFetch('/api/loyalty/transact', {
      method: 'POST',
      body: JSON.stringify({
        customerId: Number(ptsCustId),
        outletId: outlet.id,
        txType: ptsType,
        points: Number(ptsVal),
        spendAmount: Number(ptsSpend) || 0,
        reason: ptsType === 'earn' ? 'Perolehan poin transaksi' : 'Penukaran poin member',
      }),
    });
    const json = await res.json();
    if (!res.ok) { setError(json.error || 'Gagal memproses poin.'); return; }
    setPtsVal(''); setPtsSpend('');
    flash(`Saldo poin diperbarui menjadi ${json.balanceAfter} poin.`);
    void load();
  };

  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = await authFetch('/api/campaigns', {
      method: 'POST',
      body: JSON.stringify({
        name: campName,
        startDate: todayWib(),
        endDate: campEnd,
        budgetAmount: Number(campBudget) || 0,
      }),
    });
    const json = await res.json();
    if (!res.ok) { setError(json.error || 'Gagal membuat kampanye.'); return; }
    setCampName(''); setCampBudget('');
    flash(`Kampanye ${json.campaign.code} dibuat (${json.campaign.status}).`);
    void load();
  };

  const handleCreateVoucher = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = await authFetch('/api/vouchers', {
      method: 'POST',
      body: JSON.stringify({
        code: vCode,
        name: vName,
        discountType: 'fixed',
        discountValue: Number(vVal),
        validFrom: todayWib(),
        validUntil: campEnd,
      }),
    });
    const json = await res.json();
    if (!res.ok) { setError(json.error || 'Gagal membuat voucher.'); return; }
    setVCode(''); setVName(''); setVVal('');
    flash(`Voucher ${json.voucher.code} aktif.`);
    void load();
  };

  const handleAddFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = await authFetch('/api/crm/feedback', {
      method: 'POST',
      body: JSON.stringify({ outletId: outlet.id, type: fbType, message: fbMsg }),
    });
    if (!res.ok) { setError('Gagal mencatat feedback.'); return; }
    setFbMsg('');
    flash('Feedback / keluhan pelanggan dicatat.');
    void load();
  };

  const handleResolveFeedback = async (id: number) => {
    const res = await authFetch(`/api/crm/feedback/${id}/resolve`, {
      method: 'POST',
      body: JSON.stringify({ resolutionNote: 'Diselesaikan oleh tim layanan outlet.' }),
    });
    if (res.ok) { flash('Tiket feedback ditandai selesai.'); void load(); }
  };

  const tabs: { id: SubTab; label: string }[] = [
    { id: 'customers', label: 'Pelanggan & Consent' },
    { id: 'loyalty', label: 'Loyalty & Liabilitas Poin' },
    { id: 'campaigns', label: 'Kampanye & Voucher' },
    { id: 'feedback', label: 'Feedback & Keluhan' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#1D2D3E]">CRM, Loyalty &amp; Marketing (M18–M20)</h1>
          <p className="text-xs text-[#556B82] mt-1">
            Manajemen member, persetujuan privasi, buku besar poin anti-duplikat, kampanye, voucher, dan keluhan.
          </p>
        </div>
        <button type="button" onClick={() => void load()} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-[#D5DADD] rounded-md cursor-pointer">
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Muat Ulang
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#D5DADD] rounded-lg p-4">
          <p className="text-[11px] text-[#556B82] flex items-center gap-1.5"><Users className="w-3.5 h-3.5" /> Member Aktif</p>
          <p className="text-xl font-bold tabular-nums mt-1">{data.loyaltySummary.totalMembers}</p>
        </div>
        <div className="bg-white border border-[#D5DADD] rounded-lg p-4">
          <p className="text-[11px] text-[#556B82]">Opt-In Marketing</p>
          <p className="text-xl font-bold tabular-nums mt-1">{data.loyaltySummary.consentCount}</p>
        </div>
        <div className="bg-white border border-[#D5DADD] rounded-lg p-4">
          <p className="text-[11px] text-[#556B82] flex items-center gap-1.5"><Award className="w-3.5 h-3.5" /> Poin Beredar</p>
          <p className="text-xl font-bold tabular-nums mt-1">{data.loyaltySummary.totalOutstandingPoints.toLocaleString('id-ID')}</p>
        </div>
        <div className="bg-white border border-[#D5DADD] rounded-lg p-4">
          <p className="text-[11px] text-[#556B82]">Liabilitas Poin (Rp)</p>
          <p className="text-xl font-bold tabular-nums text-[#0064D9] mt-1">{formatIdr(data.loyaltySummary.loyaltyLiabilityIdr)}</p>
        </div>
      </div>

      {error && <div className="p-3 bg-[#FFF3F3] border border-[#F5C2C2] rounded-md text-xs text-[#AA0808]">{error}</div>}
      {notice && <div className="p-3 bg-[#F5FAF5] border border-[#C2DEC8] rounded-md text-xs text-[#256F3A]">{notice}</div>}

      <div className="flex flex-wrap gap-1 border-b border-[#D5DADD]">
        {tabs.map((t) => (
          <button key={t.id} type="button" onClick={() => setSubTab(t.id)} className={`px-3 py-2 text-xs font-medium border-b-2 cursor-pointer ${subTab === t.id ? 'border-[#0064D9] text-[#0064D9]' : 'border-transparent text-[#556B82]'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {subTab === 'customers' && (
        <div className="space-y-4">
          {canCrm && (
            <form onSubmit={(e) => void handleAddCustomer(e)} className="bg-white border border-[#D5DADD] rounded-lg p-4 grid grid-cols-1 md:grid-cols-5 gap-3 items-center">
              <input placeholder="Nama Lengkap" value={cName} onChange={(e) => setCName(e.target.value)} className="px-2.5 py-1.5 text-xs border border-[#D5DADD] rounded-md" required />
              <input placeholder="No. HP / WA" value={cPhone} onChange={(e) => setCPhone(e.target.value)} className="px-2.5 py-1.5 text-xs border border-[#D5DADD] rounded-md" />
              <input type="email" placeholder="Email" value={cEmail} onChange={(e) => setCEmail(e.target.value)} className="px-2.5 py-1.5 text-xs border border-[#D5DADD] rounded-md" />
              <label className="inline-flex items-center gap-2 text-xs text-[#475E75]">
                <input type="checkbox" checked={cConsent} onChange={(e) => setCConsent(e.target.checked)} /> Consent Promo
              </label>
              <button type="submit" className="px-3 py-1.5 text-xs font-semibold text-white bg-[#0064D9] rounded-md cursor-pointer">Daftar Member</button>
            </form>
          )}
          <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
            <table className="w-full text-xs">
              <thead className="bg-[#F5F6F7] text-[#556B82] border-b border-[#D5DADD]">
                <tr>
                  <th className="text-left px-4 py-2">Member</th>
                  <th className="text-left px-4 py-2">Tier / Segmen</th>
                  <th className="text-right px-4 py-2">Total Belanja</th>
                  <th className="text-right px-4 py-2">Poin</th>
                  <th className="text-right px-4 py-2">Privasi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAECEE]">
                {data.customers.length === 0 ? (
                  <tr><td colSpan={5} className="px-4 py-6 text-center text-[#556B82]">Belum ada member terdaftar.</td></tr>
                ) : data.customers.map((c: any) => (
                  <tr key={c.id}>
                    <td className="px-4 py-2"><p className="font-medium">{c.fullName}</p><p className="text-[11px] text-[#556B82]">{c.customerCode} · {c.phone || '-'}</p></td>
                    <td className="px-4 py-2">{c.tierName} · <span className="uppercase text-[10px] text-[#556B82]">{c.segment}</span></td>
                    <td className="px-4 py-2 text-right tabular-nums">{formatIdr(Number(c.totalSpend))}</td>
                    <td className="px-4 py-2 text-right tabular-nums font-semibold">{c.pointBalance}</td>
                    <td className="px-4 py-2 text-right">
                      {canCrm && c.status === 'active' ? (
                        <button type="button" onClick={() => void handleAnonymize(c.id)} className="px-2 py-0.5 text-[11px] border border-[#D5DADD] rounded hover:text-[#AA0808] cursor-pointer">Anonimkan</button>
                      ) : <span className="text-[11px] text-[#556B82]">{c.status}</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'loyalty' && (
        <div className="space-y-4">
          {canLoyalty && data.customers.length > 0 && (
            <form onSubmit={(e) => void handleLoyalty(e)} className="bg-white border border-[#D5DADD] rounded-lg p-4 grid grid-cols-1 md:grid-cols-5 gap-3">
              <select value={ptsCustId} onChange={(e) => setPtsCustId(e.target.value)} className="px-2.5 py-1.5 text-xs border border-[#D5DADD] rounded-md">
                {data.customers.filter((c: any) => c.status === 'active').map((c: any) => (
                  <option key={c.id} value={c.id}>{c.fullName} ({c.pointBalance} pts)</option>
                ))}
              </select>
              <select value={ptsType} onChange={(e) => setPtsType(e.target.value as 'earn' | 'redeem')} className="px-2.5 py-1.5 text-xs border border-[#D5DADD] rounded-md">
                <option value="earn">Earn (+ Poin)</option>
                <option value="redeem">Redeem (- Poin)</option>
              </select>
              <input type="number" placeholder="Jumlah Poin" value={ptsVal} onChange={(e) => setPtsVal(e.target.value)} className="px-2.5 py-1.5 text-xs border border-[#D5DADD] rounded-md" required />
              <input type="number" placeholder="Nilai Belanja (opsional)" value={ptsSpend} onChange={(e) => setPtsSpend(e.target.value)} className="px-2.5 py-1.5 text-xs border border-[#D5DADD] rounded-md" />
              <button type="submit" className="px-3 py-1.5 text-xs font-semibold text-white bg-[#0064D9] rounded-md cursor-pointer">Catat Poin</button>
            </form>
          )}
          <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
            <div className="px-4 py-3 border-b border-[#D5DADD] text-sm font-semibold">Buku Besar Poin (Immutable Loyalty Ledger)</div>
            <table className="w-full text-xs">
              <thead className="bg-[#F5F6F7] text-[#556B82] border-b border-[#D5DADD]">
                <tr><th className="text-left px-4 py-2">Member</th><th className="text-left px-4 py-2">Tipe</th><th className="text-right px-4 py-2">Delta</th><th className="text-right px-4 py-2">Saldo Akhir</th></tr>
              </thead>
              <tbody className="divide-y divide-[#EAECEE]">
                {data.loyaltyLedger.length === 0 ? (
                  <tr><td colSpan={4} className="px-4 py-5 text-center text-[#556B82]">Belum ada mutasi poin.</td></tr>
                ) : data.loyaltyLedger.map((l: any) => (
                  <tr key={l.id}>
                    <td className="px-4 py-2">{l.customerName}</td>
                    <td className="px-4 py-2 uppercase text-[10px]">{l.txType}</td>
                    <td className={`px-4 py-2 text-right tabular-nums font-semibold ${l.pointsDelta >= 0 ? 'text-[#256F3A]' : 'text-[#AA0808]'}`}>{l.pointsDelta >= 0 ? '+' : ''}{l.pointsDelta}</td>
                    <td className="px-4 py-2 text-right tabular-nums">{l.balanceAfter}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'campaigns' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
            <div className="px-4 py-3 border-b border-[#D5DADD] flex items-center gap-2 text-sm font-semibold"><Megaphone className="w-4 h-4 text-[#0064D9]" /> Kampanye Marketing</div>
            {canMkt && (
              <form onSubmit={(e) => void handleCreateCampaign(e)} className="p-3 bg-[#F5F6F7] border-b border-[#D5DADD] grid grid-cols-2 gap-2">
                <input placeholder="Nama Kampanye" value={campName} onChange={(e) => setCampName(e.target.value)} className="col-span-2 px-2 py-1 text-xs border border-[#D5DADD] rounded bg-white" required />
                <input type="number" placeholder="Budget (Rp)" value={campBudget} onChange={(e) => setCampBudget(e.target.value)} className="px-2 py-1 text-xs border border-[#D5DADD] rounded bg-white" />
                <input type="date" value={campEnd} onChange={(e) => setCampEnd(e.target.value)} className="px-2 py-1 text-xs border border-[#D5DADD] rounded bg-white" required />
                <button type="submit" className="col-span-2 py-1.5 text-xs font-semibold text-white bg-[#0064D9] rounded cursor-pointer">Buat Kampanye</button>
              </form>
            )}
            <table className="w-full text-xs">
              <tbody className="divide-y divide-[#EAECEE]">
                {data.campaigns.length === 0 ? (
                  <tr><td className="px-4 py-5 text-center text-[#556B82]">Belum ada kampanye.</td></tr>
                ) : data.campaigns.map((c: any) => (
                  <tr key={c.id}>
                    <td className="px-4 py-2"><p className="font-medium">{c.name}</p><p className="text-[11px] text-[#556B82]">{c.code} · {c.status}</p></td>
                    <td className="px-4 py-2 text-right tabular-nums"><p>{formatIdr(Number(c.budgetAmount))}</p><p className="text-[11px] text-[#256F3A]">ROI {formatPct(c.roiPct)}</p></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
            <div className="px-4 py-3 border-b border-[#D5DADD] text-sm font-semibold">Voucher Promo</div>
            {canMkt && (
              <form onSubmit={(e) => void handleCreateVoucher(e)} className="p-3 bg-[#F5F6F7] border-b border-[#D5DADD] grid grid-cols-3 gap-2">
                <input placeholder="KODE" value={vCode} onChange={(e) => setVCode(e.target.value)} className="px-2 py-1 text-xs border border-[#D5DADD] rounded bg-white uppercase" required />
                <input placeholder="Nama Promo" value={vName} onChange={(e) => setVName(e.target.value)} className="px-2 py-1 text-xs border border-[#D5DADD] rounded bg-white" required />
                <input type="number" placeholder="Diskon Rp" value={vVal} onChange={(e) => setVVal(e.target.value)} className="px-2 py-1 text-xs border border-[#D5DADD] rounded bg-white" required />
                <button type="submit" className="col-span-3 py-1.5 text-xs font-semibold text-white bg-[#0064D9] rounded cursor-pointer">Tambah Voucher</button>
              </form>
            )}
            <table className="w-full text-xs">
              <tbody className="divide-y divide-[#EAECEE]">
                {data.vouchers.length === 0 ? (
                  <tr><td className="px-4 py-5 text-center text-[#556B82]">Belum ada voucher.</td></tr>
                ) : data.vouchers.map((v: any) => (
                  <tr key={v.id}>
                    <td className="px-4 py-2"><p className="font-mono font-semibold">{v.code}</p><p className="text-[11px] text-[#556B82]">{v.name}</p></td>
                    <td className="px-4 py-2 text-right tabular-nums"><p>{formatIdr(Number(v.discountValue))}</p><p className="text-[11px] text-[#556B82]">{v.usedCount}/{v.usageLimit} pakai</p></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'feedback' && (
        <div className="space-y-4">
          <form onSubmit={(e) => void handleAddFeedback(e)} className="bg-white border border-[#D5DADD] rounded-lg p-4 flex flex-col md:flex-row gap-3">
            <select value={fbType} onChange={(e) => setFbType(e.target.value as any)} className="px-2.5 py-1.5 text-xs border border-[#D5DADD] rounded-md">
              <option value="feedback">Feedback</option>
              <option value="complaint">Keluhan</option>
              <option value="suggestion">Saran</option>
            </select>
            <input placeholder="Catatan suara pelanggan..." value={fbMsg} onChange={(e) => setFbMsg(e.target.value)} className="flex-1 px-2.5 py-1.5 text-xs border border-[#D5DADD] rounded-md" required />
            <button type="submit" className="px-3 py-1.5 text-xs font-semibold text-white bg-[#0064D9] rounded-md cursor-pointer">Catat</button>
          </form>
          <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
            <div className="px-4 py-3 border-b border-[#D5DADD] flex items-center gap-2 text-sm font-semibold"><MessageSquareWarning className="w-4 h-4 text-[#0064D9]" /> Tiket Suara Pelanggan</div>
            <table className="w-full text-xs">
              <tbody className="divide-y divide-[#EAECEE]">
                {data.feedback.length === 0 ? (
                  <tr><td className="px-4 py-5 text-center text-[#556B82]">Belum ada feedback tercatat.</td></tr>
                ) : data.feedback.map((f: any) => (
                  <tr key={f.id}>
                    <td className="px-4 py-2"><p className="font-medium">{f.message}</p><p className="text-[11px] text-[#556B82] uppercase">{f.type} · {f.outletName} · {f.status}</p></td>
                    <td className="px-4 py-2 text-right">
                      {canCrm && f.status !== 'resolved' && (
                        <button type="button" onClick={() => void handleResolveFeedback(f.id)} className="px-2.5 py-1 text-[11px] border border-[#D5DADD] rounded hover:bg-[#F5FAF5] hover:text-[#256F3A] cursor-pointer">Selesai</button>
                      )}
                    </td>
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
