import { useCallback, useEffect, useState } from 'react';
import { Bell, CheckCircle2, ClipboardCheck, ListTodo, RefreshCw, ShieldAlert } from 'lucide-react';
import { authFetch } from '../../../lib/firebase';
import type { MvpOutlet, MvpUser } from '../../../types/mvp';
import { formatDateTime, formatIdr, formatPct } from '../../../utils/mvpFormat';

interface Props {
  user: MvpUser;
  outlet: MvpOutlet;
  onNotificationsChanged?: (unread: number) => void;
}

type SubTab = 'approvals' | 'tasks' | 'checklists' | 'notifications';

interface ApprovalRow {
  id: number;
  refNumber: string;
  transactionType: string;
  title: string;
  amount: string;
  requiredRoleCode: string;
  status: string;
  outletName: string;
  requestedByName: string;
  decidedByName: string | null;
  createdAt: string;
}

interface WorkflowRule {
  id: number;
  transactionType: string;
  name: string;
  minAmount: string;
  approverRoleCode: string;
  slaHours: number;
  isActive: boolean;
}

interface TaskRow {
  id: number;
  title: string;
  description: string | null;
  priority: string;
  status: string;
  outletName: string;
  assignedToName: string;
  dueDate: string | null;
}

interface NotifRow {
  id: number;
  severity: string;
  category: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

interface ChecklistTpl {
  id: number;
  code: string;
  name: string;
  category: string;
  itemsJson: string[];
}

interface ChecklistExec {
  id: number;
  templateName: string;
  outletName: string;
  executionDate: string;
  completionPct: string;
  status: string;
  issueNotes: string | null;
  executedByName: string;
  verifiedByName: string | null;
}

export function MvpApprovalsOpsView({ user, outlet, onNotificationsChanged }: Props) {
  const [subTab, setSubTab] = useState<SubTab>('approvals');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [approvals, setApprovals] = useState<ApprovalRow[]>([]);
  const [workflows, setWorkflows] = useState<WorkflowRule[]>([]);
  const [tasks, setTasks] = useState<TaskRow[]>([]);
  const [notifications, setNotifications] = useState<NotifRow[]>([]);
  const [templates, setTemplates] = useState<ChecklistTpl[]>([]);
  const [executions, setExecutions] = useState<ChecklistExec[]>([]);

  // New task form
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskPriority, setTaskPriority] = useState('medium');
  const [taskDue, setTaskDue] = useState('');

  // Checklist runner
  const [selTplId, setSelTplId] = useState('');
  const [checkedItems, setCheckedItems] = useState<Record<number, boolean>>({});
  const [issueNotes, setIssueNotes] = useState('');

