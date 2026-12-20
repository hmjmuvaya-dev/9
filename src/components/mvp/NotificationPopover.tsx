import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  CheckCheck,
  ChevronRight,
  Info,
  RefreshCw,
} from 'lucide-react';
import { authFetch } from '../../lib/firebase';
import { formatDateTime } from '../../utils/mvpFormat';
import type { MvpTab } from '../../types/mvp';

interface NotificationItem {
  id: number;
  title: string;
  message: string;
  severity?: string | null;
  category?: string | null;
  isRead: boolean;
  createdAt: string;
}

interface Props {
  unreadCount: number;
  onUnreadCountChange: (count: number) => void;
  onNavigate: (tab: MvpTab) => void;
  canViewApprovals: boolean;
}

export function NotificationPopover({
  unreadCount,
  onUnreadCountChange,
  onNavigate,
  canViewApprovals,
}: Props) {
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [marking, setMarking] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const resp = await authFetch('/api/notifications');
      if (!resp.ok) return;
      const json = await resp.json();
      setItems((json.notifications || []) as NotificationItem[]);
      onUnreadCountChange(Number(json.unreadCount ?? 0));
    } catch {
      // silent refresh failure
    } finally {
      setLoading(false);
    }
  }, [onUnreadCountChange]);

  useEffect(() => {
    void loadNotifications();
    const timer = window.setInterval(() => {
      if (navigator.onLine) {
        void loadNotifications();
      }
    }, 60_000);
    return () => window.clearInterval(timer);
  }, [loadNotifications]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const handleToggle = () => {
    const next = !open;
    setOpen(next);
    if (next) void loadNotifications();
  };

  const handleReadAll = async () => {
    setMarking(true);
    try {
      const resp = await authFetch('/api/notifications/read-all', { method: 'POST' });
      if (resp.ok) {
        setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
        onUnreadCountChange(0);
      }
    } finally {
      setMarking(false);
    }
  };

  const filtered = filter === 'unread' ? items.filter((n) => !n.isRead) : items;

  const mapTargetTab = (n: NotificationItem): MvpTab | null => {
    const cat = (n.category || n.title || '').toLowerCase();
    if (cat.includes('po') || cat.includes('procurement') || cat.includes('invoice') || cat.includes('pr')) {
      return 'procurement';
    }
    if (cat.includes('stok') || cat.includes('batch') || cat.includes('inventory')) {
      return 'inventory';
    }
    if (cat.includes('payroll') || cat.includes('gaji')) {
      return 'payroll';
    }
    if (cat.includes('approval') || cat.includes('persetujuan')) {
      return 'approvals';
    }
    return canViewApprovals ? 'approvals' : null;
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={handleToggle}
        className={`relative inline-flex items-center justify-center w-8 h-8 rounded-md transition-colors cursor-pointer ${
          open
            ? 'bg-[#EBF4FF] text-[#0064D9]'
            : 'text-[#435A70] hover:bg-[#EAEFF4] hover:text-[#0064D9]'
        }`}
        title="Pusat Notifikasi"
        aria-label="Pusat Notifikasi"
        aria-expanded={open}
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute top-0.5 right-0.5 min-w-[15px] h-[15px] px-1 rounded-full bg-[#AA0808] text-white text-[9.5px] font-bold flex items-center justify-center tabular-nums">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-1.5 w-[340px] max-w-[90vw] bg-white rounded-xl border border-[#CBD5E1] shadow-[0_12px_32px_rgba(29,45,62,0.16)] overflow-hidden z-40">
          <div className="px-3.5 py-2.5 border-b border-[#E2E8F0] flex items-center justify-between gap-2">
            <div>
              <p className="text-[12.5px] font-bold text-[#1D2D3E]">Pusat Notifikasi</p>
              <p className="text-[10.5px] text-[#556B82]">
                {unreadCount > 0 ? `${unreadCount} belum dibaca` : 'Semua notifikasi telah dibaca'}
              </p>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => void loadNotifications()}
                disabled={loading}
                className="p-1.5 rounded text-[#556B82] hover:bg-[#EAEFF4] hover:text-[#1D2D3E] cursor-pointer disabled:opacity-50"
                title="Muat ulang notifikasi"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              </button>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={() => void handleReadAll()}
                  disabled={marking}
                  className="inline-flex items-center gap-1 px-2 py-1 text-[10.5px] font-semibold text-[#0064D9] hover:bg-[#EBF4FF] rounded cursor-pointer disabled:opacity-50"
                >
                  <CheckCheck className="w-3 h-3" />
                  Baca Semua
                </button>
              )}
            </div>
          </div>

          <div className="px-3 py-1.5 bg-[#F8FAFC] border-b border-[#E2E8F0] flex items-center gap-1">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`px-2 py-0.5 text-[11px] font-semibold rounded cursor-pointer ${
                filter === 'all'
                  ? 'bg-white text-[#0052B3] border border-[#CBD5E1]'
                  : 'text-[#556B82] hover:text-[#1D2D3E]'
              }`}
            >
              Semua ({items.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter('unread')}
              className={`px-2 py-0.5 text-[11px] font-semibold rounded cursor-pointer ${
                filter === 'unread'
                  ? 'bg-white text-[#0052B3] border border-[#CBD5E1]'
                  : 'text-[#556B82] hover:text-[#1D2D3E]'
              }`}
            >
              Belum Dibaca ({items.filter((n) => !n.isRead).length})
            </button>
          </div>

          <div className="max-h-72 overflow-y-auto divide-y divide-[#EAEFF4]">
            {filtered.length === 0 ? (
              <p className="py-8 px-4 text-center text-xs text-[#556B82]">
                {filter === 'unread'
                  ? 'Tidak ada notifikasi belum dibaca.'
                  : 'Belum ada notifikasi sistem.'}
              </p>
            ) : (
              filtered.slice(0, 20).map((n) => {
                const isCritical =
                  n.severity === 'critical' || n.severity === 'error' || n.severity === 'high';
                const isWarn = n.severity === 'warning' || n.severity === 'medium';
                const targetTab = mapTargetTab(n);
                return (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => {
                      if (targetTab) {
                        onNavigate(targetTab);
                        setOpen(false);
                      }
                    }}
                    className={`w-full text-left px-3.5 py-2.5 flex items-start gap-2.5 transition-colors cursor-pointer ${
                      n.isRead
                        ? 'bg-white hover:bg-[#F8FAFC]'
                        : 'bg-[#F0F7FF] hover:bg-[#E5F1FF]'
                    }`}
                  >
                    <div
                      className={`mt-0.5 w-6 h-6 rounded-md flex items-center justify-center shrink-0 ${
                        isCritical
                          ? 'bg-[#FFF2F2] text-[#AA0808]'
                          : isWarn
                            ? 'bg-[#FFF7EE] text-[#B44B00]'
                            : 'bg-[#EBF4FF] text-[#0064D9]'
                      }`}
                    >
                      {isCritical || isWarn ? (
                        <AlertTriangle className="w-3.5 h-3.5" />
                      ) : (
                        <Info className="w-3.5 h-3.5" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <p className="text-[11.5px] font-bold text-[#1D2D3E] leading-snug">
                        {n.title}
                      </p>
                      <p className="text-[11px] text-[#435A70] leading-snug line-clamp-2">
                        {n.message}
                      </p>
                      <p className="text-[10px] text-[#556B82] tabular-nums">
                        {formatDateTime(n.createdAt)}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {canViewApprovals && (
            <button
              type="button"
              onClick={() => {
                onNavigate('approvals');
                setOpen(false);
              }}
              className="w-full px-3.5 py-2 bg-[#F8FAFC] border-t border-[#E2E8F0] text-[11.5px] font-semibold text-[#0064D9] hover:bg-[#EBF4FF] flex items-center justify-center gap-1 cursor-pointer"
            >
              Buka Pusat Approval &amp; Tugas
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
