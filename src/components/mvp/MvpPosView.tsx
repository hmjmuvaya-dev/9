import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Banknote,
  CloudOff,
  Minus,
  Plus,
  Printer,
  RefreshCw,
  Search,
  ShoppingBag,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { authFetch } from '../../lib/firebase';
import {
  cachePosSnapshot,
  enqueueOfflineOrder,
  listOfflineOrders,
  readCachedCatalog,
  removeSyncedOfflineOrder,
  syncPendingOfflineOrders,
} from '../../lib/offlinePos';
import type {
  MvpCashMovement,
  MvpCatalog,
  MvpModifierOption,
  MvpOutlet,
  MvpProduct,
  MvpShift,
  MvpUser,
  OfflineQueueItem,
} from '../../types/mvp';
import { formatDateTime, formatIdr, generateUuid } from '../../utils/mvpFormat';
import {
  getSavedThermalWidth,
  printThermalReceipt,
  saveThermalWidth,
  type ThermalWidth,
} from '../../utils/printTemplates';

interface CartLine {
  key: string;
  product: MvpProduct;
  quantity: number;
  selectedOptions: MvpModifierOption[];
  notes: string;
}

interface ReceiptData {
  orderNumber: string;
  outletName: string;
  customerName?: string;
  paymentName: string;
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  grandTotal: number;
  amountTendered: number;
  changeAmount: number;
  createdAt: string;
  isOfflineQueued: boolean;
  items: { name: string; qty: number; mods: string; total: number }[];
  footer: string;
}

interface Props {
  user: MvpUser;
  outlet: MvpOutlet;
  isOnline: boolean;
  onPendingCountChange: (count: number) => void;
}