  const canApproveAct = user.permissions.includes('approval.act');
  const canTaskManage = user.permissions.includes('task.manage');
  const canChecklist = user.permissions.includes('checklist.manage');

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [aRes, tRes, nRes, cRes] = await Promise.all([
        authFetch('/api/approvals'),
        authFetch('/api/tasks'),
        authFetch('/api/notifications'),
        authFetch('/api/checklists'),
      ]);
      const [aJson, tJson, nJson, cJson] = await Promise.all([
        aRes.json(), tRes.json(), nRes.json(), cRes.json(),
      ]);
      if (aRes.ok) {
        setApprovals(aJson.requests || []);
        setWorkflows(aJson.workflows || []);
      }
      if (tRes.ok) setTasks(tJson.tasks || []);
      if (nRes.ok) {
        setNotifications(nJson.notifications || []);
        onNotificationsChanged?.(nJson.unreadCount || 0);
      }
      if (cRes.ok) {
        const list = (cJson.templates || []) as ChecklistTpl[];
        setTemplates(list);
        setExecutions(cJson.executions || []);
        if (!selTplId && list[0]) setSelTplId(String(list[0].id));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat pusat kontrol operasional.');
    } finally {
      setLoading(false);
    }
  }, [onNotificationsChanged, selTplId]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const decideApproval = async (id: number, action: 'approve' | 'reject' | 'request_revision') => {
    setError(null); setNotice(null);
    const resp = await authFetch(`/api/approvals/${id}/decide`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action }),
    });
    const json = await resp.json();
    if (!resp.ok) { setError(json.error); return; }
    setNotice(`Permintaan diperbarui menjadi ${json.request.status}.`);
    await loadAll();
  };

  const createTask = async (e: React.FormEvent) => {
    e.preventDefault();
    const resp = await authFetch('/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: taskTitle, description: taskDesc, priority: taskPriority, outletId: outlet.id, dueDate: taskDue || null }),
    });
    const json = await resp.json();
    if (!resp.ok) { setError(json.error); return; }
    setTaskTitle(''); setTaskDesc(''); setTaskDue('');
    setNotice('Tugas baru berhasil dibuat.');
    await loadAll();
  };

  const updateTask = async (id: number, status: 'in_progress' | 'done') => {
    await authFetch(`/api/tasks/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    await loadAll();
  };

  const markAllRead = async () => {
    await authFetch('/api/notifications/read-all', { method: 'POST' });
    await loadAll();
  };

  const selectedTemplate = templates.find((t) => String(t.id) === selTplId);

  const submitChecklist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTemplate) return;
    const resultsJson = selectedTemplate.itemsJson.map((label, idx) => ({
      label,
      checked: Boolean(checkedItems[idx]),
    }));
    const resp = await authFetch('/api/checklists/execute', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ templateId: selectedTemplate.id, outletId: outlet.id, resultsJson, issueNotes }),
    });
    const json = await resp.json();
    if (!resp.ok) { setError(json.error); return; }
    setCheckedItems({}); setIssueNotes('');
    setNotice(`Checklist tersimpan (${json.execution.completionPct}% selesai).`);
    await loadAll();
  };

  const verifyChecklist = async (id: number) => {
    await authFetch(`/api/checklists/${id}/verify`, { method: 'POST' });
    setNotice('Checklist telah diverifikasi.');
    await loadAll();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#1D2D3E]">Approval, Tugas & Checklist</h1>
          <p className="text-xs text-[#556B82] mt-1">
            Pusat persetujuan lintas modul, penugasan tim, notifikasi peringatan, dan eksekusi checklist harian.
          </p>
        </div>
        <button type="button" onClick={() => void loadAll()} disabled={loading} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-[#D5DADD] rounded-md cursor-pointer self-start">
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Muat Ulang
        </button>
      </div>

      <div className="flex flex-wrap gap-1 border-b border-[#D5DADD] pb-2">
        {[
          { id: 'approvals', label: `Approval (${approvals.filter((a) => a.status === 'pending').length})`, icon: ShieldAlert },
          { id: 'tasks', label: 'Tugas Tim', icon: ListTodo },
          { id: 'checklists', label: 'Checklist Harian', icon: ClipboardCheck },
          { id: 'notifications', label: `Notifikasi (${notifications.filter((n) => !n.isRead).length})`, icon: Bell },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button key={t.id} type="button" onClick={() => setSubTab(t.id as SubTab)} className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${subTab === t.id ? 'bg-[#EBF5FF] text-[#0064D9]' : 'text-[#475E75] hover:bg-[#EAECEE]'}`}>
              <Icon className="w-3.5 h-3.5" /> {t.label}
            </button>
          );
        })}
      </div>

      {error && <div className="p-3 bg-[#FFF3F3] border border-[#F5C2C2] rounded-md text-xs text-[#AA0808]">{error}</div>}
      {notice && <div className="p-3 bg-[#F5FAF5] border border-[#C2DEC8] rounded-md text-xs text-[#256F3A]">{notice}</div>}

      {subTab === 'approvals' && (
        <div className="space-y-6">
          <div className="bg-white border border-[#D5DADD] rounded-lg p-5 overflow-x-auto">
            <h2 className="text-sm font-semibold text-[#1D2D3E] mb-3">Antrean Persetujuan Terpusat</h2>
            {approvals.length === 0 ? <p className="text-xs text-[#556B82] py-6 text-center">Belum ada permintaan persetujuan.</p> : (
              <table className="w-full text-xs">
                <thead><tr className="border-b border-[#D5DADD] text-[#556B82] text-left"><th className="py-2 font-medium">Dokumen</th><th className="py-2 font-medium">Rincian</th><th className="py-2 font-medium text-right">Nilai</th><th className="py-2 font-medium">Approver</th><th className="py-2 font-medium">Status</th><th className="py-2 font-medium text-right">Aksi</th></tr></thead>
                <tbody className="divide-y divide-[#EAECEE]">
                  {approvals.map((a) => (
                    <tr key={a.id}>
                      <td className="py-2.5 font-mono">{a.refNumber}<div className="text-[11px] font-sans text-[#556B82]">{a.transactionType}</div></td>
                      <td className="py-2.5 font-medium">{a.title}<div className="text-[11px] font-normal text-[#556B82]">Oleh {a.requestedByName} · {a.outletName}</div></td>
                      <td className="py-2.5 text-right tabular-nums">{Number(a.amount) > 0 ? formatIdr(a.amount) : '—'}</td>
                      <td className="py-2.5 text-[#475E75]">{a.requiredRoleCode}</td>
                      <td className="py-2.5"><span className={`px-2 py-0.5 rounded text-[11px] font-medium ${a.status === 'pending' ? 'bg-[#FFF8F0] text-[#B44B00]' : a.status === 'approved' ? 'bg-[#F5FAF5] text-[#256F3A]' : 'bg-[#FFF3F3] text-[#AA0808]'}`}>{a.status}</span></td>
                      <td className="py-2.5 text-right space-x-1 whitespace-nowrap">
                        {canApproveAct && a.status === 'pending' && (
                          <>
                            <button type="button" onClick={() => void decideApproval(a.id, 'approve')} className="px-2 py-1 text-[11px] text-white bg-[#256F3A] rounded cursor-pointer">Setujui</button>
                            <button type="button" onClick={() => void decideApproval(a.id, 'request_revision')} className="px-2 py-1 text-[11px] text-[#B44B00] border border-[#F6CFA6] rounded cursor-pointer">Revisi</button>
                            <button type="button" onClick={() => void decideApproval(a.id, 'reject')} className="px-2 py-1 text-[11px] text-[#AA0808] border border-[#F5C2C2] rounded cursor-pointer">Tolak</button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <div className="bg-white border border-[#D5DADD] rounded-lg p-5 overflow-x-auto">
            <h2 className="text-sm font-semibold text-[#1D2D3E] mb-3">Matriks Aturan Approval Aktif</h2>
            <table className="w-full text-xs">
              <thead><tr className="border-b border-[#D5DADD] text-[#556B82] text-left"><th className="py-2 font-medium">Jenis Transaksi</th><th className="py-2 font-medium">Nama Aturan</th><th className="py-2 font-medium text-right">Ambang Min.</th><th className="py-2 font-medium">Peran Approver</th><th className="py-2 font-medium text-right">SLA</th></tr></thead>
              <tbody className="divide-y divide-[#EAECEE]">
                {workflows.map((w) => (
                  <tr key={w.id}>
                    <td className="py-2 font-mono text-[#556B82]">{w.transactionType}</td>
                    <td className="py-2 font-medium">{w.name}</td>
                    <td className="py-2 text-right tabular-nums">{formatIdr(w.minAmount)}</td>
                    <td className="py-2">{w.approverRoleCode}</td>
                    <td className="py-2 text-right tabular-nums">{w.slaHours} jam</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'tasks' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {canTaskManage && (
            <form onSubmit={(e) => void createTask(e)} className="bg-white border border-[#D5DADD] rounded-lg p-5 space-y-3 h-fit">
              <h2 className="text-sm font-semibold text-[#1D2D3E]">Buat Tugas Baru</h2>
              <input required placeholder="Judul tugas *" value={taskTitle} onChange={(e) => setTaskTitle(e.target.value)} className="w-full px-3 py-2 text-xs border border-[#D5DADD] rounded-md" />
              <textarea placeholder="Instruksi / detail" value={taskDesc} onChange={(e) => setTaskDesc(e.target.value)} className="w-full px-3 py-2 text-xs border border-[#D5DADD] rounded-md" rows={2} />
              <div className="grid grid-cols-2 gap-2">
                <select value={taskPriority} onChange={(e) => setTaskPriority(e.target.value)} className="w-full px-3 py-2 text-xs border border-[#D5DADD] rounded-md">
                  <option value="low">Rendah</option>
                  <option value="medium">Sedang</option>
                  <option value="high">Tinggi</option>
                  <option value="urgent">Mendesak</option>
                </select>
                <input type="date" value={taskDue} onChange={(e) => setTaskDue(e.target.value)} className="w-full px-2 py-2 text-xs border border-[#D5DADD] rounded-md" />
              </div>
              <button type="submit" className="w-full py-2 text-xs font-semibold text-white bg-[#0064D9] rounded-md cursor-pointer">Simpan Tugas</button>
            </form>
          )}
          <div className={`${canTaskManage ? 'lg:col-span-2' : 'lg:col-span-3'} bg-white border border-[#D5DADD] rounded-lg p-5 space-y-2`}>
            <h2 className="text-sm font-semibold text-[#1D2D3E] mb-3">Daftar Tugas ({tasks.length})</h2>
            {tasks.length === 0 ? <p className="text-xs text-[#556B82] py-6 text-center">Belum ada tugas operasional.</p> : tasks.map((t) => (
              <div key={t.id} className="border border-[#D5DADD] rounded-md p-3 flex items-start justify-between gap-3 text-xs">
                <div>
                  <p className="font-semibold text-[#1D2D3E]">{t.title}</p>
                  {t.description && <p className="text-[#475E75] mt-0.5">{t.description}</p>}
                  <p className="text-[11px] text-[#556B82] mt-1">{t.priority.toUpperCase()} · {t.outletName} · Tenggat {t.dueDate || '—'}</p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {t.status !== 'done' ? (
                    <button type="button" onClick={() => void updateTask(t.id, 'done')} className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-[#256F3A] border border-[#C2DEC8] rounded cursor-pointer">
                      <CheckCircle2 className="w-3 h-3" /> Selesai
                    </button>
                  ) : (
                    <span className="px-2 py-0.5 rounded bg-[#F5FAF5] text-[#256F3A] text-[11px]">Selesai</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === 'checklists' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {canChecklist && (
            <form onSubmit={(e) => void submitChecklist(e)} className="bg-white border border-[#D5DADD] rounded-lg p-5 space-y-3 h-fit">
              <h2 className="text-sm font-semibold text-[#1D2D3E]">Eksekusi Checklist</h2>
              <select value={selTplId} onChange={(e) => { setSelTplId(e.target.value); setCheckedItems({}); }} className="w-full px-3 py-2 text-xs border border-[#D5DADD] rounded-md">
                {templates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
              {selectedTemplate && (
                <div className="space-y-2 border-t border-[#D5DADD] pt-2">
                  {selectedTemplate.itemsJson.map((label, idx) => (
                    <label key={idx} className="flex items-start gap-2 text-xs text-[#1D2D3E] cursor-pointer">
                      <input type="checkbox" checked={Boolean(checkedItems[idx])} onChange={(e) => setCheckedItems((p) => ({ ...p, [idx]: e.target.checked }))} className="mt-0.5" />
                      <span>{label}</span>
                    </label>
                  ))}
                </div>
              )}
              <textarea placeholder="Catatan kendala / temuan (opsional)" value={issueNotes} onChange={(e) => setIssueNotes(e.target.value)} className="w-full px-3 py-2 text-xs border border-[#D5DADD] rounded-md" rows={2} />
              <button type="submit" className="w-full py-2 text-xs font-semibold text-white bg-[#0064D9] rounded-md cursor-pointer">Kirim Checklist</button>
            </form>
          )}
          <div className={`${canChecklist ? 'lg:col-span-2' : 'lg:col-span-3'} bg-white border border-[#D5DADD] rounded-lg p-5 overflow-x-auto`}>
            <h2 className="text-sm font-semibold text-[#1D2D3E] mb-3">Riwayat Eksekusi ({executions.length})</h2>
            {executions.length === 0 ? <p className="text-xs text-[#556B82] py-6 text-center">Belum ada checklist harian dikirim.</p> : (
              <table className="w-full text-xs">
                <thead><tr className="border-b border-[#D5DADD] text-[#556B82] text-left"><th className="py-2 font-medium">Tanggal</th><th className="py-2 font-medium">Template</th><th className="py-2 font-medium text-right">Skor</th><th className="py-2 font-medium">Status</th><th className="py-2 font-medium text-right">Aksi</th></tr></thead>
                <tbody className="divide-y divide-[#EAECEE]">
                  {executions.map((ex) => (
                    <tr key={ex.id}>
                      <td className="py-2.5 font-mono">{ex.executionDate}</td>
                      <td className="py-2.5 font-medium">{ex.templateName}<div className="text-[11px] font-normal text-[#556B82]">{ex.executedByName} · {ex.issueNotes || 'Tanpa kendala'}</div></td>
                      <td className="py-2.5 text-right tabular-nums">{formatPct(ex.completionPct)}</td>
                      <td className="py-2.5"><span className="px-2 py-0.5 rounded bg-[#EAECEE] text-[11px]">{ex.status}</span></td>
                      <td className="py-2.5 text-right">
                        {canChecklist && ex.status !== 'verified' && (
                          <button type="button" onClick={() => void verifyChecklist(ex.id)} className="px-2 py-1 text-[11px] text-white bg-[#256F3A] rounded cursor-pointer">Verifikasi</button>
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

      {subTab === 'notifications' && (
        <div className="bg-white border border-[#D5DADD] rounded-lg p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#1D2D3E]">Pusat Notifikasi</h2>
            <button type="button" onClick={() => void markAllRead()} className="text-xs font-medium text-[#0064D9] hover:underline cursor-pointer">Tandai Semua Dibaca</button>
          </div>
          {notifications.length === 0 ? <p className="text-xs text-[#556B82] py-6 text-center">Belum ada notifikasi.</p> : notifications.map((n) => (
            <div key={n.id} className={`p-3 rounded-md border text-xs ${n.isRead ? 'border-[#D5DADD] bg-white' : 'border-[#B3D7FF] bg-[#F5F9FF]'}`}>
              <div className="flex justify-between gap-2">
                <p className="font-semibold text-[#1D2D3E]">{n.title}</p>
                <span className="text-[11px] text-[#556B82] shrink-0">{formatDateTime(n.createdAt)}</span>
              </div>
              <p className="text-[#475E75] mt-0.5">{n.message}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
