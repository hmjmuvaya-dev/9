import { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { authFetch } from '../../lib/firebase';
import type { MvpCompany, MvpOutlet, MvpUser } from '../../types/mvp';
import { formatDateTime } from '../../utils/mvpFormat';

interface AdminUserRow {
  id: number;
  email: string;
  fullName: string;
  roleId: number;
  roleCode: string;
  roleName: string;
  isActive: boolean;
  hasApprovalPin: boolean;
  outletIds: number[];
}

interface RoleRow {
  id: number;
  code: string;
  name: string;
  level: number;
  permissions: string[];
}

interface AuditRow {
  id: number;
  userEmail: string | null;
  action: string;
  entity: string;
  entityId: string | null;
  reason: string | null;
  createdAt: string;
}

interface ConflictRow {
  id: number;
  clientUuid: string;
  conflictType: string;
  detail: string;
  status: string;
  createdAt: string;
}

interface Props {
  user: MvpUser;
  company: MvpCompany | null;
  outlets: MvpOutlet[];
  onRefreshContext: () => void;
}

export function MvpAdminView({ user, company, outlets, onRefreshContext }: Props) {
  const [subTab, setSubTab] = useState<'outlets' | 'users' | 'audit' | 'security'>('outlets');
  const [pin, setPin] = useState('');
  const [companyName, setCompanyName] = useState(company?.name || '');
  const [outCode, setOutCode] = useState('');
  const [outName, setOutName] = useState('');
  const [outCity, setOutCity] = useState('');
  const [outTax, setOutTax] = useState('10');

  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [roles, setRoles] = useState<RoleRow[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditRow[]>([]);
  const [conflicts, setConflicts] = useState<ConflictRow[]>([]);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const canManageOutlets = user.permissions.includes('outlet.manage');
  const canManageUsers = user.permissions.includes('user.manage');
  const canViewAudit = user.permissions.includes('audit.view');

  const load = useCallback(async () => {
    const tasks: Promise<void>[] = [];
    if (canManageUsers) {
      tasks.push(
        authFetch('/api/users').then(async (r) => {
          if (r.ok) setUsers((await r.json()).users || []);
        }),
        authFetch('/api/roles').then(async (r) => {
          if (r.ok) setRoles((await r.json()).roles || []);
        })
      );
    }
    if (canViewAudit) {
      tasks.push(
        authFetch('/api/audit-logs?limit=100').then(async (r) => {
          if (r.ok) setAuditLogs((await r.json()).auditLogs || []);
        }),
        authFetch('/api/sync-conflicts').then(async (r) => {
          if (r.ok) setConflicts((await r.json()).conflicts || []);
        })
      );
    }
    await Promise.all(tasks);
  }, [canManageUsers, canViewAudit]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSavePin = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    const resp = await authFetch('/api/me/pin', { method: 'PUT', body: JSON.stringify({ pin }) });
    const j = await resp.json();
    if (!resp.ok) {
      setNotice({ type: 'err', text: j.error || 'Gagal menyimpan PIN.' });
      return;
    }
    setPin('');
    setNotice({ type: 'ok', text: 'PIN otorisasi Supervisor Anda berhasil disimpan dengan aman.' });
    onRefreshContext();
  };

  const handleSaveCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    const resp = await authFetch('/api/company', { method: 'PUT', body: JSON.stringify({ name: companyName }) });
    if (resp.ok) {
      setNotice({ type: 'ok', text: 'Nama perusahaan berhasil diperbarui.' });
      onRefreshContext();
    }
  };

  const handleCreateOutlet = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    const resp = await authFetch('/api/outlets', {
      method: 'POST',
      body: JSON.stringify({
        code: outCode,
        name: outName,
        city: outCity || undefined,
        taxRatePercent: Number(outTax) || 10,
      }),
    });
    const j = await resp.json();
    if (!resp.ok) {
      setNotice({ type: 'err', text: j.error || 'Gagal menambah outlet.' });
      return;
    }
    setOutCode('');
    setOutName('');
    setOutCity('');
    setNotice({ type: 'ok', text: `Outlet ${j.outlet.name} berhasil ditambahkan.` });
    onRefreshContext();
  };

  const handleChangeRole = async (userId: number, roleId: number) => {
    const resp = await authFetch(`/api/users/${userId}`, {
      method: 'PUT',
      body: JSON.stringify({ roleId }),
    });
    if (resp.ok) {
      setNotice({ type: 'ok', text: 'Peran pengguna diperbarui.' });
      void load();
    }
  };

  const handleResolveConflict = async (id: number) => {
    const resp = await authFetch(`/api/sync-conflicts/${id}/resolve`, { method: 'POST' });
    if (resp.ok) void load();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#17191C]">
            Pengaturan, Outlet & Kontrol Akses
          </h1>
          <p className="text-xs text-[#6E7687] mt-1">
            Kelola profil perusahaan, outlet, hak akses pengguna, PIN otorisasi, log audit, dan konflik sinkronisasi offline.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex border border-[#E4E7EC] rounded-md bg-white p-0.5">
            {([
              ['outlets', 'Outlet & Perusahaan'],
              ['users', 'Pengguna & Role'],
              ['audit', 'Audit & Konflik'],
              ['security', 'PIN Saya'],
            ] as const).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setSubTab(id)}
                className={`px-3 py-1 text-xs font-medium rounded-sm cursor-pointer ${
                  subTab === id ? 'bg-[#F7F1EC] text-[#6F3E1D]' : 'text-[#525866]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <button type="button" onClick={() => void load()} className="p-1.5 bg-white border border-[#E4E7EC] rounded-md cursor-pointer hover:bg-[#F2F4F7]">
            <RefreshCw className="w-3.5 h-3.5" />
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

      {subTab === 'outlets' && (
        <div className="space-y-5">
          {canManageOutlets && (
            <form onSubmit={handleSaveCompany} className="bg-white border border-[#E4E7EC] rounded-lg p-4 flex flex-wrap items-end gap-3">
              <div className="flex-1 min-w-[220px]">
                <label className="block text-xs font-medium text-[#525866] mb-1">Nama Usaha</label>
                <input required value={companyName} onChange={(e) => setCompanyName(e.target.value)} className="w-full px-3 py-1.5 text-xs border border-[#E4E7EC] rounded-md" />
              </div>
              <button type="submit" className="px-4 py-1.5 text-xs font-semibold text-white bg-[#6F3E1D] rounded-md cursor-pointer">
                Simpan Profil Usaha
              </button>
            </form>
          )}

          {canManageOutlets && (
            <form onSubmit={handleCreateOutlet} className="bg-white border border-[#E4E7EC] rounded-lg p-4 space-y-3">
              <h2 className="text-sm font-semibold">Tambah Outlet Baru</h2>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
                <input required placeholder="Kode (OUT-002)" value={outCode} onChange={(e) => setOutCode(e.target.value)} className="px-2.5 py-1.5 text-xs border border-[#E4E7EC] rounded-md" />
                <input required placeholder="Nama outlet" value={outName} onChange={(e) => setOutName(e.target.value)} className="px-2.5 py-1.5 text-xs border border-[#E4E7EC] rounded-md md:col-span-2" />
                <input placeholder="Kota" value={outCity} onChange={(e) => setOutCity(e.target.value)} className="px-2.5 py-1.5 text-xs border border-[#E4E7EC] rounded-md" />
                <div className="flex gap-2">
                  <input type="number" min="0" max="25" step="0.5" placeholder="Pajak %" value={outTax} onChange={(e) => setOutTax(e.target.value)} className="w-20 px-2 py-1.5 text-xs border border-[#E4E7EC] rounded-md" />
                  <button type="submit" className="flex-1 px-3 py-1.5 text-xs font-semibold text-white bg-[#6F3E1D] rounded-md cursor-pointer">Tambah</button>
                </div>
              </div>
            </form>
          )}

          <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
            <table className="w-full text-xs">
              <thead className="bg-[#F7F8FA] border-b border-[#E4E7EC] text-[#6E7687] text-left">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Kode</th>
                  <th className="px-4 py-2.5 font-medium">Nama Outlet</th>
                  <th className="px-4 py-2.5 font-medium">Kota</th>
                  <th className="px-4 py-2.5 font-medium text-right">Pajak</th>
                  <th className="px-4 py-2.5 font-medium text-right">Batas Diskon Kasir</th>
                  <th className="px-4 py-2.5 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2F4F7]">
                {outlets.map((o) => (
                  <tr key={o.id}>
                    <td className="px-4 py-2.5 font-mono">{o.code}</td>
                    <td className="px-4 py-2.5 font-medium">{o.name}</td>
                    <td className="px-4 py-2.5 text-[#525866]">{o.city || '—'}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums">{o.taxRatePercent}%</td>
                    <td className="px-4 py-2.5 text-right tabular-nums">{o.maxCashierDiscountPct}%</td>
                    <td className="px-4 py-2.5 text-[#0F766E] font-medium">{o.status === 'active' ? 'Aktif' : o.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'users' && (
        <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
          {!canManageUsers ? (
            <p className="p-6 text-xs text-[#6E7687]">Anda tidak memiliki hak akses untuk mengelola pengguna.</p>
          ) : (
            <table className="w-full text-xs">
              <thead className="bg-[#F7F8FA] border-b border-[#E4E7EC] text-[#6E7687] text-left">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Nama</th>
                  <th className="px-4 py-2.5 font-medium">Email</th>
                  <th className="px-4 py-2.5 font-medium">Peran</th>
                  <th className="px-4 py-2.5 font-medium">PIN Approval</th>
                  <th className="px-4 py-2.5 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2F4F7]">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-4 py-2.5 font-medium">{u.fullName}</td>
                    <td className="px-4 py-2.5 text-[#525866]">{u.email}</td>
                    <td className="px-4 py-2.5">
                      <select
                        value={u.roleId}
                        onChange={(e) => void handleChangeRole(u.id, Number(e.target.value))}
                        className="px-2 py-1 text-xs border border-[#E4E7EC] rounded bg-white"
                      >
                        {roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                      </select>
                    </td>
                    <td className="px-4 py-2.5">{u.hasApprovalPin ? <span className="text-[#0F766E]">Aktif</span> : <span className="text-[#6E7687]">Belum diatur</span>}</td>
                    <td className="px-4 py-2.5">{u.isActive ? 'Aktif' : 'Nonaktif'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {subTab === 'audit' && (
        <div className="space-y-5">
          {!canViewAudit ? (
            <div className="bg-white border border-[#E4E7EC] rounded-lg p-6 text-xs text-[#6E7687]">
              Anda tidak memiliki hak akses untuk melihat log audit.
            </div>
          ) : (
            <>
              <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
                <div className="px-4 py-3 border-b border-[#E4E7EC] text-sm font-semibold">Konflik Sinkronisasi Offline ({conflicts.length})</div>
                <table className="w-full text-xs">
                  <tbody className="divide-y divide-[#F2F4F7]">
                    {conflicts.map((c) => (
                      <tr key={c.id}>
                        <td className="px-4 py-2 font-mono text-[11px]">{c.conflictType}</td>
                        <td className="px-4 py-2">{c.detail}</td>
                        <td className="px-4 py-2 text-right">
                          {c.status === 'resolved' ? (
                            <span className="text-[#0F766E]">Selesai</span>
                          ) : (
                            <button type="button" onClick={() => void handleResolveConflict(c.id)} className="text-[#6F3E1D] font-medium hover:underline cursor-pointer">
                              Tandai Selesai
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                    {conflicts.length === 0 && (
                      <tr><td className="px-4 py-6 text-center text-[#6E7687]">Tidak ada konflik sinkronisasi offline.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
                <div className="px-4 py-3 border-b border-[#E4E7EC] text-sm font-semibold">Log Audit Terbaru</div>
                <table className="w-full text-xs">
                  <thead className="bg-[#F7F8FA] text-[#6E7687] text-left">
                    <tr>
                      <th className="px-4 py-2 font-medium">Waktu</th>
                      <th className="px-4 py-2 font-medium">Aktor</th>
                      <th className="px-4 py-2 font-medium">Aksi</th>
                      <th className="px-4 py-2 font-medium">Entitas</th>
                      <th className="px-4 py-2 font-medium">Alasan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F2F4F7]">
                    {auditLogs.map((l) => (
                      <tr key={l.id}>
                        <td className="px-4 py-2 text-[#525866] whitespace-nowrap">{formatDateTime(l.createdAt)}</td>
                        <td className="px-4 py-2">{l.userEmail || '—'}</td>
                        <td className="px-4 py-2 font-mono text-[11px]">{l.action}</td>
                        <td className="px-4 py-2 font-mono text-[11px] text-[#6E7687]">{l.entity}#{l.entityId || '-'}</td>
                        <td className="px-4 py-2 text-[#525866]">{l.reason || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      {subTab === 'security' && (
        <form onSubmit={handleSavePin} className="bg-white border border-[#E4E7EC] rounded-lg p-5 max-w-md space-y-3">
          <h2 className="text-sm font-semibold text-[#17191C]">Atur PIN Otorisasi Pribadi</h2>
          <p className="text-xs text-[#6E7687]">
            Digunakan untuk menyetujui void, refund, atau diskon melebihi batas kasir. PIN disimpan dalam bentuk hash terenkripsi.
          </p>
          <p className="text-xs">
            Status saat ini:{' '}
            <strong className={user.hasApprovalPin ? 'text-[#0F766E]' : 'text-[#B45309]'}>
              {user.hasApprovalPin ? 'Sudah diatur' : 'Belum diatur'}
            </strong>
          </p>
          <input
            required
            type="password"
            inputMode="numeric"
            pattern="\d{4,8}"
            placeholder="Masukkan 4–8 digit angka"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            className="w-full px-3 py-2 text-xs border border-[#E4E7EC] rounded-md"
          />
          <button type="submit" className="px-4 py-2 text-xs font-semibold text-white bg-[#6F3E1D] rounded-md cursor-pointer">
            Simpan PIN Otorisasi
          </button>
        </form>
      )}
    </div>
  );
}
