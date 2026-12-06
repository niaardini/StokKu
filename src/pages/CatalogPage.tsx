import React, { useMemo, useState } from 'react';
import { Layout } from '../components/Layout';
import { formatRM, getStockStatus, useStokKu } from '../context/StokKuContext';
import { CATEGORY_LIST, categoryTranslations, t } from '../i18n';
import { Product, ProductCategory, StockStatus } from '../types';

export const CatalogPage: React.FC = () => {
  const { products, lang, addProduct, updateProduct, setActivePage } = useStokKu();
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('');

  // Add Product Modal state
  const [showAddModal, setShowAddModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState<ProductCategory>('Barangan Dapur');
  const [newUnitPrice, setNewUnitPrice] = useState('5.00');
  const [newStock, setNewStock] = useState('0');
  const [newUnitLabel, setNewUnitLabel] = useState('unit');
  const [newMinStock, setNewMinStock] = useState('10');

  // Edit Product Modal state
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [editName, setEditName] = useState('');
  const [editCategory, setEditCategory] = useState<ProductCategory>('Barangan Dapur');
  const [editUnitPrice, setEditUnitPrice] = useState('');
  const [editUnitLabel, setEditUnitLabel] = useState('');
  const [editMinStock, setEditMinStock] = useState('');

  const activeProducts = useMemo(() => products.filter((p) => p.active), [products]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeProducts.filter((p) => {
      const status = getStockStatus(p);
      const matchQ =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      const matchCat = !categoryFilter || p.category === categoryFilter;
      const matchStatus = !statusFilter || status === statusFilter;
      return matchQ && matchCat && matchStatus;
    });
  }, [activeProducts, searchQuery, categoryFilter, statusFilter]);

  const totals = useMemo(() => {
    const totalUnits = activeProducts.reduce((sum, p) => sum + p.stock, 0);
    const totalValue = activeProducts.reduce((sum, p) => sum + p.stock * p.unitPrice, 0);
    return { totalUnits, totalValue };
  }, [activeProducts]);

  const openEditModal = (product: Product) => {
    setEditingProduct(product);
    setEditName(product.name);
    setEditCategory(product.category);
    setEditUnitPrice(product.unitPrice.toFixed(2));
    setEditUnitLabel(product.unitLabel);
    setEditMinStock(String(product.minStock));
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    addProduct({
      name: newName,
      category: newCategory,
      unitPrice: Math.max(0, parseFloat(newUnitPrice) || 0),
      stock: Math.max(0, parseInt(newStock, 10) || 0),
      unitLabel: newUnitLabel,
      minStock: Math.max(0, parseInt(newMinStock, 10) || 0),
    });
    setNewName('');
    setNewUnitPrice('5.00');
    setNewStock('0');
    setNewUnitLabel('unit');
    setNewMinStock('10');
    setShowAddModal(false);
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct || !editName.trim()) return;
    updateProduct(editingProduct.id, {
      name: editName.trim(),
      category: editCategory,
      unitPrice: Math.max(0, Number((parseFloat(editUnitPrice) || 0).toFixed(2))),
      unitLabel: editUnitLabel.trim() || 'unit',
      minStock: Math.max(0, parseInt(editMinStock, 10) || 0),
    });
    setEditingProduct(null);
  };

  const renderStatusBadge = (status: StockStatus) => {
    if (status === 'Cukup') {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-success-container text-on-success-container font-label text-label-sm whitespace-nowrap">
          <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
            check_circle
          </span>
          {t(lang, 'statusCukup')}
        </span>
      );
    }
    if (status === 'Rendah') {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-warning-container text-on-warning-container font-label text-label-sm whitespace-nowrap">
          <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
            warning
          </span>
          {t(lang, 'statusRendah')}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-light-error-container text-light-on-error-container font-label text-label-sm whitespace-nowrap">
        <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
          error
        </span>
        {t(lang, 'statusHabis')}
      </span>
    );
  };

  return (
    <Layout pageTitle={t(lang, 'catalogTitle')} pageSubtitle={t(lang, 'catalogSubtitle')}>
      {/* Filter & Action Toolbar */}
      <section className="rounded-[16px] bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 backdrop-blur-xl border border-light-outline-variant/60 dark:border-dark-outline-variant/60 shadow-sm p-4 flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-wrap items-end gap-3 flex-1">
          <label className="flex flex-col gap-1.5 w-full sm:w-72">
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {t(lang, 'searchNameSku')}
            </span>
            <div className="relative flex items-center">
              <span
                aria-hidden="true"
                className="material-symbols-outlined text-[20px] text-light-outline dark:text-dark-outline absolute left-3.5 pointer-events-none"
              >
                search
              </span>
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t(lang, 'searchPlaceholder')}
                className="min-h-[44px] w-full rounded-[12px] bg-light-surface-container-lowest/90 dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant pl-10 pr-3.5 py-2 font-body text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-outline dark:placeholder:text-dark-outline focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 outline-none"
              />
            </div>
          </label>

          <label className="flex flex-col gap-1.5 w-full sm:w-52">
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {t(lang, 'categoryLabel')}
            </span>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="min-h-[44px] rounded-[12px] bg-light-surface-container-lowest/90 dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 outline-none"
            >
              <option value="">
                {t(lang, 'allCategories')} ({CATEGORY_LIST.length})
              </option>
              {CATEGORY_LIST.map((cat) => (
                <option key={cat} value={cat}>
                  {categoryTranslations[cat][lang]}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1.5 w-full sm:w-44">
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {t(lang, 'stockStatusLabel')}
            </span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="min-h-[44px] rounded-[12px] bg-light-surface-container-lowest/90 dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 outline-none"
            >
              <option value="">{t(lang, 'allStatuses')}</option>
              <option value="Cukup">{t(lang, 'statusCukup')}</option>
              <option value="Rendah">{t(lang, 'statusRendah')}</option>
              <option value="Habis">{t(lang, 'statusHabis')}</option>
            </select>
          </label>
        </div>

        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-[12px] bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm hover:bg-light-primary-container transition-colors duration-120 cursor-pointer whitespace-nowrap shrink-0"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            add
          </span>
          <span className="font-label text-label-lg">{t(lang, 'addProduct')}</span>
        </button>
      </section>

      {/* Catalog Table */}
      <section className="w-full overflow-x-auto rounded-[16px] bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 backdrop-blur-xl border border-light-outline-variant/60 dark:border-dark-outline-variant/60 shadow-sm">
        <table className="w-full text-left border-collapse">
          <thead className="bg-light-surface-container-low/80 dark:bg-dark-surface-container-high/80 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60">
            <tr>
              <th scope="col" className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {t(lang, 'colBil')}
              </th>
              <th scope="col" className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {t(lang, 'colSku')}
              </th>
              <th scope="col" className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {t(lang, 'categoryLabel')}
              </th>
              <th scope="col" className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {t(lang, 'colProductName')}
              </th>
              <th scope="col" className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">
                {t(lang, 'colUnitPrice')}
              </th>
              <th scope="col" className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">
                {t(lang, 'colTotalStock')}
              </th>
              <th scope="col" className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {t(lang, 'colStockStatus')}
              </th>
              <th scope="col" className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">
                {t(lang, 'colStockValue')}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-light-outline-variant/40 dark:divide-dark-outline-variant/40">
            {filteredProducts.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-12 text-center text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <div className="flex flex-col items-center gap-2">
                    <span className="material-symbols-outlined text-[32px] opacity-60">inventory_2</span>
                    <p className="font-body text-body-md">
                      {lang === 'ms'
                        ? 'Tiada barangan sepadan dengan penapis anda.'
                        : 'No products match your current filters.'}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setCategoryFilter('');
                        setStatusFilter('');
                      }}
                      className="mt-1 px-4 py-2 rounded-[10px] border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm text-light-primary dark:text-dark-primary hover:bg-light-surface-container-low cursor-pointer"
                    >
                      {lang === 'ms' ? 'Set Semula Penapis' : 'Reset Filters'}
                    </button>
                  </div>
                </td>
              </tr>
            ) : (
              filteredProducts.map((item) => {
                const status = getStockStatus(item);
                const stockTextColor =
                  status === 'Habis'
                    ? 'text-light-error dark:text-dark-error'
                    : status === 'Rendah'
                    ? 'text-warning dark:text-amber-400'
                    : 'text-light-on-surface dark:text-dark-on-surface';
                return (
                  <tr
                    key={item.id}
                    onClick={() => openEditModal(item)}
                    className="hover:bg-light-surface-container-low/50 dark:hover:bg-dark-surface-container-high/50 cursor-pointer transition-colors"
                  >
                    <td className="px-4 py-2.5 text-body-md tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {item.bil}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-mono-md text-light-primary dark:text-dark-primary whitespace-nowrap">
                      {item.sku}
                    </td>
                    <td className="px-4 py-2.5 text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant whitespace-nowrap">
                      {categoryTranslations[item.category][lang]}
                    </td>
                    <td className="px-4 py-2.5 text-body-md text-light-on-surface dark:text-dark-on-surface font-medium">
                      {item.name}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-mono-md text-right tabular-nums whitespace-nowrap">
                      {formatRM(item.unitPrice)}
                    </td>
                    <td className={`px-4 py-2.5 text-body-md text-right tabular-nums font-semibold whitespace-nowrap ${stockTextColor}`}>
                      {item.stock} {item.unitLabel}
                    </td>
                    <td className="px-4 py-2.5">{renderStatusBadge(status)}</td>
                    <td className="px-4 py-2.5 font-mono text-mono-md text-right tabular-nums font-semibold whitespace-nowrap">
                      {formatRM(item.stock * item.unitPrice)}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>

        <footer className="bg-light-surface-container-low/80 dark:bg-dark-surface-container-high/80 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
          <span className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
            {lang === 'ms' ? 'Menunjukkan' : 'Showing'} {filteredProducts.length}{' '}
            {lang === 'ms' ? 'daripada' : 'of'} {activeProducts.length}{' '}
            {lang === 'ms' ? 'produk aktif' : 'active products'} ·{' '}
            {lang === 'ms' ? 'Jumlah unit keseluruhan:' : 'Total units:'}{' '}
            <strong className="text-light-on-surface dark:text-dark-on-surface">
              {totals.totalUnits.toLocaleString('en-MY')} {t(lang, 'unit')}
            </strong>{' '}
            · {lang === 'ms' ? 'Nilai Stok:' : 'Stock Value:'}{' '}
            <strong className="text-light-on-surface dark:text-dark-on-surface">
              {formatRM(totals.totalValue)}
            </strong>
          </span>
          <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {lang === 'ms' ? 'Halaman 1 / 1 (50 per halaman)' : 'Page 1 / 1 (50 per page)'}
          </span>
        </footer>
      </section>

      {/* Add Product Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-product-title"
            className="w-full max-w-lg rounded-[16px] bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant shadow-xl p-6 flex flex-col gap-4"
          >
            <div className="flex items-center justify-between">
              <h2 id="add-product-title" className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                {lang === 'ms' ? 'Tambah Barang Baharu' : 'Add New Product'}
              </h2>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="w-9 h-9 rounded-[8px] flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container-low cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="flex flex-col gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
                  {t(lang, 'colProductName')} *
                </span>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder={lang === 'ms' ? 'Contoh: Milo Pek 1kg' : 'Example: Milo Pack 1kg'}
                  className="min-h-[44px] rounded-[12px] bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-2 font-body text-body-md text-light-on-surface dark:text-dark-on-surface outline-none focus:border-light-primary"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
                    {t(lang, 'categoryLabel')} *
                  </span>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as ProductCategory)}
                    className="min-h-[44px] rounded-[12px] bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 font-body text-body-md text-light-on-surface dark:text-dark-on-surface outline-none"
                  >
                    {CATEGORY_LIST.map((c) => (
                      <option key={c} value={c}>
                        {categoryTranslations[c][lang]}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
                    {t(lang, 'colUnitPrice')} *
                  </span>
                  <input
                    type="number"
                    step="0.05"
                    min="0"
                    required
                    value={newUnitPrice}
                    onChange={(e) => setNewUnitPrice(e.target.value)}
                    className="min-h-[44px] rounded-[12px] bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-2 font-mono text-mono-md text-light-on-surface dark:text-dark-on-surface tabular-nums outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
                    {lang === 'ms' ? 'Stok Awal' : 'Initial Stock'}
                  </span>
                  <input
                    type="number"
                    min="0"
                    value={newStock}
                    onChange={(e) => setNewStock(e.target.value)}
                    className="min-h-[44px] rounded-[12px] bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-2 font-mono text-mono-md text-light-on-surface dark:text-dark-on-surface tabular-nums outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
                    {lang === 'ms' ? 'Unit Ukuran' : 'Unit Label'}
                  </span>
                  <input
                    type="text"
                    value={newUnitLabel}
                    onChange={(e) => setNewUnitLabel(e.target.value)}
                    placeholder="bungkus / botol / kotak"
                    className="min-h-[44px] rounded-[12px] bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-2 font-body text-body-md text-light-on-surface dark:text-dark-on-surface outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1.5 sm:col-span-2">
                  <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
                    {lang === 'ms' ? 'Paras Minimum Amaran Stok Rendah' : 'Minimum Low-Stock Threshold'}
                  </span>
                  <input
                    type="number"
                    min="0"
                    value={newMinStock}
                    onChange={(e) => setNewMinStock(e.target.value)}
                    className="min-h-[44px] rounded-[12px] bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-2 font-mono text-mono-md text-light-on-surface dark:text-dark-on-surface tabular-nums outline-none"
                  />
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2 border-t border-light-outline-variant/40 dark:border-dark-outline-variant/40">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="min-h-[44px] px-4 py-2 rounded-[12px] border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-lg text-light-on-surface dark:text-dark-on-surface cursor-pointer"
                >
                  {t(lang, 'cancel')}
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] px-5 py-2 rounded-[12px] bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg cursor-pointer"
                >
                  {lang === 'ms' ? 'Simpan Barang' : 'Save Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit / Quick Action Product Modal */}
      {editingProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-product-title"
            className="w-full max-w-lg rounded-[16px] bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant shadow-xl p-6 flex flex-col gap-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <span className="font-mono text-mono-md text-light-primary dark:text-dark-primary">
                  {editingProduct.sku}
                </span>
                <h2 id="edit-product-title" className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                  {lang === 'ms' ? 'Butiran & Kemas Kini Barang' : 'Product Details & Edit'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="w-9 h-9 rounded-[8px] flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container-low cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 p-3 rounded-[12px] bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant/50 dark:border-dark-outline-variant/50">
              <div>
                <div className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {t(lang, 'colTotalStock')}
                </div>
                <div className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                  {editingProduct.stock} {editingProduct.unitLabel}
                </div>
              </div>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const id = editingProduct.id;
                    setEditingProduct(null);
                    setActivePage('stock-in', id);
                  }}
                  className="px-3 py-2 rounded-[10px] bg-success-container text-on-success-container font-label text-label-sm cursor-pointer whitespace-nowrap"
                >
                  + {t(lang, 'navStockIn')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const id = editingProduct.id;
                    setEditingProduct(null);
                    setActivePage('stock-out', id);
                  }}
                  className="px-3 py-2 rounded-[10px] bg-light-surface-container-high text-light-on-surface font-label text-label-sm cursor-pointer whitespace-nowrap"
                >
                  − {t(lang, 'navStockOut')}
                </button>
              </div>
            </div>

            <form onSubmit={handleEditSubmit} className="flex flex-col gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
                  {t(lang, 'colProductName')} *
                </span>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="min-h-[44px] rounded-[12px] bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-2 font-body text-body-md text-light-on-surface dark:text-dark-on-surface outline-none focus:border-light-primary"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
                    {t(lang, 'categoryLabel')}
                  </span>
                  <select
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value as ProductCategory)}
                    className="min-h-[44px] rounded-[12px] bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 font-body text-body-md text-light-on-surface dark:text-dark-on-surface outline-none"
                  >
                    {CATEGORY_LIST.map((c) => (
                      <option key={c} value={c}>
                        {categoryTranslations[c][lang]}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
                    {t(lang, 'colUnitPrice')}
                  </span>
                  <input
                    type="number"
                    step="0.05"
                    min="0"
                    required
                    value={editUnitPrice}
                    onChange={(e) => setEditUnitPrice(e.target.value)}
                    className="min-h-[44px] rounded-[12px] bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-2 font-mono text-mono-md text-light-on-surface dark:text-dark-on-surface tabular-nums outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
                    {lang === 'ms' ? 'Unit Ukuran' : 'Unit Label'}
                  </span>
                  <input
                    type="text"
                    value={editUnitLabel}
                    onChange={(e) => setEditUnitLabel(e.target.value)}
                    className="min-h-[44px] rounded-[12px] bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-2 font-body text-body-md text-light-on-surface dark:text-dark-on-surface outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
                    {lang === 'ms' ? 'Paras Minimum' : 'Minimum Stock'}
                  </span>
                  <input
                    type="number"
                    min="0"
                    value={editMinStock}
                    onChange={(e) => setEditMinStock(e.target.value)}
                    className="min-h-[44px] rounded-[12px] bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-2 font-mono text-mono-md text-light-on-surface dark:text-dark-on-surface tabular-nums outline-none"
                  />
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2 border-t border-light-outline-variant/40 dark:border-dark-outline-variant/40">
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="min-h-[44px] px-4 py-2 rounded-[12px] border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-lg text-light-on-surface dark:text-dark-on-surface cursor-pointer"
                >
                  {t(lang, 'cancel')}
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] px-5 py-2 rounded-[12px] bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg cursor-pointer"
                >
                  {lang === 'ms' ? 'Kemas Kini' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </Layout>
  );
};
