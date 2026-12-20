import { useCallback, useEffect, useState } from 'react';
import { CalendarDays, Clock, RefreshCw, UserCheck, Users } from 'lucide-react';
import { authFetch } from '../../../lib/firebase';
import type { MvpOutlet, MvpUser } from '../../../types/mvp';
import { formatDateTime, todayWib } from '../../../utils/mvpFormat';

interface Props {
  user: MvpUser;
  outlet: MvpOutlet;
}

type SubTab = 'employees' | 'shifts' | 'attendance' | 'leaves';

interface EmpRow {
  id: number;
  employeeCode: string;
  fullName: string;
  phone: string | null;
  departmentName: string;
  positionName: string;
  outletName: string;
  joinDate: string;
  contractEndDate: string | null;
  status: string;
  contractExpiringSoon: boolean;
}

interface DeptOption { id: number; name: string }
interface PosOption { id: number; name: string }
interface ShiftTpl { id: number; name: string; startTime: string; endTime: string }

interface EmpShiftRow {
  id: number;
  employeeName: string;
  shiftName: string;
  startTime: string;
  endTime: string;
  shiftDate: string;
  status: string;
}

interface AttRow {
  id: number;
  employeeName: string;
  attendanceDate: string;
  clockInAt: string | null;
  clockOutAt: string | null;
  workMinutes: number;
  lateMinutes: number;
  status: string;
}

interface LeaveRow {
  id: number;
  employeeName: string;
  leaveType: string;
  startDate: string;
  endDate: string;
  daysCount: number;
  reason: string;
  status: string;
}

