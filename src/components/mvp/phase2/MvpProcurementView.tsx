import { useCallback, useEffect, useState } from 'react';
import { Plus, RefreshCw, CheckCircle2, FileCheck2, Truck, Building2, ClipboardList, Receipt, Printer } from 'lucide-react';
import { authFetch } from '../../../lib/firebase';
import type { MvpCompany, MvpIngredient, MvpOutlet, MvpUom, MvpUser } from '../../../types/mvp';
import { formatIdr, formatQty, todayWib } from '../../../utils/mvpFormat';
import { printPurchaseOrder, printSupplierInvoice } from '../../../utils/printTemplates';

interface Props {
  user: MvpUser;
  outlet: MvpOutlet;
  company?: MvpCompany | null;
}

type SubTab = 'suppliers' | 'pr' | 'po' | 'gr' | 'invoices' | 'reports';

interface SupplierRow {
  id: number;
  code: string;
  name: string;
  category: string;
  contactPerson: string | null;
  phone: string | null;
  email: string | null;
  city: string | null;
  paymentTermsDays: number;
  leadTimeDays: number;
  rating: string;
  isActive: boolean;
  catalogItemCount: number;
  poCount: number;
  totalSpend: number;
}

interface PrRow {
  id: number;
  prNumber: string;
  outletName: string;
  status: string;
  neededDate: string;
  reason: string;
  estimatedTotal: string;
  isEmergency: boolean;
  requestedByName: string;
  items: { ingredientName: string; quantity: string; uomCode: string }[];
}

interface PoLine {
  id: number;
  ingredientId: number;
  ingredientName: string;
  quantity: string;
  receivedQty: string;
  uomId: number;
  uomCode: string;
  unitPrice: string;
  lineTotal: string;
}

interface PoRow {
  id: number;
  poNumber: string;
  supplierId: number;
  supplierName: string;
  outletName: string;
  warehouseName: string;
  status: string;
  expectedDeliveryDate: string;
  grandTotal: string;
  taxRatePercent: string;
  items: PoLine[];
}

interface GrRow {
  id: number;
  grNumber: string;
  poNumber: string;
  supplierName: string;
  warehouseName: string;
  receivedDate: string;
  deliveryNoteNo: string | null;
  temperatureC: string | null;
  qcStatus: string;
  items: { ingredientName: string; acceptedQty: string; rejectedQty: string; uomCode: string; batchNumber: string | null; expiryDate: string | null }[];
}

interface InvoiceRow {
  id: number;
  invoiceNumber: string;
  poNumber: string;
  grNumber: string;
  supplierName: string;
  invoiceDate: string;
  invoicedAmount: string;
  poAmount: string;
  receivedAmount: string;
  varianceAmount: string;
  matchStatus: string;
}

interface ProcReport {
  totalCommittedSpend: number;
  openPoCount: number;
  activeSupplierCount: number;
  flaggedInvoices: number;
  totalVariance: number;
  spendBySupplier: { supplierId: number; supplierName: string; poCount: number; totalSpend: number }[];
}

const STATUS_CLASS: Record<string, string> = {
  draft: 'text-[#475E75] bg-[#EAECEE]',
  pending_approval: 'text-[#B44B00] bg-[#FFF8F0]',
  approved: 'text-[#256F3A] bg-[#F5FAF5]',
  sent: 'text-[#0064D9] bg-[#EFF6FF]',
  partially_received: 'text-[#B44B00] bg-[#FFF8F0]',
  fully_received: 'text-[#256F3A] bg-[#F5FAF5]',
  converted: 'text-[#256F3A] bg-[#F5FAF5]',
  rejected: 'text-[#AA0808] bg-[#FFF3F3]',
  cancelled: 'text-[#AA0808] bg-[#FFF3F3]',
  matched: 'text-[#256F3A] bg-[#F5FAF5]',
  variance_flagged: 'text-[#AA0808] bg-[#FFF3F3]',
  passed: 'text-[#256F3A] bg-[#F5FAF5]',
  quarantine: 'text-[#B44B00] bg-[#FFF8F0]',
  failed: 'text-[#AA0808] bg-[#FFF3F3]',
};