export function MvpPosView({ user, outlet, isOnline, onPendingCountChange }: Props) {
  const [catalog, setCatalog] = useState<MvpCatalog | null>(null);
  const [activeCategory, setActiveCategory] = useState<number | 'all'>('all');
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState<CartLine[]>([]);
  const [customerName, setCustomerName] = useState('');
  const [orderNotes, setOrderNotes] = useState('');
  const [discountCode, setDiscountCode] = useState('');
  const [manualDiscount, setManualDiscount] = useState('');
  const [supervisorPin, setSupervisorPin] = useState('');

  const [shift, setShift] = useState<MvpShift | null>(null);
  const [movements, setMovements] = useState<MvpCashMovement[]>([]);
  const [shiftModalOpen, setShiftModalOpen] = useState(false);
  const [openingCashInput, setOpeningCashInput] = useState(String(Number(outlet.openingCashDefault) || 500000));
  const [cashMoveType, setCashMoveType] = useState<'cash_in' | 'cash_out'>('cash_out');
  const [cashMoveAmount, setCashMoveAmount] = useState('');
  const [cashMoveCategory, setCashMoveCategory] = useState('operasional');
  const [cashMoveReason, setCashMoveReason] = useState('');
  const [actualCashInput, setActualCashInput] = useState('');
  const [varianceNote, setVarianceNote] = useState('');

  const [modProduct, setModProduct] = useState<MvpProduct | null>(null);
  const [modSelection, setModSelection] = useState<number[]>([]);
  const [modNote, setModNote] = useState('');

  const [payModalOpen, setPayModalOpen] = useState(false);
  const [selectedPmId, setSelectedPmId] = useState<number | null>(null);
  const [tenderedInput, setTenderedInput] = useState('');
  const [refNo, setRefNo] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [receipt, setReceipt] = useState<ReceiptData | null>(null);
  const [thermalWidth, setThermalWidth] = useState<ThermalWidth>(() => getSavedThermalWidth());

  const [queueOpen, setQueueOpen] = useState(false);
  const [queueItems, setQueueItems] = useState<OfflineQueueItem[]>([]);
  const [syncing, setSyncing] = useState(false);

  const refreshQueue = useCallback(async () => {
    const items = await listOfflineOrders();
    setQueueItems(items);
    onPendingCountChange(items.filter((i) => i.status !== 'synced').length);
  }, [onPendingCountChange]);

  const loadPosData = useCallback(async () => {
    try {
      if (isOnline) {
        const [catResp, shiftResp] = await Promise.all([
          authFetch('/api/catalog'),
          authFetch(`/api/shifts/current?outletId=${outlet.id}`),
        ]);
        if (catResp.ok) {
          const catJson = (await catResp.json()) as MvpCatalog;
          setCatalog(catJson);
          void cachePosSnapshot(catJson, [outlet]);
          const cashPm = catJson.paymentMethods.find((p) => p.isCash && p.isActive);
          setSelectedPmId((prev) => prev ?? cashPm?.id ?? catJson.paymentMethods[0]?.id ?? null);
        }
        if (shiftResp.ok) {
          const shJson = await shiftResp.json();
          setShift(shJson.shift || null);
          setMovements(shJson.movements || []);
        }
      } else {
        const cached = await readCachedCatalog();
        if (cached) {
          setCatalog(cached);
          const cashPm = cached.paymentMethods.find((p) => p.isCash && p.isActive);
          setSelectedPmId((prev) => prev ?? cashPm?.id ?? null);
        }
      }
    } catch {
      const cached = await readCachedCatalog();
      if (cached) setCatalog(cached);
    }
    await refreshQueue();
  }, [isOnline, outlet, refreshQueue]);

  useEffect(() => {
    void loadPosData();
  }, [loadPosData]);

  const handleSyncQueue = useCallback(async () => {
    if (!isOnline || syncing) return;
    setSyncing(true);
    setNotice(null);
    try {
      const summary = await syncPendingOfflineOrders();
      await refreshQueue();
      if (summary.attempted === 0) {
        setNotice({ type: 'ok', text: 'Tidak ada antrean transaksi offline untuk disinkronkan.' });
      } else {
        setNotice({
          type: summary.failed > 0 ? 'err' : 'ok',
          text: `Sinkronisasi selesai: ${summary.synced} berhasil, ${summary.failed} gagal${summary.conflicts > 0 ? `, ${summary.conflicts} konflik tercatat` : ''}.`,
        });
      }
    } catch (err) {
      setNotice({ type: 'err', text: err instanceof Error ? err.message : 'Gagal sinkronisasi antrean.' });
    } finally {
      setSyncing(false);
    }
  }, [isOnline, syncing, refreshQueue]);

  const filteredProducts = useMemo(() => {
    if (!catalog) return [];
    const q = search.trim().toLowerCase();
    return catalog.products.filter((p) => {
      if (p.status !== 'active') return false;
      if (activeCategory !== 'all' && p.categoryId !== activeCategory) return false;
      if (q && !p.name.toLowerCase().includes(q) && !p.sku.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [catalog, activeCategory, search]);

  const subtotal = useMemo(() => {
    return cart.reduce((sum, line) => {
      const mods = line.selectedOptions.reduce((m, o) => m + Number(o.additionalPrice), 0);
      return sum + (Number(line.product.sellingPrice) + mods) * line.quantity;
    }, 0);
  }, [cart]);

  const selectedDiscountObj = useMemo(() => {
    if (!catalog || !discountCode) return null;
    return catalog.discounts.find((d) => d.code === discountCode && d.isActive) || null;
  }, [catalog, discountCode]);

  const discountAmount = useMemo(() => {
    if (selectedDiscountObj) {
      if (selectedDiscountObj.type === 'percent') {
        const raw = (subtotal * Number(selectedDiscountObj.value)) / 100;
        return Math.min(raw, selectedDiscountObj.maxAmount ? Number(selectedDiscountObj.maxAmount) : raw);
      }
      return Math.min(subtotal, Number(selectedDiscountObj.value));
    }
    const manual = Number(manualDiscount);
    if (Number.isFinite(manual) && manual > 0) {
      return Math.min(subtotal, manual);
    }
    return 0;
  }, [subtotal, selectedDiscountObj, manualDiscount]);

  const maxCashierPct = Number(outlet.maxCashierDiscountPct) || 10;
  const needsDiscountPin = useMemo(() => {
    if (discountAmount <= 0 || subtotal <= 0) return false;
    const canApprove = user.permissions.includes('pos.void') || user.permissions.includes('pos.refund');
    if (canApprove) return false;
    if (selectedDiscountObj?.requiresApproval) return true;
    return (discountAmount / subtotal) * 100 > maxCashierPct;
  }, [discountAmount, subtotal, selectedDiscountObj, maxCashierPct, user.permissions]);

  const taxRate = Number(outlet.taxRatePercent) || 0;
  const netBeforeTax = Math.max(0, subtotal - discountAmount);
  const taxAmount = Math.round((netBeforeTax * taxRate) / 100);
  const grandTotal = Math.round(netBeforeTax + taxAmount);

  const selectedPm = catalog?.paymentMethods.find((p) => p.id === selectedPmId) || null;
  const tenderedNum = Number(tenderedInput) || 0;
  const changeAmount = selectedPm?.isCash ? Math.max(0, tenderedNum - grandTotal) : 0;

  const openModifierPicker = (product: MvpProduct) => {
    if (!product.isAvailable) return;
    const groups = (catalog?.modifierGroups || []).filter((g) => product.modifierGroupIds.includes(g.id));
    if (groups.length === 0) {
      addLineToCart(product, [], '');
      return;
    }
    const defaults: number[] = [];
    for (const g of groups) {
      const def = g.options.find((o) => o.isDefault && o.isAvailable);
      if (def) defaults.push(def.id);
    }
    setModSelection(defaults);
    setModNote('');
    setModProduct(product);
  };

  const addLineToCart = (product: MvpProduct, opts: MvpModifierOption[], notes: string) => {
    const key = `${product.id}|${opts.map((o) => o.id).sort((a, b) => a - b).join(',')}|${notes.trim()}`;
    setCart((prev) => {
      const idx = prev.findIndex((l) => l.key === key);
      if (idx >= 0) {
        return prev.map((l, i) => (i === idx ? { ...l, quantity: l.quantity + 1 } : l));
      }
      return [...prev, { key, product, quantity: 1, selectedOptions: opts, notes: notes.trim() }];
    });
  };

  const confirmModifiers = () => {
    if (!modProduct || !catalog) return;
    const groups = catalog.modifierGroups.filter((g) => modProduct.modifierGroupIds.includes(g.id));
    const chosen: MvpModifierOption[] = [];
    for (const g of groups) {
      for (const opt of g.options) {
        if (modSelection.includes(opt.id)) chosen.push(opt);
      }
    }
    addLineToCart(modProduct, chosen, modNote);
    setModProduct(null);
  };

  const toggleModOption = (groupId: number, optionId: number, selectionType: 'single' | 'multiple') => {
    if (!catalog) return;
    const group = catalog.modifierGroups.find((g) => g.id === groupId);
    if (!group) return;
    setModSelection((prev) => {
      if (selectionType === 'single') {
        const filtered = prev.filter((id) => !group.options.some((o) => o.id === id));
        return [...filtered, optionId];
      }
      return prev.includes(optionId) ? prev.filter((id) => id !== optionId) : [...prev, optionId];
    });
  };

  const handleCheckout = async () => {
    if (cart.length === 0 || !selectedPm) return;
    if (selectedPm.isCash && tenderedNum < grandTotal) {
      setNotice({ type: 'err', text: `Uang tunai kurang dari total (${formatIdr(grandTotal)}).` });
      return;
    }
    if (!isOnline && !selectedPm.isCash) {
      setNotice({ type: 'err', text: 'Saat offline, hanya pembayaran Tunai yang diizinkan untuk antrean lokal.' });
      return;
    }

    setSubmitting(true);
    setNotice(null);
    const clientUuid = generateUuid();
    const clientCreatedAt = new Date().toISOString();

    const apiItems = cart.map((line) => ({
      productId: line.product.id,
      quantity: line.quantity,
      modifierOptionIds: line.selectedOptions.map((o) => o.id),
      notes: line.notes || undefined,
      clientUnitPrice: Number(line.product.sellingPrice),
    }));

    const receiptItems = cart.map((line) => {
      const mods = line.selectedOptions.reduce((m, o) => m + Number(o.additionalPrice), 0);
      return {
        name: line.product.name,
        qty: line.quantity,
        mods: line.selectedOptions.map((o) => o.name).join(', '),
        total: (Number(line.product.sellingPrice) + mods) * line.quantity,
      };
    });

    try {
      if (!isOnline) {
        await enqueueOfflineOrder({
          clientUuid,
          outletId: outlet.id,
          shiftId: shift?.id ?? null,
          customerName: customerName.trim() || undefined,
          notes: orderNotes.trim() || undefined,
          discountCode: discountCode || null,
          discountAmount: discountCode ? undefined : discountAmount || undefined,
          paymentMethodId: selectedPm.id,
          amountTendered: selectedPm.isCash ? tenderedNum : grandTotal,
          isOfflineOrigin: true,
          clientCreatedAt,
          items: apiItems,
          displaySummary: {
            outletName: outlet.name,
            paymentName: selectedPm.name,
            grandTotal,
            itemCount: cart.reduce((s, l) => s + l.quantity, 0),
          },
        });
        setReceipt({
          orderNumber: `OFFLINE-${clientUuid.slice(0, 8).toUpperCase()}`,
          outletName: outlet.name,
          customerName: customerName.trim() || undefined,
          paymentName: selectedPm.name,
          subtotal,
          discountAmount,
          taxAmount,
          grandTotal,
          amountTendered: selectedPm.isCash ? tenderedNum : grandTotal,
          changeAmount,
          createdAt: clientCreatedAt,
          isOfflineQueued: true,
          items: receiptItems,
          footer: outlet.receiptFooter || 'Terima kasih!',
        });
        setCart([]);
        setCustomerName('');
        setOrderNotes('');
        setDiscountCode('');
        setManualDiscount('');
        setSupervisorPin('');
        setPayModalOpen(false);
        setNotice({ type: 'ok', text: 'Transaksi disimpan ke antrean offline dan akan disinkronkan saat koneksi kembali.' });
        await refreshQueue();
        return;
      }

      const resp = await authFetch('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          clientUuid,
          outletId: outlet.id,
          shiftId: shift?.id ?? null,
          customerName: customerName.trim() || undefined,
          notes: orderNotes.trim() || undefined,
          discountCode: discountCode || null,
          discountAmount: discountCode ? undefined : discountAmount || undefined,
          supervisorPin: needsDiscountPin ? supervisorPin : undefined,
          paymentMethodId: selectedPm.id,
          amountTendered: selectedPm.isCash ? tenderedNum : grandTotal,
          referenceNo: !selectedPm.isCash ? refNo.trim() || undefined : undefined,
          clientCreatedAt,
          items: apiItems,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setNotice({ type: 'err', text: data.error || 'Gagal memproses transaksi.' });
        return;
      }
      const ord = data.order;
      setReceipt({
        orderNumber: ord.orderNumber,
        outletName: outlet.name,
        customerName: ord.customerName || undefined,
        paymentName: selectedPm.name,
        subtotal: Number(ord.subtotal),
        discountAmount: Number(ord.discountAmount),
        taxAmount: Number(ord.taxAmount),
        grandTotal: Number(ord.grandTotal),
        amountTendered: selectedPm.isCash ? tenderedNum : Number(ord.grandTotal),
        changeAmount: Math.max(0, (selectedPm.isCash ? tenderedNum : Number(ord.grandTotal)) - Number(ord.grandTotal)),
        createdAt: ord.createdAt,
        isOfflineQueued: false,
        items: receiptItems,
        footer: outlet.receiptFooter || 'Terima kasih!',
      });
      setCart([]);
      setCustomerName('');
      setOrderNotes('');
      setDiscountCode('');
      setManualDiscount('');
      setSupervisorPin('');
      setRefNo('');
      setPayModalOpen(false);
      setNotice({ type: 'ok', text: `Order ${ord.orderNumber} berhasil dibayar & stok otomatis diperbarui.` });
      void loadPosData();
    } catch (err) {
      setNotice({ type: 'err', text: err instanceof Error ? err.message : 'Gagal menghubungi server.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenShift = async () => {
    try {
      const resp = await authFetch('/api/shifts/open', {
        method: 'POST',
        body: JSON.stringify({ outletId: outlet.id, openingCash: Number(openingCashInput) || 0 }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Gagal membuka shift.');
      setShift(data.shift);
      setNotice({ type: 'ok', text: `Shift ${data.shift.shiftNumber} berhasil dibuka.` });
      setShiftModalOpen(false);
    } catch (err) {
      setNotice({ type: 'err', text: err instanceof Error ? err.message : 'Gagal membuka shift.' });
    }
  };

  const handleCashMovement = async () => {
    if (!shift) return;
    try {
      const resp = await authFetch(`/api/shifts/${shift.id}/cash-movement`, {
        method: 'POST',
        body: JSON.stringify({
          type: cashMoveType,
          amount: Number(cashMoveAmount),
          category: cashMoveCategory,
          reason: cashMoveReason,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Gagal mencatat kas.');
      setShift(data.shift);
      setCashMoveAmount('');
      setCashMoveReason('');
      setNotice({ type: 'ok', text: 'Pergerakan kas berhasil dicatat.' });
      void loadPosData();
    } catch (err) {
      setNotice({ type: 'err', text: err instanceof Error ? err.message : 'Gagal mencatat kas.' });
    }
  };

  const handleCloseShift = async () => {
    if (!shift) return;
    try {
      const resp = await authFetch(`/api/shifts/${shift.id}/close`, {
        method: 'POST',
        body: JSON.stringify({
          actualCash: Number(actualCashInput),
          varianceNote: varianceNote.trim() || undefined,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Gagal menutup shift.');
      setNotice({
        type: 'ok',
        text: `Shift ${shift.shiftNumber} ditutup. Selisih kas: ${formatIdr(data.shift.cashVariance)}.`,
      });
      setShift(null);
      setActualCashInput('');
      setVarianceNote('');
      setShiftModalOpen(false);
    } catch (err) {
      setNotice({ type: 'err', text: err instanceof Error ? err.message : 'Gagal menutup shift.' });
    }
  };

  const pendingCount = queueItems.filter((i) => i.status !== 'synced').length;

  return (
    <div className="space-y-4">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#1D2D3E]">
            Kasir POS · {outlet.name}
          </h1>
          <p className="text-xs text-[#556B82] mt-0.5">
            {shift
              ? `Shift aktif: ${shift.shiftNumber} · Estimasi kas laci ${formatIdr(shift.expectedCash)}`
              : 'Belum ada shift terbuka di outlet ini (opsional, disarankan buka shift sebelum jualan).'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setQueueOpen(true)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border cursor-pointer ${
              pendingCount > 0
                ? 'bg-[#FFF8F0] border-[#F6CFA6] text-[#B44B00]'
                : 'bg-white border-[#D5DADD] text-[#475E75] hover:bg-[#EAECEE]'
            }`}
          >
            <CloudOff className="w-3.5 h-3.5" />
            Antrean Offline ({pendingCount})
          </button>
          <button
            type="button"
            onClick={() => setShiftModalOpen(true)}
            disabled={!isOnline}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-[#D5DADD] hover:bg-[#EAECEE] rounded-md text-[#1D2D3E] cursor-pointer disabled:opacity-50"
          >
            <Wallet className="w-3.5 h-3.5" />
            {shift ? 'Kelola Shift & Kas' : 'Buka Shift'}
          </button>
        </div>
      </div>

      {notice && (
        <div
          className={`p-3 rounded-md text-xs border flex items-center justify-between gap-3 ${
            notice.type === 'ok'
              ? 'bg-[#F5FAF5] border-[#C2DEC8] text-[#256F3A]'
              : 'bg-[#FFF3F3] border-[#F5C2C2] text-[#AA0808]'
          }`}
        >
          <span>{notice.text}</span>
          <button type="button" onClick={() => setNotice(null)} className="cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {!isOnline && (
        <div className="p-3 bg-[#FFF8F0] border border-[#F6CFA6] rounded-md text-xs text-[#8E3A00]">
          Mode Offline Aktif: Katalog dibaca dari cache lokal perangkat. Transaksi tunai disimpan ke antrean perangkat dan otomatis siap disinkronkan saat internet kembali.
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Product Catalog */}
        <div className="lg:col-span-7 xl:col-span-8 space-y-3">
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#556B82] absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Cari menu atau SKU..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-[#D5DADD] rounded-md focus:outline-none focus:border-[#0064D9]"
              />
            </div>
          </div>

          <div className="flex gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setActiveCategory('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md border whitespace-nowrap cursor-pointer ${
                activeCategory === 'all'
                  ? 'bg-[#0064D9] border-[#0064D9] text-white'
                  : 'bg-white border-[#D5DADD] text-[#475E75] hover:bg-[#EAECEE]'
              }`}
            >
              Semua Menu
            </button>
            {(catalog?.categories || []).map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md border whitespace-nowrap cursor-pointer ${
                  activeCategory === cat.id
                    ? 'bg-[#0064D9] border-[#0064D9] text-white'
                    : 'bg-white border-[#D5DADD] text-[#475E75] hover:bg-[#EAECEE]'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
            {filteredProducts.map((p) => (
              <button
                key={p.id}
                type="button"
                disabled={!p.isAvailable}
                onClick={() => openModifierPicker(p)}
                className="text-left p-3.5 bg-white border border-[#D5DADD] hover:border-[#0064D9] rounded-lg transition-colors flex flex-col justify-between min-h-[108px] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <div>
                  <p className="font-mono text-[10px] text-[#556B82]">{p.sku}</p>
                  <p className="text-xs font-semibold text-[#1D2D3E] mt-1 leading-snug line-clamp-2">
                    {p.name}
                  </p>
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <span className="text-xs font-bold text-[#0064D9] tabular-nums">
                    {formatIdr(p.sellingPrice)}
                  </span>
                  {!p.isAvailable && (
                    <span className="text-[10px] text-[#AA0808]">Habis</span>
                  )}
                </div>
              </button>
            ))}
            {filteredProducts.length === 0 && (
              <div className="col-span-full py-10 text-center bg-white border border-[#D5DADD] rounded-lg text-xs text-[#556B82]">
                Tidak ada produk yang cocok.
              </div>
            )}
          </div>
        </div>

        {/* Cart Panel */}
        <div className="lg:col-span-5 xl:col-span-4 bg-white border border-[#D5DADD] rounded-lg p-4 space-y-4 lg:sticky lg:top-20">
          <div className="flex items-center justify-between border-b border-[#D5DADD] pb-3">
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-[#0064D9]" />
              <h2 className="text-sm font-semibold text-[#1D2D3E]">Keranjang Pesanan</h2>
            </div>
            {cart.length > 0 && (
              <button
                type="button"
                onClick={() => setCart([])}
                className="text-[11px] text-[#AA0808] hover:underline cursor-pointer"
              >
                Kosongkan
              </button>
            )}
          </div>

          <input
            type="text"
            placeholder="Nama pelanggan (opsional)"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            className="w-full px-3 py-1.5 text-xs border border-[#D5DADD] rounded-md"
          />

          <div className="max-h-64 overflow-y-auto divide-y divide-[#EAECEE]">
            {cart.length === 0 ? (
              <p className="text-xs text-[#556B82] text-center py-8">
                Pilih produk di sebelah kiri untuk mulai membuat pesanan.
              </p>
            ) : (
              cart.map((line) => {
                const modTotal = line.selectedOptions.reduce((m, o) => m + Number(o.additionalPrice), 0);
                const linePrice = (Number(line.product.sellingPrice) + modTotal) * line.quantity;
                return (
                  <div key={line.key} className="py-2.5 flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-[#1D2D3E] truncate">
                        {line.product.name}
                      </p>
                      {line.selectedOptions.length > 0 && (
                        <p className="text-[11px] text-[#556B82]">
                          {line.selectedOptions.map((o) => o.name).join(', ')}
                        </p>
                      )}
                      {line.notes && (
                        <p className="text-[11px] text-[#0064D9] italic">{line.notes}</p>
                      )}
                      <div className="flex items-center gap-2 mt-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            setCart((prev) =>
                              prev
                                .map((l) => (l.key === line.key ? { ...l, quantity: l.quantity - 1 } : l))
                                .filter((l) => l.quantity > 0)
                            )
                          }
                          className="w-6 h-6 flex items-center justify-center border border-[#D5DADD] rounded hover:bg-[#EAECEE] cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="text-xs font-semibold tabular-nums w-5 text-center">
                          {line.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setCart((prev) =>
                              prev.map((l) => (l.key === line.key ? { ...l, quantity: l.quantity + 1 } : l))
                            )
                          }
                          className="w-6 h-6 flex items-center justify-center border border-[#D5DADD] rounded hover:bg-[#EAECEE] cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xs font-semibold tabular-nums text-[#1D2D3E]">
                        {formatIdr(linePrice)}
                      </p>
                      <button
                        type="button"
                        onClick={() => setCart((prev) => prev.filter((l) => l.key !== line.key))}
                        className="mt-2 text-[#556B82] hover:text-[#AA0808] cursor-pointer"
                        aria-label="Hapus item"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Discount */}
          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#D5DADD]">
            <select
              value={discountCode}
              onChange={(e) => {
                setDiscountCode(e.target.value);
                if (e.target.value) setManualDiscount('');
              }}
              className="px-2 py-1.5 text-xs border border-[#D5DADD] rounded-md bg-white"
            >
              <option value="">Tanpa Promo</option>
              {(catalog?.discounts || [])
                .filter((d) => d.isActive)
                .map((d) => (
                  <option key={d.id} value={d.code}>
                    {d.name}
                  </option>
                ))}
            </select>
            <input
              type="number"
              min="0"
              placeholder="Diskon Rp manual"
              value={manualDiscount}
              disabled={Boolean(discountCode)}
              onChange={(e) => setManualDiscount(e.target.value)}
              className="px-2 py-1.5 text-xs border border-[#D5DADD] rounded-md disabled:bg-[#F5F6F7]"
            />
          </div>

          {/* Summary */}
          <div className="space-y-1.5 text-xs pt-2 border-t border-[#D5DADD]">
            <div className="flex justify-between text-[#475E75]">
              <span>Subtotal</span>
              <span className="tabular-nums">{formatIdr(subtotal)}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-[#256F3A]">
                <span>Diskon</span>
                <span className="tabular-nums">-{formatIdr(discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#475E75]">
              <span>Pajak ({taxRate}%)</span>
              <span className="tabular-nums">{formatIdr(taxAmount)}</span>
            </div>
            <div className="flex justify-between text-sm font-bold text-[#1D2D3E] pt-1.5 border-t border-[#D5DADD]">
              <span>Total Tagihan</span>
              <span className="tabular-nums">{formatIdr(grandTotal)}</span>
            </div>
          </div>

          <button
            type="button"
            disabled={cart.length === 0}
            onClick={() => {
              setTenderedInput(String(grandTotal));
              setPayModalOpen(true);
            }}
            className="w-full py-2.5 text-xs font-semibold text-white bg-[#0064D9] hover:bg-[#004FB3] rounded-md cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2"
          >
            <Banknote className="w-4 h-4" />
            Bayar {formatIdr(grandTotal)}
          </button>
        </div>
      </div>

      {/* Modifier Modal */}
      {modProduct && catalog && (
        <Modal title={`Kustomisasi · ${modProduct.name}`} onClose={() => setModProduct(null)}>
          <div className="space-y-4">
            {catalog.modifierGroups
              .filter((g) => modProduct.modifierGroupIds.includes(g.id))
              .map((g) => (
                <div key={g.id} className="space-y-2">
                  <p className="text-xs font-semibold text-[#1D2D3E]">
                    {g.name} {g.isRequired ? <span className="text-[#AA0808]">*</span> : null}
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {g.options.map((o) => {
                      const active = modSelection.includes(o.id);
                      return (
                        <button
                          key={o.id}
                          type="button"
                          onClick={() => toggleModOption(g.id, o.id, g.selectionType)}
                          className={`p-2 text-xs text-left rounded-md border cursor-pointer ${
                            active
                              ? 'bg-[#EBF5FF] border-[#0064D9] text-[#0064D9] font-medium'
                              : 'bg-white border-[#D5DADD] text-[#1D2D3E]'
                          }`}
                        >
                          <div className="flex justify-between gap-2">
                            <span>{o.name}</span>
                            {Number(o.additionalPrice) > 0 && (
                              <span className="tabular-nums">+{formatIdr(o.additionalPrice)}</span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            <input
              type="text"
              placeholder="Catatan barista (opsional)"
              value={modNote}
              onChange={(e) => setModNote(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-[#D5DADD] rounded-md"
            />
            <button
              type="button"
              onClick={confirmModifiers}
              className="w-full py-2 text-xs font-semibold text-white bg-[#0064D9] hover:bg-[#004FB3] rounded-md cursor-pointer"
            >
              Tambah ke Keranjang
            </button>
          </div>
        </Modal>
      )}

      {/* Payment Modal */}
      {payModalOpen && catalog && (
        <Modal title="Pembayaran" onClose={() => setPayModalOpen(false)}>
          <div className="space-y-4">
            <div className="p-3 bg-[#F5F6F7] rounded-md flex items-center justify-between">
              <span className="text-xs text-[#475E75]">Total Tagihan</span>
              <span className="text-lg font-bold text-[#1D2D3E] tabular-nums">{formatIdr(grandTotal)}</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {catalog.paymentMethods
                .filter((p) => p.isActive)
                .map((p) => {
                  const disabledOffline = !isOnline && !p.isCash;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      disabled={disabledOffline}
                      onClick={() => {
                        setSelectedPmId(p.id);
                        if (p.isCash) setTenderedInput(String(grandTotal));
                      }}
                      className={`p-2.5 text-xs font-medium rounded-md border cursor-pointer disabled:opacity-40 ${
                        selectedPmId === p.id
                          ? 'bg-[#EBF5FF] border-[#0064D9] text-[#0064D9]'
                          : 'bg-white border-[#D5DADD] text-[#1D2D3E]'
                      }`}
                    >
                      {p.name}
                    </button>
                  );
                })}
            </div>

            {selectedPm?.isCash ? (
              <div className="space-y-2">
                <label className="block text-xs font-medium text-[#475E75]">Uang Diterima (IDR)</label>
                <input
                  type="number"
                  value={tenderedInput}
                  onChange={(e) => setTenderedInput(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-semibold border border-[#D5DADD] rounded-md tabular-nums"
                />
                <div className="flex flex-wrap gap-1.5">
                  {[grandTotal, 20000, 50000, 100000].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setTenderedInput(String(amt))}
                      className="px-2.5 py-1 text-[11px] border border-[#D5DADD] rounded hover:bg-[#EAECEE] cursor-pointer tabular-nums"
                    >
                      {amt === grandTotal ? 'Uang Pas' : formatIdr(amt)}
                    </button>
                  ))}
                </div>
                <div className="flex justify-between text-xs pt-2">
                  <span className="text-[#475E75]">Kembalian</span>
                  <span className="font-bold text-[#256F3A] tabular-nums">{formatIdr(changeAmount)}</span>
                </div>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-medium text-[#475E75] mb-1">
                  Nomor Referensi / Approval (opsional)
                </label>
                <input
                  type="text"
                  value={refNo}
                  onChange={(e) => setRefNo(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-[#D5DADD] rounded-md"
                />
              </div>
            )}

            {needsDiscountPin && isOnline && (
              <div>
                <label className="block text-xs font-medium text-[#B44B00] mb-1">
                  PIN Supervisor (wajib untuk diskon melebihi batas kasir)
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  placeholder="4–8 digit PIN"
                  value={supervisorPin}
                  onChange={(e) => setSupervisorPin(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-[#F6CFA6] rounded-md"
                />
              </div>
            )}

            <button
              type="button"
              disabled={submitting || !selectedPm}
              onClick={() => void handleCheckout()}
              className="w-full py-2.5 text-xs font-semibold text-white bg-[#0064D9] hover:bg-[#004FB3] rounded-md cursor-pointer disabled:opacity-50"
            >
              {submitting
                ? 'Memproses...'
                : isOnline
                  ? 'Konfirmasi & Selesaikan Transaksi'
                  : 'Simpan ke Antrean Offline'}
            </button>
          </div>
        </Modal>
      )}

      {/* Receipt Modal */}
      {receipt && (
        <Modal title="Struk Pembayaran" onClose={() => setReceipt(null)}>
          <div className="space-y-3 text-xs font-mono print:text-black">
            <div className="text-center border-b border-dashed border-[#BCC3CA] pb-3">
              <p className="font-bold text-sm">{receipt.outletName}</p>
              <p className="text-[11px] text-[#556B82]">{receipt.orderNumber}</p>
              <p className="text-[11px] text-[#556B82]">{formatDateTime(receipt.createdAt)}</p>
              {receipt.customerName && <p className="text-[11px]">Pelanggan: {receipt.customerName}</p>}
              {receipt.isOfflineQueued && (
                <p className="mt-1 text-[11px] text-[#B44B00] font-sans font-semibold">
                  Tersimpan di Antrean Offline (Menunggu Sinkronisasi)
                </p>
              )}
            </div>
            <div className="space-y-1.5 border-b border-dashed border-[#BCC3CA] pb-3">
              {receipt.items.map((it, i) => (
                <div key={i} className="flex justify-between gap-2">
                  <div>
                    <p>{it.qty}x {it.name}</p>
                    {it.mods && <p className="text-[10px] text-[#556B82]">{it.mods}</p>}
                  </div>
                  <span className="tabular-nums">{formatIdr(it.total)}</span>
                </div>
              ))}
            </div>
            <div className="space-y-1">
              <div className="flex justify-between"><span>Subtotal</span><span>{formatIdr(receipt.subtotal)}</span></div>
              {receipt.discountAmount > 0 && (
                <div className="flex justify-between"><span>Diskon</span><span>-{formatIdr(receipt.discountAmount)}</span></div>
              )}
              <div className="flex justify-between"><span>Pajak</span><span>{formatIdr(receipt.taxAmount)}</span></div>
              <div className="flex justify-between font-bold text-sm pt-1"><span>TOTAL</span><span>{formatIdr(receipt.grandTotal)}</span></div>
              <div className="flex justify-between text-[#475E75]"><span>{receipt.paymentName}</span><span>{formatIdr(receipt.amountTendered)}</span></div>
              <div className="flex justify-between text-[#475E75]"><span>Kembali</span><span>{formatIdr(receipt.changeAmount)}</span></div>
            </div>
            <p className="text-center text-[11px] text-[#556B82] pt-2 border-t border-dashed border-[#BCC3CA] font-sans">
              {receipt.footer}
            </p>
            <div className="space-y-2 pt-2 font-sans print:hidden">
              <div className="flex items-center justify-between gap-2 text-[11px] text-[#435A70]">
                <span className="font-medium">Ukuran Kertas Thermal</span>
                <div className="inline-flex rounded-md border border-[#D4DCE4] bg-[#F3F5F8] p-0.5">
                  {(['58mm', '80mm'] as ThermalWidth[]).map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => {
                        setThermalWidth(w);
                        saveThermalWidth(w);
                      }}
                      className={`px-2.5 py-0.5 text-[11px] font-semibold rounded cursor-pointer ${
                        thermalWidth === w
                          ? 'bg-white text-[#0052B3] border border-[#CBD5E1]'
                          : 'text-[#556B82] hover:text-[#1D2D3E]'
                      }`}
                    >
                      {w}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() =>
                    printThermalReceipt(
                      {
                        orderNumber: receipt.orderNumber,
                        outletName: receipt.outletName,
                        outletAddress: outlet.address,
                        outletPhone: outlet.phone,
                        receiptHeader: outlet.receiptHeader,
                        customerName: receipt.customerName,
                        cashierName: user.fullName,
                        paymentName: receipt.paymentName,
                        subtotal: receipt.subtotal,
                        discountAmount: receipt.discountAmount,
                        taxAmount: receipt.taxAmount,
                        taxRatePercent: outlet.taxRatePercent,
                        grandTotal: receipt.grandTotal,
                        amountTendered: receipt.amountTendered,
                        changeAmount: receipt.changeAmount,
                        createdAt: receipt.createdAt,
                        isOfflineQueued: receipt.isOfflineQueued,
                        items: receipt.items,
                        footer: receipt.footer,
                      },
                      thermalWidth
                    )
                  }
                  className="flex-1 py-2 text-xs font-medium border border-[#D5DADD] rounded-md inline-flex items-center justify-center gap-1.5 cursor-pointer hover:bg-[#EAECEE]"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Cetak {thermalWidth}
                </button>
                <button
                  type="button"
                  onClick={() => setReceipt(null)}
                  className="flex-1 py-2 text-xs font-semibold text-white bg-[#0064D9] rounded-md cursor-pointer"
                >
                  Transaksi Baru
                </button>
              </div>
            </div>
          </div>
        </Modal>
      )}

      {/* Shift & Cash Modal */}
      {shiftModalOpen && (
        <Modal title={shift ? `Shift Aktif · ${shift.shiftNumber}` : 'Buka Shift Kasir'} onClose={() => setShiftModalOpen(false)}>
          {!shift ? (
            <div className="space-y-3">
              <label className="block text-xs font-medium text-[#475E75]">Modal Kas Awal (IDR)</label>
              <input
                type="number"
                value={openingCashInput}
                onChange={(e) => setOpeningCashInput(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#D5DADD] rounded-md tabular-nums"
              />
              <button
                type="button"
                onClick={() => void handleOpenShift()}
                className="w-full py-2 text-xs font-semibold text-white bg-[#0064D9] rounded-md cursor-pointer"
              >
                Buka Shift Sekarang
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2 text-xs bg-[#F5F6F7] p-3 rounded-md">
                <div><p className="text-[#556B82]">Modal Awal</p><p className="font-semibold tabular-nums">{formatIdr(shift.openingCash)}</p></div>
                <div><p className="text-[#556B82]">Penjualan Tunai</p><p className="font-semibold tabular-nums">{formatIdr(shift.cashSales)}</p></div>
                <div><p className="text-[#556B82]">Kas Masuk / Keluar</p><p className="font-semibold tabular-nums">+{formatIdr(shift.cashIn)} / -{formatIdr(shift.cashOut)}</p></div>
                <div><p className="text-[#556B82]">Estimasi Kas Laci</p><p className="font-bold text-[#0064D9] tabular-nums">{formatIdr(shift.expectedCash)}</p></div>
              </div>

              <div className="border-t border-[#D5DADD] pt-3 space-y-2">
                <p className="text-xs font-semibold text-[#1D2D3E]">Catat Kas Masuk / Keluar</p>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={cashMoveType}
                    onChange={(e) => setCashMoveType(e.target.value as 'cash_in' | 'cash_out')}
                    className="px-2 py-1.5 text-xs border border-[#D5DADD] rounded-md bg-white"
                  >
                    <option value="cash_in">Kas Masuk</option>
                    <option value="cash_out">Kas Keluar</option>
                  </select>
                  <input
                    type="number"
                    placeholder="Nominal Rp"
                    value={cashMoveAmount}
                    onChange={(e) => setCashMoveAmount(e.target.value)}
                    className="px-2 py-1.5 text-xs border border-[#D5DADD] rounded-md"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="Kategori (mis. es batu)"
                    value={cashMoveCategory}
                    onChange={(e) => setCashMoveCategory(e.target.value)}
                    className="px-2 py-1.5 text-xs border border-[#D5DADD] rounded-md"
                  />
                  <input
                    type="text"
                    placeholder="Alasan / keterangan"
                    value={cashMoveReason}
                    onChange={(e) => setCashMoveReason(e.target.value)}
                    className="px-2 py-1.5 text-xs border border-[#D5DADD] rounded-md"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => void handleCashMovement()}
                  className="px-3 py-1.5 text-xs font-medium border border-[#0064D9] text-[#0064D9] rounded-md cursor-pointer hover:bg-[#EBF5FF]"
                >
                  Simpan Mutasi Kas
                </button>
              </div>

              {movements.length > 0 && (
                <div className="max-h-28 overflow-y-auto text-[11px] divide-y divide-[#EAECEE]">
                  {movements.map((m) => (
                    <div key={m.id} className="py-1 flex justify-between">
                      <span>{m.type === 'cash_in' ? 'Masuk' : 'Keluar'} · {m.reason}</span>
                      <span className="tabular-nums font-medium">{formatIdr(m.amount)}</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="border-t border-[#D5DADD] pt-3 space-y-2">
                <p className="text-xs font-semibold text-[#1D2D3E]">Tutup Shift</p>
                <input
                  type="number"
                  placeholder="Total kas fisik di laci (IDR)"
                  value={actualCashInput}
                  onChange={(e) => setActualCashInput(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-[#D5DADD] rounded-md tabular-nums"
                />
                <input
                  type="text"
                  placeholder="Catatan selisih kas (wajib jika ada selisih)"
                  value={varianceNote}
                  onChange={(e) => setVarianceNote(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-[#D5DADD] rounded-md"
                />
                <button
                  type="button"
                  onClick={() => void handleCloseShift()}
                  className="w-full py-2 text-xs font-semibold text-white bg-[#1D2D3E] hover:bg-[#343841] rounded-md cursor-pointer"
                >
                  Tutup Shift & Kunci Laporan
                </button>
              </div>
            </div>
          )}
        </Modal>
      )}

      {/* Offline Queue Modal */}
      {queueOpen && (
        <Modal title="Antrean Transaksi Offline" onClose={() => setQueueOpen(false)}>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs text-[#556B82]">
                {queueItems.length} total item di perangkat lokal.
              </p>
              <button
                type="button"
                disabled={!isOnline || syncing || pendingCount === 0}
                onClick={() => void handleSyncQueue()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#0064D9] rounded-md cursor-pointer disabled:opacity-40"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
                Sinkronkan Sekarang
              </button>
            </div>
            {queueItems.length === 0 ? (
              <p className="text-xs text-[#556B82] py-6 text-center">Antrean kosong.</p>
            ) : (
              <div className="max-h-80 overflow-y-auto divide-y divide-[#EAECEE]">
                {queueItems.map((it) => (
                  <div key={it.clientUuid} className="py-2.5 flex items-start justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <p className="font-medium text-[#1D2D3E]">
                        {it.orderNumber || `ID ${it.clientUuid.slice(0, 8)}`} · {formatIdr(it.payload.displaySummary.grandTotal)}
                      </p>
                      <p className="text-[11px] text-[#556B82]">
                        {formatDateTime(it.createdAt)} · {it.payload.displaySummary.itemCount} item · {it.payload.displaySummary.paymentName}
                      </p>
                      {it.lastError && <p className="text-[11px] text-[#AA0808] mt-0.5">{it.lastError}</p>}
                      {it.conflicts.length > 0 && (
                        <p className="text-[11px] text-[#B44B00] mt-0.5">Konflik: {it.conflicts.join('; ')}</p>
                      )}
                    </div>
                    <div className="shrink-0 flex flex-col items-end gap-1">
                      <span
                        className={`text-[10px] font-semibold uppercase ${
                          it.status === 'synced'
                            ? 'text-[#256F3A]'
                            : it.status === 'failed'
                              ? 'text-[#AA0808]'
                              : 'text-[#B44B00]'
                        }`}
                      >
                        {it.status === 'synced' ? 'Tersinkron' : it.status === 'failed' ? 'Gagal' : 'Menunggu'}
                      </span>
                      {it.status === 'synced' && (
                        <button
                          type="button"
                          onClick={async () => {
                            await removeSyncedOfflineOrder(it.clientUuid);
                            await refreshQueue();
                          }}
                          className="text-[10px] text-[#556B82] hover:text-[#1D2D3E] cursor-pointer"
                        >
                          Bersihkan
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
}

function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-[#1D2D3E]/40" onClick={onClose} />
      <div className="relative bg-white border border-[#D5DADD] rounded-lg w-full max-w-md max-h-[90vh] overflow-y-auto p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-[#D5DADD] pb-3">
          <h3 className="text-sm font-semibold text-[#1D2D3E]">{title}</h3>
          <button type="button" onClick={onClose} className="text-[#556B82] hover:text-[#1D2D3E] cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