export function MvpHrWorkforceView({ user, outlet }: Props) {
  const [subTab, setSubTab] = useState<SubTab>('employees');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [employees, setEmployees] = useState<EmpRow[]>([]);
  const [departments, setDepartments] = useState<DeptOption[]>([]);
  const [positions, setPositions] = useState<PosOption[]>([]);
  const [templates, setTemplates] = useState<ShiftTpl[]>([]);
  const [shifts, setShifts] = useState<EmpShiftRow[]>([]);
  const [attendance, setAttendance] = useState<AttRow[]>([]);
  const [leaves, setLeaves] = useState<LeaveRow[]>([]);

  // Employee form
  const [empName, setEmpName] = useState('');
  const [empPhone, setEmpPhone] = useState('');
  const [empDept, setEmpDept] = useState('');
  const [empPos, setEmpPos] = useState('');
  const [empJoin, setEmpJoin] = useState(todayWib());
  const [empContractEnd, setEmpContractEnd] = useState('');

  // Shift form
  const [shEmpId, setShEmpId] = useState('');
  const [shTplId, setShTplId] = useState('');
  const [shDate, setShDate] = useState(todayWib());

  // Attendance form
  const [attEmpId, setAttEmpId] = useState('');

  // Leave form
  const [lvEmpId, setLvEmpId] = useState('');
  const [lvType, setLvType] = useState('annual');
  const [lvStart, setLvStart] = useState(todayWib());
  const [lvEnd, setLvEnd] = useState(todayWib());
  const [lvReason, setLvReason] = useState('');

  const canHrManage = user.permissions.includes('hr.manage');
  const canWfManage = user.permissions.includes('workforce.manage');
  const canWfApprove = user.permissions.includes('workforce.approve');

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [mRes, eRes, sRes, aRes, lRes] = await Promise.all([
        authFetch('/api/hr/meta'),
        authFetch('/api/employees'),
        authFetch('/api/workforce/shifts'),
        authFetch('/api/workforce/attendance'),
        authFetch('/api/workforce/leaves'),
      ]);
      const [mJson, eJson, sJson, aJson, lJson] = await Promise.all([
        mRes.json(), eRes.json(), sRes.json(), aRes.json(), lRes.json(),
      ]);
      if (mRes.ok) {
        setDepartments(mJson.departments || []);
        setPositions(mJson.positions || []);
        const tpls = (mJson.shiftTemplates || []) as ShiftTpl[];
        setTemplates(tpls);
        if (!shTplId && tpls[0]) setShTplId(String(tpls[0].id));
      }
      if (eRes.ok) {
        const list = (eJson.employees || []) as EmpRow[];
        setEmployees(list);
        if (!shEmpId && list[0]) {
          setShEmpId(String(list[0].id));
          setAttEmpId(String(list[0].id));
          setLvEmpId(String(list[0].id));
        }
      }
      if (sRes.ok) setShifts(sJson.shifts || []);
      if (aRes.ok) setAttendance(aJson.records || []);
      if (lRes.ok) setLeaves(lJson.leaves || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data HR & shift.');
    } finally {
      setLoading(false);
    }
  }, [shEmpId, shTplId]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const createEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    const resp = await authFetch('/api/employees', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: empName,
        phone: empPhone,
        outletId: outlet.id,
        departmentId: empDept ? Number(empDept) : null,
        positionId: empPos ? Number(empPos) : null,
        joinDate: empJoin,
        contractEndDate: empContractEnd || null,
      }),
    });
    const json = await resp.json();
    if (!resp.ok) { setError(json.error); return; }
    setEmpName(''); setEmpPhone(''); setEmpContractEnd('');
    setNotice(`Karyawan ${json.employee.fullName} ditambahkan.`);
    await loadAll();
  };

  const assignShift = async (e: React.FormEvent) => {
    e.preventDefault();
    const resp = await authFetch('/api/workforce/shifts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        outletId: outlet.id,
        employeeId: Number(shEmpId),
        shiftTemplateId: Number(shTplId),
        shiftDate: shDate,
      }),
    });
    const json = await resp.json();
    if (!resp.ok) { setError(json.error); return; }
    setNotice('Jadwal shift berhasil disimpan.');
    await loadAll();
  };

  const clock = async (action: 'clock_in' | 'clock_out') => {
    setError(null); setNotice(null);
    const resp = await authFetch('/api/workforce/attendance/clock', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ employeeId: Number(attEmpId), action }),
    });
    const json = await resp.json();
    if (!resp.ok) { setError(json.error); return; }
    setNotice(action === 'clock_in' ? 'Clock-in tercatat.' : 'Clock-out tercatat.');
    await loadAll();
  };

  const submitLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    const resp = await authFetch('/api/workforce/leaves', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        employeeId: Number(lvEmpId),
        leaveType: lvType,
        startDate: lvStart,
        endDate: lvEnd,
        reason: lvReason,
      }),
    });
    const json = await resp.json();
    if (!resp.ok) { setError(json.error); return; }
    setLvReason('');
    setNotice('Pengajuan cuti dikirim untuk persetujuan.');
    await loadAll();
  };

  const decideLeave = async (id: number, decision: 'approve' | 'reject') => {
    const resp = await authFetch(`/api/workforce/leaves/${id}/decide`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ decision }),
    });
    const json = await resp.json();
    if (!resp.ok) { setError(json.error); return; }
    setNotice(`Status cuti diperbarui: ${json.leave.status}.`);
    await loadAll();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#17191C]">HRIS & Shift Karyawan</h1>
          <p className="text-xs text-[#6E7687] mt-1">
            Master karyawan, jadwal shift, absensi clock-in/clock-out, dan persetujuan cuti/izin.
          </p>
        </div>
        <button type="button" onClick={() => void loadAll()} disabled={loading} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-[#E4E7EC] rounded-md cursor-pointer self-start">
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Muat Ulang
        </button>
      </div>

      <div className="flex flex-wrap gap-1 border-b border-[#E4E7EC] pb-2">
        {[
          { id: 'employees', label: 'Karyawan', icon: Users },
          { id: 'shifts', label: 'Jadwal Shift', icon: CalendarDays },
          { id: 'attendance', label: 'Absensi', icon: Clock },
          { id: 'leaves', label: 'Cuti & Izin', icon: UserCheck },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button key={t.id} type="button" onClick={() => setSubTab(t.id as SubTab)} className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${subTab === t.id ? 'bg-[#F7F1EC] text-[#6F3E1D]' : 'text-[#525866] hover:bg-[#F2F4F7]'}`}>
              <Icon className="w-3.5 h-3.5" /> {t.label}
            </button>
          );
        })}
      </div>

      {error && <div className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-md text-xs text-[#B91C1C]">{error}</div>}
      {notice && <div className="p-3 bg-[#F0FDFA] border border-[#99F6E4] rounded-md text-xs text-[#0F766E]">{notice}</div>}

      {subTab === 'employees' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {canHrManage && (
            <form onSubmit={(e) => void createEmployee(e)} className="bg-white border border-[#E4E7EC] rounded-lg p-5 space-y-3 h-fit">
              <h2 className="text-sm font-semibold text-[#17191C]">Tambah Karyawan</h2>
              <input required placeholder="Nama Lengkap *" value={empName} onChange={(e) => setEmpName(e.target.value)} className="w-full px-3 py-2 text-xs border border-[#E4E7EC] rounded-md" />
              <input placeholder="No. HP" value={empPhone} onChange={(e) => setEmpPhone(e.target.value)} className="w-full px-3 py-2 text-xs border border-[#E4E7EC] rounded-md" />
              <select value={empDept} onChange={(e) => setEmpDept(e.target.value)} className="w-full px-3 py-2 text-xs border border-[#E4E7EC] rounded-md">
                <option value="">Departemen</option>
                {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
              <select value={empPos} onChange={(e) => setEmpPos(e.target.value)} className="w-full px-3 py-2 text-xs border border-[#E4E7EC] rounded-md">
                <option value="">Jabatan</option>
                {positions.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <label className="text-[11px] text-[#6E7687]">Tgl Masuk<input type="date" value={empJoin} onChange={(e) => setEmpJoin(e.target.value)} className="w-full mt-1 px-2 py-1.5 text-xs text-[#17191C] border border-[#E4E7EC] rounded-md" /></label>
                <label className="text-[11px] text-[#6E7687]">Akhir Kontrak<input type="date" value={empContractEnd} onChange={(e) => setEmpContractEnd(e.target.value)} className="w-full mt-1 px-2 py-1.5 text-xs text-[#17191C] border border-[#E4E7EC] rounded-md" /></label>
              </div>
              <button type="submit" className="w-full py-2 text-xs font-semibold text-white bg-[#6F3E1D] rounded-md cursor-pointer">Simpan Karyawan</button>
            </form>
          )}
          <div className={`${canHrManage ? 'lg:col-span-2' : 'lg:col-span-3'} bg-white border border-[#E4E7EC] rounded-lg p-5 overflow-x-auto`}>
            <h2 className="text-sm font-semibold text-[#17191C] mb-3">Daftar Karyawan ({employees.length})</h2>
            {employees.length === 0 ? <p className="text-xs text-[#6E7687] py-6 text-center">Belum ada karyawan terdaftar.</p> : (
              <table className="w-full text-xs">
                <thead><tr className="border-b border-[#E4E7EC] text-[#6E7687] text-left"><th className="py-2 font-medium">Kode</th><th className="py-2 font-medium">Nama & Jabatan</th><th className="py-2 font-medium">Outlet</th><th className="py-2 font-medium">Kontrak</th><th className="py-2 font-medium">Status</th></tr></thead>
                <tbody className="divide-y divide-[#F2F4F7]">
                  {employees.map((e) => (
                    <tr key={e.id}>
                      <td className="py-2.5 font-mono text-[#6E7687]">{e.employeeCode}</td>
                      <td className="py-2.5 font-medium">{e.fullName}<div className="text-[11px] font-normal text-[#6E7687]">{e.positionName} · {e.departmentName}</div></td>
                      <td className="py-2.5 text-[#525866]">{e.outletName}</td>
                      <td className={`py-2.5 font-mono text-[11px] ${e.contractExpiringSoon ? 'text-[#B45309] font-semibold' : 'text-[#525866]'}`}>{e.contractEndDate || 'Tetap'}</td>
                      <td className="py-2.5"><span className="px-2 py-0.5 rounded bg-[#F2F4F7] text-[11px]">{e.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {subTab === 'shifts' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {canWfManage && (
            <form onSubmit={(e) => void assignShift(e)} className="bg-white border border-[#E4E7EC] rounded-lg p-5 space-y-3 h-fit">
              <h2 className="text-sm font-semibold text-[#17191C]">Jadwalkan Shift</h2>
              <select required value={shEmpId} onChange={(e) => setShEmpId(e.target.value)} className="w-full px-3 py-2 text-xs border border-[#E4E7EC] rounded-md">
                {employees.map((e) => <option key={e.id} value={e.id}>{e.fullName}</option>)}
              </select>
              <select required value={shTplId} onChange={(e) => setShTplId(e.target.value)} className="w-full px-3 py-2 text-xs border border-[#E4E7EC] rounded-md">
                {templates.map((t) => <option key={t.id} value={t.id}>{t.name} ({t.startTime}-{t.endTime})</option>)}
              </select>
              <input type="date" value={shDate} onChange={(e) => setShDate(e.target.value)} className="w-full px-3 py-2 text-xs border border-[#E4E7EC] rounded-md" />
              <button type="submit" disabled={!shEmpId} className="w-full py-2 text-xs font-semibold text-white bg-[#6F3E1D] disabled:opacity-50 rounded-md cursor-pointer">Simpan Jadwal</button>
            </form>
          )}
          <div className={`${canWfManage ? 'lg:col-span-2' : 'lg:col-span-3'} bg-white border border-[#E4E7EC] rounded-lg p-5 overflow-x-auto`}>
            <h2 className="text-sm font-semibold text-[#17191C] mb-3">Jadwal Shift ({shifts.length})</h2>
            {shifts.length === 0 ? <p className="text-xs text-[#6E7687] py-6 text-center">Belum ada jadwal shift dibuat.</p> : (
              <table className="w-full text-xs">
                <thead><tr className="border-b border-[#E4E7EC] text-[#6E7687] text-left"><th className="py-2 font-medium">Tanggal</th><th className="py-2 font-medium">Karyawan</th><th className="py-2 font-medium">Shift</th><th className="py-2 font-medium">Status</th></tr></thead>
                <tbody className="divide-y divide-[#F2F4F7]">
                  {shifts.map((s) => (
                    <tr key={s.id}>
                      <td className="py-2.5 font-mono">{s.shiftDate}</td>
                      <td className="py-2.5 font-medium">{s.employeeName}</td>
                      <td className="py-2.5">{s.shiftName} ({s.startTime}-{s.endTime})</td>
                      <td className="py-2.5"><span className="px-2 py-0.5 rounded bg-[#F2F4F7] text-[11px]">{s.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {subTab === 'attendance' && (
        <div className="space-y-4">
          {canWfManage && employees.length > 0 && (
            <div className="bg-white border border-[#E4E7EC] rounded-lg p-4 flex flex-wrap gap-2 items-center">
              <select value={attEmpId} onChange={(e) => setAttEmpId(e.target.value)} className="px-3 py-2 text-xs border border-[#E4E7EC] rounded-md min-w-[200px]">
                {employees.map((e) => <option key={e.id} value={e.id}>{e.fullName}</option>)}
              </select>
              <button type="button" onClick={() => void clock('clock_in')} className="px-4 py-2 text-xs font-semibold text-white bg-[#0F766E] rounded-md cursor-pointer">Clock In</button>
              <button type="button" onClick={() => void clock('clock_out')} className="px-4 py-2 text-xs font-semibold text-[#6F3E1D] border border-[#D8BFA8] rounded-md cursor-pointer">Clock Out</button>
            </div>
          )}
          <div className="bg-white border border-[#E4E7EC] rounded-lg p-5 overflow-x-auto">
            <h2 className="text-sm font-semibold text-[#17191C] mb-3">Riwayat Absensi ({attendance.length})</h2>
            {attendance.length === 0 ? <p className="text-xs text-[#6E7687] py-6 text-center">Belum ada catatan absensi.</p> : (
              <table className="w-full text-xs">
                <thead><tr className="border-b border-[#E4E7EC] text-[#6E7687] text-left"><th className="py-2 font-medium">Tanggal</th><th className="py-2 font-medium">Karyawan</th><th className="py-2 font-medium">Masuk</th><th className="py-2 font-medium">Pulang</th><th className="py-2 font-medium text-right">Durasi</th><th className="py-2 font-medium text-right">Telat</th></tr></thead>
                <tbody className="divide-y divide-[#F2F4F7]">
                  {attendance.map((a) => (
                    <tr key={a.id}>
                      <td className="py-2.5 font-mono">{a.attendanceDate}</td>
                      <td className="py-2.5 font-medium">{a.employeeName}</td>
                      <td className="py-2.5 text-[11px]">{formatDateTime(a.clockInAt)}</td>
                      <td className="py-2.5 text-[11px]">{formatDateTime(a.clockOutAt)}</td>
                      <td className="py-2.5 text-right tabular-nums">{a.workMinutes} mnt</td>
                      <td className={`py-2.5 text-right tabular-nums ${a.lateMinutes > 0 ? 'text-[#B91C1C] font-medium' : ''}`}>{a.lateMinutes} mnt</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {subTab === 'leaves' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {canWfManage && (
            <form onSubmit={(e) => void submitLeave(e)} className="bg-white border border-[#E4E7EC] rounded-lg p-5 space-y-3 h-fit">
              <h2 className="text-sm font-semibold text-[#17191C]">Ajukan Cuti / Izin</h2>
              <select required value={lvEmpId} onChange={(e) => setLvEmpId(e.target.value)} className="w-full px-3 py-2 text-xs border border-[#E4E7EC] rounded-md">
                {employees.map((e) => <option key={e.id} value={e.id}>{e.fullName}</option>)}
              </select>
              <select value={lvType} onChange={(e) => setLvType(e.target.value)} className="w-full px-3 py-2 text-xs border border-[#E4E7EC] rounded-md">
                <option value="annual">Cuti Tahunan</option>
                <option value="sick">Izin Sakit</option>
                <option value="permit">Izin Khusus</option>
                <option value="unpaid">Cuti Tanpa Gaji</option>
              </select>
              <div className="grid grid-cols-2 gap-2">
                <input type="date" value={lvStart} onChange={(e) => setLvStart(e.target.value)} className="w-full px-2 py-1.5 text-xs border border-[#E4E7EC] rounded-md" />
                <input type="date" value={lvEnd} onChange={(e) => setLvEnd(e.target.value)} className="w-full px-2 py-1.5 text-xs border border-[#E4E7EC] rounded-md" />
              </div>
              <input required placeholder="Alasan *" value={lvReason} onChange={(e) => setLvReason(e.target.value)} className="w-full px-3 py-2 text-xs border border-[#E4E7EC] rounded-md" />
              <button type="submit" disabled={!lvEmpId} className="w-full py-2 text-xs font-semibold text-white bg-[#6F3E1D] disabled:opacity-50 rounded-md cursor-pointer">Ajukan</button>
            </form>
          )}
          <div className={`${canWfManage ? 'lg:col-span-2' : 'lg:col-span-3'} bg-white border border-[#E4E7EC] rounded-lg p-5 overflow-x-auto`}>
            <h2 className="text-sm font-semibold text-[#17191C] mb-3">Pengajuan Cuti ({leaves.length})</h2>
            {leaves.length === 0 ? <p className="text-xs text-[#6E7687] py-6 text-center">Belum ada pengajuan cuti.</p> : (
              <table className="w-full text-xs">
                <thead><tr className="border-b border-[#E4E7EC] text-[#6E7687] text-left"><th className="py-2 font-medium">Karyawan</th><th className="py-2 font-medium">Jenis & Tanggal</th><th className="py-2 font-medium">Status</th><th className="py-2 font-medium text-right">Aksi</th></tr></thead>
                <tbody className="divide-y divide-[#F2F4F7]">
                  {leaves.map((l) => (
                    <tr key={l.id}>
                      <td className="py-2.5 font-medium">{l.employeeName}<div className="text-[11px] font-normal text-[#6E7687]">{l.reason}</div></td>
                      <td className="py-2.5">{l.leaveType} ({l.daysCount} hr)<div className="text-[11px] font-mono text-[#6E7687]">{l.startDate} s/d {l.endDate}</div></td>
                      <td className="py-2.5"><span className="px-2 py-0.5 rounded bg-[#F2F4F7] text-[11px]">{l.status}</span></td>
                      <td className="py-2.5 text-right space-x-1">
                        {canWfApprove && l.status === 'pending' && (
                          <>
                            <button type="button" onClick={() => void decideLeave(l.id, 'approve')} className="px-2 py-1 text-[11px] text-white bg-[#0F766E] rounded cursor-pointer">Setujui</button>
                            <button type="button" onClick={() => void decideLeave(l.id, 'reject')} className="px-2 py-1 text-[11px] text-[#B91C1C] border border-[#FECACA] rounded cursor-pointer">Tolak</button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
