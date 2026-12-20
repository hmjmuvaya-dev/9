import { useCallback, useEffect, useState } from 'react';
import { Plus, RefreshCw, Trash2 } from 'lucide-react';
import { authFetch } from '../../lib/firebase';
import type { MvpCatalog, MvpCostingItem, MvpRecipe, MvpUser } from '../../types/mvp';
import { formatIdr, formatPct, formatQty } from '../../utils/mvpFormat';

interface Props {
  user: MvpUser;
}

export function MvpProductsRecipesView({ user }: Props) {
  const [subTab, setSubTab] = useState<'products' | 'recipes' | 'costing'>('products');
  const [catalog, setCatalog] = useState<MvpCatalog | null>(null);
  const [recipes, setRecipes] = useState<MvpRecipe[]>([]);
  const [costing, setCosting] = useState<MvpCostingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Add Product form
  const [pSku, setPSku] = useState('');
  const [pName, setPName] = useState('');
  const [pCatId, setPCatId] = useState('');
  const [pPrice, setPPrice] = useState('');

  // Add Ingredient form
  const [iCode, setICode] = useState('');
  const [iName, setIName] = useState('');
  const [iCatId, setICatId] = useState('');
  const [iUomId, setIUomId] = useState('');
  const [iMin, setIMin] = useState('100');
  const [iCost, setICost] = useState('');

  // New Recipe Version form
  const [rProdId, setRProdId] = useState('');
  const [rLines, setRLines] = useState<{ ingredientId: string; quantity: string; uomId: string }[]>([
    { ingredientId: '', quantity: '', uomId: '' },
  ]);

  const canManageProduct = user.permissions.includes('product.manage');
  const canManageRecipe = user.permissions.includes('recipe.manage');
  const canManageInv = user.permissions.includes('inventory.manage');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [catResp, recResp, costResp] = await Promise.all([
        authFetch('/api/catalog'),
        authFetch('/api/recipes'),
        authFetch('/api/costing'),
      ]);
      if (catResp.ok) {
        const c = (await catResp.json()) as MvpCatalog;
        setCatalog(c);
        setPCatId((prev) => prev || String(c.categories[0]?.id || ''));
        setICatId((prev) => prev || String(c.ingredientCategories[0]?.id || ''));
        setIUomId((prev) => prev || String(c.uoms[0]?.id || ''));
        setRProdId((prev) => prev || String(c.products[0]?.id || ''));
      }
      if (recResp.ok) {
        const r = await recResp.json();
        setRecipes(r.recipes || []);
      }
      if (costResp.ok) {
        const cs = await costResp.json();
        setCosting(cs.costing || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    try {
      const resp = await authFetch('/api/products', {
        method: 'POST',
        body: JSON.stringify({
          sku: pSku,
          name: pName,
          categoryId: Number(pCatId),
          sellingPrice: Number(pPrice),
        }),
      });
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || 'Gagal menambah produk.');
      setPSku('');
      setPName('');
      setPPrice('');
      setNotice({ type: 'ok', text: `Produk ${json.product.name} berhasil ditambahkan.` });
      void load();
    } catch (err) {
      setNotice({ type: 'err', text: err instanceof Error ? err.message : 'Gagal.' });
    }
  };

  const handleToggleAvailability = async (prodId: number, current: boolean) => {
    const resp = await authFetch(`/api/products/${prodId}`, {
      method: 'PUT',
      body: JSON.stringify({ isAvailable: !current }),
    });
    if (resp.ok) void load();
  };

  const handleCreateIngredient = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    try {
      const resp = await authFetch('/api/ingredients', {
        method: 'POST',
        body: JSON.stringify({
          code: iCode,
          name: iName,
          categoryId: Number(iCatId),
          baseUomId: Number(iUomId),
          purchaseUomId: Number(iUomId),
          conversionFactor: 1,
          minimumStock: Number(iMin) || 0,
          standardCost: iCost.trim() === '' ? null : Number(iCost),
        }),
      });
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || 'Gagal menambah bahan baku.');
      setICode('');
      setIName('');
      setICost('');
      setNotice({ type: 'ok', text: `Bahan baku ${json.ingredient.name} ditambahkan.` });
      void load();
    } catch (err) {
      setNotice({ type: 'err', text: err instanceof Error ? err.message : 'Gagal.' });
    }
  };

  const handleSaveRecipe = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    const valid = rLines.filter((l) => l.ingredientId && Number(l.quantity) > 0 && l.uomId);
    if (valid.length === 0) {
      setNotice({ type: 'err', text: 'Isi minimal 1 baris bahan baku untuk resep.' });
      return;
    }
    try {
      const resp = await authFetch('/api/recipes', {
        method: 'POST',
        body: JSON.stringify({
          productId: Number(rProdId),
          ingredients: valid.map((l) => ({
            ingredientId: Number(l.ingredientId),
            quantity: Number(l.quantity),
            uomId: Number(l.uomId),
          })),
        }),
      });
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || 'Gagal menyimpan versi resep.');
      setNotice({
        type: 'ok',
        text: `Resep versi v${json.version.versionNumber} disimpan. Versi lama otomatis diarsipkan.`,
      });
      setRLines([{ ingredientId: '', quantity: '', uomId: '' }]);
      void load();
    } catch (err) {
      setNotice({ type: 'err', text: err instanceof Error ? err.message : 'Gagal.' });
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#17191C]">
            Produk, Resep & HPP
          </h1>
          <p className="text-xs text-[#6E7687] mt-1">
            Kelola katalog menu, bahan baku, resep berversi, serta perhitungan biaya & margin otomatis.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex border border-[#E4E7EC] rounded-md bg-white p-0.5">
            {([
              ['products', 'Menu & Bahan'],
              ['recipes', 'Resep Berversi'],
              ['costing', 'Costing & Margin'],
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
          <button
            type="button"
            onClick={() => void load()}
            className="p-1.5 bg-white border border-[#E4E7EC] rounded-md cursor-pointer hover:bg-[#F2F4F7]"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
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

      {subTab === 'products' && (
        <div className="space-y-6">
          {canManageProduct && catalog && (
            <form onSubmit={handleCreateProduct} className="bg-white border border-[#E4E7EC] rounded-lg p-4 space-y-3">
              <h2 className="text-sm font-semibold text-[#17191C]">Tambah Menu Baru</h2>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
                <input required placeholder="SKU (mis. ESP-02)" value={pSku} onChange={(e) => setPSku(e.target.value)} className="px-2.5 py-1.5 text-xs border border-[#E4E7EC] rounded-md" />
                <input required placeholder="Nama produk" value={pName} onChange={(e) => setPName(e.target.value)} className="px-2.5 py-1.5 text-xs border border-[#E4E7EC] rounded-md md:col-span-2" />
                <select value={pCatId} onChange={(e) => setPCatId(e.target.value)} className="px-2.5 py-1.5 text-xs border border-[#E4E7EC] rounded-md bg-white">
                  {catalog.categories.map((c) => <option key={c.id} value={String(c.id)}>{c.name}</option>)}
                </select>
                <div className="flex gap-2">
                  <input required type="number" min="0" placeholder="Harga Rp" value={pPrice} onChange={(e) => setPPrice(e.target.value)} className="w-full px-2.5 py-1.5 text-xs border border-[#E4E7EC] rounded-md" />
                  <button type="submit" className="px-3 py-1.5 text-xs font-medium text-white bg-[#6F3E1D] rounded-md cursor-pointer whitespace-nowrap">
                    Simpan
                  </button>
                </div>
              </div>
            </form>
          )}

          <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
            <div className="px-4 py-3 border-b border-[#E4E7EC] text-sm font-semibold text-[#17191C]">
              Daftar Produk ({catalog?.products.length || 0})
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-[#F7F8FA] border-b border-[#E4E7EC] text-[#6E7687] text-left">
                  <tr>
                    <th className="px-4 py-2 font-medium">SKU</th>
                    <th className="px-4 py-2 font-medium">Produk</th>
                    <th className="px-4 py-2 font-medium">Kategori</th>
                    <th className="px-4 py-2 font-medium text-right">Harga Jual</th>
                    <th className="px-4 py-2 font-medium">Resep</th>
                    <th className="px-4 py-2 font-medium text-right">Ketersediaan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2F4F7]">
                  {(catalog?.products || []).map((p) => (
                    <tr key={p.id}>
                      <td className="px-4 py-2 font-mono text-[#6E7687]">{p.sku}</td>
                      <td className="px-4 py-2 font-medium text-[#17191C]">{p.name}</td>
                      <td className="px-4 py-2 text-[#525866]">{p.categoryName}</td>
                      <td className="px-4 py-2 text-right tabular-nums font-medium">{formatIdr(p.sellingPrice)}</td>
                      <td className="px-4 py-2 text-[#525866]">
                        {p.activeRecipeVersionNumber ? `v${p.activeRecipeVersionNumber}` : 'Belum ada'}
                      </td>
                      <td className="px-4 py-2 text-right">
                        <button
                          type="button"
                          disabled={!canManageProduct}
                          onClick={() => void handleToggleAvailability(p.id, p.isAvailable)}
                          className={`text-xs font-medium cursor-pointer disabled:cursor-default ${
                            p.isAvailable ? 'text-[#0F766E]' : 'text-[#B91C1C]'
                          }`}
                        >
                          {p.isAvailable ? 'Tersedia' : 'Habis'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {canManageInv && catalog && (
            <form onSubmit={handleCreateIngredient} className="bg-white border border-[#E4E7EC] rounded-lg p-4 space-y-3">
              <h2 className="text-sm font-semibold text-[#17191C]">Tambah Bahan Baku Baru</h2>
              <div className="grid grid-cols-2 md:grid-cols-6 gap-2">
                <input required placeholder="Kode (ING-XX)" value={iCode} onChange={(e) => setICode(e.target.value)} className="px-2.5 py-1.5 text-xs border border-[#E4E7EC] rounded-md" />
                <input required placeholder="Nama bahan" value={iName} onChange={(e) => setIName(e.target.value)} className="px-2.5 py-1.5 text-xs border border-[#E4E7EC] rounded-md md:col-span-2" />
                <select value={iUomId} onChange={(e) => setIUomId(e.target.value)} className="px-2.5 py-1.5 text-xs border border-[#E4E7EC] rounded-md bg-white">
                  {catalog.uoms.map((u) => <option key={u.id} value={String(u.id)}>{u.code} ({u.name})</option>)}
                </select>
                <input type="number" min="0" placeholder="Stok min" value={iMin} onChange={(e) => setIMin(e.target.value)} className="px-2.5 py-1.5 text-xs border border-[#E4E7EC] rounded-md" />
                <div className="flex gap-2">
                  <input type="number" min="0" step="any" placeholder="HPP/satuan" value={iCost} onChange={(e) => setICost(e.target.value)} className="w-full px-2.5 py-1.5 text-xs border border-[#E4E7EC] rounded-md" />
                  <button type="submit" className="px-3 py-1.5 text-xs font-medium text-white bg-[#6F3E1D] rounded-md cursor-pointer">
                    +
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      )}

      {subTab === 'recipes' && (
        <div className="space-y-6">
          {canManageRecipe && catalog && (
            <form onSubmit={handleSaveRecipe} className="bg-white border border-[#E4E7EC] rounded-lg p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-[#17191C]">Buat / Perbarui Versi Resep</h2>
                <select value={rProdId} onChange={(e) => setRProdId(e.target.value)} className="px-2.5 py-1.5 text-xs border border-[#E4E7EC] rounded-md bg-white">
                  {catalog.products.map((p) => <option key={p.id} value={String(p.id)}>{p.name} ({p.sku})</option>)}
                </select>
              </div>
              <div className="space-y-2">
                {rLines.map((line, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2">
                    <select
                      value={line.ingredientId}
                      onChange={(e) => {
                        const ing = catalog.ingredients.find((x) => String(x.id) === e.target.value);
                        setRLines((prev) =>
                          prev.map((l, i) =>
                            i === idx ? { ...l, ingredientId: e.target.value, uomId: l.uomId || String(ing?.baseUomId || '') } : l
                          )
                        );
                      }}
                      className="col-span-6 px-2.5 py-1.5 text-xs border border-[#E4E7EC] rounded-md bg-white"
                    >
                      <option value="">Pilih bahan baku...</option>
                      {catalog.ingredients.map((ing) => <option key={ing.id} value={String(ing.id)}>{ing.name}</option>)}
                    </select>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      placeholder="Takaran"
                      value={line.quantity}
                      onChange={(e) => setRLines((prev) => prev.map((l, i) => (i === idx ? { ...l, quantity: e.target.value } : l)))}
                      className="col-span-3 px-2.5 py-1.5 text-xs border border-[#E4E7EC] rounded-md"
                    />
                    <select
                      value={line.uomId}
                      onChange={(e) => setRLines((prev) => prev.map((l, i) => (i === idx ? { ...l, uomId: e.target.value } : l)))}
                      className="col-span-2 px-2 py-1.5 text-xs border border-[#E4E7EC] rounded-md bg-white"
                    >
                      <option value="">Unit</option>
                      {catalog.uoms.map((u) => <option key={u.id} value={String(u.id)}>{u.code}</option>)}
                    </select>
                    <button
                      type="button"
                      onClick={() => setRLines((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev))}
                      className="col-span-1 flex items-center justify-center text-[#6E7687] hover:text-[#B91C1C] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  onClick={() => setRLines((prev) => [...prev, { ingredientId: '', quantity: '', uomId: '' }])}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#6F3E1D] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Tambah Baris Bahan
                </button>
                <button type="submit" className="px-4 py-1.5 text-xs font-semibold text-white bg-[#6F3E1D] rounded-md cursor-pointer">
                  Simpan Versi Baru
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {recipes.map((r) => (
              <div key={r.id} className="bg-white border border-[#E4E7EC] rounded-lg p-4 space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm font-semibold text-[#17191C]">{r.productName}</p>
                    <p className="text-[11px] font-mono text-[#6E7687]">
                      {r.code} · {r.activeVersion ? `Versi aktif v${r.activeVersion.versionNumber}` : 'Kosong'} ({r.versions.length} riwayat)
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] text-[#6E7687]">Biaya Resep</p>
                    <p className={`text-xs font-bold tabular-nums ${r.isCostComplete ? 'text-[#17191C]' : 'text-[#B45309]'}`}>
                      {r.isCostComplete && r.recipeCost !== null ? formatIdr(r.recipeCost) : 'Belum Lengkap'}
                    </p>
                  </div>
                </div>
                {r.activeVersion && (
                  <div className="divide-y divide-[#F2F4F7] text-xs">
                    {r.activeVersion.ingredients.map((li) => (
                      <div key={li.id} className="py-1.5 flex justify-between">
                        <span className="text-[#525866]">{li.ingredientName} ({formatQty(li.quantity)} {li.uomCode})</span>
                        <span className="tabular-nums text-[#17191C]">
                          {li.lineCost !== null ? formatIdr(li.lineCost) : 'Belum ada biaya'}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === 'costing' && (
        <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-[#F7F8FA] border-b border-[#E4E7EC] text-[#6E7687] text-left">
                <tr>
                  <th className="px-4 py-2.5 font-medium">SKU</th>
                  <th className="px-4 py-2.5 font-medium">Produk</th>
                  <th className="px-4 py-2.5 font-medium">Resep</th>
                  <th className="px-4 py-2.5 font-medium text-right">Harga Jual</th>
                  <th className="px-4 py-2.5 font-medium text-right">HPP Resep</th>
                  <th className="px-4 py-2.5 font-medium text-right">Laba Kotor</th>
                  <th className="px-4 py-2.5 font-medium text-right">Margin %</th>
                  <th className="px-4 py-2.5 font-medium text-right">Food Cost %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2F4F7]">
                {costing.map((c) => (
                  <tr key={c.productId}>
                    <td className="px-4 py-2.5 font-mono text-[#6E7687]">{c.sku}</td>
                    <td className="px-4 py-2.5 font-medium text-[#17191C]">{c.name}</td>
                    <td className="px-4 py-2.5 text-[#525866]">{c.recipeVersion || 'Belum ada'}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums">{formatIdr(c.sellingPrice)}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums">
                      {c.isCostComplete ? formatIdr(c.recipeCost) : <span className="text-[#B45309]">Belum Lengkap</span>}
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums font-medium">
                      {c.isCostComplete ? formatIdr(c.grossProfit) : '—'}
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums text-[#0F766E] font-medium">
                      {c.isCostComplete ? formatPct(c.grossMarginPct) : '—'}
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums">
                      {c.isCostComplete ? formatPct(c.foodCostPct) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
