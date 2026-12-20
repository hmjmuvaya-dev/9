import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Banknote,
  BarChart3,
  BookMarked,
  BookOpen,
  Boxes,
  ChevronRight,
  Coffee,
  Cpu,
  Factory,
  FileText,
  Flame,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  ReceiptText,
  Search,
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
import { HorizonLogo } from '../HorizonLogo';
import { HorizonHeaderArt } from '../ui5/HorizonHeaderArt';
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
import { MvpDocAnalyzerView } from './MvpDocAnalyzerView';
import { CommandPalette } from './CommandPalette';
import { NotificationPopover } from './NotificationPopover';
import { DemoDataModal } from './DemoDataControl';

interface Props {
  onOpenBlueprints: () => void;
}

const NAV_ITEMS: {
  id: MvpTab;
  group: string;
  label: string;
  perm: string | null;
  shortcut?: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'dashboard', group: 'Operasional Inti', label: 'Dashboard Pemilik', perm: 'dashboard.view', shortcut: 'Alt+1', icon: LayoutDashboard },
  { id: 'pos', group: 'Operasional Inti', label: 'Kasir POS', perm: 'pos.sell', shortcut: 'Alt+2', icon: ShoppingCart },
  { id: 'orders', group: 'Operasional Inti', label: 'Riwayat Order & Shift', perm: 'order.view', shortcut: 'Alt+3', icon: ReceiptText },
  { id: 'products', group: 'Operasional Inti', label: 'Produk, Resep & HPP', perm: 'product.view', shortcut: 'Alt+4', icon: Coffee },
  { id: 'inventory', group: 'Supply Chain', label: 'Inventori & Ledger', perm: 'inventory.view', icon: Boxes },
  { id: 'procurement', group: 'Supply Chain', label: 'Procurement & PO', perm: 'procurement.view', icon: Truck },
  { id: 'warehouse', group: 'Supply Chain', label: 'Gudang, Batch & Transfer', perm: 'inventory.view', icon: Warehouse },
  { id: 'production', group: 'Produksi & Mutu', label: 'Produksi & QC', perm: 'production.view', icon: Factory },
  { id: 'hr', group: 'SDM & Shift', label: 'HRIS & Shift', perm: 'hr.view', icon: Users },
  { id: 'approvals', group: 'Kontrol & Tugas', label: 'Approval, Tugas & Checklist', perm: 'approval.view', shortcut: 'Alt+5', icon: ShieldCheck },
  { id: 'accounting', group: 'Enterprise (Fase 3)', label: 'Akuntansi & Buku Besar', perm: 'accounting.view', icon: BookMarked },
  { id: 'payroll', group: 'Enterprise (Fase 3)', label: 'Payroll & Kompensasi', perm: 'payroll.view', icon: Banknote },
  { id: 'crm', group: 'Enterprise (Fase 3)', label: 'CRM, Loyalty & Promo', perm: 'crm.view', icon: Award },
  { id: 'roastery', group: 'Enterprise (Fase 3)', label: 'Roastery Management', perm: 'roastery.manage', icon: Flame },
  { id: 'bi', group: 'Enterprise (Fase 3)', label: 'Multi-Outlet & BI', perm: 'bi.view', icon: BarChart3 },
  { id: 'financial_control', group: 'Enterprise & Lanjutan', label: 'Financial Control (M23)', perm: 'financial_control.view', icon: TrendingUp },
  { id: 'channels_training', group: 'Enterprise & Lanjutan', label: 'Channels & Training', perm: 'channels.manage', icon: GraduationCap },
  { id: 'advanced_platform', group: 'Enterprise & Lanjutan', label: 'Platform Lanjutan (F5)', perm: 'forecast.view', icon: Cpu },
  { id: 'doc_analyzer', group: 'Enterprise & Lanjutan', label: 'Analisis Dokumen & File', perm: null, icon: FileText },
  { id: 'finance', group: 'Pengaturan', label: 'Keuangan & Closing', perm: 'finance.view', icon: Wallet },
  { id: 'admin', group: 'Pengaturan', label: 'Outlet, User & Audit', perm: null, icon: Settings },
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'OP';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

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
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [bootError, setBootError] = useState<string | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [pendingCount, setPendingCount] = useState(0);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [demoModalOpen, setDemoModalOpen] = useState(false);

  const searchContainerRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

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

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
        setSearchFocused(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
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
    setUserMenuOpen(false);
    await logOut();
    setAppUser(null);
    setCompany(null);
    setOutlets([]);
    setBootError(null);
    setSessionLocked(true);
  };

  const visibleNav = useMemo(() => {
    if (!appUser) return [];
    return NAV_ITEMS.filter((n) => !n.perm || appUser.permissions.includes(n.perm));
  }, [appUser]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return visibleNav.slice(0, 8);
    return visibleNav.filter(
      (n) =>
        n.label.toLowerCase().includes(q) ||
        n.group.toLowerCase().includes(q)
    );
  }, [searchQuery, visibleNav]);

  // Global desktop keyboard shortcuts: Ctrl+K (palette), Ctrl+/ (sidebar), Alt+1..5 (quick tabs)
  useEffect(() => {
    if (!appUser || sessionLocked) return;
    const shortcutMap: Record<string, MvpTab> = {
      '1': 'dashboard',
      '2': 'pos',
      '3': 'orders',
      '4': 'products',
      '5': 'approvals',
    };
    const handleGlobalKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key === '/') {
        e.preventDefault();
        setSidebarCollapsed((prev) => !prev);
        return;
      }
      if (e.altKey && shortcutMap[e.key]) {
        const target = shortcutMap[e.key];
        if (visibleNav.some((n) => n.id === target)) {
          e.preventDefault();
          setActiveTab(target);
          setMobileMenuOpen(false);
        }
      }
    };
    window.addEventListener('keydown', handleGlobalKey);
    return () => window.removeEventListener('keydown', handleGlobalKey);
  }, [appUser, sessionLocked, visibleNav]);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F5F6F7] flex flex-col items-center justify-center gap-3 text-xs text-[#475E75]">
        <HorizonLogo className="w-9 h-9" />
        <span>Menyiapkan ruang kerja FnB Coffee BOS...</span>
      </div>
    );
  }

  if (sessionLocked) {
    return (
      <div className="min-h-screen bg-[#F3F5F8] flex flex-col items-center justify-center p-6">
        <div className="w-full max-w-[440px] sap-card overflow-hidden">
          <div className="sap-hero-header-docked px-8 pt-9 pb-7 text-center space-y-3">
            <HorizonHeaderArt />
            <div className="relative z-10 flex justify-center">
              <HorizonLogo className="w-12 h-12 shadow-lg rounded-xl" />
            </div>
            <div className="relative z-10 space-y-1">
              <h1 className="text-[22px] font-bold tracking-tight text-white">
                FnB Coffee BOS
              </h1>
              <p className="text-xs text-white/85">
                Enterprise Business Operating System · Akses Langsung Lokal
              </p>
            </div>
          </div>

          <div className="p-8 space-y-5">
            {bootError && (
              <div className="p-3 bg-[#FFF3F3] border border-[#F5C2C2] rounded-lg text-xs text-[#AA0808]">
                {bootError}
              </div>
            )}

            <form onSubmit={(e) => void handleEnterWorkspace(e)} className="space-y-4">
              {requiresPasscode && (
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[#475E75]">
                    Kode Akses Pemilik
                  </label>
                  <input
                    type="password"
                    value={passcodeInput}
                    onChange={(e) => setPasscodeInput(e.target.value)}
                    placeholder="Masukkan kode akses"
                    required
                    className="w-full px-3 py-2.5 text-sm sap-input"
                  />
                </div>
              )}
              <button
                type="submit"
                disabled={loadingProfile}
                className="w-full py-2.5 px-4 text-sm sap-btn-emphasized disabled:opacity-60 cursor-pointer"
              >
                {loadingProfile ? 'Membuka Ruang Kerja...' : 'Masuk ke Ruang Kerja'}
              </button>
            </form>

            <p className="text-xs text-[#556B82] text-center leading-relaxed">
              {requiresPasscode
                ? 'Masukkan kode akses yang dikonfigurasi pada pengaturan server.'
                : 'Masuk langsung sebagai Pemilik lokal tanpa akun email.'}
            </p>

            <div className="pt-4 border-t border-[#E5E8EC] text-center">
              <button
                type="button"
                onClick={onOpenBlueprints}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0064D9] hover:text-[#004FB3] hover:underline cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" />
                Buka Dokumentasi Blueprint (F1–F4 & Dev F1/5)
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (loadingProfile || (!appUser && !bootError)) {
    return (
      <div className="min-h-screen bg-[#F5F6F7] flex flex-col items-center justify-center gap-3 text-xs text-[#475E75]">
        <HorizonLogo className="w-9 h-9" />
        <span>Memuat profil operasional dan data outlet...</span>
      </div>
    );
  }

  if (bootError || !appUser) {
    return (
      <div className="min-h-screen bg-[#F5F6F7] flex items-center justify-center p-6">
        <div className="w-full max-w-md sap-card p-6 space-y-4 text-center">
          <p className="text-sm font-semibold text-[#AA0808]">Gagal memuat ruang kerja</p>
          <p className="text-xs text-[#475E75]">{bootError}</p>
          <div className="flex gap-2 justify-center">
            <button type="button" onClick={() => void handleEnterWorkspace()} className="px-4 py-2 text-xs sap-btn-emphasized cursor-pointer">
              Coba Lagi
            </button>
            <button type="button" onClick={() => void handleLockSession()} className="px-4 py-2 text-xs sap-btn-default cursor-pointer">
              Kunci Sesi
            </button>
          </div>
        </div>
      </div>
    );
  }

  const activeOutlet = outlets.find((o) => o.id === activeOutletId) || outlets[0] || null;
  const currentNav = visibleNav.find((n) => n.id === activeTab) || visibleNav[0];
  const groups = Array.from(new Set(visibleNav.map((n) => n.group)));
  const userInitials = getInitials(appUser.fullName);

  const navigateToTab = (tab: MvpTab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
    setSearchFocused(false);
    setSearchQuery('');
  };

  const renderNavContent = (collapsed: boolean) => (
    <div className="flex flex-col h-full">
      <div className="px-2.5 pt-2.5 pb-2 border-b border-[#E5E8EC] space-y-1.5 shrink-0">
        {!collapsed ? (
          <>
            <button
              type="button"
              onClick={onOpenBlueprints}
              className="w-full h-8 px-2.5 text-[11.5px] font-semibold rounded-md border border-[#D5DADD] bg-[#F3F5F8] hover:bg-[#EBF4FF] hover:border-[#8FC2FA] hover:text-[#0052B3] text-[#435A70] flex items-center justify-between transition-colors cursor-pointer whitespace-nowrap"
            >
              <span className="truncate">Blueprint & Docs</span>
              <BookOpen className="w-3.5 h-3.5 shrink-0" />
            </button>
            {outlets.length > 0 && (
              <div className="lg:hidden">
                <select
                  value={activeOutlet?.id || ''}
                  onChange={(e) => setActiveOutletId(Number(e.target.value))}
                  aria-label="Pilih Outlet Aktif"
                  className="w-full h-8 px-2 text-xs sap-input"
                >
                  {outlets.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.code} · {o.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </>
        ) : (
          <button
            type="button"
            onClick={onOpenBlueprints}
            title="Blueprint & Docs"
            aria-label="Blueprint & Docs"
            className="w-8 h-8 mx-auto rounded-md border border-[#D5DADD] bg-[#F3F5F8] hover:bg-[#EBF4FF] hover:border-[#8FC2FA] hover:text-[#0052B3] text-[#435A70] flex items-center justify-center transition-colors cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto px-2 py-2.5 space-y-3">
        {groups.map((group) => (
          <div key={group} className="space-y-0.5">
            {!collapsed && (
              <p className="px-2.5 pb-0.5 text-[10.5px] font-semibold text-[#556B82]">
                {group}
              </p>
            )}
            {visibleNav
              .filter((item) => item.group === group)
              .map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    title={collapsed ? item.label : undefined}
                    onClick={() => navigateToTab(item.id)}
                    className={`w-full flex items-center rounded-md transition-colors cursor-pointer ${
                      collapsed
                        ? 'justify-center h-8 w-8 mx-auto'
                        : 'gap-2 px-2.5 py-1.5 text-[12px]'
                    } ${
                      active
                        ? 'bg-[#EBF4FF] text-[#0052B3] font-semibold border border-[#A6D0FB]'
                        : 'text-[#1D2D3E] hover:bg-[#EAEFF4] font-medium border border-transparent'
                    }`}
                  >
                    <Icon
                      className={`w-3.5 h-3.5 shrink-0 ${
                        active ? 'text-[#0064D9]' : 'text-[#435A70]'
                      }`}
                    />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </button>
                );
              })}
          </div>
        ))}
      </nav>

      <div className={`border-t border-[#E5E8EC] shrink-0 ${collapsed ? 'p-1.5' : 'px-3 py-2.5'}`}>
        {!collapsed ? (
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11.5px] font-semibold text-[#1D2D3E] truncate">{appUser.fullName}</p>
              <p className="text-[10.5px] text-[#556B82] truncate">{appUser.roleName}</p>
            </div>
            <button
              type="button"
              onClick={() => void handleLockSession()}
              title="Kunci Sesi"
              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-[#435A70] hover:text-[#AA0808] hover:bg-[#FFF2F2] rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <LogOut className="w-3 h-3" />
              Keluar
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => void handleLockSession()}
            title="Kunci Sesi"
            aria-label="Kunci Sesi"
            className="w-8 h-8 mx-auto rounded-md flex items-center justify-center text-[#435A70] hover:text-[#AA0808] hover:bg-[#FFF2F2] transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#F3F5F8] text-[#1D2D3E]">
      {/* SAP Fiori Horizon UI5 Compact ShellBar (48px) */}
      <header className="sticky top-0 z-30 h-12 sap-shellbar px-3 md:px-4 flex items-center justify-between gap-3 shrink-0">
        {/* Zone 1: Menu toggle + Horizon Logo + Wordmark */}
        <div className="flex items-center gap-2 min-w-0 shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="lg:hidden p-1.5 rounded-md text-[#435A70] hover:bg-[#EAEFF4] hover:text-[#1D2D3E] cursor-pointer"
            aria-label="Buka navigasi"
          >
            <Menu className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setSidebarCollapsed((prev) => !prev)}
            className="hidden lg:inline-flex p-1.5 rounded-md text-[#435A70] hover:bg-[#EAEFF4] hover:text-[#1D2D3E] transition-colors cursor-pointer"
            title={sidebarCollapsed ? 'Perluas Navigasi' : 'Ciutkan Navigasi'}
            aria-label={sidebarCollapsed ? 'Perluas Navigasi' : 'Ciutkan Navigasi'}
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>

          <button
            type="button"
            onClick={() => navigateToTab(visibleNav[0]?.id || 'dashboard')}
            className="flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
          >
            <HorizonLogo className="w-6 h-6 shrink-0" />
            <span className="text-[14px] font-bold tracking-tight text-[#1D2D3E]">
              FnB Coffee BOS
            </span>
          </button>

          <div className="hidden xl:flex items-center gap-1.5 pl-2.5 ml-1 border-l border-[#CBD5E1] text-[11.5px] text-[#556B82] whitespace-nowrap">
            <span>{currentNav?.group || 'Operasional'}</span>
            <ChevronRight className="w-3 h-3 text-[#75879A]" aria-hidden="true" />
            <span className="font-semibold text-[#1D2D3E]">{currentNav?.label}</span>
          </div>
        </div>

        {/* Zone 2: Integrated Compact UI5 Command Search */}
        <div
          ref={searchContainerRef}
          className="hidden md:block relative flex-1 max-w-sm min-w-0"
        >
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#556B82] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onFocus={() => setSearchFocused(true)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchFocused(true);
              }}
              placeholder="Cari modul atau perintah..."
              aria-label="Cari modul"
              className="w-full h-8 pl-8 pr-16 text-xs bg-[#F3F5F8] border border-[#BCC6D1] hover:border-[#0064D9] focus:bg-white focus:border-[#0064D9] focus:outline-none focus:ring-2 focus:ring-[#0064D9]/15 rounded-full text-[#1D2D3E] placeholder:text-[#556B82] transition-colors"
            />
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              title="Buka Command Palette (Ctrl+K)"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 px-1.5 py-0.5 text-[10px] font-mono font-semibold text-[#556B82] bg-white border border-[#D4DCE4] rounded-full hover:border-[#0064D9] hover:text-[#0064D9] cursor-pointer"
            >
              Ctrl+K
            </button>
          </div>

          {searchFocused && (
            <div className="absolute left-0 right-0 mt-1 bg-white rounded-lg border border-[#D4DCE4] shadow-[0_8px_24px_rgba(29,45,62,0.14)] overflow-hidden z-40">
              <div className="px-3 py-1.5 border-b border-[#EAEFF4] flex items-center justify-between text-[11px] font-semibold text-[#556B82]">
                <span>{searchQuery.trim() ? 'Hasil Pencarian' : 'Akses Cepat Modul'}</span>
                <span className="tabular-nums">{searchResults.length} modul</span>
              </div>
              <div className="max-h-64 overflow-y-auto py-1">
                {searchResults.length === 0 ? (
                  <p className="px-3 py-3 text-xs text-[#556B82] text-center">
                    Tidak ada modul yang cocok.
                  </p>
                ) : (
                  searchResults.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => navigateToTab(item.id)}
                        className="w-full px-3 py-1.5 text-left flex items-center gap-2 hover:bg-[#EBF4FF] transition-colors cursor-pointer"
                      >
                        <Icon className="w-3.5 h-3.5 text-[#0064D9] shrink-0" />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-[#1D2D3E] truncate">
                            {item.label}
                          </p>
                          <p className="text-[10.5px] text-[#556B82] truncate">{item.group}</p>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>

        {/* Zone 3: Compact Outlet Selector + Status + Notifications + User Avatar */}
        <div className="flex items-center gap-1.5 shrink-0">
          {outlets.length > 0 && (
            <select
              value={activeOutlet?.id || ''}
              onChange={(e) => setActiveOutletId(Number(e.target.value))}
              aria-label="Pilih Outlet Aktif"
              className="hidden lg:block h-8 max-w-[185px] px-2 text-xs font-medium sap-input cursor-pointer"
            >
              {outlets.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.code} · {o.name}
                </option>
              ))}
            </select>
          )}

          <div
            className={`hidden sm:inline-flex items-center gap-1 px-1.5 text-[11.5px] font-semibold whitespace-nowrap ${
              isOnline ? 'text-[#256F3A]' : 'text-[#B44B00]'
            }`}
            title={isOnline ? 'Terhubung ke server' : 'Mode offline POS aktif'}
          >
            {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
            <span>{isOnline ? 'Online' : 'Offline'}</span>
            {pendingCount > 0 && (
              <span className="tabular-nums text-[#B44B00]">· {pendingCount}</span>
            )}
          </div>

          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            className="md:hidden inline-flex items-center justify-center w-8 h-8 rounded-md text-[#435A70] hover:bg-[#EAEFF4] hover:text-[#0064D9] cursor-pointer"
            title="Cari cepat (Ctrl+K)"
            aria-label="Cari cepat"
          >
            <Search className="w-4 h-4" />
          </button>

          <NotificationPopover
            unreadCount={unreadNotifications}
            onUnreadCountChange={setUnreadNotifications}
            onNavigate={navigateToTab}
            canViewApprovals={appUser.permissions.includes('approval.view')}
          />

          <div ref={userMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setUserMenuOpen((prev) => !prev)}
              className="w-8 h-8 rounded-full bg-[#EBF4FF] border border-[#9EC8F8] text-[#0052B3] text-[11px] font-bold flex items-center justify-center hover:bg-[#DCEEFF] transition-colors cursor-pointer"
              title={appUser.fullName}
              aria-label="Menu Pengguna"
            >
              {userInitials}
            </button>

            {userMenuOpen && (
              <div className="absolute right-0 mt-1 w-56 bg-white rounded-lg border border-[#D4DCE4] shadow-[0_8px_24px_rgba(29,45,62,0.14)] overflow-hidden z-40">
                <div className="px-3.5 py-2.5 border-b border-[#EAEFF4]">
                  <p className="text-xs font-bold text-[#1D2D3E] truncate">
                    {appUser.fullName}
                  </p>
                  <p className="text-[11px] text-[#556B82] truncate">{appUser.roleName}</p>
                  {company?.name && (
                    <p className="text-[10.5px] text-[#556B82] truncate">{company.name}</p>
                  )}
                </div>
                <div className="p-1 space-y-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setUserMenuOpen(false);
                      onOpenBlueprints();
                    }}
                    className="w-full px-2.5 py-1.5 text-left text-xs font-medium text-[#1D2D3E] hover:bg-[#EAEFF4] rounded-md flex items-center gap-2 cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-[#435A70]" />
                    Buka Blueprint & Docs
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleLockSession()}
                    className="w-full px-2.5 py-1.5 text-left text-xs font-medium text-[#AA0808] hover:bg-[#FFF2F2] rounded-md flex items-center gap-2 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Kunci Sesi
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* UI5 Compact ToolPage Body */}
      <div className="flex flex-1 min-h-0">
        <aside
          className={`hidden lg:flex lg:flex-col shrink-0 bg-white border-r border-[#D4DCE4] sticky top-12 h-[calc(100vh-3rem)] transition-[width] duration-150 z-20 ${
            sidebarCollapsed ? 'w-14' : 'w-56'
          }`}
        >
          {renderNavContent(sidebarCollapsed)}
        </aside>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div
              className="fixed inset-0 bg-[#1D2D3E]/40"
              onClick={() => setMobileMenuOpen(false)}
            />
            <div className="relative w-64 max-w-[85vw] bg-white h-full border-r border-[#D4DCE4] flex flex-col shadow-xl">
              <div className="px-3.5 h-12 flex items-center justify-between border-b border-[#E5E8EC]">
                <div className="flex items-center gap-2">
                  <HorizonLogo className="w-5 h-5" />
                  <span className="text-[13px] font-bold text-[#1D2D3E]">FnB Coffee BOS</span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1 rounded-md text-[#435A70] hover:bg-[#EAEFF4] cursor-pointer"
                  aria-label="Tutup menu"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {renderNavContent(false)}
            </div>
          </div>
        )}

        <main className="flex-1 min-w-0 p-3 md:p-4 max-w-[1480px] w-full mx-auto space-y-3.5">
          {activeTab !== 'dashboard' && activeTab !== 'doc_analyzer' && (
            <div className="sap-banner-strip px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
              <HorizonHeaderArt />
              <div className="relative z-10 flex items-center gap-2.5 min-w-0">
                <div className="w-7 h-7 rounded-md bg-white/16 border border-white/25 flex items-center justify-center text-white shrink-0">
                  {currentNav ? <currentNav.icon className="w-3.5 h-3.5" /> : <LayoutDashboard className="w-3.5 h-3.5" />}
                </div>
                <div className="min-w-0 flex flex-wrap items-baseline gap-x-2">
                  <p className="text-[13.5px] font-bold tracking-tight text-white truncate">
                    {currentNav?.label}
                  </p>
                  <p className="text-[11px] font-medium text-white/75 truncate">
                    {currentNav?.group || 'Operasional'}
                    {company?.name ? ` · ${company.name}` : ''}
                  </p>
                </div>
              </div>
              {activeOutlet && (
                <p className="relative z-10 text-[11px] font-semibold text-white/90 tabular-nums shrink-0">
                  {activeOutlet.code} · {activeOutlet.name}
                </p>
              )}
            </div>
          )}

          {!activeOutlet && activeTab !== 'admin' ? (
            <div className="sap-card p-10 text-center text-xs text-[#556B82]">
              Akun Anda belum ditugaskan ke outlet mana pun. Hubungi Pemilik/Admin untuk penugasan outlet.
            </div>
          ) : (
            <>
              {activeTab === 'dashboard' && (
                <MvpDashboardView
                  outlets={outlets}
                  activeOutletId={activeOutlet?.id ?? null}
                  onNavigate={setActiveTab}
                  onRefreshContext={() => void loadProfile()}
                  canManageDemo={appUser.permissions.includes('outlet.manage')}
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
                <MvpProcurementView user={appUser} outlet={activeOutlet} company={company} />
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
              {activeTab === 'payroll' && <MvpPayrollView user={appUser} company={company} />}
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
              {activeTab === 'channels_training' && <MvpChannelsTrainingView />}
              {activeTab === 'advanced_platform' && <MvpAdvancedPlatformView />}
              {activeTab === 'doc_analyzer' && <MvpDocAnalyzerView />}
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

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        navItems={visibleNav}
        onNavigate={navigateToTab}
        onOpenBlueprints={onOpenBlueprints}
        onToggleSidebar={() => setSidebarCollapsed((prev) => !prev)}
        onLockSession={() => void handleLockSession()}
        canManageDemo={appUser.permissions.includes('outlet.manage')}
        onOpenDemo={() => setDemoModalOpen(true)}
      />

      <DemoDataModal
        open={demoModalOpen}
        onClose={() => setDemoModalOpen(false)}
        canManage={appUser.permissions.includes('outlet.manage')}
        onDataChanged={() => {
          void loadProfile();
        }}
      />
    </div>
  );
}
