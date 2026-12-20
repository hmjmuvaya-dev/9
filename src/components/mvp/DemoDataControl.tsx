import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import { authFetch } from '../../lib/firebase';

export interface DemoCounts {
  outlets: number;
  orders: number;
  products: number;
  suppliers: number;
  purchaseOrders: number;
  productionOrders: number;
  employees: number;
  approvals: number;
  journals: number;
  payrollRuns: number;
  customers: number;
  roastBatches: number;
  franchisePartners: number;
  equipment: number;
}

interface DemoStatusResponse {
  hasDemoData: boolean;
  counts: DemoCounts;
}

const MODULE_LABELS: { key: keyof DemoCounts; label: string; group: string }[] = [
  { key: 'outlets', label: 'Outlet Cabang Demo', group: 'Multi-Outlet' },
  { key: 'products', label: 'Produk & Resep Baru', group: 'Katalog' },
  { key: 'orders', label: 'Transaksi POS (7 Hari)', group: 'Penjualan' },
  { key: 'suppliers', label: 'Supplier & Evaluasi', group: 'Procurement' },
  { key: 'purchaseOrders', label: 'PR / PO / GR / Invoice', group: 'Procurement' },
  { key: 'productionOrders', label: 'Produksi, Batch & QC', group: 'Produksi' },
  { key: 'employees', label: 'Karyawan, Shift & Absen', group: 'HRIS' },
  { key: 'approvals', label: 'Approval, Tugas & Notif', group: 'Workflow' },
  { key: 'journals', label: 'Jurnal GL, AP/AR & Biaya', group: 'Akuntansi' },
  { key: 'payrollRuns', label: 'Payroll & Kompensasi', group: 'Payroll' },
  { key: 'customers', label: 'Member, Poin & Promo', group: 'CRM' },
  { key: 'roastBatches', label: 'Green Bean & Roasting', group: 'Roastery' },
  { key: 'franchisePartners', label: 'Franchise & Royalti', group: 'Platform F5' },
  { key: 'equipment', label: 'Aset Mesin & Maintenance', group: 'Platform F5' },
];

interface PanelProps {
  onDataChanged?: () => void;
  canManage?: boolean;
}

