import { useCallback, useEffect, useState } from 'react';
import {
  Award,
  Banknote,
  BarChart3,
  Bell,
  BookMarked,
  BookOpen,
  Boxes,
  Coffee,
  Cpu,
  Factory,
  Flame,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  ReceiptText,
  Settings,
  ShieldCheck,
  ShoppingCart,
  TrendingUp,
  Truck,
  Users,
  Wallet,
  Warehouse,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import {
  authFetch,
  ensureLocalSession,
  getAuthMode,
  hasActiveSession,
  logOut,
} from '../../lib/firebase';
import { listOfflineOrders, syncPendingOfflineOrders } from '../../lib/offlinePos';
import type { MvpCompany, MvpOutlet, MvpTab, MvpUser } from '../../types/mvp';
import { MvpDashboardView } from './MvpDashboardView';
import { MvpPosView } from './MvpPosView';
import { MvpOrdersView } from './MvpOrdersView';
import { MvpProductsRecipesView } from './MvpProductsRecipesView';
import { MvpInventoryView } from './MvpInventoryView';
import { MvpFinanceView } from './MvpFinanceView';
import { MvpAdminView } from './MvpAdminView';
import { MvpProcurementView } from './phase2/MvpProcurementView';
import { MvpWarehouseView } from './phase2/MvpWarehouseView';
import { MvpProductionQcView } from './phase2/MvpProductionQcView';
import { MvpHrWorkforceView } from './phase2/MvpHrWorkforceView';
import { MvpApprovalsOpsView } from './phase2/MvpApprovalsOpsView';
import { MvpAccountingView } from './phase3/MvpAccountingView';
import { MvpPayrollView } from './phase3/MvpPayrollView';
import { MvpCrmLoyaltyView } from './phase3/MvpCrmLoyaltyView';
import { MvpRoasteryView } from './phase3/MvpRoasteryView';
import { MvpBiMultiOutletView } from './phase3/MvpBiMultiOutletView';
import { MvpFinancialControlView } from './phase4/MvpFinancialControlView';
import { MvpChannelsTrainingView } from './phase4/MvpChannelsTrainingView';
import { MvpAdvancedPlatformView } from './phase4/MvpAdvancedPlatformView';

interface Props {
  onOpenBlueprints: () => void;
}

const NAV_ITEMS: {
  id: MvpTab;
  group: string;
  label: string;
  perm: string | null;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'dashboard', group: 'Operasional Inti', label: 'Dashboard Pemilik', perm: 'dashboard.view', icon: LayoutDashboard },
  { id: 'pos', group: 'Operasional Inti', label: 'Kasir POS', perm: 'pos.sell', icon: ShoppingCart },
  { id: 'orders', group: 'Operasional Inti', label: 'Riwayat Order & Shift', perm: 'order.view', icon: ReceiptText },
  { id: 'products', group: 'Operasional Inti', label: 'Produk, Resep & HPP', perm: 'product.view', icon: Coffee },
  { id: 'inventory', group: 'Supply Chain', label: 'Inventori & Ledger', perm: 'inventory.view', icon: Boxes },
  { id: 'procurement', group: 'Supply Chain', label: 'Procurement & PO', perm: 'procurement.view', icon: Truck },
  { id: 'warehouse', group: 'Supply Chain', label: 'Gudang, Batch & Transfer', perm: 'inventory.view', icon: Warehouse },
  { id: 'production', group: 'Produksi & Mutu', label: 'Produksi & QC', perm: 'production.view', icon: Factory },
  { id: 'hr', group: 'SDM & Shift', label: 'HRIS & Shift', perm: 'hr.view', icon: Users },
  { id: 'approvals', group: 'Kontrol & Tugas', label: 'Approval, Tugas & Checklist', perm: 'approval.view', icon: ShieldCheck },
  { id: 'accounting', group: 'Enterprise (Fase 3)', label: 'Akuntansi & Buku Besar', perm: 'accounting.view', icon: BookMarked },
  { id: 'payroll', group: 'Enterprise (Fase 3)', label: 'Payroll & Kompensasi', perm: 'payroll.view', icon: Banknote },
  { id: 'crm', group: 'Enterprise (Fase 3)', label: 'CRM, Loyalty & Promo', perm: 'crm.view', icon: Award },
  { id: 'roastery', group: 'Enterprise (Fase 3)', label: 'Roastery Management', perm: 'roastery.manage', icon: Flame },
  { id: 'bi', group: 'Enterprise (Fase 3)', label: 'Multi-Outlet & BI', perm: 'bi.view', icon: BarChart3 },
  { id: 'financial_control', group: 'Enterprise & Lanjutan', label: 'Financial Control (M23)', perm: 'financial_control.view', icon: TrendingUp },
  { id: 'channels_training', group: 'Enterprise & Lanjutan', label: 'Channels & Training', perm: 'channels.manage', icon: GraduationCap },
  { id: 'advanced_platform', group: 'Enterprise & Lanjutan', label: 'Platform Lanjutan (F5)', perm: 'forecast.view', icon: Cpu },
  { id: 'finance', group: 'Pengaturan', label: 'Keuangan & Closing', perm: 'finance.view', icon: Wallet },
  { id: 'admin', group: 'Pengaturan', label: 'Outlet, User & Audit', perm: null, icon: Settings },
];

