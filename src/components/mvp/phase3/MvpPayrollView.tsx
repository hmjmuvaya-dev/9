import { useCallback, useEffect, useState } from 'react';
import { Banknote, FileSpreadsheet, RefreshCw } from 'lucide-react';
import { authFetch } from '../../../lib/firebase';
import type { MvpUser } from '../../../types/mvp';
import { formatIdr, todayWib } from '../../../utils/mvpFormat';

interface Props {
  user: MvpUser;
}

export function MvpPayrollView({ user }: Props) {
  const [data, setData] = useState<{ components: any[]; employees: any[]; runs: any[] }>({
    components: [],
    employees: [],
    runs: [],
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [periodCode, setPeriodCode] = useState(todayWib().slice(0, 7));
  const [selectedRun, setSelectedRun] = useState<any>(null);
  const [editingEmp, setEditingEmp] = useState<any>(null);
  const [basicSalary, setBasicSalary] = useState('');
  const [fixedAllowance, setFixedAllowance] = useState('');
  const [mealPerDay, setMealPerDay] = useState('');
  const [bpjsPct, setBpjsPct] = useState('');
  const [taxPct, setTaxPct] = useState('');

  const canManage = user.permissions.includes('payroll.manage');
  const canApprove = user.permissions.includes('payroll.approve');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await authFetch('/api/payroll/overview');
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Gagal memuat data payroll.');
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat payroll.');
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

  const openEditComp = (emp: any) => {
    setEditingEmp(emp);
    setBasicSalary(String(emp.compensation?.basicSalary ?? '0'));
    setFixedAllowance(String(emp.compensation?.fixedAllowance ?? '0'));
    setMealPerDay(String(emp.compensation?.mealAllowancePerDay ?? '0'));
    setBpjsPct(String(emp.compensation?.bpjsDeductionPct ?? '0'));
    setTaxPct(String(emp.compensation?.taxDeductionPct ?? '0'));
  };

  const handleSaveComp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEmp) return;
    setError(null);
    const res = await authFetch(`/api/payroll/compensations/${editingEmp.id}`, {
      method: 'PUT',
      body: JSON.stringify({
        basicSalary: Number(basicSalary),
        fixedAllowance: Number(fixedAllowance),
        mealAllowancePerDay: Number(mealPerDay),
        bpjsDeductionPct: Number(bpjsPct),
        taxDeductionPct: Number(taxPct),
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || 'Gagal menyimpan kompensasi.');
      return;
    }
    setEditingEmp(null);
    flash(`Kompensasi ${editingEmp.fullName} diperbarui.`);
    void load();
  };

  const handleRunPayroll = async () => {
    setError(null);
    const res = await authFetch('/api/payroll/runs', {
      method: 'POST',
      body: JSON.stringify({ periodCode }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || 'Gagal menghitung payroll.');
      return;
    }
    flash(`Payroll ${json.run.runNumber} berhasil dihitung dan diajukan ke Approval Center.`);
    void load();
  };

  const handleViewRun = async (id: number) => {
    const res = await authFetch(`/api/payroll/runs/${id}`);
    if (res.ok) setSelectedRun(await res.json());
  };

  const handlePostGl = async (id: number) => {
    setError(null);
    const res = await authFetch(`/api/payroll/runs/${id}/post-journal`, { method: 'POST' });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || 'Gagal memposting jurnal payroll.');
      return;
    }
    flash(`Payroll diposting ke GL (${json.journal.journalNumber}).`);
    void load();
    void handleViewRun(id);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#17191C]">Payroll &amp; Kompensasi (M16)</h1>
          <p className="text-xs text-[#6E7687] mt-1">
            Terintegrasi langsung dengan data karyawan &amp; absensi Phase 2 serta posting otomatis ke Jurnal GL.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="month"
            value={periodCode}
            onChange={(e) => setPeriodCode(e.target.value)}
            className="px-2.5 py-1.5 text-xs bg-white border border-[#E4E7EC] rounded-md"
          />
          {canManage && (
            <button
              type="button"
              onClick={() => void handleRunPayroll()}
              className="px-3 py-1.5 text-xs font-semibold text-white bg-[#6F3E1D] hover:bg-[#583015] rounded-md cursor-pointer"
            >
              Hitung Payroll
            </button>
          )}
          <button
            type="button"
            onClick={() => void load()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-[#E4E7EC] rounded-md cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Muat Ulang
          </button>
        </div>
      </div>

      <div className="p-3 bg-[#FFFBEB] border border-[#FCD34D] rounded-md text-[11px] text-[#92400E]">
        <strong>[VALIDASI]</strong> Tarif PPh 21 (TER/PTKP), BPJS Ketenagakerjaan/Kesehatan, lembur, dan kepatuhan UMR bersifat configurable per karyawan dan wajib divalidasi dengan kebijakan pajak/HR perusahaan Anda sebelum pembayaran aktual.
      </div>

      {error && <div className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-md text-xs text-[#B91C1C]">{error}</div>}
      {notice && <div className="p-3 bg-[#F0FDFA] border border-[#99F6E4] rounded-md text-xs text-[#0F766E]">{notice}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-[#E4E7EC] flex items-center gap-2 text-sm font-semibold">
            <Banknote className="w-4 h-4 text-[#6F3E1D]" /> Kompensasi Karyawan ({data.employees.length})
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-[#F7F8FA] text-[#6E7687] border-b border-[#E4E7EC]">
                <tr>
                  <th className="text-left px-3 py-2">Karyawan</th>
                  <th className="text-right px-3 py-2">Gaji Pokok</th>
                  <th className="text-right px-3 py-2">BPJS/PPh %</th>
                  <th className="text-right px-3 py-2">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2F4F7]">
                {data.employees.length === 0 ? (
                  <tr><td colSpan={4} className="px-3 py-6 text-center text-[#6E7687]">Tambahkan karyawan terlebih dahulu di menu HRIS &amp; Shift.</td></tr>
                ) : data.employees.map((emp) => (
                  <tr key={emp.id}>
                    <td className="px-3 py-2">
                      <p className="font-medium">{emp.fullName}</p>
                      <p className="text-[11px] text-[#6E7687]">{emp.employeeCode} · {emp.outletName}</p>
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums font-semibold">
                      {formatIdr(Number(emp.compensation?.basicSalary ?? 0))}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums text-[#6E7687]">
                      {Number(emp.compensation?.bpjsDeductionPct ?? 0)}% / {Number(emp.compensation?.taxDeductionPct ?? 0)}%
                    </td>
                    <td className="px-3 py-2 text-right">
                      {canManage && (
                        <button type="button" onClick={() => openEditComp(emp)} className="px-2 py-1 text-[11px] border border-[#E4E7EC] rounded hover:bg-[#F2F4F7] cursor-pointer">
                          Atur
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-[#E4E7EC] flex items-center gap-2 text-sm font-semibold">
            <FileSpreadsheet className="w-4 h-4 text-[#6F3E1D]" /> Riwayat Payroll Runs
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-[#F7F8FA] text-[#6E7687] border-b border-[#E4E7EC]">
                <tr>
                  <th className="text-left px-3 py-2">Nomor / Periode</th>
                  <th className="text-right px-3 py-2">Net Payroll</th>
                  <th className="text-left px-3 py-2">Status</th>
                  <th className="text-right px-3 py-2">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2F4F7]">
                {data.runs.length === 0 ? (
                  <tr><td colSpan={4} className="px-3 py-6 text-center text-[#6E7687]">Belum ada payroll run.</td></tr>
                ) : data.runs.map((r) => (
                  <tr key={r.id}>
                    <td className="px-3 py-2">
                      <p className="font-mono text-[11px] font-medium">{r.runNumber}</p>
                      <p className="text-[11px] text-[#6E7687]">{r.periodCode} · {r.employeeCount} orang</p>
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums font-semibold">{formatIdr(Number(r.totalNet))}</td>
                    <td className="px-3 py-2 uppercase text-[10px] font-medium">{r.status}</td>
                    <td className="px-3 py-2 text-right space-x-1">
                      <button type="button" onClick={() => void handleViewRun(r.id)} className="px-2 py-1 text-[11px] border border-[#E4E7EC] rounded cursor-pointer">
                        Slip
                      </button>
                      {canApprove && r.status === 'approved' && (
                        <button type="button" onClick={() => void handlePostGl(r.id)} className="px-2 py-1 text-[11px] font-medium text-white bg-[#0F766E] rounded cursor-pointer">
                          Post GL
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

      {editingEmp && (
        <form onSubmit={(e) => void handleSaveComp(e)} className="bg-white border border-[#6F3E1D]/40 rounded-lg p-5 space-y-3">
          <div className="flex justify-between items-center">
            <h2 className="text-sm font-semibold">Atur Kompensasi — {editingEmp.fullName}</h2>
            <button type="button" onClick={() => setEditingEmp(null)} className="text-xs text-[#6E7687] cursor-pointer">Batal</button>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            <div><label className="block text-[11px] text-[#6E7687] mb-1">Gaji Pokok</label><input type="number" value={basicSalary} onChange={(e) => setBasicSalary(e.target.value)} className="w-full px-2.5 py-1.5 text-xs border border-[#E4E7EC] rounded-md" required /></div>
            <div><label className="block text-[11px] text-[#6E7687] mb-1">Tunjangan Tetap</label><input type="number" value={fixedAllowance} onChange={(e) => setFixedAllowance(e.target.value)} className="w-full px-2.5 py-1.5 text-xs border border-[#E4E7EC] rounded-md" /></div>
            <div><label className="block text-[11px] text-[#6E7687] mb-1">Uang Makan / Hari</label><input type="number" value={mealPerDay} onChange={(e) => setMealPerDay(e.target.value)} className="w-full px-2.5 py-1.5 text-xs border border-[#E4E7EC] rounded-md" /></div>
            <div><label className="block text-[11px] text-[#6E7687] mb-1">BPJS % [VALIDASI]</label><input type="number" step="0.1" value={bpjsPct} onChange={(e) => setBpjsPct(e.target.value)} className="w-full px-2.5 py-1.5 text-xs border border-[#E4E7EC] rounded-md" /></div>
            <div><label className="block text-[11px] text-[#6E7687] mb-1">PPh 21 % [VALIDASI]</label><input type="number" step="0.1" value={taxPct} onChange={(e) => setTaxPct(e.target.value)} className="w-full px-2.5 py-1.5 text-xs border border-[#E4E7EC] rounded-md" /></div>
          </div>
          <button type="submit" className="px-3 py-1.5 text-xs font-semibold text-white bg-[#6F3E1D] rounded-md cursor-pointer">
            Simpan Kompensasi
          </button>
        </form>
      )}

      {selectedRun && (
        <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-[#E4E7EC] flex justify-between items-center">
            <span className="text-sm font-semibold">Slip Gaji Digital — {selectedRun.run.runNumber} ({selectedRun.run.periodCode})</span>
            <button type="button" onClick={() => setSelectedRun(null)} className="text-xs text-[#6E7687] cursor-pointer">Tutup</button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-[#F7F8FA] text-[#6E7687] border-b border-[#E4E7EC]">
                <tr>
                  <th className="text-left px-4 py-2">Karyawan</th>
                  <th className="text-right px-4 py-2">Hadir</th>
                  <th className="text-right px-4 py-2">Gross Pay</th>
                  <th className="text-right px-4 py-2">Potongan</th>
                  <th className="text-right px-4 py-2">Take Home Pay</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2F4F7]">
                {selectedRun.lines.map((l: any) => (
                  <tr key={l.id}>
                    <td className="px-4 py-2">
                      <p className="font-medium">{l.employeeName}</p>
                      <p className="text-[11px] text-[#6E7687]">{l.outletName}</p>
                    </td>
                    <td className="px-4 py-2 text-right tabular-nums">{l.daysPresent} hr</td>
                    <td className="px-4 py-2 text-right tabular-nums">{formatIdr(Number(l.grossPay))}</td>
                    <td className="px-4 py-2 text-right tabular-nums text-[#B91C1C]">({formatIdr(Number(l.totalDeduction))})</td>
                    <td className="px-4 py-2 text-right tabular-nums font-bold text-[#0F766E]">{formatIdr(Number(l.netPay))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
        <div className="px-4 py-3 border-b border-[#E4E7EC] text-sm font-semibold">Komponen Gaji Standar</div>
        <table className="w-full text-xs">
          <thead className="bg-[#F7F8FA] text-[#6E7687] border-b border-[#E4E7EC]">
            <tr>
              <th className="text-left px-4 py-2">Kode</th>
              <th className="text-left px-4 py-2">Komponen</th>
              <th className="text-left px-4 py-2">Tipe</th>
              <th className="text-left px-4 py-2">Catatan Regulasi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F2F4F7]">
            {data.components.map((c) => (
              <tr key={c.id}>
                <td className="px-4 py-2 font-mono text-[11px]">{c.code}</td>
                <td className="px-4 py-2 font-medium">{c.name}</td>
                <td className="px-4 py-2 uppercase text-[10px]">{c.componentType}</td>
                <td className="px-4 py-2 text-[#6E7687]">{c.validationNote || '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