export function MvpProcurementView({ user, outlet, company }: Props) {
  const [subTab, setSubTab] = useState<SubTab>('suppliers');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [suppliers, setSuppliers] = useState<SupplierRow[]>([]);
  const [prs, setPrs] = useState<PrRow[]>([]);
  const [pos, setPos] = useState<PoRow[]>([]);
  const [grs, setGrs] = useState<GrRow[]>([]);
  const [invoices, setInvoices] = useState<InvoiceRow[]>([]);
  const [report, setReport] = useState<ProcReport | null>(null);
  const [ingredients, setIngredients] = useState<MvpIngredient[]>([]);
  const [uoms, setUoms] = useState<MvpUom[]>([]);

  // Supplier Form
  const [supName, setSupName] = useState('');
  const [supCategory, setSupCategory] = useState('bahan_baku');
  const [supContact, setSupContact] = useState('');
  const [supPhone, setSupPhone] = useState('');
  const [supCity, setSupCity] = useState('');
  const [supTerms, setSupTerms] = useState('14');
  const [supLead, setSupLead] = useState('2');

  // PR Form
  const [prReason, setPrReason] = useState('');
  const [prNeeded, setPrNeeded] = useState(todayWib());
  const [prIngId, setPrIngId] = useState('');
  const [prQty, setPrQty] = useState('10');
  const [prUomId, setPrUomId] = useState('');
  const [prEstPrice, setPrEstPrice] = useState('0');
  const [prSubmitNow, setPrSubmitNow] = useState(true);

  // PO Form
  const [poSupplierId, setPoSupplierId] = useState('');
  const [poIngId, setPoIngId] = useState('');
  const [poQty, setPoQty] = useState('5');
  const [poUomId, setPoUomId] = useState('');
  const [poUnitPrice, setPoUnitPrice] = useState('100000');
  const [poTax, setPoTax] = useState('0');
  const [poExpected, setPoExpected] = useState(todayWib());
  const [poSubmitNow, setPoSubmitNow] = useState(true);

  // GR Form
  const [grPoId, setGrPoId] = useState('');
  const [grDeliveryNote, setGrDeliveryNote] = useState('');
  const [grTemp, setGrTemp] = useState('');
  const [grQcStatus, setGrQcStatus] = useState('passed');
  const [grBatch, setGrBatch] = useState('');
  const [grExpiry, setGrExpiry] = useState('');
  const [grAcceptedMap, setGrAcceptedMap] = useState<Record<number, string>>({});

  // Invoice 3-Way Match Form
  const [invNo, setInvNo] = useState('');
  const [invPoId, setInvPoId] = useState('');
  const [invAmount, setInvAmount] = useState('');
  const [invNotes, setInvNotes] = useState('');

  const canManage = user.permissions.includes('procurement.manage');
  const canApprove = user.permissions.includes('procurement.approve');

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [sRes, prRes, poRes, grRes, invRes, repRes, catRes] = await Promise.all([
        authFetch('/api/suppliers'),
        authFetch('/api/purchase-requisitions'),
        authFetch('/api/purchase-orders'),
        authFetch('/api/goods-receipts'),
        authFetch('/api/supplier-invoices'),
        authFetch('/api/procurement/reports'),
        authFetch('/api/catalog'),
      ]);
      const [sJson, prJson, poJson, grJson, invJson, repJson, catJson] = await Promise.all([
        sRes.json(), prRes.json(), poRes.json(), grRes.json(), invRes.json(), repRes.json(), catRes.json(),
      ]);
      if (sRes.ok) setSuppliers(sJson.suppliers || []);
      if (prRes.ok) setPrs(prJson.requisitions || []);
      if (poRes.ok) setPos(poJson.orders || []);
      if (grRes.ok) setGrs(grJson.receipts || []);
      if (invRes.ok) setInvoices(invJson.invoices || []);
      if (repRes.ok) setReport(repJson);
      if (catRes.ok) {
        const ingList = (catJson.ingredients || []) as MvpIngredient[];
        const uomList = (catJson.uoms || []) as MvpUom[];
        setIngredients(ingList);
        setUoms(uomList);
        if (!prIngId && ingList[0]) {
          setPrIngId(String(ingList[0].id));
          setPrUomId(String(ingList[0].purchaseUomId));
          setPoIngId(String(ingList[0].id));
          setPoUomId(String(ingList[0].purchaseUomId));
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data procurement.');
    } finally {
      setLoading(false);
    }
  }, [prIngId]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const createSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    const resp = await authFetch('/api/suppliers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: supName,
        category: supCategory,
        contactPerson: supContact,
        phone: supPhone,
        city: supCity,
        paymentTermsDays: Number(supTerms),
        leadTimeDays: Number(supLead),
      }),
    });
    const json = await resp.json();
    if (!resp.ok) { setError(json.error); return; }
    setSupName(''); setSupContact(''); setSupPhone(''); setSupCity('');
    setNotice(`Supplier ${json.supplier.name} berhasil ditambahkan.`);
    await loadAll();
  };

  const createPr = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    const resp = await authFetch('/api/purchase-requisitions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        outletId: outlet.id,
        neededDate: prNeeded,
        reason: prReason,
        submitNow: prSubmitNow,
        items: [{ ingredientId: Number(prIngId), quantity: Number(prQty), uomId: Number(prUomId), estimatedUnitPrice: Number(prEstPrice) }],
      }),
    });
    const json = await resp.json();
    if (!resp.ok) { setError(json.error); return; }
    setPrReason('');
    setNotice(`PR ${json.requisition.prNumber} berhasil dibuat.`);
    await loadAll();
  };

  const approvePr = async (id: number, decision: 'approve' | 'reject') => {
    const resp = await authFetch(`/api/purchase-requisitions/${id}/approve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ decision }),
    });
    const json = await resp.json();
    if (!resp.ok) { setError(json.error); return; }
    setNotice(`Status PR diperbarui menjadi ${json.requisition.status}.`);
    await loadAll();
  };

  const createPo = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    const resp = await authFetch('/api/purchase-orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        outletId: outlet.id,
        supplierId: Number(poSupplierId),
        expectedDeliveryDate: poExpected,
        taxRatePercent: Number(poTax),
        submitNow: poSubmitNow,
        items: [{ ingredientId: Number(poIngId), quantity: Number(poQty), uomId: Number(poUomId), unitPrice: Number(poUnitPrice) }],
      }),
    });
    const json = await resp.json();
    if (!resp.ok) { setError(json.error); return; }
    setNotice(`PO ${json.order.poNumber} berhasil dibuat.`);
    await loadAll();
  };

  const updatePoStatus = async (id: number, action: string) => {
    const resp = await authFetch(`/api/purchase-orders/${id}/status`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action }),
    });
    const json = await resp.json();
    if (!resp.ok) { setError(json.error); return; }
    setNotice(`Status PO diperbarui menjadi ${json.order.status}.`);
    await loadAll();
  };

  const selectedGrPo = pos.find((p) => String(p.id) === grPoId);

  const submitGr = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGrPo) return;
    setError(null);
    setNotice(null);
    const items = selectedGrPo.items.map((l) => ({
      poItemId: l.id,
      acceptedQty: Number(grAcceptedMap[l.id] ?? Math.max(0, Number(l.quantity) - Number(l.receivedQty))),
      rejectedQty: 0,
      batchNumber: grBatch || undefined,
      expiryDate: grExpiry || undefined,
    }));
    const resp = await authFetch('/api/goods-receipts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        poId: selectedGrPo.id,
        receivedDate: todayWib(),
        deliveryNoteNo: grDeliveryNote,
        temperatureC: grTemp,
        qcStatus: grQcStatus,
        items,
      }),
    });
    const json = await resp.json();
    if (!resp.ok) { setError(json.error); return; }
    setGrDeliveryNote(''); setGrBatch(''); setGrExpiry(''); setGrTemp('');
    setNotice(`Penerimaan ${json.receipt.grNumber} tercatat ke Stock Ledger.`);
    await loadAll();
  };

  const submitInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    const resp = await authFetch('/api/supplier-invoices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        invoiceNumber: invNo,
        poId: Number(invPoId),
        invoiceDate: todayWib(),
        invoicedAmount: Number(invAmount),
        notes: invNotes,
      }),
    });
    const json = await resp.json();
    if (!resp.ok) { setError(json.error); return; }
    setInvNo(''); setInvAmount(''); setInvNotes('');
    setNotice(`Invoice diverifikasi: ${json.invoice.matchStatus === 'matched' ? 'COCOK (Matched)' : 'SELISIH TERDETEKSI'}.`);
    await loadAll();
  };

  const tabs: { id: SubTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'suppliers', label: 'Supplier', icon: Building2 },
    { id: 'pr', label: 'Purchase Requisition', icon: ClipboardList },
    { id: 'po', label: 'Purchase Order', icon: FileCheck2 },
    { id: 'gr', label: 'Penerimaan (GR)', icon: Truck },
    { id: 'invoices', label: '3-Way Match', icon: Receipt },
    { id: 'reports', label: 'Laporan', icon: CheckCircle2 },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#1D2D3E]">Procurement & Pembelian</h1>
          <p className="text-xs text-[#556B82] mt-1">
            Manajemen supplier, PR, PO, penerimaan barang ke Stock Ledger, dan rekonsiliasi 3-Way Matching.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadAll()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-[#D5DADD] hover:bg-[#EAECEE] rounded-md cursor-pointer self-start"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Muat Ulang
        </button>
      </div>

      <div className="flex flex-wrap gap-1 border-b border-[#D5DADD] pb-2">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer transition-colors ${
                active ? 'bg-[#EBF5FF] text-[#0064D9]' : 'text-[#475E75] hover:bg-[#EAECEE]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {error && <div className="p-3 bg-[#FFF3F3] border border-[#F5C2C2] rounded-md text-xs text-[#AA0808]">{error}</div>}
      {notice && <div className="p-3 bg-[#F5FAF5] border border-[#C2DEC8] rounded-md text-xs text-[#256F3A]">{notice}</div>}

      {subTab === 'suppliers' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {canManage && (
            <form onSubmit={(e) => void createSupplier(e)} className="bg-white border border-[#D5DADD] rounded-lg p-5 space-y-3 h-fit">
              <h2 className="text-sm font-semibold text-[#1D2D3E]">Tambah Supplier Baru</h2>
              <input required placeholder="Nama Supplier *" value={supName} onChange={(e) => setSupName(e.target.value)} className="w-full px-3 py-2 text-xs border border-[#D5DADD] rounded-md" />
              <select value={supCategory} onChange={(e) => setSupCategory(e.target.value)} className="w-full px-3 py-2 text-xs border border-[#D5DADD] rounded-md">
                <option value="bahan_baku">Bahan Baku & Kopi</option>
                <option value="dairy">Dairy & Susu</option>
                <option value="kemasan">Kemasan & Cup</option>
                <option value="bakery">Bakery & Makanan</option>
                <option value="peralatan">Peralatan & Umum</option>
              </select>
              <input placeholder="Nama PIC / Kontak" value={supContact} onChange={(e) => setSupContact(e.target.value)} className="w-full px-3 py-2 text-xs border border-[#D5DADD] rounded-md" />
              <div className="grid grid-cols-2 gap-2">
                <input placeholder="No. Telepon" value={supPhone} onChange={(e) => setSupPhone(e.target.value)} className="w-full px-3 py-2 text-xs border border-[#D5DADD] rounded-md" />
                <input placeholder="Kota" value={supCity} onChange={(e) => setSupCity(e.target.value)} className="w-full px-3 py-2 text-xs border border-[#D5DADD] rounded-md" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <label className="text-[11px] text-[#556B82]">
                  Termin (hari)
                  <input type="number" min="0" value={supTerms} onChange={(e) => setSupTerms(e.target.value)} className="w-full mt-1 px-3 py-1.5 text-xs text-[#1D2D3E] border border-[#D5DADD] rounded-md" />
                </label>
                <label className="text-[11px] text-[#556B82]">
                  Lead Time (hari)
                  <input type="number" min="0" value={supLead} onChange={(e) => setSupLead(e.target.value)} className="w-full mt-1 px-3 py-1.5 text-xs text-[#1D2D3E] border border-[#D5DADD] rounded-md" />
                </label>
              </div>
              <button type="submit" className="w-full py-2 text-xs font-semibold text-white bg-[#0064D9] hover:bg-[#004FB3] rounded-md cursor-pointer inline-flex items-center justify-center gap-1.5">
                <Plus className="w-3.5 h-3.5" /> Simpan Supplier
              </button>
            </form>
          )}
          <div className={`${canManage ? 'lg:col-span-2' : 'lg:col-span-3'} bg-white border border-[#D5DADD] rounded-lg p-5 overflow-x-auto`}>
            <h2 className="text-sm font-semibold text-[#1D2D3E] mb-3">Daftar Supplier ({suppliers.length})</h2>
            {suppliers.length === 0 ? (
              <p className="text-xs text-[#556B82] py-6 text-center">Belum ada supplier terdaftar. Tambahkan supplier pertama Anda.</p>
            ) : (
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-[#D5DADD] text-[#556B82] text-left">
                    <th className="py-2 font-medium">Kode</th>
                    <th className="py-2 font-medium">Nama</th>
                    <th className="py-2 font-medium">Kontak</th>
                    <th className="py-2 font-medium text-right">Termin</th>
                    <th className="py-2 font-medium text-right">Total PO</th>
                    <th className="py-2 font-medium text-right">Rating</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAECEE]">
                  {suppliers.map((s) => (
                    <tr key={s.id}>
                      <td className="py-2.5 font-mono text-[#556B82]">{s.code}</td>
                      <td className="py-2.5 font-medium text-[#1D2D3E]">{s.name}<div className="text-[11px] font-normal text-[#556B82]">{s.category} · {s.city || '-'}</div></td>
                      <td className="py-2.5 text-[#475E75]">{s.contactPerson || '-'}<div className="text-[11px] text-[#556B82]">{s.phone || '-'}</div></td>
                      <td className="py-2.5 text-right tabular-nums">{s.paymentTermsDays} hr</td>
                      <td className="py-2.5 text-right tabular-nums font-medium">{formatIdr(s.totalSpend)}</td>
                      <td className="py-2.5 text-right tabular-nums">{Number(s.rating || 0).toFixed(1)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {subTab === 'pr' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {canManage && (
            <form onSubmit={(e) => void createPr(e)} className="bg-white border border-[#D5DADD] rounded-lg p-5 space-y-3 h-fit">
              <h2 className="text-sm font-semibold text-[#1D2D3E]">Buat Purchase Requisition</h2>
              <input required placeholder="Keperluan / Alasan PR *" value={prReason} onChange={(e) => setPrReason(e.target.value)} className="w-full px-3 py-2 text-xs border border-[#D5DADD] rounded-md" />
              <label className="block text-[11px] text-[#556B82]">
                Tanggal Dibutuhkan
                <input type="date" value={prNeeded} onChange={(e) => setPrNeeded(e.target.value)} className="w-full mt-1 px-3 py-1.5 text-xs text-[#1D2D3E] border border-[#D5DADD] rounded-md" />
              </label>
              <select value={prIngId} onChange={(e) => setPrIngId(e.target.value)} className="w-full px-3 py-2 text-xs border border-[#D5DADD] rounded-md">
                {ingredients.map((i) => <option key={i.id} value={i.id}>{i.code} · {i.name}</option>)}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <input type="number" step="0.01" min="0.01" placeholder="Jumlah" value={prQty} onChange={(e) => setPrQty(e.target.value)} className="w-full px-3 py-2 text-xs border border-[#D5DADD] rounded-md" />
                <select value={prUomId} onChange={(e) => setPrUomId(e.target.value)} className="w-full px-3 py-2 text-xs border border-[#D5DADD] rounded-md">
                  {uoms.map((u) => <option key={u.id} value={u.id}>{u.code}</option>)}
                </select>
              </div>
              <input type="number" min="0" placeholder="Estimasi harga satuan (Rp)" value={prEstPrice} onChange={(e) => setPrEstPrice(e.target.value)} className="w-full px-3 py-2 text-xs border border-[#D5DADD] rounded-md" />
              <label className="flex items-center gap-2 text-xs text-[#475E75]">
                <input type="checkbox" checked={prSubmitNow} onChange={(e) => setPrSubmitNow(e.target.checked)} />
                Langsung ajukan untuk persetujuan
              </label>
              <button type="submit" className="w-full py-2 text-xs font-semibold text-white bg-[#0064D9] hover:bg-[#004FB3] rounded-md cursor-pointer">
                Simpan PR
              </button>
            </form>
          )}
          <div className={`${canManage ? 'lg:col-span-2' : 'lg:col-span-3'} bg-white border border-[#D5DADD] rounded-lg p-5 overflow-x-auto`}>
            <h2 className="text-sm font-semibold text-[#1D2D3E] mb-3">Daftar PR ({prs.length})</h2>
            {prs.length === 0 ? (
              <p className="text-xs text-[#556B82] py-6 text-center">Belum ada permintaan pembelian.</p>
            ) : (
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-[#D5DADD] text-[#556B82] text-left">
                    <th className="py-2 font-medium">No. PR</th>
                    <th className="py-2 font-medium">Alasan & Item</th>
                    <th className="py-2 font-medium text-right">Estimasi</th>
                    <th className="py-2 font-medium">Status</th>
                    <th className="py-2 font-medium text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAECEE]">
                  {prs.map((r) => (
                    <tr key={r.id}>
                      <td className="py-2.5 font-mono text-[#1D2D3E]">{r.prNumber}<div className="text-[11px] font-sans text-[#556B82]">{r.neededDate}</div></td>
                      <td className="py-2.5 text-[#1D2D3E]">{r.reason}<div className="text-[11px] text-[#556B82]">{r.items.map((it) => `${it.ingredientName} ${formatQty(it.quantity)} ${it.uomCode}`).join(', ')}</div></td>
                      <td className="py-2.5 text-right tabular-nums">{formatIdr(r.estimatedTotal)}</td>
                      <td className="py-2.5"><span className={`px-2 py-0.5 rounded text-[11px] font-medium ${STATUS_CLASS[r.status] || 'bg-[#EAECEE]'}`}>{r.status}</span></td>
                      <td className="py-2.5 text-right space-x-1">
                        {canApprove && r.status === 'pending_approval' && (
                          <>
                            <button type="button" onClick={() => void approvePr(r.id, 'approve')} className="px-2 py-1 text-[11px] font-medium text-white bg-[#256F3A] rounded cursor-pointer">Setujui</button>
                            <button type="button" onClick={() => void approvePr(r.id, 'reject')} className="px-2 py-1 text-[11px] font-medium text-[#AA0808] border border-[#F5C2C2] rounded cursor-pointer">Tolak</button>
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

      {subTab === 'po' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {canManage && (
            <form onSubmit={(e) => void createPo(e)} className="bg-white border border-[#D5DADD] rounded-lg p-5 space-y-3 h-fit">
              <h2 className="text-sm font-semibold text-[#1D2D3E]">Buat Purchase Order</h2>
              <select required value={poSupplierId} onChange={(e) => setPoSupplierId(e.target.value)} className="w-full px-3 py-2 text-xs border border-[#D5DADD] rounded-md">
                <option value="">Pilih Supplier *</option>
                {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
              <select value={poIngId} onChange={(e) => setPoIngId(e.target.value)} className="w-full px-3 py-2 text-xs border border-[#D5DADD] rounded-md">
                {ingredients.map((i) => <option key={i.id} value={i.id}>{i.code} · {i.name}</option>)}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <input type="number" step="0.01" min="0.01" placeholder="Qty" value={poQty} onChange={(e) => setPoQty(e.target.value)} className="w-full px-3 py-2 text-xs border border-[#D5DADD] rounded-md" />
                <select value={poUomId} onChange={(e) => setPoUomId(e.target.value)} className="w-full px-3 py-2 text-xs border border-[#D5DADD] rounded-md">
                  {uoms.map((u) => <option key={u.id} value={u.id}>{u.code}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <label className="text-[11px] text-[#556B82]">
                  Harga Satuan (Rp)
                  <input type="number" min="0" value={poUnitPrice} onChange={(e) => setPoUnitPrice(e.target.value)} className="w-full mt-1 px-3 py-1.5 text-xs text-[#1D2D3E] border border-[#D5DADD] rounded-md" />
                </label>
                <label className="text-[11px] text-[#556B82]">
                  Pajak (%)
                  <input type="number" min="0" max="30" value={poTax} onChange={(e) => setPoTax(e.target.value)} className="w-full mt-1 px-3 py-1.5 text-xs text-[#1D2D3E] border border-[#D5DADD] rounded-md" />
                </label>
              </div>
              <label className="block text-[11px] text-[#556B82]">
                Estimasi Tiba
                <input type="date" value={poExpected} onChange={(e) => setPoExpected(e.target.value)} className="w-full mt-1 px-3 py-1.5 text-xs text-[#1D2D3E] border border-[#D5DADD] rounded-md" />
              </label>
              <label className="flex items-center gap-2 text-xs text-[#475E75]">
                <input type="checkbox" checked={poSubmitNow} onChange={(e) => setPoSubmitNow(e.target.checked)} />
                Ajukan persetujuan sekarang
              </label>
              <button type="submit" className="w-full py-2 text-xs font-semibold text-white bg-[#0064D9] hover:bg-[#004FB3] rounded-md cursor-pointer">
                Terbitkan PO
              </button>
            </form>
          )}
          <div className={`${canManage ? 'lg:col-span-2' : 'lg:col-span-3'} bg-white border border-[#D5DADD] rounded-lg p-5 overflow-x-auto`}>
            <h2 className="text-sm font-semibold text-[#1D2D3E] mb-3">Daftar PO ({pos.length})</h2>
            {pos.length === 0 ? (
              <p className="text-xs text-[#556B82] py-6 text-center">Belum ada Purchase Order.</p>
            ) : (
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-[#D5DADD] text-[#556B82] text-left">
                    <th className="py-2 font-medium">No. PO</th>
                    <th className="py-2 font-medium">Supplier</th>
                    <th className="py-2 font-medium text-right">Total</th>
                    <th className="py-2 font-medium">Status</th>
                    <th className="py-2 font-medium text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAECEE]">
                  {pos.map((po) => (
                    <tr key={po.id}>
                      <td className="py-2.5 font-mono">{po.poNumber}<div className="text-[11px] font-sans text-[#556B82]">{po.expectedDeliveryDate}</div></td>
                      <td className="py-2.5 font-medium text-[#1D2D3E]">{po.supplierName}<div className="text-[11px] font-normal text-[#556B82]">{po.items.map((i) => `${i.ingredientName} ${formatQty(i.receivedQty)}/${formatQty(i.quantity)} ${i.uomCode}`).join(', ')}</div></td>
                      <td className="py-2.5 text-right tabular-nums font-medium">{formatIdr(po.grandTotal)}</td>
                      <td className="py-2.5"><span className={`px-2 py-0.5 rounded text-[11px] font-medium ${STATUS_CLASS[po.status] || 'bg-[#EAECEE]'}`}>{po.status}</span></td>
                      <td className="py-2.5 text-right space-x-1 whitespace-nowrap">
                        {canApprove && po.status === 'pending_approval' && (
                          <button type="button" onClick={() => void updatePoStatus(po.id, 'approve')} className="px-2 py-1 text-[11px] font-medium text-white bg-[#256F3A] rounded cursor-pointer">Setujui</button>
                        )}
                        {canManage && po.status === 'approved' && (
                          <button type="button" onClick={() => void updatePoStatus(po.id, 'send')} className="px-2 py-1 text-[11px] font-medium text-[#0064D9] border border-[#B3D7FF] rounded cursor-pointer">Kirim</button>
                        )}
                        {canManage && ['approved', 'sent', 'partially_received'].includes(po.status) && (
                          <button type="button" onClick={() => { setGrPoId(String(po.id)); setSubTab('gr'); }} className="px-2 py-1 text-[11px] font-medium text-[#0064D9] border border-[#B3D7FF] rounded cursor-pointer">Terima</button>
                        )}
                        <button
                          type="button"
                          onClick={() => printPurchaseOrder(po, company)}
                          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-[#435A70] border border-[#D4DCE4] rounded hover:bg-[#EAEFF4] cursor-pointer"
                          title="Cetak Purchase Order (A4)"
                        >
                          <Printer className="w-3 h-3" />
                          Cetak
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {subTab === 'gr' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {canManage && (
            <form onSubmit={(e) => void submitGr(e)} className="bg-white border border-[#D5DADD] rounded-lg p-5 space-y-3 h-fit">
              <h2 className="text-sm font-semibold text-[#1D2D3E]">Catat Penerimaan Barang (GR)</h2>
              <select required value={grPoId} onChange={(e) => setGrPoId(e.target.value)} className="w-full px-3 py-2 text-xs border border-[#D5DADD] rounded-md">
                <option value="">Pilih PO yang diterima *</option>
                {pos.filter((p) => ['approved', 'sent', 'partially_received'].includes(p.status)).map((p) => (
                  <option key={p.id} value={p.id}>{p.poNumber} · {p.supplierName}</option>
                ))}
              </select>
              {selectedGrPo && (
                <div className="space-y-2 border-t border-[#D5DADD] pt-2">
                  {selectedGrPo.items.map((l) => (
                    <div key={l.id} className="text-xs space-y-1">
                      <p className="font-medium text-[#1D2D3E]">{l.ingredientName} (Sisa {formatQty(Number(l.quantity) - Number(l.receivedQty))} {l.uomCode})</p>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={grAcceptedMap[l.id] ?? String(Math.max(0, Number(l.quantity) - Number(l.receivedQty)))}
                        onChange={(e) => setGrAcceptedMap((prev) => ({ ...prev, [l.id]: e.target.value }))}
                        className="w-full px-2.5 py-1.5 text-xs border border-[#D5DADD] rounded-md"
                      />
                    </div>
                  ))}
                </div>
              )}
              <input placeholder="No. Surat Jalan" value={grDeliveryNote} onChange={(e) => setGrDeliveryNote(e.target.value)} className="w-full px-3 py-2 text-xs border border-[#D5DADD] rounded-md" />
              <div className="grid grid-cols-2 gap-2">
                <input placeholder="No. Batch (opsional)" value={grBatch} onChange={(e) => setGrBatch(e.target.value)} className="w-full px-3 py-2 text-xs border border-[#D5DADD] rounded-md" />
                <input type="date" value={grExpiry} onChange={(e) => setGrExpiry(e.target.value)} className="w-full px-3 py-2 text-xs border border-[#D5DADD] rounded-md" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input type="number" step="0.1" placeholder="Suhu °C" value={grTemp} onChange={(e) => setGrTemp(e.target.value)} className="w-full px-3 py-2 text-xs border border-[#D5DADD] rounded-md" />
                <select value={grQcStatus} onChange={(e) => setGrQcStatus(e.target.value)} className="w-full px-3 py-2 text-xs border border-[#D5DADD] rounded-md">
                  <option value="passed">QC Lolos</option>
                  <option value="quarantine">Karantina</option>
                  <option value="failed">Ditolak</option>
                </select>
              </div>
              <button type="submit" disabled={!selectedGrPo} className="w-full py-2 text-xs font-semibold text-white bg-[#0064D9] disabled:opacity-50 rounded-md cursor-pointer">
                Posting ke Stock Ledger
              </button>
            </form>
          )}
          <div className={`${canManage ? 'lg:col-span-2' : 'lg:col-span-3'} bg-white border border-[#D5DADD] rounded-lg p-5 overflow-x-auto`}>
            <h2 className="text-sm font-semibold text-[#1D2D3E] mb-3">Riwayat Penerimaan ({grs.length})</h2>
            {grs.length === 0 ? (
              <p className="text-xs text-[#556B82] py-6 text-center">Belum ada barang diterima.</p>
            ) : (
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-[#D5DADD] text-[#556B82] text-left">
                    <th className="py-2 font-medium">No. GR</th>
                    <th className="py-2 font-medium">PO & Supplier</th>
                    <th className="py-2 font-medium">Batch / Expiry</th>
                    <th className="py-2 font-medium">QC</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAECEE]">
                  {grs.map((g) => (
                    <tr key={g.id}>
                      <td className="py-2.5 font-mono">{g.grNumber}<div className="text-[11px] font-sans text-[#556B82]">{g.receivedDate}</div></td>
                      <td className="py-2.5">{g.poNumber}<div className="text-[11px] text-[#556B82]">{g.supplierName}</div></td>
                      <td className="py-2.5 text-[11px] text-[#475E75]">{g.items.map((it) => `${it.ingredientName}: ${formatQty(it.acceptedQty)} ${it.uomCode} (${it.batchNumber || '-'}${it.expiryDate ? `, exp ${it.expiryDate}` : ''})`).join('; ')}</td>
                      <td className="py-2.5"><span className={`px-2 py-0.5 rounded text-[11px] font-medium ${STATUS_CLASS[g.qcStatus] || 'bg-[#EAECEE]'}`}>{g.qcStatus}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {subTab === 'invoices' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {canManage && (
            <form onSubmit={(e) => void submitInvoice(e)} className="bg-white border border-[#D5DADD] rounded-lg p-5 space-y-3 h-fit">
              <h2 className="text-sm font-semibold text-[#1D2D3E]">Verifikasi Invoice (3-Way Match)</h2>
              <input required placeholder="No. Invoice Supplier *" value={invNo} onChange={(e) => setInvNo(e.target.value)} className="w-full px-3 py-2 text-xs border border-[#D5DADD] rounded-md" />
              <select required value={invPoId} onChange={(e) => setInvPoId(e.target.value)} className="w-full px-3 py-2 text-xs border border-[#D5DADD] rounded-md">
                <option value="">Pilih PO *</option>
                {pos.map((p) => <option key={p.id} value={p.id}>{p.poNumber} · {formatIdr(p.grandTotal)}</option>)}
              </select>
              <input required type="number" min="0" placeholder="Nominal Invoice (Rp) *" value={invAmount} onChange={(e) => setInvAmount(e.target.value)} className="w-full px-3 py-2 text-xs border border-[#D5DADD] rounded-md" />
              <input placeholder="Catatan" value={invNotes} onChange={(e) => setInvNotes(e.target.value)} className="w-full px-3 py-2 text-xs border border-[#D5DADD] rounded-md" />
              <button type="submit" className="w-full py-2 text-xs font-semibold text-white bg-[#0064D9] rounded-md cursor-pointer">
                Cocokkan PO ↔ GR ↔ Invoice
              </button>
            </form>
          )}
          <div className={`${canManage ? 'lg:col-span-2' : 'lg:col-span-3'} bg-white border border-[#D5DADD] rounded-lg p-5 overflow-x-auto`}>
            <h2 className="text-sm font-semibold text-[#1D2D3E] mb-3">Hasil Three-Way Matching ({invoices.length})</h2>
            {invoices.length === 0 ? (
              <p className="text-xs text-[#556B82] py-6 text-center">Belum ada invoice supplier diverifikasi.</p>
            ) : (
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-[#D5DADD] text-[#556B82] text-left">
                    <th className="py-2 font-medium">Invoice / PO</th>
                    <th className="py-2 font-medium text-right">PO</th>
                    <th className="py-2 font-medium text-right">Diterima</th>
                    <th className="py-2 font-medium text-right">Invoice</th>
                    <th className="py-2 font-medium text-right">Selisih</th>
                    <th className="py-2 font-medium">Status</th>
                    <th className="py-2 font-medium text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAECEE]">
                  {invoices.map((inv) => (
                    <tr key={inv.id}>
                      <td className="py-2.5 font-mono">{inv.invoiceNumber}<div className="text-[11px] font-sans text-[#556B82]">{inv.poNumber} · {inv.supplierName}</div></td>
                      <td className="py-2.5 text-right tabular-nums">{formatIdr(inv.poAmount)}</td>
                      <td className="py-2.5 text-right tabular-nums">{formatIdr(inv.receivedAmount)}</td>
                      <td className="py-2.5 text-right tabular-nums font-medium">{formatIdr(inv.invoicedAmount)}</td>
                      <td className="py-2.5 text-right tabular-nums">{formatIdr(inv.varianceAmount)}</td>
                      <td className="py-2.5"><span className={`px-2 py-0.5 rounded text-[11px] font-medium ${STATUS_CLASS[inv.matchStatus] || 'bg-[#EAECEE]'}`}>{inv.matchStatus === 'matched' ? 'Cocok' : 'Selisih'}</span></td>
                      <td className="py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => printSupplierInvoice(inv, company)}
                          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-[#435A70] border border-[#D4DCE4] rounded hover:bg-[#EAEFF4] cursor-pointer"
                          title="Cetak Ringkasan Faktur 3-Way Match (A4)"
                        >
                          <Printer className="w-3 h-3" />
                          Cetak
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {subTab === 'reports' && report && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-[#D5DADD] rounded-lg p-4"><p className="text-[11px] text-[#556B82]">Total Belanja PO</p><p className="text-lg font-bold tabular-nums mt-1">{formatIdr(report.totalCommittedSpend)}</p></div>
            <div className="bg-white border border-[#D5DADD] rounded-lg p-4"><p className="text-[11px] text-[#556B82]">PO Terbuka</p><p className="text-lg font-bold tabular-nums mt-1">{report.openPoCount}</p></div>
            <div className="bg-white border border-[#D5DADD] rounded-lg p-4"><p className="text-[11px] text-[#556B82]">Supplier Aktif</p><p className="text-lg font-bold tabular-nums mt-1">{report.activeSupplierCount}</p></div>
            <div className="bg-white border border-[#D5DADD] rounded-lg p-4"><p className="text-[11px] text-[#556B82]">Selisih 3-Way Match</p><p className={`text-lg font-bold tabular-nums mt-1 ${report.flaggedInvoices > 0 ? 'text-[#AA0808]' : 'text-[#256F3A]'}`}>{formatIdr(report.totalVariance)}</p></div>
          </div>
          <div className="bg-white border border-[#D5DADD] rounded-lg p-5 overflow-x-auto">
            <h2 className="text-sm font-semibold text-[#1D2D3E] mb-3">Belanja per Supplier</h2>
            {report.spendBySupplier.length === 0 ? (
              <p className="text-xs text-[#556B82]">Belum ada belanja PO yang disetujui.</p>
            ) : (
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-[#D5DADD] text-[#556B82] text-left">
                    <th className="py-2 font-medium">Supplier</th>
                    <th className="py-2 font-medium text-right">Jumlah PO</th>
                    <th className="py-2 font-medium text-right">Total Nilai</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAECEE]">
                  {report.spendBySupplier.map((r) => (
                    <tr key={r.supplierId}>
                      <td className="py-2.5 font-medium text-[#1D2D3E]">{r.supplierName}</td>
                      <td className="py-2.5 text-right tabular-nums">{r.poCount}</td>
                      <td className="py-2.5 text-right tabular-nums font-medium">{formatIdr(r.totalSpend)}</td>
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
