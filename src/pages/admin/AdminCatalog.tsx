import React, { useState } from 'react';
import { Download, Pencil, Plus, Trash2 } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { IMAGES } from '../../data/seedData';
import type { Category, Product, ProductUnit } from '../../types/store';
import { buildCsvExport, formatLKR, getStockStatus, safeExternalUrl } from '../../utils/commerce';

export const AdminProducts: React.FC = () => {
  const {
    products,
    categories,
    saveProduct,
    deleteProduct,
    toggleProductActive,
  } = useStore();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const blankForm = {
    name: '',
    categoryId: 'fruits',
    description: '',
    origin: 'Nuwara Eliya',
    price: 950,
    discountPrice: '' as string | number,
    unit: 'kg' as ProductUnit,
    unitLabel: '1 kg',
    stock: 20,
    lowStockThreshold: 6,
    active: true,
    featured: false,
    bestSeller: false,
    imageUrl: IMAGES.fruits,
  };

  const [form, setForm] = useState(blankForm);

  const openAdd = () => {
    setEditingId(null);
    setForm(blankForm);
    setShowForm(true);
  };

  const openEdit = (p: Product) => {
    setEditingId(p.id);
    setForm({
      name: p.name,
      categoryId: p.categoryId,
      description: p.description,
      origin: p.origin,
      price: p.price,
      discountPrice: p.discountPrice ?? '',
      unit: p.unit,
      unitLabel: p.unitLabel,
      stock: p.stock,
      lowStockThreshold: p.lowStockThreshold,
      active: p.active,
      featured: p.featured,
      bestSeller: p.bestSeller,
      imageUrl: p.imageUrl,
    });
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || Number(form.price) <= 0) return;
    await saveProduct({
      ...(editingId ? { id: editingId } : {}),
      name: form.name.trim(),
      categoryId: form.categoryId,
      description: form.description.trim() || 'Fresh Sri Lankan grocery item.',
      origin: form.origin.trim() || 'Sri Lanka',
      price: Number(form.price),
      discountPrice:
        form.discountPrice !== '' && Number(form.discountPrice) > 0
          ? Number(form.discountPrice)
          : null,
      unit: form.unit,
      unitLabel: form.unitLabel.trim() || `1 ${form.unit}`,
      stock: Math.max(0, Number(form.stock)),
      lowStockThreshold: Math.max(0, Number(form.lowStockThreshold)),
      active: form.active,
      featured: form.featured,
      bestSeller: form.bestSeller,
      imageUrl: safeExternalUrl(form.imageUrl.trim()) || IMAGES.fruits,
    });
    setShowForm(false);
    setEditingId(null);
  };

  const visible = products.filter((p) =>
    `${p.name} ${p.categoryId} ${p.origin}`.toLowerCase().includes(search.trim().toLowerCase())
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search products..."
          className="w-full sm:w-72 px-3.5 py-2 text-sm bg-white border border-[#CEDFD3] rounded-lg"
        />
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#218838] text-white text-sm font-semibold rounded-lg hover:bg-[#1B722E] cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Add Product
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSave}
          className="bg-white border border-[#DCE8E0] rounded-xl p-6 space-y-4"
        >
          <h2 className="font-display text-lg font-semibold text-[#0F2617]">
            {editingId ? 'Edit Product' : 'Add New Product'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <input
              type="text"
              required
              placeholder="Product name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="px-3.5 py-2 text-sm border border-[#CEDFD3] rounded-lg"
            />
            <select
              value={form.categoryId}
              onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
              className="px-3.5 py-2 text-sm border border-[#CEDFD3] rounded-lg bg-white"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <input
              type="text"
              placeholder="Origin (e.g. Jaffna)"
              value={form.origin}
              onChange={(e) => setForm({ ...form, origin: e.target.value })}
              className="px-3.5 py-2 text-sm border border-[#CEDFD3] rounded-lg"
            />
            <input
              type="number"
              required
              min={1}
              placeholder="Price (LKR)"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: Number(e.target.value) })}
              className="px-3.5 py-2 text-sm font-mono border border-[#CEDFD3] rounded-lg"
            />
            <input
              type="number"
              min={0}
              placeholder="Discount price (optional)"
              value={form.discountPrice}
              onChange={(e) => setForm({ ...form, discountPrice: e.target.value })}
              className="px-3.5 py-2 text-sm font-mono border border-[#CEDFD3] rounded-lg"
            />
            <select
              value={form.unit}
              onChange={(e) => setForm({ ...form, unit: e.target.value as ProductUnit })}
              className="px-3.5 py-2 text-sm border border-[#CEDFD3] rounded-lg bg-white"
            >
              <option value="kg">kg</option>
              <option value="g">g</option>
              <option value="pack">pack</option>
              <option value="piece">piece</option>
            </select>
            <input
              type="text"
              placeholder="Unit label (e.g. 500 g)"
              value={form.unitLabel}
              onChange={(e) => setForm({ ...form, unitLabel: e.target.value })}
              className="px-3.5 py-2 text-sm border border-[#CEDFD3] rounded-lg"
            />
            <input
              type="number"
              min={0}
              placeholder="Available stock"
              value={form.stock}
              onChange={(e) => setForm({ ...form, stock: Number(e.target.value) })}
              className="px-3.5 py-2 text-sm font-mono border border-[#CEDFD3] rounded-lg"
            />
            <select
              value={Object.values(IMAGES).includes(form.imageUrl) ? form.imageUrl : ''}
              onChange={(e) => {
                if (e.target.value) setForm({ ...form, imageUrl: e.target.value });
              }}
              aria-label="Choose preset product photo"
              className="px-3.5 py-2 text-sm border border-[#CEDFD3] rounded-lg bg-white"
            >
              <option value={IMAGES.fruits}>Fruits Photo</option>
              <option value={IMAGES.vegetables}>Vegetables Photo</option>
              <option value={IMAGES.meat}>Meat Photo</option>
              <option value={IMAGES.fish}>Fish Photo</option>
              <option value={IMAGES.editorial}>Harvest Crate Photo</option>
              <option value="">Custom Image URL</option>
            </select>
            <input
              type="url"
              placeholder="Or paste custom image URL (https://...)"
              value={form.imageUrl}
              onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
              className="sm:col-span-2 lg:col-span-3 px-3.5 py-2 text-sm border border-[#CEDFD3] rounded-lg"
            />
            <textarea
              rows={2}
              placeholder="Product description"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="sm:col-span-2 lg:col-span-3 px-3.5 py-2 text-sm border border-[#CEDFD3] rounded-lg"
            />
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs text-[#3F5948]">
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.active}
                onChange={(e) => setForm({ ...form, active: e.target.checked })}
                className="accent-[#218838]"
              />
              Active
            </label>
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.featured}
                onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                className="accent-[#218838]"
              />
              Featured
            </label>
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.bestSeller}
                onChange={(e) => setForm({ ...form, bestSeller: e.target.checked })}
                className="accent-[#218838]"
              />
              Best seller
            </label>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              className="px-5 py-2 bg-[#218838] text-white text-sm font-semibold rounded-lg hover:bg-[#1B722E] cursor-pointer"
            >
              {editingId ? 'Save Changes' : 'Create Product'}
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 text-sm text-[#4A6353] hover:text-[#0F2617] cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="bg-white border border-[#DCE8E0] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#F4F9F5] border-b border-[#DCE8E0] text-xs font-semibold text-[#14532D]">
              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Stock</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFF5F1]">
              {visible.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3 font-medium text-[#0F2617]">
                    {p.name}
                    <span className="block text-xs text-[#5B7465] font-normal">{p.unitLabel}</span>
                  </td>
                  <td className="px-4 py-3 capitalize text-[#4A6353]">{p.categoryId}</td>
                  <td className="px-4 py-3 font-mono tabular-nums text-[#14532D]">
                    {formatLKR(p.discountPrice ?? p.price)}
                  </td>
                  <td className="px-4 py-3 font-mono tabular-nums">{p.stock}</td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleProductActive(p.id)}
                      className={`text-xs font-medium cursor-pointer hover:underline ${
                        p.active ? 'text-[#218838]' : 'text-[#738A7B]'
                      }`}
                    >
                      {p.active ? 'Active' : 'Inactive'}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => openEdit(p)}
                      aria-label={`Edit ${p.name}`}
                      className="p-1.5 text-[#3F5948] hover:text-[#14532D] cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    {confirmDeleteId === p.id ? (
                      <button
                        type="button"
                        onClick={() => {
                          void deleteProduct(p.id);
                          setConfirmDeleteId(null);
                        }}
                        className="text-xs font-semibold text-[#9B2C2C] hover:underline cursor-pointer"
                      >
                        Confirm delete
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(p.id)}
                        aria-label={`Delete ${p.name}`}
                        className="p-1.5 text-[#6B8474] hover:text-[#9B2C2C] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export const AdminCategories: React.FC = () => {
  const { categories, products, saveCategory, deleteCategory } = useStore();
  const [editingCat, setEditingCat] = useState<Category | null>(null);
  const [expandedCatId, setExpandedCatId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    if (editingCat) {
      await saveCategory({
        ...editingCat,
        name: name.trim(),
        description: description.trim(),
      });
    } else {
      await saveCategory({
        name: name.trim(),
        description: description.trim(),
        imageUrl: IMAGES.vegetables,
        active: true,
        sortOrder: categories.length + 1,
      });
    }
    setEditingCat(null);
    setName('');
    setDescription('');
  };

  const startEdit = (cat: Category) => {
    setEditingCat(cat);
    setName(cat.name);
    setDescription(cat.description);
  };

  const cancelEdit = () => {
    setEditingCat(null);
    setName('');
    setDescription('');
  };

  const toggleCat = (cat: Category) => {
    void saveCategory({ ...cat, active: !cat.active });
  };

  const expandedCat = categories.find((c) => c.id === expandedCatId) || null;
  const expandedProducts = expandedCat
    ? products.filter((p) => p.categoryId === expandedCat.id)
    : [];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 bg-white border border-[#DCE8E0] rounded-xl overflow-hidden">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#F4F9F5] border-b border-[#DCE8E0] text-xs font-semibold text-[#14532D]">
              <tr>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Products</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFF5F1]">
              {categories.map((cat) => {
                const count = products.filter((p) => p.categoryId === cat.id).length;
                return (
                  <tr key={cat.id}>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#0F2617]">{cat.name}</p>
                      <p className="text-xs text-[#5B7465] line-clamp-1">{cat.description}</p>
                    </td>
                    <td className="px-4 py-3 tabular-nums">{count}</td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => toggleCat(cat)}
                        className={`text-xs font-medium cursor-pointer hover:underline ${
                          cat.active ? 'text-[#218838]' : 'text-[#738A7B]'
                        }`}
                      >
                        {cat.active ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right space-x-3 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedCatId(expandedCatId === cat.id ? null : cat.id)
                        }
                        className="text-xs font-medium text-[#14532D] hover:underline cursor-pointer"
                      >
                        {expandedCatId === cat.id ? 'Hide' : 'Products'}
                      </button>
                      <button
                        type="button"
                        onClick={() => startEdit(cat)}
                        className="text-xs font-medium text-[#218838] hover:underline cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteCategory(cat.id)}
                        className="text-xs text-[#9B2C2C] hover:underline cursor-pointer"
                      >
                        Remove
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <form
          onSubmit={handleSave}
          className="lg:col-span-5 bg-white border border-[#DCE8E0] rounded-xl p-6 space-y-4"
        >
          <h2 className="font-display text-lg font-semibold text-[#0F2617]">
            {editingCat ? `Edit Category · ${editingCat.name}` : 'Add Category'}
          </h2>
          <input
            type="text"
            required
            placeholder="Category name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3.5 py-2 text-sm border border-[#CEDFD3] rounded-lg"
          />
          <textarea
            rows={3}
            placeholder="Short description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-3.5 py-2 text-sm border border-[#CEDFD3] rounded-lg"
          />
          <div className="flex items-center gap-3">
            <button
              type="submit"
              className="flex-1 py-2.5 bg-[#218838] text-white text-sm font-semibold rounded-lg hover:bg-[#1B722E] cursor-pointer"
            >
              {editingCat ? 'Update Category' : 'Save Category'}
            </button>
            {editingCat && (
              <button
                type="button"
                onClick={cancelEdit}
                className="px-4 py-2.5 text-sm text-[#4A6353] hover:text-[#0F2617] cursor-pointer"
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      {expandedCat && (
        <section className="bg-white border border-[#DCE8E0] rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-semibold text-[#0F2617]">
              Products in {expandedCat.name} ({expandedProducts.length})
            </h3>
            <button
              type="button"
              onClick={() => setExpandedCatId(null)}
              className="text-xs text-[#4A6353] hover:underline cursor-pointer"
            >
              Close
            </button>
          </div>
          {expandedProducts.length === 0 ? (
            <p className="text-xs text-[#5B7465]">No products currently assigned to this category.</p>
          ) : (
            <div className="divide-y divide-[#EFF5F1] text-sm">
              {expandedProducts.map((p) => (
                <div key={p.id} className="py-2 flex items-center justify-between gap-4">
                  <span className="font-medium text-[#0F2617]">
                    {p.name}{' '}
                    <span className="text-xs font-normal text-[#5B7465]">({p.unitLabel})</span>
                  </span>
                  <span className="font-mono text-xs tabular-nums text-[#14532D]">
                    {formatLKR(p.discountPrice ?? p.price)} · {p.stock} in stock
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
};

export const AdminInventory: React.FC = () => {
  const { products, inventoryLogs, adjustStock } = useStore();
  const [deltaMap, setDeltaMap] = useState<Record<string, number>>({});
  const [reason, setReason] = useState('Supplier restock');

  const downloadCsv = () => {
    const csv = buildCsvExport(
      ['Product ID', 'Name', 'Category', 'Stock', 'Threshold', 'Status'],
      products.map((p) => [p.id, p.name, p.categoryId, p.stock, p.lowStockThreshold, getStockStatus(p)])
    );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'greenmart-inventory.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[#4A6353] tabular-nums">
          {products.filter((p) => p.stock <= 0).length} out of stock ·{' '}
          {products.filter((p) => p.stock > 0 && p.stock <= p.lowStockThreshold).length} low stock
        </p>
        <button
          type="button"
          onClick={downloadCsv}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#14532D] text-white rounded-lg cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          Export Inventory CSV
        </button>
      </div>

      <div className="bg-white border border-[#DCE8E0] rounded-xl overflow-hidden">
        <div className="p-4 border-b border-[#DCE8E0] flex flex-wrap items-center gap-3">
          <label htmlFor="inv-reason" className="text-xs font-medium text-[#14532D]">
            Adjustment reason:
          </label>
          <input
            id="inv-reason"
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="px-3 py-1.5 text-xs border border-[#CEDFD3] rounded-md w-64"
          />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#F4F9F5] border-b border-[#DCE8E0] text-xs font-semibold text-[#14532D]">
              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Stock</th>
                <th className="px-4 py-3">Alert State</th>
                <th className="px-4 py-3 text-right">Quick Adjust</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFF5F1]">
              {products.map((p) => {
                const status = getStockStatus(p);
                const val = deltaMap[p.id] ?? 10;
                return (
                  <tr key={p.id}>
                    <td className="px-4 py-3 font-medium text-[#0F2617]">{p.name}</td>
                    <td className="px-4 py-3 font-mono tabular-nums">{p.stock}</td>
                    <td className="px-4 py-3 text-xs font-medium">
                      {status === 'out_of_stock' ? (
                        <span className="text-[#9B2C2C]">Out of stock</span>
                      ) : status === 'low_stock' ? (
                        <span className="text-[#9A5B13]">Low stock</span>
                      ) : (
                        <span className="text-[#218838]">Healthy</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <input
                          type="number"
                          value={val}
                          onChange={(e) =>
                            setDeltaMap((prev) => ({ ...prev, [p.id]: Number(e.target.value) }))
                          }
                          aria-label={`Adjustment amount for ${p.name}`}
                          className="w-16 px-2 py-1 text-xs font-mono border border-[#CEDFD3] rounded"
                        />
                        <button
                          type="button"
                          onClick={() => adjustStock(p.id, val, reason)}
                          className="px-2.5 py-1 text-xs font-medium bg-[#218838] text-white rounded cursor-pointer"
                        >
                          Add
                        </button>
                        <button
                          type="button"
                          onClick={() => adjustStock(p.id, -Math.abs(val), reason)}
                          className="px-2.5 py-1 text-xs font-medium border border-[#CEDFD3] text-[#14532D] rounded cursor-pointer"
                        >
                          Deduct
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <section className="bg-white border border-[#DCE8E0] rounded-xl p-5">
        <h3 className="font-display text-base font-semibold text-[#0F2617] mb-3">
          Stock Adjustment History
        </h3>
        <div className="divide-y divide-[#EFF5F1] text-xs">
          {inventoryLogs.slice(0, 12).map((log) => (
            <div key={log.id} className="py-2.5 flex items-center justify-between gap-4">
              <div>
                <p className="font-medium text-[#0F2617]">{log.productName}</p>
                <p className="text-[#5B7465]">{log.reason}</p>
              </div>
              <span className="font-mono tabular-nums text-[#14532D]">
                {log.delta >= 0 ? `+${log.delta}` : log.delta} → {log.newStock}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