export function DemoDataPanel({ onDataChanged, canManage = true }: PanelProps) {
  const [status, setStatus] = useState<DemoStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<'seed' | 'clear' | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadStatus = useCallback(async () => {
    setLoading(true);
    try {
      const resp = await authFetch('/api/demo/status');
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || 'Gagal memeriksa status data demo.');
      setStatus(json);
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal memuat status data demo.',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  const handleSeed = async () => {
    setBusy('seed');
    setNotice(null);
    setConfirmClear(false);
    try {
      const resp = await authFetch('/api/demo/seed', { method: 'POST' });
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || 'Gagal memuat data demo.');
      setStatus({ hasDemoData: json.hasDemoData, counts: json.counts });
      setNotice({
        type: 'ok',
        text: 'Data demo penuh berhasil dimuat ke seluruh modul (Operasional, Supply Chain, HRIS, Akuntansi GL, Payroll, CRM, Roastery, BI & Platform Lanjutan).',
      });
      onDataChanged?.();
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Terjadi kesalahan saat memuat data demo.',
      });
    } finally {
      setBusy(null);
    }
  };

  const handleClear = async () => {
    setBusy('clear');
    setNotice(null);
    try {
      const resp = await authFetch('/api/demo/clear', { method: 'POST' });
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || 'Gagal menghapus data demo.');
      setStatus({ hasDemoData: json.hasDemoData, counts: json.counts });
      setConfirmClear(false);
      setNotice({
        type: 'ok',
        text: 'Seluruh data demo (awalan DEMO-) berhasil dihapus. Data baseline dan catatan asli Anda tetap aman.',
      });
      onDataChanged?.();
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Terjadi kesalahan saat menghapus data demo.',
      });
    } finally {
      setBusy(null);
    }
  };

  const totalDemoRecords = status
    ? Object.values(status.counts).reduce((sum, n) => sum + n, 0)
    : 0;

  return (
    <div className="space-y-3.5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-0.5 min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="text-[14px] font-bold text-[#1D2D3E]">
              Simulator Full Data Demo (Seluruh Modul)
            </h2>
          </div>
          <p className="text-xs text-[#556B82] leading-relaxed">
            Mengisi contoh data operasional kopi realistis berlabel <span className="font-mono font-semibold text-[#1D2D3E]">DEMO-</span> ke seluruh modul sekaligus, sehingga grafik, KPI, laporan GL, payroll, roastery, dan launchpad langsung aktif.
          </p>
        </div>

        <div className="text-right shrink-0">
          <p className="text-[10.5px] font-semibold text-[#556B82]">Total Sampel Utama</p>
          <p className="text-[18px] leading-tight font-bold tabular-nums text-[#0064D9]">
            {loading ? '—' : totalDemoRecords}
          </p>
        </div>
      </div>

      {notice && (
        <div
          className={`p-3 rounded-lg border text-xs flex items-start gap-2 ${
            notice.type === 'ok'
              ? 'bg-[#F5FAF5] border-[#C2DEC8] text-[#256F3A]'
              : 'bg-[#FFF3F3] border-[#F5C2C2] text-[#AA0808]'
          }`}
        >
          {notice.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          )}
          <span className="leading-relaxed">{notice.text}</span>
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2">
        {MODULE_LABELS.map((m) => {
          const val = status?.counts[m.key] ?? 0;
          return (
            <div
              key={m.key}
              className="px-2.5 py-2 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] flex flex-col justify-between gap-1"
            >
              <span className="text-[10px] font-semibold text-[#556B82] truncate">
                {m.group}
              </span>
              <span
                className={`text-[15px] leading-tight font-bold tabular-nums ${
                  val > 0 ? 'text-[#256F3A]' : 'text-[#1D2D3E]'
                }`}
              >
                {loading ? '…' : val}
              </span>
              <span className="text-[10.5px] text-[#435A70] leading-tight truncate" title={m.label}>
                {m.label}
              </span>
            </div>
          );
        })}
      </div>

      {canManage ? (
        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-[#EAECEE]">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleSeed()}
              disabled={busy !== null}
              className="inline-flex items-center gap-1.5 h-8 px-3.5 text-xs sap-btn-emphasized disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              {busy === 'seed' ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Database className="w-3.5 h-3.5" />
              )}
              {busy === 'seed'
                ? 'Memuat Data Demo...'
                : status?.hasDemoData
                  ? 'Perbarui / Lengkapi Data Demo'
                  : 'Muat Full Data Demo'}
            </button>

            <button
              type="button"
              onClick={() => void loadStatus()}
              disabled={busy !== null || loading}
              className="inline-flex items-center gap-1.5 h-8 px-3 text-xs sap-btn-default disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Cek Ulang Status
            </button>
          </div>

          {status?.hasDemoData && (
            <div className="flex items-center gap-2">
              {confirmClear ? (
                <>
                  <span className="text-[11px] font-medium text-[#AA0808]">
                    Hapus seluruh data berlabel DEMO-?
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleClear()}
                    disabled={busy !== null}
                    className="inline-flex items-center gap-1 h-8 px-3 text-xs font-semibold text-white bg-[#AA0808] hover:bg-[#8E0707] rounded-md disabled:opacity-60 cursor-pointer whitespace-nowrap"
                  >
                    {busy === 'clear' ? 'Menghapus...' : 'Ya, Hapus Demo'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    disabled={busy !== null}
                    className="h-8 px-2.5 text-xs sap-btn-default cursor-pointer"
                  >
                    Batal
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  disabled={busy !== null}
                  className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold text-[#AA0808] bg-white border border-[#F5C2C2] hover:bg-[#FFF3F3] rounded-md disabled:opacity-60 cursor-pointer whitespace-nowrap"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Hapus Data Demo
                </button>
              )}
            </div>
          )}
        </div>
      ) : (
        <p className="text-xs text-[#556B82] pt-2 border-t border-[#EAECEE]">
          Hanya peran Owner / Admin yang memiliki izin memuat atau menghapus data demo.
        </p>
      )}
    </div>
  );
}

interface ModalProps {
  open: boolean;
  onClose: () => void;
  onDataChanged?: () => void;
  canManage?: boolean;
}

export function DemoDataModal({ open, onClose, onDataChanged, canManage = true }: ModalProps) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1D2D3E]/45 backdrop-blur-[1px]">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Kelola Data Demo Seluruh Modul"
        className="w-full max-w-4xl sap-card overflow-hidden shadow-2xl max-h-[90vh] flex flex-col"
      >
        <div className="px-4 py-3 border-b border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-md bg-[#EBF5FF] text-[#0064D9] flex items-center justify-center">
              <Database className="w-4 h-4" />
            </div>
            <div>
              <p className="text-[13px] font-bold text-[#1D2D3E]">
                Kelola Data Demo Seluruh Modul
              </p>
              <p className="text-[10.5px] text-[#556B82]">
                Aman & terisolasi dengan penanda DEMO- (tidak menimpa data asli)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="p-1.5 rounded-md text-[#435A70] hover:bg-[#EAEFF4] hover:text-[#1D2D3E] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 overflow-y-auto">
          <DemoDataPanel onDataChanged={onDataChanged} canManage={canManage} />
        </div>
      </div>
    </div>
  );
}
