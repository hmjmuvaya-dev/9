import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Command,
  CornerDownLeft,
  Database,
  LogOut,
  PanelLeftClose,
  Search,
  ShoppingCart,
  X,
} from 'lucide-react';
import type { MvpTab } from '../../types/mvp';

export interface CommandNavItem {
  id: MvpTab;
  group: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  shortcut?: string;
}

interface CommandAction {
  id: string;
  label: string;
  group: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  shortcut?: string;
  run: () => void;
}

interface Props {
  open: boolean;
  onClose: () => void;
  navItems: CommandNavItem[];
  onNavigate: (tab: MvpTab) => void;
  onOpenBlueprints: () => void;
  onToggleSidebar: () => void;
  onLockSession: () => void;
  canManageDemo?: boolean;
  onOpenDemo?: () => void;
}

export function CommandPalette({
  open,
  onClose,
  navItems,
  onNavigate,
  onOpenBlueprints,
  onToggleSidebar,
  onLockSession,
  canManageDemo,
  onOpenDemo,
}: Props) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [open]);

  const actions: CommandAction[] = useMemo(() => {
    const list: CommandAction[] = [
      {
        id: 'act-pos',
        label: 'Buka Kasir POS Cepat',
        group: 'Aksi Cepat',
        description: 'Langsung mulai transaksi penjualan baru',
        icon: ShoppingCart,
        shortcut: 'Alt+2',
        run: () => onNavigate('pos'),
      },
      {
        id: 'act-sidebar',
        label: 'Ciutkan / Perluas Sidebar',
        group: 'Aksi Cepat',
        description: 'Atur lebar navigasi kiri ruang kerja',
        icon: PanelLeftClose,
        shortcut: 'Ctrl+/',
        run: () => onToggleSidebar(),
      },
      {
        id: 'act-blueprints',
        label: 'Buka Blueprint & Dokumentasi',
        group: 'Aksi Cepat',
        description: 'Lihat arsitektur F1–F4 & spesifikasi Dev F1/5',
        icon: BookOpen,
        run: () => onOpenBlueprints(),
      },
    ];
    if (canManageDemo && onOpenDemo) {
      list.push({
        id: 'act-demo',
        label: 'Kelola Data Demo (Full Modul)',
        group: 'Aksi Cepat',
        description: 'Muat atau bersihkan dataset demo berawalan DEMO-',
        icon: Database,
        run: () => onOpenDemo(),
      });
    }
    list.push({
      id: 'act-lock',
      label: 'Kunci Sesi / Keluar',
      group: 'Aksi Cepat',
      description: 'Kunci layar ruang kerja lokal sekarang',
      icon: LogOut,
      run: () => onLockSession(),
    });
    return list;
  }, [onNavigate, onOpenBlueprints, onToggleSidebar, onLockSession, canManageDemo, onOpenDemo]);

  const combinedResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    const mappedNav = navItems.map((n) => ({
      id: `nav-${n.id}`,
      kind: 'nav' as const,
      label: n.label,
      group: n.group,
      description: `Pindah ke modul ${n.label}`,
      icon: n.icon,
      shortcut: n.shortcut,
      run: () => onNavigate(n.id),
    }));
    const mappedActions = actions.map((a) => ({
      ...a,
      kind: 'action' as const,
    }));
    const all = [...mappedActions.slice(0, 1), ...mappedNav, ...mappedActions.slice(1)];
    if (!q) return all;
    return all.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
    );
  }, [query, navItems, actions, onNavigate]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) =>
          combinedResults.length === 0 ? 0 : (prev + 1) % combinedResults.length
        );
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) =>
          combinedResults.length === 0
            ? 0
            : (prev - 1 + combinedResults.length) % combinedResults.length
        );
      } else if (e.key === 'Enter' && combinedResults[activeIndex]) {
        e.preventDefault();
        combinedResults[activeIndex].run();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, combinedResults, activeIndex, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh] px-4"
      role="dialog"
      aria-modal="true"
      aria-label="Pencarian Cepat Command Palette"
    >
      <div
        className="fixed inset-0 bg-[#1D2D3E]/45 backdrop-blur-[1px]"
        onClick={onClose}
      />
      <div className="relative w-full max-w-xl bg-white rounded-xl border border-[#CBD5E1] shadow-[0_18px_48px_rgba(29,45,62,0.22)] overflow-hidden">
        <div className="flex items-center gap-2.5 px-3.5 py-2.5 border-b border-[#E2E8F0]">
          <Search className="w-4 h-4 text-[#0064D9] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ketik nama modul, laporan, atau aksi cepat..."
            className="flex-1 text-[13px] font-medium text-[#1D2D3E] placeholder:text-[#75879A] focus:outline-none bg-transparent"
          />
          <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono font-semibold text-[#556B82] bg-[#F1F5F9] border border-[#D4DCE4] rounded">
            Esc
          </kbd>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-[#556B82] hover:text-[#1D2D3E] rounded cursor-pointer"
            aria-label="Tutup pencarian cepat"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[360px] overflow-y-auto p-1.5 space-y-0.5">
          {combinedResults.length === 0 ? (
            <p className="py-10 text-center text-xs text-[#556B82]">
              Tidak ditemukan modul atau aksi untuk &ldquo;{query}&rdquo;.
            </p>
          ) : (
            combinedResults.map((item, idx) => {
              const Icon = item.icon;
              const selected = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => {
                    item.run();
                    onClose();
                  }}
                  className={`w-full px-3 py-2 rounded-lg text-left flex items-center gap-2.5 transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#EBF4FF] text-[#0052B3]'
                      : 'text-[#1D2D3E] hover:bg-[#F3F5F8]'
                  }`}
                >
                  <div
                    className={`w-7 h-7 rounded-md flex items-center justify-center shrink-0 ${
                      selected
                        ? 'bg-[#0064D9] text-white'
                        : 'bg-[#F1F5F9] text-[#435A70]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[12.5px] font-semibold truncate">
                        {item.label}
                      </span>
                      <span className="text-[10px] font-medium text-[#556B82] shrink-0">
                        {item.group}
                      </span>
                    </div>
                    <p className="text-[10.5px] text-[#556B82] truncate">
                      {item.description}
                    </p>
                  </div>
                  {item.shortcut ? (
                    <kbd className="hidden sm:inline-flex px-1.5 py-0.5 text-[10px] font-mono font-semibold text-[#435A70] bg-white border border-[#D4DCE4] rounded shrink-0">
                      {item.shortcut}
                    </kbd>
                  ) : selected ? (
                    <ArrowRight className="w-3.5 h-3.5 text-[#0064D9] shrink-0" />
                  ) : null}
                </button>
              );
            })
          )}
        </div>

        <div className="px-3.5 py-2 bg-[#F8FAFC] border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-[#556B82]">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <kbd className="px-1 py-0.5 font-mono bg-white border border-[#D4DCE4] rounded text-[9.5px]">↑↓</kbd>
              Navigasi
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd className="px-1 py-0.5 font-mono bg-white border border-[#D4DCE4] rounded text-[9.5px]">
                <CornerDownLeft className="w-2.5 h-2.5 inline" />
              </kbd>
              Buka
            </span>
          </div>
          <span className="inline-flex items-center gap-1">
            <Command className="w-3 h-3" />
            Alt+1..5 lompat cepat
          </span>
        </div>
      </div>
    </div>
  );
}
