import { useCallback, useEffect, useState } from 'react';
import {
  BookMarked,
  CheckCircle2,
  Landmark,
  Lock,
  Plus,
  RefreshCw,
  RotateCcw,
  Unlock,
} from 'lucide-react';
import { authFetch } from '../../../lib/firebase';
import type { MvpOutlet, MvpUser } from '../../../types/mvp';
import { formatIdr, formatPct, todayWib } from '../../../utils/mvpFormat';

interface Props {
  user: MvpUser;
  outlet: MvpOutlet;
}

type SubTab = 'reports' | 'journals' | 'treasury' | 'expenses' | 'coa' | 'periods';

export function MvpAccountingView({ user, outlet }: Props) {
  const [subTab, setSubTab] = useState<SubTab>('reports');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [startDate, setStartDate] = useState(`${todayWib().slice(0, 7)}-01`);
  const [endDate, setEndDate] = useState(todayWib());
  const [scopeOutlet, setScopeOutlet] = useState<string>('all');

  const [reports, setReports] = useState<any>(null);
  const [coa, setCoa] = useState<{ categories: any[]; accounts: any[]; costCenters: any[] }>({
    categories: [],
    accounts: [],
    costCenters: [],
  });
  const [periods, setPeriods] = useState<any[]>([]);
  const [journals, setJournals] = useState<any[]>([]);
  const [treasury, setTreasury] = useState<any>({
    bankAccounts: [],
    bankTransactions: [],
    supplierInvoices: [],
    apPayments: [],
    arInvoices: [],
    arReceipts: [],
    expenseCategories: [],
    expenses: [],
  });

  // Form states
  const [jDate, setJDate] = useState(todayWib());
  const [jDesc, setJDesc] = useState('');
  const [jDebitAcc, setJDebitAcc] = useState('');
  const [jCreditAcc, setJCreditAcc] = useState('');
  const [jAmount, setJAmount] = useState('');

  const [expCatId, setExpCatId] = useState('');
  const [expAmount, setExpAmount] = useState('');
  const [expDesc, setExpDesc] = useState('');
  const [expBankId, setExpBankId] = useState('');

  const [arCust, setArCust] = useState('');
  const [arAmount, setArAmount] = useState('');
  const [arDesc, setArDesc] = useState('');

  const [newAccCode, setNewAccCode] = useState('');
  const [newAccName, setNewAccName] = useState('');
  const [newAccCat, setNewAccCat] = useState('');
  const [newAccNormal, setNewAccNormal] = useState<'debit' | 'credit'>('debit');

  const canManage = user.permissions.includes('accounting.manage');
  const canPost = user.permissions.includes('accounting.post');

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({ startDate, endDate });
      if (scopeOutlet !== 'all') qs.set('outletId', scopeOutlet);
      const [repRes, coaRes, perRes, jrnRes, trRes] = await Promise.all([
        authFetch(`/api/accounting/reports?${qs.toString()}`),
        authFetch('/api/accounting/coa'),
        authFetch('/api/accounting/periods'),
        authFetch('/api/accounting/journals'),
        authFetch('/api/accounting/treasury'),
      ]);
      if (!repRes.ok) {
        const j = await repRes.json();
        throw new Error(j.error || 'Gagal memuat laporan akuntansi.');
      }
      setReports(await repRes.json());
      if (coaRes.ok) {
        const c = await coaRes.json();
        setCoa(c);
        if (!jDebitAcc && c.accounts?.[0]) setJDebitAcc(String(c.accounts[0].id));
        if (!jCreditAcc && c.accounts?.[1]) setJCreditAcc(String(c.accounts[1].id));
        if (!newAccCat && c.categories?.[0]) setNewAccCat(String(c.categories[0].id));
      }
      if (perRes.ok) setPeriods((await perRes.json()).periods || []);
      if (jrnRes.ok) setJournals((await jrnRes.json()).journals || []);
      if (trRes.ok) {
        const t = await trRes.json();
        setTreasury(t);
        if (!expCatId && t.expenseCategories?.[0]) setExpCatId(String(t.expenseCategories[0].id));
        if (!expBankId && t.bankAccounts?.[0]) setExpBankId(String(t.bankAccounts[0].id));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data akuntansi.');
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate, scopeOutlet]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const flash = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 4000);
  };

  const handleSyncPos = async () => {
    setError(null);
    const res = await authFetch('/api/accounting/journals/sync-pos', {
      method: 'POST',
      body: JSON.stringify({ startDate, endDate }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || 'Gagal sinkronisasi jurnal POS.');
      return;
    }
    flash(json.message || 'Sinkronisasi jurnal POS selesai.');
    void loadAll();
  };

  const handleCreateJournal = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const amt = Number(jAmount);
    if (!jDesc.trim() || !jDebitAcc || !jCreditAcc || !Number.isFinite(amt) || amt <= 0) {
      setError('Lengkapi deskripsi, akun debit, akun kredit, dan nominal.');
      return;
    }
    const res = await authFetch('/api/accounting/journals', {
      method: 'POST',
      body: JSON.stringify({
        entryDate: jDate,
        description: jDesc,
        outletId: scopeOutlet !== 'all' ? Number(scopeOutlet) : outlet.id,
        lines: [
          { accountId: Number(jDebitAcc), debit: amt, credit: 0, description: jDesc },
          { accountId: Number(jCreditAcc), debit: 0, credit: amt, description: jDesc },
        ],
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || 'Gagal membuat jurnal.');
      return;
    }
    setJDesc('');
    setJAmount('');
    flash(`Jurnal ${json.journal.journalNumber} tersimpan (${json.journal.status}).`);
    void loadAll();
  };

  const handleReverseJournal = async (id: number) => {
    setError(null);
    const res = await authFetch(`/api/accounting/journals/${id}/reverse`, {
      method: 'POST',
      body: JSON.stringify({ reason: 'Koreksi / Pembatalan transaksi', entryDate: todayWib() }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || 'Gagal membalik jurnal.');
      return;
    }
    flash(`Jurnal balik ${json.reversal.journalNumber} diposting.`);
    void loadAll();
  };

  const handleCreateExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = await authFetch('/api/accounting/expenses', {
      method: 'POST',
      body: JSON.stringify({
        outletId: outlet.id,
        categoryId: Number(expCatId),
        bankAccountId: expBankId ? Number(expBankId) : null,
        expenseDate: todayWib(),
        amount: Number(expAmount),
        description: expDesc,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || 'Gagal mengajukan biaya.');
      return;
    }
    setExpDesc('');
    setExpAmount('');
    flash(`Biaya ${json.expense.expenseNumber} diajukan ke Approval Center.`);
    void loadAll();
  };

  const handlePayExpense = async (id: number) => {
    setError(null);
    const res = await authFetch(`/api/accounting/expenses/${id}/pay`, {
      method: 'POST',
      body: JSON.stringify({ bankAccountId: Number(expBankId || treasury.bankAccounts[0]?.id) }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || 'Gagal membayar biaya.');
      return;
    }
    flash('Biaya dibayar dan diposting ke Buku Besar.');
    void loadAll();
  };

  const handlePayAp = async (inv: any) => {
    const bankId = Number(expBankId || treasury.bankAccounts[0]?.id);
    if (!bankId || inv.outstandingAmount <= 0) return;
    setError(null);
    const res = await authFetch('/api/accounting/ap-payments', {
      method: 'POST',
      body: JSON.stringify({
        supplierInvoiceId: inv.id,
        bankAccountId: bankId,
        paymentDate: todayWib(),
        amount: inv.outstandingAmount,
        notes: `Pelunasan ${inv.invoiceNumber}`,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || 'Gagal membayar hutang AP.');
      return;
    }
    flash(`Pembayaran AP ${json.payment.paymentNumber} berhasil diposting.`);
    void loadAll();
  };

  const handleCreateAr = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = await authFetch('/api/accounting/ar-invoices', {
      method: 'POST',
      body: JSON.stringify({
        outletId: outlet.id,
        customerName: arCust,
        invoiceDate: todayWib(),
        dueDate: todayWib(),
        amount: Number(arAmount),
        description: arDesc,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || 'Gagal membuat piutang AR.');
      return;
    }
    setArCust('');
    setArAmount('');
    setArDesc('');
    flash(`Invoice AR ${json.invoice.invoiceNumber} diterbitkan.`);
    void loadAll();
  };

  const handleReceiveAr = async (inv: any) => {
    const bankId = Number(expBankId || treasury.bankAccounts[0]?.id);
    if (!bankId || inv.outstandingAmount <= 0) return;
    setError(null);
    const res = await authFetch('/api/accounting/ar-receipts', {
      method: 'POST',
      body: JSON.stringify({
        arInvoiceId: inv.id,
        bankAccountId: bankId,
        receiptDate: todayWib(),
        amount: inv.outstandingAmount,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || 'Gagal menerima pembayaran AR.');
      return;
    }
    flash(`Penerimaan AR ${json.receipt.receiptNumber} diposting.`);
    void loadAll();
  };

  const handleReconcile = async (txId: number) => {
    const res = await authFetch(`/api/accounting/bank-transactions/${txId}/reconcile`, { method: 'POST' });
    if (res.ok) {
      flash('Mutasi bank ditandai terekonciliasi.');
      void loadAll();
    }
  };

  const handleAddAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = await authFetch('/api/accounting/accounts', {
      method: 'POST',
      body: JSON.stringify({
        code: newAccCode,
        name: newAccName,
        categoryId: Number(newAccCat),
        normalBalance: newAccNormal,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || 'Gagal menambah akun.');
      return;
    }
    setNewAccCode('');
    setNewAccName('');
    flash(`Akun ${json.account.code} ditambahkan.`);
    void loadAll();
  };

  const handlePeriodStatus = async (id: number, status: 'open' | 'closed') => {
    setError(null);
    const res = await authFetch(`/api/accounting/periods/${id}/status`, {
      method: 'POST',
      body: JSON.stringify({ status, reason: status === 'open' ? 'Reopen oleh manajemen' : 'Tutup buku bulanan' }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || 'Gagal mengubah status periode.');
      return;
    }
    flash(`Periode ${json.period.code} diubah menjadi ${status}.`);
    void loadAll();
  };

  const tabs: { id: SubTab; label: string }[] = [
    { id: 'reports', label: 'Laporan Keuangan' },
    { id: 'journals', label: 'Jurnal & Buku Besar' },
    { id: 'treasury', label: 'Kas, Bank, AP & AR' },
    { id: 'expenses', label: 'Biaya Operasional' },
    { id: 'coa', label: 'CoA & Cost Center' },
    { id: 'periods', label: 'Periode Akuntansi' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#1D2D3E]">
            Akuntansi &amp; Keuangan Enterprise (M22)
          </h1>
          <p className="text-xs text-[#556B82] mt-1">
            Buku besar berpasangan (double-entry), rekonsiliasi bank, AP/AR, kontrol biaya, dan laporan konsolidasi.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={scopeOutlet}
            onChange={(e) => setScopeOutlet(e.target.value)}
            className="px-2.5 py-1.5 text-xs bg-white border border-[#D5DADD] rounded-md"
          >
            <option value="all">Konsolidasi</option>
            <option value={String(outlet.id)}>{outlet.name}</option>
          </select>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="px-2.5 py-1.5 text-xs bg-white border border-[#D5DADD] rounded-md"
          />
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="px-2.5 py-1.5 text-xs bg-white border border-[#D5DADD] rounded-md"
          />
          {canPost && (
            <button
              type="button"
              onClick={() => void handleSyncPos()}
              className="px-3 py-1.5 text-xs font-semibold text-white bg-[#0064D9] hover:bg-[#004FB3] rounded-md cursor-pointer"
            >
              Sync Jurnal POS
            </button>
          )}
          <button
            type="button"
            onClick={() => void loadAll()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-[#D5DADD] hover:bg-[#EAECEE] rounded-md cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Muat Ulang
          </button>
        </div>
      </div>

      {error && <div className="p-3 bg-[#FFF3F3] border border-[#F5C2C2] rounded-md text-xs text-[#AA0808]">{error}</div>}
      {notice && <div className="p-3 bg-[#F5FAF5] border border-[#C2DEC8] rounded-md text-xs text-[#256F3A]">{notice}</div>}

      <div className="flex flex-wrap gap-1 border-b border-[#D5DADD]">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={`px-3 py-2 text-xs font-medium border-b-2 transition-colors cursor-pointer ${
              subTab === t.id
                ? 'border-[#0064D9] text-[#0064D9]'
                : 'border-transparent text-[#556B82] hover:text-[#1D2D3E]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {subTab === 'reports' && reports && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-[#D5DADD] rounded-lg p-4">
              <p className="text-[11px] font-medium text-[#556B82]">Pendapatan Bersih (GL)</p>
              <p className="text-lg font-bold text-[#1D2D3E] tabular-nums mt-1">{formatIdr(reports.pnl.revenue)}</p>
              <p className="text-[11px] text-[#556B82] mt-1">{reports.journalCount} jurnal posted</p>
            </div>
            <div className="bg-white border border-[#D5DADD] rounded-lg p-4">
              <p className="text-[11px] font-medium text-[#556B82]">Laba Kotor (Gross Profit)</p>
              <p className="text-lg font-bold text-[#256F3A] tabular-nums mt-1">{formatIdr(reports.pnl.grossProfit)}</p>
              <p className="text-[11px] text-[#556B82] mt-1">Margin {formatPct(reports.pnl.grossMarginPct)}</p>
            </div>
            <div className="bg-white border border-[#D5DADD] rounded-lg p-4">
              <p className="text-[11px] font-medium text-[#556B82]">Laba Bersih (Net Profit)</p>
              <p className={`text-lg font-bold tabular-nums mt-1 ${reports.pnl.netProfit >= 0 ? 'text-[#256F3A]' : 'text-[#AA0808]'}`}>
                {formatIdr(reports.pnl.netProfit)}
              </p>
              <p className="text-[11px] text-[#556B82] mt-1">OPEX {formatIdr(reports.pnl.opex)}</p>
            </div>
            <div className="bg-white border border-[#D5DADD] rounded-lg p-4">
              <p className="text-[11px] font-medium text-[#556B82]">Arus Kas Bersih</p>
              <p className="text-lg font-bold text-[#1D2D3E] tabular-nums mt-1">{formatIdr(reports.cashFlow.netCashFlow)}</p>
              <p className="text-[11px] text-[#556B82] mt-1">
                Masuk {formatIdr(reports.cashFlow.cashIn)} · Keluar {formatIdr(reports.cashFlow.cashOut)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white border border-[#D5DADD] rounded-lg p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-[#1D2D3E]">Laba Rugi (P&amp;L)</h2>
                <span className="text-[11px] text-[#556B82]">{reports.period.startDate} s/d {reports.period.endDate}</span>
              </div>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1.5 border-b border-[#EAECEE]"><span>Pendapatan Usaha</span><span className="tabular-nums font-medium">{formatIdr(reports.pnl.revenue)}</span></div>
                <div className="flex justify-between py-1.5 border-b border-[#EAECEE]"><span>Harga Pokok Penjualan (COGS)</span><span className="tabular-nums text-[#AA0808]">({formatIdr(reports.pnl.cogs)})</span></div>
                <div className="flex justify-between py-1.5 border-b border-[#D5DADD] font-semibold"><span>Laba Kotor</span><span className="tabular-nums">{formatIdr(reports.pnl.grossProfit)}</span></div>
                <div className="flex justify-between py-1.5 border-b border-[#EAECEE]"><span>Beban Operasional (OPEX)</span><span className="tabular-nums text-[#AA0808]">({formatIdr(reports.pnl.opex)})</span></div>
                <div className="flex justify-between py-1.5 border-b border-[#EAECEE]"><span>Pendapatan / Beban Lain</span><span className="tabular-nums">{formatIdr(reports.pnl.otherIncome - reports.pnl.otherExpense)}</span></div>
                <div className="flex justify-between py-2 font-bold text-sm"><span>Laba Bersih</span><span className="tabular-nums">{formatIdr(reports.pnl.netProfit)}</span></div>
              </div>
            </div>

            <div className="bg-white border border-[#D5DADD] rounded-lg p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-[#1D2D3E]">Neraca (Balance Sheet)</h2>
                <span className={`text-[11px] font-medium ${reports.balanceSheet.isBalanced ? 'text-[#256F3A]' : 'text-[#AA0808]'}`}>
                  {reports.balanceSheet.isBalanced ? 'Seimbang' : 'Periksa Saldo'}
                </span>
              </div>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1.5 border-b border-[#EAECEE]"><span>Total Aset</span><span className="tabular-nums font-semibold">{formatIdr(reports.balanceSheet.assets)}</span></div>
                <div className="flex justify-between py-1.5 border-b border-[#EAECEE]"><span>Total Kewajiban (Liabilitas)</span><span className="tabular-nums">{formatIdr(reports.balanceSheet.liabilities)}</span></div>
                <div className="flex justify-between py-1.5 border-b border-[#D5DADD]"><span>Total Ekuitas (termasuk laba berjalan)</span><span className="tabular-nums">{formatIdr(reports.balanceSheet.equity)}</span></div>
                <div className="flex justify-between py-2 font-bold text-sm"><span>Kewajiban + Ekuitas</span><span className="tabular-nums">{formatIdr(reports.balanceSheet.liabilities + reports.balanceSheet.equity)}</span></div>
              </div>
            </div>
          </div>

          <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
            <div className="px-5 py-3 border-b border-[#D5DADD] flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#1D2D3E]">Neraca Saldo (Trial Balance)</h2>
              <span className={`text-[11px] font-medium ${reports.trialBalanceTotals.isBalanced ? 'text-[#256F3A]' : 'text-[#AA0808]'}`}>
                Debit {formatIdr(reports.trialBalanceTotals.debit)} · Kredit {formatIdr(reports.trialBalanceTotals.credit)}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-[#F5F6F7] text-[#556B82] border-b border-[#D5DADD]">
                  <tr>
                    <th className="text-left px-4 py-2.5 font-medium">Kode</th>
                    <th className="text-left px-4 py-2.5 font-medium">Nama Akun</th>
                    <th className="text-left px-4 py-2.5 font-medium">Kategori</th>
                    <th className="text-right px-4 py-2.5 font-medium">Debit</th>
                    <th className="text-right px-4 py-2.5 font-medium">Kredit</th>
                    <th className="text-right px-4 py-2.5 font-medium">Saldo Akhir</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAECEE]">
                  {reports.trialBalance.length === 0 ? (
                    <tr><td colSpan={6} className="px-4 py-6 text-center text-[#556B82]">Belum ada jurnal posted pada periode ini. Gunakan tombol Sync Jurnal POS atau buat jurnal manual.</td></tr>
                  ) : reports.trialBalance.map((t: any) => (
                    <tr key={t.accountId}>
                      <td className="px-4 py-2 font-mono text-[11px]">{t.code}</td>
                      <td className="px-4 py-2 font-medium">{t.name}</td>
                      <td className="px-4 py-2 text-[#556B82]">{t.categoryCode}</td>
                      <td className="px-4 py-2 text-right tabular-nums">{formatIdr(t.debit)}</td>
                      <td className="px-4 py-2 text-right tabular-nums">{formatIdr(t.credit)}</td>
                      <td className="px-4 py-2 text-right tabular-nums font-semibold">{formatIdr(t.endingBalance)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {subTab === 'journals' && (
        <div className="space-y-6">
          {canManage && (
            <form onSubmit={(e) => void handleCreateJournal(e)} className="bg-white border border-[#D5DADD] rounded-lg p-5 space-y-3">
              <div className="flex items-center gap-2">
                <BookMarked className="w-4 h-4 text-[#0064D9]" />
                <h2 className="text-sm font-semibold">Buat Jurnal Manual (Double-Entry Seimbang)</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                <input type="date" value={jDate} onChange={(e) => setJDate(e.target.value)} className="px-2.5 py-1.5 text-xs border border-[#D5DADD] rounded-md" required />
                <select value={jDebitAcc} onChange={(e) => setJDebitAcc(e.target.value)} className="px-2.5 py-1.5 text-xs border border-[#D5DADD] rounded-md">
                  {coa.accounts.map((a) => <option key={a.id} value={a.id}>DR {a.code} · {a.name}</option>)}
                </select>
                <select value={jCreditAcc} onChange={(e) => setJCreditAcc(e.target.value)} className="px-2.5 py-1.5 text-xs border border-[#D5DADD] rounded-md">
                  {coa.accounts.map((a) => <option key={a.id} value={a.id}>CR {a.code} · {a.name}</option>)}
                </select>
                <input type="number" step="0.01" placeholder="Nominal (Rp)" value={jAmount} onChange={(e) => setJAmount(e.target.value)} className="px-2.5 py-1.5 text-xs border border-[#D5DADD] rounded-md" required />
                <input type="text" placeholder="Deskripsi jurnal" value={jDesc} onChange={(e) => setJDesc(e.target.value)} className="px-2.5 py-1.5 text-xs border border-[#D5DADD] rounded-md" required />
              </div>
              <button type="submit" className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0064D9] rounded-md cursor-pointer">
                <Plus className="w-3.5 h-3.5" /> Simpan Jurnal
              </button>
            </form>
          )}

          <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
            <div className="px-5 py-3 border-b border-[#D5DADD] font-semibold text-sm">Riwayat Jurnal Umum</div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-[#F5F6F7] text-[#556B82] border-b border-[#D5DADD]">
                  <tr>
                    <th className="text-left px-4 py-2.5">Nomor</th>
                    <th className="text-left px-4 py-2.5">Tanggal</th>
                    <th className="text-left px-4 py-2.5">Sumber</th>
                    <th className="text-left px-4 py-2.5">Deskripsi &amp; Baris</th>
                    <th className="text-right px-4 py-2.5">Total Debit/Kredit</th>
                    <th className="text-left px-4 py-2.5">Status</th>
                    <th className="text-right px-4 py-2.5">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAECEE]">
                  {journals.length === 0 ? (
                    <tr><td colSpan={7} className="px-4 py-6 text-center text-[#556B82]">Belum ada jurnal tercatat.</td></tr>
                  ) : journals.map((j) => (
                    <tr key={j.id} className="align-top">
                      <td className="px-4 py-2.5 font-mono text-[11px] font-medium">{j.journalNumber}</td>
                      <td className="px-4 py-2.5 whitespace-nowrap">{j.entryDate}</td>
                      <td className="px-4 py-2.5 uppercase text-[10px] text-[#556B82]">{j.sourceModule}</td>
                      <td className="px-4 py-2.5 space-y-1">
                        <p className="font-medium text-[#1D2D3E]">{j.description}</p>
                        <div className="text-[11px] text-[#556B82] space-y-0.5">
                          {j.lines.map((l: any) => (
                            <p key={l.id} className="tabular-nums">
                              {l.accountCode} {l.accountName}: {Number(l.debit) > 0 ? `DR ${formatIdr(Number(l.debit))}` : `CR ${formatIdr(Number(l.credit))}`}
                            </p>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums font-semibold">{formatIdr(Number(j.totalDebit))}</td>
                      <td className="px-4 py-2.5 font-medium uppercase text-[10px]">{j.status}</td>
                      <td className="px-4 py-2.5 text-right">
                        {canPost && j.status === 'posted' && (
                          <button
                            type="button"
                            onClick={() => void handleReverseJournal(j.id)}
                            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] border border-[#D5DADD] rounded hover:bg-[#FFF3F3] hover:text-[#AA0808] cursor-pointer"
                          >
                            <RotateCcw className="w-3 h-3" /> Reverse
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {subTab === 'treasury' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {treasury.bankAccounts.map((b: any) => (
              <div key={b.id} className="bg-white border border-[#D5DADD] rounded-lg p-4 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium text-[#556B82]">{b.code} · {b.type}</span>
                  <Landmark className="w-4 h-4 text-[#0064D9]" />
                </div>
                <p className="text-sm font-semibold text-[#1D2D3E]">{b.name}</p>
                <p className="text-lg font-bold tabular-nums text-[#1D2D3E]">{formatIdr(Number(b.currentBalance))}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
              <div className="px-4 py-3 border-b border-[#D5DADD] text-sm font-semibold">Hutang Usaha Supplier (AP)</div>
              <table className="w-full text-xs">
                <thead className="bg-[#F5F6F7] text-[#556B82] border-b border-[#D5DADD]">
                  <tr>
                    <th className="text-left px-3 py-2">Invoice</th>
                    <th className="text-right px-3 py-2">Sisa Hutang</th>
                    <th className="text-right px-3 py-2">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAECEE]">
                  {treasury.supplierInvoices.length === 0 ? (
                    <tr><td colSpan={3} className="px-3 py-5 text-center text-[#556B82]">Belum ada invoice supplier dari Procurement.</td></tr>
                  ) : treasury.supplierInvoices.map((inv: any) => (
                    <tr key={inv.id}>
                      <td className="px-3 py-2">
                        <p className="font-medium">{inv.invoiceNumber}</p>
                        <p className="text-[11px] text-[#556B82]">{inv.supplierName}</p>
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums font-semibold">{formatIdr(inv.outstandingAmount)}</td>
                      <td className="px-3 py-2 text-right">
                        {canPost && inv.outstandingAmount > 0 ? (
                          <button type="button" onClick={() => void handlePayAp(inv)} className="px-2.5 py-1 text-[11px] font-medium text-white bg-[#0064D9] rounded cursor-pointer">
                            Bayar Lunas
                          </button>
                        ) : <span className="text-[11px] text-[#256F3A]">Lunas</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
              <div className="px-4 py-3 border-b border-[#D5DADD] text-sm font-semibold">Piutang Usaha (AR)</div>
              {canManage && (
                <form onSubmit={(e) => void handleCreateAr(e)} className="p-3 bg-[#F5F6F7] border-b border-[#D5DADD] grid grid-cols-1 sm:grid-cols-4 gap-2">
                  <input placeholder="Pelanggan / B2B" value={arCust} onChange={(e) => setArCust(e.target.value)} className="px-2 py-1 text-xs border border-[#D5DADD] rounded bg-white" required />
                  <input placeholder="Keterangan" value={arDesc} onChange={(e) => setArDesc(e.target.value)} className="px-2 py-1 text-xs border border-[#D5DADD] rounded bg-white" required />
                  <input type="number" placeholder="Nominal" value={arAmount} onChange={(e) => setArAmount(e.target.value)} className="px-2 py-1 text-xs border border-[#D5DADD] rounded bg-white" required />
                  <button type="submit" className="px-2 py-1 text-xs font-semibold text-white bg-[#0064D9] rounded cursor-pointer">Buat AR</button>
                </form>
              )}
              <table className="w-full text-xs">
                <thead className="bg-[#F5F6F7] text-[#556B82] border-b border-[#D5DADD]">
                  <tr>
                    <th className="text-left px-3 py-2">Invoice</th>
                    <th className="text-right px-3 py-2">Sisa Tagihan</th>
                    <th className="text-right px-3 py-2">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAECEE]">
                  {treasury.arInvoices.length === 0 ? (
                    <tr><td colSpan={3} className="px-3 py-5 text-center text-[#556B82]">Belum ada invoice piutang AR.</td></tr>
                  ) : treasury.arInvoices.map((inv: any) => (
                    <tr key={inv.id}>
                      <td className="px-3 py-2">
                        <p className="font-medium">{inv.invoiceNumber} · {inv.customerName}</p>
                        <p className="text-[11px] text-[#556B82]">{inv.description}</p>
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums font-semibold">{formatIdr(inv.outstandingAmount)}</td>
                      <td className="px-3 py-2 text-right">
                        {canPost && inv.outstandingAmount > 0 ? (
                          <button type="button" onClick={() => void handleReceiveAr(inv)} className="px-2.5 py-1 text-[11px] font-medium text-white bg-[#256F3A] rounded cursor-pointer">
                            Terima Bayar
                          </button>
                        ) : <span className="text-[11px] text-[#256F3A]">Lunas</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
            <div className="px-4 py-3 border-b border-[#D5DADD] text-sm font-semibold">Mutasi &amp; Rekonsiliasi Kas/Bank</div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-[#F5F6F7] text-[#556B82] border-b border-[#D5DADD]">
                  <tr>
                    <th className="text-left px-4 py-2">Tanggal</th>
                    <th className="text-left px-4 py-2">Rekening</th>
                    <th className="text-left px-4 py-2">Keterangan</th>
                    <th className="text-right px-4 py-2">Nominal</th>
                    <th className="text-right px-4 py-2">Rekonsiliasi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAECEE]">
                  {treasury.bankTransactions.length === 0 ? (
                    <tr><td colSpan={5} className="px-4 py-5 text-center text-[#556B82]">Belum ada mutasi bank tercatat.</td></tr>
                  ) : treasury.bankTransactions.map((tx: any) => (
                    <tr key={tx.id}>
                      <td className="px-4 py-2 whitespace-nowrap">{tx.txDate}</td>
                      <td className="px-4 py-2">{tx.bankName}</td>
                      <td className="px-4 py-2">{tx.description}</td>
                      <td className={`px-4 py-2 text-right tabular-nums font-semibold ${tx.type === 'in' ? 'text-[#256F3A]' : 'text-[#AA0808]'}`}>
                        {tx.type === 'in' ? '+' : '-'}{formatIdr(Number(tx.amount))}
                      </td>
                      <td className="px-4 py-2 text-right">
                        {tx.isReconciled ? (
                          <span className="inline-flex items-center gap-1 text-[11px] text-[#256F3A]"><CheckCircle2 className="w-3.5 h-3.5" /> Cocok</span>
                        ) : canPost ? (
                          <button type="button" onClick={() => void handleReconcile(tx.id)} className="px-2 py-0.5 text-[11px] border border-[#D5DADD] rounded hover:bg-[#EAECEE] cursor-pointer">
                            Tandai Cocok
                          </button>
                        ) : <span className="text-[11px] text-[#556B82]">Belum</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {subTab === 'expenses' && (
        <div className="space-y-6">
          {canManage && (
            <form onSubmit={(e) => void handleCreateExpense(e)} className="bg-white border border-[#D5DADD] rounded-lg p-5 space-y-3">
              <h2 className="text-sm font-semibold">Ajukan Biaya Operasional (via Approval Center)</h2>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <select value={expCatId} onChange={(e) => setExpCatId(e.target.value)} className="px-2.5 py-1.5 text-xs border border-[#D5DADD] rounded-md">
                  {treasury.expenseCategories.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                <select value={expBankId} onChange={(e) => setExpBankId(e.target.value)} className="px-2.5 py-1.5 text-xs border border-[#D5DADD] rounded-md">
                  {treasury.bankAccounts.map((b: any) => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
                <input type="number" placeholder="Nominal (Rp)" value={expAmount} onChange={(e) => setExpAmount(e.target.value)} className="px-2.5 py-1.5 text-xs border border-[#D5DADD] rounded-md" required />
                <input type="text" placeholder="Keterangan biaya" value={expDesc} onChange={(e) => setExpDesc(e.target.value)} className="px-2.5 py-1.5 text-xs border border-[#D5DADD] rounded-md" required />
              </div>
              <button type="submit" className="px-3 py-1.5 text-xs font-semibold text-white bg-[#0064D9] rounded-md cursor-pointer">
                Ajukan Biaya
              </button>
            </form>
          )}

          <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
            <table className="w-full text-xs">
              <thead className="bg-[#F5F6F7] text-[#556B82] border-b border-[#D5DADD]">
                <tr>
                  <th className="text-left px-4 py-2.5">Nomor</th>
                  <th className="text-left px-4 py-2.5">Outlet &amp; Kategori</th>
                  <th className="text-left px-4 py-2.5">Deskripsi</th>
                  <th className="text-right px-4 py-2.5">Nominal</th>
                  <th className="text-left px-4 py-2.5">Status</th>
                  <th className="text-right px-4 py-2.5">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAECEE]">
                {treasury.expenses.length === 0 ? (
                  <tr><td colSpan={6} className="px-4 py-6 text-center text-[#556B82]">Belum ada pengajuan biaya.</td></tr>
                ) : treasury.expenses.map((e: any) => (
                  <tr key={e.id}>
                    <td className="px-4 py-2 font-mono text-[11px]">{e.expenseNumber}</td>
                    <td className="px-4 py-2">{e.outletName} · <span className="text-[#556B82]">{e.categoryName}</span></td>
                    <td className="px-4 py-2">{e.description}</td>
                    <td className="px-4 py-2 text-right tabular-nums font-semibold">{formatIdr(Number(e.amount))}</td>
                    <td className="px-4 py-2 uppercase text-[10px] font-medium">{e.status}</td>
                    <td className="px-4 py-2 text-right">
                      {canPost && e.status === 'approved' && (
                        <button type="button" onClick={() => void handlePayExpense(e.id)} className="px-2.5 py-1 text-[11px] font-medium text-white bg-[#256F3A] rounded cursor-pointer">
                          Bayar &amp; Posting GL
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'coa' && (
        <div className="space-y-6">
          {canManage && (
            <form onSubmit={(e) => void handleAddAccount(e)} className="bg-white border border-[#D5DADD] rounded-lg p-5 grid grid-cols-1 md:grid-cols-5 gap-3 items-end">
              <div>
                <label className="block text-[11px] text-[#556B82] mb-1">Kode Akun</label>
                <input value={newAccCode} onChange={(e) => setNewAccCode(e.target.value)} placeholder="6209" className="w-full px-2.5 py-1.5 text-xs border border-[#D5DADD] rounded-md" required />
              </div>
              <div>
                <label className="block text-[11px] text-[#556B82] mb-1">Nama Akun</label>
                <input value={newAccName} onChange={(e) => setNewAccName(e.target.value)} placeholder="Beban Software & IT" className="w-full px-2.5 py-1.5 text-xs border border-[#D5DADD] rounded-md" required />
              </div>
              <div>
                <label className="block text-[11px] text-[#556B82] mb-1">Kategori</label>
                <select value={newAccCat} onChange={(e) => setNewAccCat(e.target.value)} className="w-full px-2.5 py-1.5 text-xs border border-[#D5DADD] rounded-md">
                  {coa.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-[11px] text-[#556B82] mb-1">Saldo Normal</label>
                <select value={newAccNormal} onChange={(e) => setNewAccNormal(e.target.value as 'debit' | 'credit')} className="w-full px-2.5 py-1.5 text-xs border border-[#D5DADD] rounded-md">
                  <option value="debit">Debit</option>
                  <option value="credit">Kredit</option>
                </select>
              </div>
              <button type="submit" className="px-3 py-1.5 text-xs font-semibold text-white bg-[#0064D9] rounded-md cursor-pointer">
                Tambah Akun
              </button>
            </form>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
              <div className="px-4 py-3 border-b border-[#D5DADD] text-sm font-semibold">Chart of Accounts ({coa.accounts.length})</div>
              <table className="w-full text-xs">
                <thead className="bg-[#F5F6F7] text-[#556B82] border-b border-[#D5DADD]">
                  <tr>
                    <th className="text-left px-4 py-2">Kode</th>
                    <th className="text-left px-4 py-2">Nama Akun</th>
                    <th className="text-left px-4 py-2">Kategori</th>
                    <th className="text-left px-4 py-2">Mapping</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAECEE]">
                  {coa.accounts.map((a) => (
                    <tr key={a.id}>
                      <td className="px-4 py-2 font-mono text-[11px]">{a.code}</td>
                      <td className="px-4 py-2 font-medium">{a.name}</td>
                      <td className="px-4 py-2 text-[#556B82]">{a.categoryCode}</td>
                      <td className="px-4 py-2 font-mono text-[10px] text-[#0064D9]">{a.mappingKey || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
              <div className="px-4 py-3 border-b border-[#D5DADD] text-sm font-semibold">Cost Centers</div>
              <table className="w-full text-xs">
                <tbody className="divide-y divide-[#EAECEE]">
                  {coa.costCenters.map((cc) => (
                    <tr key={cc.id}>
                      <td className="px-4 py-2 font-mono text-[11px]">{cc.code}</td>
                      <td className="px-4 py-2 font-medium">{cc.name}</td>
                      <td className="px-4 py-2 text-[#556B82] text-[10px] uppercase">{cc.type}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {subTab === 'periods' && (
        <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-[#D5DADD] text-sm font-semibold">Periode Akuntansi (Tutup / Buka Buku)</div>
          <table className="w-full text-xs">
            <thead className="bg-[#F5F6F7] text-[#556B82] border-b border-[#D5DADD]">
              <tr>
                <th className="text-left px-4 py-2.5">Kode</th>
                <th className="text-left px-4 py-2.5">Rentang Tanggal</th>
                <th className="text-left px-4 py-2.5">Status</th>
                <th className="text-right px-4 py-2.5">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAECEE]">
              {periods.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-2.5 font-mono font-semibold">{p.code}</td>
                  <td className="px-4 py-2.5">{p.startDate} s/d {p.endDate}</td>
                  <td className="px-4 py-2.5 uppercase text-[10px] font-semibold">
                    {p.status === 'closed' ? <span className="text-[#AA0808]">Closed</span> : <span className="text-[#256F3A]">Open</span>}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    {canPost && (
                      p.status === 'open' ? (
                        <button type="button" onClick={() => void handlePeriodStatus(p.id, 'closed')} className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] border border-[#D5DADD] rounded hover:bg-[#FFF3F3] hover:text-[#AA0808] cursor-pointer">
                          <Lock className="w-3 h-3" /> Tutup Buku
                        </button>
                      ) : (
                        <button type="button" onClick={() => void handlePeriodStatus(p.id, 'open')} className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] border border-[#D5DADD] rounded hover:bg-[#EAECEE] cursor-pointer">
                          <Unlock className="w-3 h-3" /> Buka Kembali
                        </button>
                      )
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
