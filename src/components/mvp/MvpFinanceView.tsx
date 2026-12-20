import { useCallback, useEffect, useState } from 'react';
import { Download, RefreshCw } from 'lucide-react';
import { authFetch } from '../../lib/firebase';
import type {
  MvpCashMovement,
  MvpDailyClosing,
  MvpFinanceSummary,
  MvpOutlet,
  MvpUser,
} from '../../types/mvp';
import { downloadCsv, formatDateTime, formatIdr, todayWib } from '../../utils/mvpFormat';

interface Props {
  user: MvpUser;
  outlet: MvpOutlet;
}

export function MvpFinanceView({ user, outlet }: Props) {
  const [date, setDate] = useState(todayWib());
  const [summary, setSummary] = useState<MvpFinanceSummary | null>(null);
  const [movements, setMovements] = useState<MvpCashMovement[]>([]);
  const [closings, setClosings] = useState<MvpDailyClosing[]>([]);
  const [actualCash, setActualCash] = useState('');
  const [notes, setNotes] = useState('');
  const [expStart, setExpStart] = useState(todayWib());
  const [expEnd, setExpEnd] = useState(todayWib());
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const canClose = user.permissions.includes('finance.close');
  const canExport = user.permissions.includes('finance.export');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const resp = await authFetch(`/api/finance/summary?outletId=${outlet.id}&date=${encodeURIComponent(date)}`);
      if (resp.ok) {
        const j = await resp.json();
        setSummary(j.summary);
        setMovements(j.movements || []);
        setClosings(j.closings || []);
      }
    } finally {
      setLoading(false);
    }
  }, [outlet.id, date]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleDailyClose = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    try {
      const resp = await authFetch('/api/finance/daily-closings', {
        method: 'POST',
        body: JSON.stringify({
          outletId: outlet.id,
          businessDate: date,
          actualCash: Number(actualCash),
          notes: notes.trim() || undefined,
        }),
      });
      const j = await resp.json();
      if (!resp.ok) throw new Error(j.error || 'Gagal menyimpan daily closing.');
      setActualCash('');
      setNotes('');
      setNotice({ type: 'ok', text: `Daily closing ${date} berhasil difinalisasi.` });
      void load();
    } catch (err) {
      setNotice({ type: 'err', text: err instanceof Error ? err.message : 'Gagal.' });
    }
  };

  const handleExportJournal = async () => {
    setNotice(null);
    try {
      const resp = await authFetch(
        `/api/finance/journal-export?outletId=${outlet.id}&startDate=${encodeURIComponent(expStart)}&endDate=${encodeURIComponent(expEnd)}`
      );
      const j = await resp.json();
      if (!resp.ok) throw new Error(j.error || 'Gagal mengekspor jurnal.');
      const entries = (j.entries || []) as { date: string; account: string; description: string; debit: number; credit: number }[];
      downloadCsv(
        `jurnal-${outlet.code}-${expStart}-${expEnd}.csv`,
        ['Tanggal', 'Akun', 'Keterangan', 'Debit (IDR)', 'Kredit (IDR)'],
        entries.map((e) => [e.date, e.account, e.description, e.debit, e.credit])
      );
      setNotice({
        type: 'ok',
        text: `Berhasil mengunduh ${entries.length} baris jurnal (Total Debit ${formatIdr(j.totalDebit)} / Kredit ${formatIdr(j.totalCredit)}).`,
      });
    } catch (err) {
      setNotice({ type: 'err', text: err instanceof Error ? err.message : 'Gagal.' });
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#17191C]">
            Keuangan & Tutup Buku Harian · {outlet.name}
          </h1>
          <p className="text-xs text-[#6E7687] mt-1">
            Ringkasan kas masuk/keluar, daily closing, dan ekspor jurnal CSV siap akuntansi.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="px-2.5 py-1.5 text-xs bg-white border border-[#E4E7EC] rounded-md" />
          <button type="button" onClick={() => void load()} className="p-1.5 bg-white border border-[#E4E7EC] rounded-md cursor-pointer hover:bg-[#F2F4F7]">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {notice && (
        <div
          className={`p-3 text-xs rounded-md border ${
            notice.type === 'ok'
              ? 'bg-[#F0FDFA] border-[#99F6E4] text-[#0F766E]'
              : 'bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]'
          }`}
        >
          {notice.text}
        </div>
      )}

      {summary && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-[#E4E7EC] rounded-lg p-4">
            <p className="text-[11px] text-[#6E7687]">Penjualan Bersih</p>
            <p className="text-lg font-bold tabular-nums mt-1">{formatIdr(summary.netSales)}</p>
            <p className="text-[11px] text-[#6E7687]">{summary.orderCount} order lunas</p>
          </div>
          <div className="bg-white border border-[#E4E7EC] rounded-lg p-4">
            <p className="text-[11px] text-[#6E7687]">Tunai / Non-Tunai</p>
            <p className="text-sm font-bold tabular-nums mt-1">{formatIdr(summary.cashSales)}</p>
            <p className="text-[11px] text-[#6E7687]">Non-Tunai: {formatIdr(summary.nonCashSales)}</p>
          </div>
          <div className="bg-white border border-[#E4E7EC] rounded-lg p-4">
            <p className="text-[11px] text-[#6E7687]">Kas Masuk / Keluar</p>
            <p className="text-sm font-bold tabular-nums mt-1 text-[#0F766E]">+{formatIdr(summary.cashIn)}</p>
            <p className="text-[11px] text-[#B91C1C]">Keluar: -{formatIdr(summary.cashOut)}</p>
          </div>
          <div className="bg-white border border-[#E4E7EC] rounded-lg p-4">
            <p className="text-[11px] text-[#6E7687]">Estimasi Kas Akhir</p>
            <p className="text-lg font-bold tabular-nums mt-1 text-[#6F3E1D]">{formatIdr(summary.expectedCash)}</p>
            <p className="text-[11px] text-[#6E7687]">Pajak: {formatIdr(summary.taxTotal)} · Waste: {formatIdr(summary.wasteValue)}</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {canClose && (
          <form onSubmit={handleDailyClose} className="bg-white border border-[#E4E7EC] rounded-lg p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#17191C]">Finalisasi Daily Closing ({date})</h2>
            <p className="text-xs text-[#6E7687]">
              Masukkan nominal kas fisik aktual setelah penghitungan akhir hari untuk mengunci ringkasan harian.
            </p>
            <input required type="number" min="0" placeholder="Kas fisik aktual (IDR)" value={actualCash} onChange={(e) => setActualCash(e.target.value)} className="w-full px-3 py-2 text-xs border border-[#E4E7EC] rounded-md tabular-nums" />
            <input placeholder="Catatan closing / penjelasan selisih" value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full px-3 py-2 text-xs border border-[#E4E7EC] rounded-md" />
            <button type="submit" className="px-4 py-2 text-xs font-semibold text-white bg-[#6F3E1D] rounded-md cursor-pointer">
              Kunci Daily Closing
            </button>
          </form>
        )}

        {canExport && (
          <div className="bg-white border border-[#E4E7EC] rounded-lg p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#17191C]">Ekspor Jurnal CSV</h2>
            <p className="text-xs text-[#6E7687]">
              Menghasilkan jurnal penjualan seimbang (debit kas/settlement, kredit penjualan kotor, diskon, pajak) untuk periode pilihan.
            </p>
            <div className="flex items-center gap-2">
              <input type="date" value={expStart} onChange={(e) => setExpStart(e.target.value)} className="flex-1 px-2.5 py-2 text-xs border border-[#E4E7EC] rounded-md" />
              <span className="text-xs text-[#6E7687]">s/d</span>
              <input type="date" value={expEnd} onChange={(e) => setExpEnd(e.target.value)} className="flex-1 px-2.5 py-2 text-xs border border-[#E4E7EC] rounded-md" />
            </div>
            <button type="button" onClick={() => void handleExportJournal()} className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#17191C] rounded-md cursor-pointer hover:bg-[#343841]">
              <Download className="w-3.5 h-3.5" />
              Unduh CSV Jurnal
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-[#E4E7EC] text-sm font-semibold">Riwayat Daily Closing</div>
          <table className="w-full text-xs">
            <thead className="bg-[#F7F8FA] text-[#6E7687] text-left">
              <tr>
                <th className="px-4 py-2 font-medium">Tanggal</th>
                <th className="px-4 py-2 font-medium text-right">Penjualan Bersih</th>
                <th className="px-4 py-2 font-medium text-right">Selisih Kas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2F4F7]">
              {closings.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-2 font-mono">{c.businessDate}</td>
                  <td className="px-4 py-2 text-right tabular-nums">{formatIdr(c.netSales)}</td>
                  <td className={`px-4 py-2 text-right tabular-nums font-semibold ${Number(c.cashVariance) !== 0 ? 'text-[#B91C1C]' : 'text-[#0F766E]'}`}>
                    {formatIdr(c.cashVariance)}
                  </td>
                </tr>
              ))}
              {closings.length === 0 && (
                <tr><td colSpan={3} className="px-4 py-6 text-center text-[#6E7687]">Belum ada daily closing.</td></tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-[#E4E7EC] text-sm font-semibold">Mutasi Kas Terbaru</div>
          <table className="w-full text-xs">
            <thead className="bg-[#F7F8FA] text-[#6E7687] text-left">
              <tr>
                <th className="px-4 py-2 font-medium">Waktu</th>
                <th className="px-4 py-2 font-medium">Keterangan</th>
                <th className="px-4 py-2 font-medium text-right">Nominal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2F4F7]">
              {movements.map((m) => (
                <tr key={m.id}>
                  <td className="px-4 py-2 text-[#525866] whitespace-nowrap">{formatDateTime(m.createdAt)}</td>
                  <td className="px-4 py-2">{m.category} · {m.reason}</td>
                  <td className={`px-4 py-2 text-right tabular-nums font-semibold ${m.type === 'cash_in' ? 'text-[#0F766E]' : 'text-[#B91C1C]'}`}>
                    {m.type === 'cash_in' ? '+' : '-'}{formatIdr(m.amount)}
                  </td>
                </tr>
              ))}
              {movements.length === 0 && (
                <tr><td colSpan={3} className="px-4 py-6 text-center text-[#6E7687]">Belum ada mutasi kas.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