export function MvpWorkspace({ onOpenBlueprints }: Props) {
  const [authReady, setAuthReady] = useState(false);
  const [sessionLocked, setSessionLocked] = useState(false);
  const [requiresPasscode, setRequiresPasscode] = useState(false);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [appUser, setAppUser] = useState<MvpUser | null>(null);
  const [company, setCompany] = useState<MvpCompany | null>(null);
  const [outlets, setOutlets] = useState<MvpOutlet[]>([]);
  const [activeOutletId, setActiveOutletId] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<MvpTab>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [bootError, setBootError] = useState<string | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [pendingCount, setPendingCount] = useState(0);
  const [unreadNotifications, setUnreadNotifications] = useState(0);

  const loadProfile = useCallback(async () => {
    setLoadingProfile(true);
    setBootError(null);
    try {
      const resp = await authFetch('/api/me');
      const json = await resp.json();
      if (!resp.ok) {
        throw new Error(json.error || 'Gagal memuat profil pengguna.');
      }
      setAppUser(json.user);
      setCompany(json.company);
      const outList = (json.outlets || []) as MvpOutlet[];
      setOutlets(outList);
      setActiveOutletId((prev) => (prev && outList.some((o) => o.id === prev) ? prev : outList[0]?.id ?? null));

      // Default tab to first permitted screen
      if (!json.user.permissions.includes('dashboard.view') && json.user.permissions.includes('pos.sell')) {
        setActiveTab('pos');
      }
    } catch (err) {
      setBootError(err instanceof Error ? err.message : 'Gagal terhubung ke server.');
    } finally {
      setLoadingProfile(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const bootstrap = async () => {
      try {
        const mode = await getAuthMode();
        if (!active) return;
        setRequiresPasscode(mode.requiresPasscode);
        if (mode.requiresPasscode) {
          setSessionLocked(true);
          setAuthReady(true);
          return;
        }
        await ensureLocalSession();
        if (!active) return;
        setSessionLocked(false);
        setAuthReady(true);
        await loadProfile();
      } catch (err) {
        if (!active) return;
        setBootError(err instanceof Error ? err.message : 'Gagal terhubung ke server.');
        setSessionLocked(true);
        setAuthReady(true);
      }
    };
    void bootstrap();
    return () => {
      active = false;
    };
  }, [loadProfile]);

  // Monitor online/offline state and auto-sync offline POS queue upon reconnect
  useEffect(() => {
    const refreshPending = async () => {
      const items = await listOfflineOrders();
      setPendingCount(items.filter((i) => i.status !== 'synced').length);
    };
    void refreshPending();

    const handleOnline = () => {
      setIsOnline(true);
      if (hasActiveSession()) {
        void syncPendingOfflineOrders().then(() => refreshPending());
      }
    };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const handleEnterWorkspace = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setBootError(null);
    setLoadingProfile(true);
    try {
      await ensureLocalSession(requiresPasscode ? passcodeInput.trim() : undefined);
      setPasscodeInput('');
      setSessionLocked(false);
      await loadProfile();
    } catch (err) {
      setBootError(err instanceof Error ? err.message : 'Gagal membuka ruang kerja.');
      setLoadingProfile(false);
    }
  };

  const handleLockSession = async () => {
    await logOut();
    setAppUser(null);
    setCompany(null);
    setOutlets([]);
    setBootError(null);
    setSessionLocked(true);
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F7F8FA] flex items-center justify-center text-xs text-[#6E7687]">
        Menyiapkan ruang kerja tanpa login email...
      </div>
    );
  }

  if (sessionLocked) {
    return (
      <div className="min-h-screen bg-[#F7F8FA] flex flex-col items-center justify-center p-6">
        <div className="w-full max-w-md bg-white border border-[#E4E7EC] rounded-lg p-8 space-y-6">
          <div className="space-y-2 text-center">
            <div className="w-11 h-11 rounded-lg bg-[#F7F1EC] text-[#6F3E1D] flex items-center justify-center mx-auto">
              <Coffee className="w-5 h-5" />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-[#17191C]">
              FnB Coffee BOS
            </h1>
            <p className="text-xs text-[#6E7687]">
              Akses Langsung Ruang Kerja · Tanpa Login Email
            </p>
          </div>

          {bootError && (
            <div className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-md text-xs text-[#B91C1C]">
              {bootError}
            </div>
          )}

          <form onSubmit={(e) => void handleEnterWorkspace(e)} className="space-y-3">
            {requiresPasscode && (
              <div className="space-y-1">
                <label className="block text-[11px] font-medium text-[#525866]">
                  Kode Akses Pemilik
                </label>
                <input
                  type="password"
                  value={passcodeInput}
                  onChange={(e) => setPasscodeInput(e.target.value)}
                  placeholder="Masukkan kode akses"
                  required
                  className="w-full px-3 py-2 text-xs border border-[#E4E7EC] rounded-md focus:outline-none focus:border-[#6F3E1D]"
                />
              </div>
            )}
            <button
              type="submit"
              disabled={loadingProfile}
              className="w-full py-2.5 px-4 text-xs font-semibold text-white bg-[#6F3E1D] hover:bg-[#583015] disabled:opacity-60 rounded-md cursor-pointer transition-colors"
            >
              {loadingProfile ? 'Membuka Ruang Kerja...' : 'Masuk ke Ruang Kerja'}
            </button>
          </form>

          <p className="text-[11px] text-[#6E7687] text-center leading-relaxed">
            {requiresPasscode
              ? 'Masukkan kode akses yang dikonfigurasi pada pengaturan server.'
              : 'Masuk langsung sebagai Pemilik lokal tanpa akun email.'}
          </p>

          <div className="pt-4 border-t border-[#E4E7EC] text-center">
            <button
              type="button"
              onClick={onOpenBlueprints}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#525866] hover:text-[#6F3E1D] cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" />
              Buka Dokumentasi Blueprint (F1–F4 & Dev F1/5)
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (loadingProfile || (!appUser && !bootError)) {
    return (
      <div className="min-h-screen bg-[#F7F8FA] flex items-center justify-center text-xs text-[#6E7687]">
        Menyiapkan ruang kerja operasional...
      </div>
    );
  }

  if (bootError || !appUser) {
    return (
      <div className="min-h-screen bg-[#F7F8FA] flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-white border border-[#E4E7EC] rounded-lg p-6 space-y-4 text-center">
          <p className="text-sm font-semibold text-[#B91C1C]">Gagal memuat ruang kerja</p>
          <p className="text-xs text-[#525866]">{bootError}</p>
          <div className="flex gap-2 justify-center">
            <button type="button" onClick={() => void handleEnterWorkspace()} className="px-4 py-2 text-xs font-semibold text-white bg-[#6F3E1D] rounded-md cursor-pointer">
              Coba Lagi
            </button>
            <button type="button" onClick={() => void handleLockSession()} className="px-4 py-2 text-xs border border-[#E4E7EC] rounded-md cursor-pointer">
              Kunci Sesi
            </button>
          </div>
        </div>
      </div>
    );
  }

  const activeOutlet = outlets.find((o) => o.id === activeOutletId) || outlets[0] || null;
  const visibleNav = NAV_ITEMS.filter((n) => !n.perm || appUser.permissions.includes(n.perm));
  const currentNav = visibleNav.find((n) => n.id === activeTab) || visibleNav[0];

  const renderSidebarContent = () => (
    <>
      <div className="px-5 h-16 flex items-center justify-between border-b border-[#E4E7EC] shrink-0">
        <div>
          <p className="text-sm font-bold tracking-tight text-[#17191C]">FnB Coffee BOS</p>
          <p className="text-[10px] text-[#6E7687] truncate max-w-[160px]">{company?.name || 'Operasional MVP'}</p>
        </div>
        <button type="button" onClick={() => setMobileMenuOpen(false)} className="lg:hidden p-1 cursor-pointer">
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-3 border-b border-[#E4E7EC] space-y-2">
        <button
          type="button"
          onClick={onOpenBlueprints}
          className="w-full py-1.5 px-2.5 text-[11px] font-medium rounded-md border border-[#E4E7EC] bg-[#F7F8FA] hover:bg-[#F2F4F7] text-[#525866] flex items-center justify-between cursor-pointer"
        >
          <span>Blueprint & Docs</span>
          <BookOpen className="w-3.5 h-3.5" />
        </button>
        {outlets.length > 0 && (
          <select
            value={activeOutlet?.id || ''}
            onChange={(e) => setActiveOutletId(Number(e.target.value))}
            className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#E4E7EC] rounded-md text-[#17191C]"
          >
            {outlets.map((o) => (
              <option key={o.id} value={o.id}>
                {o.code} · {o.name}
              </option>
            ))}
          </select>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-4">
        {Array.from(new Set(visibleNav.map((n) => n.group))).map((group) => (
          <div key={group} className="space-y-0.5">
            <p className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[#8C93A3]">
              {group}
            </p>
            {visibleNav
              .filter((item) => item.group === group)
              .map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#F7F1EC] text-[#6F3E1D]'
                        : 'text-[#525866] hover:bg-[#F2F4F7] hover:text-[#17191C]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
          </div>
        ))}
      </nav>

      <div className="p-4 border-t border-[#E4E7EC] space-y-2 text-[11px]">
        <div className="truncate">
          <p className="font-semibold text-[#17191C] truncate">{appUser.fullName}</p>
          <p className="text-[#6E7687] truncate">{appUser.roleName} · Akses Langsung</p>
        </div>
        <button
          type="button"
          onClick={() => void handleLockSession()}
          className="inline-flex items-center gap-1.5 text-[#525866] hover:text-[#B91C1C] cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          Kunci Sesi
        </button>
      </div>
    </>
  );

  return (
    <div className="min-h-screen flex bg-[#F7F8FA] text-[#17191C]">
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white border-r border-[#E4E7EC] z-30">
        {renderSidebarContent()}
      </aside>

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-[#17191C]/40" onClick={() => setMobileMenuOpen(false)} />
          <div className="relative w-72 max-w-[85vw] bg-white h-full border-r border-[#E4E7EC] flex flex-col">
            {renderSidebarContent()}
          </div>
        </div>
      )}

      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 h-16 bg-white border-b border-[#E4E7EC] px-4 md:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 text-[#525866] cursor-pointer"
              aria-label="Buka navigasi"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-xs text-[#6E7687] truncate whitespace-nowrap">
              <span>{currentNav?.group || 'Operasional'}</span>
              <span className="mx-2">/</span>
              <span className="font-semibold text-[#17191C]">{currentNav?.label}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {appUser.permissions.includes('approval.view') && (
              <button
                type="button"
                onClick={() => setActiveTab('approvals')}
                className="relative inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1 rounded-md border border-[#E4E7EC] bg-white hover:bg-[#F2F4F7] text-[#525866] cursor-pointer"
                title="Notifikasi & Approval"
              >
                <Bell className="w-3.5 h-3.5" />
                {unreadNotifications > 0 && (
                  <span className="font-semibold text-[#B45309] tabular-nums">{unreadNotifications}</span>
                )}
              </button>
            )}
            <span
              className={`inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1 rounded-md border ${
                isOnline
                  ? 'border-[#E4E7EC] text-[#0F766E] bg-white'
                  : 'border-[#FCD34D] text-[#B45309] bg-[#FFFBEB]'
              }`}
            >
              {isOnline ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
              {isOnline ? 'Online' : 'Offline'}
              {pendingCount > 0 ? ` · ${pendingCount} antrean` : ''}
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 md:p-8 max-w-[1360px] w-full mx-auto">
          {!activeOutlet && activeTab !== 'admin' ? (
            <div className="bg-white border border-[#E4E7EC] rounded-lg p-8 text-center text-xs text-[#6E7687]">
              Akun Anda belum ditugaskan ke outlet mana pun. Hubungi Pemilik/Admin untuk penugasan outlet.
            </div>
          ) : (
            <>
              {activeTab === 'dashboard' && (
                <MvpDashboardView
                  outlets={outlets}
                  activeOutletId={activeOutlet?.id ?? null}
                  onNavigate={setActiveTab}
                />
              )}
              {activeTab === 'pos' && activeOutlet && (
                <MvpPosView
                  user={appUser}
                  outlet={activeOutlet}
                  isOnline={isOnline}
                  onPendingCountChange={setPendingCount}
                />
              )}
              {activeTab === 'orders' && activeOutlet && (
                <MvpOrdersView user={appUser} outlet={activeOutlet} />
              )}
              {activeTab === 'products' && <MvpProductsRecipesView user={appUser} />}
              {activeTab === 'inventory' && activeOutlet && (
                <MvpInventoryView user={appUser} outlet={activeOutlet} />
              )}
              {activeTab === 'procurement' && activeOutlet && (
                <MvpProcurementView user={appUser} outlet={activeOutlet} />
              )}
              {activeTab === 'warehouse' && <MvpWarehouseView user={appUser} />}
              {activeTab === 'production' && activeOutlet && (
                <MvpProductionQcView user={appUser} outlet={activeOutlet} />
              )}
              {activeTab === 'hr' && activeOutlet && (
                <MvpHrWorkforceView user={appUser} outlet={activeOutlet} />
              )}
              {activeTab === 'approvals' && activeOutlet && (
                <MvpApprovalsOpsView
                  user={appUser}
                  outlet={activeOutlet}
                  onNotificationsChanged={setUnreadNotifications}
                />
              )}
              {activeTab === 'accounting' && activeOutlet && (
                <MvpAccountingView user={appUser} outlet={activeOutlet} />
              )}
              {activeTab === 'payroll' && <MvpPayrollView user={appUser} />}
              {activeTab === 'crm' && activeOutlet && (
                <MvpCrmLoyaltyView user={appUser} outlet={activeOutlet} />
              )}
              {activeTab === 'roastery' && activeOutlet && (
                <MvpRoasteryView user={appUser} outlet={activeOutlet} />
              )}
              {activeTab === 'bi' && (
                <MvpBiMultiOutletView user={appUser} outlets={outlets} />
              )}
              {activeTab === 'financial_control' && (
                <MvpFinancialControlView user={appUser} outlets={outlets} />
              )}
              {activeTab === 'channels_training' && (
                <MvpChannelsTrainingView />
              )}
              {activeTab === 'advanced_platform' && (
                <MvpAdvancedPlatformView />
              )}
              {activeTab === 'finance' && activeOutlet && (
                <MvpFinanceView user={appUser} outlet={activeOutlet} />
              )}
              {activeTab === 'admin' && (
                <MvpAdminView
                  user={appUser}
                  company={company}
                  outlets={outlets}
                  onRefreshContext={() => void loadProfile()}
                />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
