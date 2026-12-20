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
          <h1 className="text-xl font-bold tracking-tight text-[#1D2D3E]">
            Keuangan & Tutup Buku Harian · {outlet.name}
          </h1>
          <p className="text-xs text-[#556B82] mt-1">
            Ringkasan kas masuk/keluar, daily closing, dan ekspor jurnal CSV siap akuntansi.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="px-2.5 py-1.5 text-xs bg-white border border-[#D5DADD] rounded-md" />
          <button type="button" onClick={() => void load()} className="p-1.5 bg-white border border-[#D5DADD] rounded-md cursor-pointer hover:bg-[#EAECEE]">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {notice && (
        <div
          className={`p-3 text-xs rounded-md border ${
            notice.type === 'ok'
              ? 'bg-[#F5FAF5] border-[#C2DEC8] text-[#256F3A]'
              : 'bg-[#FFF3F3] border-[#F5C2C2] text-[#AA0808]'
          }`}
        >
          {notice.text}
        </div>
      )}

      {summary && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-[#D5DADD] rounded-lg p-4">
            <p className="text-[11px] text-[#556B82]">Penjualan Bersih</p>
            <p className="text-lg font-bold tabular-nums mt-1">{formatIdr(summary.netSales)}</p>
            <p className="text-[11px] text-[#556B82]">{summary.orderCount} order lunas</p>
          </div>
          <div className="bg-white border border-[#D5DADD] rounded-lg p-4">
            <p className="text-[11px] text-[#556B82]">Tunai / Non-Tunai</p>
            <p className="text-sm font-bold tabular-nums mt-1">{formatIdr(summary.cashSales)}</p>
            <p className="text-[11px] text-[#556B82]">Non-Tunai: {formatIdr(summary.nonCashSales)}</p>
          </div>
          <div className="bg-white border border-[#D5DADD] rounded-lg p-4">
            <p className="text-[11px] text-[#556B82]">Kas Masuk / Keluar</p>
            <p className="text-sm font-bold tabular-nums mt-1 text-[#256F3A]">+{formatIdr(summary.cashIn)}</p>
            <p className="text-[11px] text-[#AA0808]">Keluar: -{formatIdr(summary.cashOut)}</p>
          </div>
          <div className="bg-white border border-[#D5DADD] rounded-lg p-4">
            <p className="text-[11px] text-[#556B82]">Estimasi Kas Akhir</p>
            <p className="text-lg font-bold tabular-nums mt-1 text-[#0064D9]">{formatIdr(summary.expectedCash)}</p>
            <p className="text-[11px] text-[#556B82]">Pajak: {formatIdr(summary.taxTotal)} · Waste: {formatIdr(summary.wasteValue)}</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {canClose && (
          <form onSubmit={handleDailyClose} className="bg-white border border-[#D5DADD] rounded-lg p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#1D2D3E]">Finalisasi Daily Closing ({date})</h2>
            <p className="text-xs text-[#556B82]">
              Masukkan nominal kas fisik aktual setelah penghitungan akhir hari untuk mengunci ringkasan harian.
            </p>
            <input required type="number" min="0" placeholder="Kas fisik aktual (IDR)" value={actualCash} onChange={(e) => setActualCash(e.target.value)} className="w-full px-3 py-2 text-xs border border-[#D5DADD] rounded-md tabular-nums" />
            <input placeholder="Catatan closing / penjelasan selisih" value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full px-3 py-2 text-xs border border-[#D5DADD] rounded-md" />
            <button type="submit" className="px-4 py-2 text-xs font-semibold text-white bg-[#0064D9] rounded-md cursor-pointer">
              Kunci Daily Closing
            </button>
          </form>
        )}

        {canExport && (
          <div className="bg-white border border-[#D5DADD] rounded-lg p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#1D2D3E]">Ekspor Jurnal CSV</h2>
            <p className="text-xs text-[#556B82]">
              Menghasilkan jurnal penjualan seimbang (debit kas/settlement, kredit penjualan kotor, diskon, pajak) untuk periode pilihan.
            </p>
            <div className="flex items-center gap-2">
              <input type="date" value={expStart} onChange={(e) => setExpStart(e.target.value)} className="flex-1 px-2.5 py-2 text-xs border border-[#D5DADD] rounded-md" />
              <span className="text-xs text-[#556B82]">s/d</span>
              <input type="date" value={expEnd} onChange={(e) => setExpEnd(e.target.value)} className="flex-1 px-2.5 py-2 text-xs border border-[#D5DADD] rounded-md" />
            </div>
            <button type="button" onClick={() => void handleExportJournal()} className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1D2D3E] rounded-md cursor-pointer hover:bg-[#343841]">
              <Download className="w-3.5 h-3.5" />
              Unduh CSV Jurnal
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-[#D5DADD] text-sm font-semibold">Riwayat Daily Closing</div>
          <table className="w-full text-xs">
            <thead className="bg-[#F5F6F7] text-[#556B82] text-left">
              <tr>
                <th className="px-4 py-2 font-medium">Tanggal</th>
                <th className="px-4 py-2 font-medium text-right">Penjualan Bersih</th>
                <th className="px-4 py-2 font-medium text-right">Selisih Kas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAECEE]">
              {closings.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-2 font-mono">{c.businessDate}</td>
                  <td className="px-4 py-2 text-right tabular-nums">{formatIdr(c.netSales)}</td>
                  <td className={`px-4 py-2 text-right tabular-nums font-semibold ${Number(c.cashVariance) !== 0 ? 'text-[#AA0808]' : 'text-[#256F3A]'}`}>
                    {formatIdr(c.cashVariance)}
                  </td>
                </tr>
              ))}
              {closings.length === 0 && (
                <tr><td colSpan={3} className="px-4 py-6 text-center text-[#556B82]">Belum ada daily closing.</td></tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="bg-white border border-[#D5DADD] rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-[#D5DADD] text-sm font-semibold">Mutasi Kas Terbaru</div>
          <table className="w-full text-xs">
            <thead className="bg-[#F5F6F7] text-[#556B82] text-left">
              <tr>
                <th className="px-4 py-2 font-medium">Waktu</th>
                <th className="px-4 py-2 font-medium">Keterangan</th>
                <th className="px-4 py-2 font-medium text-right">Nominal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAECEE]">
              {movements.map((m) => (
                <tr key={m.id}>
                  <td className="px-4 py-2 text-[#475E75] whitespace-nowrap">{formatDateTime(m.createdAt)}</td>
                  <td className="px-4 py-2">{m.category} · {m.reason}</td>
                  <td className={`px-4 py-2 text-right tabular-nums font-semibold ${m.type === 'cash_in' ? 'text-[#256F3A]' : 'text-[#AA0808]'}`}>
                    {m.type === 'cash_in' ? '+' : '-'}{formatIdr(m.amount)}
                  </td>
                </tr>
              ))}
              {movements.length === 0 && (
                <tr><td colSpan={3} className="px-4 py-6 text-center text-[#556B82]">Belum ada mutasi kas.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
