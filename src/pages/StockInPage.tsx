import React, { useEffect, useMemo, useState } from 'react';
import { Layout } from '../components/Layout';
import { useStokKu } from '../context/StokKuContext';
import { t } from '../i18n';

interface LineDraft {
  key: string;
  productId: string;
  quantity: string;
  unitCost: string;
}

export const StockInPage: React.FC = () => {
  const {
    products,
    suppliers,
    lang,
    preselectedProductId,
    recordStockIn,
    addSupplier,
    setActivePage,
  } = useStokKu();

  const activeProducts = useMemo(() => products.filter((p) => p.active), [products]);
  const activeSuppliers = useMemo(() => suppliers.filter((s) => s.active), [suppliers]);

  const [date, setDate] = useState('05/12/2026');
  const [supplierId, setSupplierId] = useState(activeSuppliers[0]?.id ?? '');
  const [receiptNo, setReceiptNo] = useState('INV-BM-78005');
  const [note, setNote] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [lines, setLines] = useState<LineDraft[]>(() => {
    if (preselectedProductId) {
      const p = activeProducts.find((item) => item.id === preselectedProductId);
      return [
        {
          key: 'line-1',
          productId: p?.id ?? activeProducts[0]?.id ?? '',
          quantity: '24',
          unitCost: p ? (p.unitPrice * 0.8).toFixed(2) : '1.00',
        },
      ];
    }
    const p5 = activeProducts.find((p) => p.sku === 'STK-0005') ?? activeProducts[0];
    const p8 = activeProducts.find((p) => p.sku === 'STK-0008') ?? activeProducts[1] ?? activeProducts[0];
    return [
      {
        key: 'line-1',
        productId: p5?.id ?? '',
        quantity: '240',
        unitCost: '0.85',
      },
      {
        key: 'line-2',
        productId: p8?.id ?? '',
        quantity: '300',
        unitCost: '0.95',
      },
    ];
  });

  // Update supplierId if activeSuppliers loads from Firestore after mount
  useEffect(() => {
    if ((!supplierId || !activeSuppliers.some((s) => s.id === supplierId)) && activeSuppliers.length > 0) {
      setSupplierId(activeSuppliers[0].id);
    }
  }, [activeSuppliers, supplierId]);

  // Update lines if navigated with a preselected product
  useEffect(() => {
    if (preselectedProductId) {
      const p = activeProducts.find((item) => item.id === preselectedProductId);
      if (p) {
        setLines([
          {
            key: `line-${Date.now()}`,
            productId: p.id,
            quantity: String(Math.max(10, p.minStock - p.stock > 0 ? p.minStock - p.stock + 10 : 12)),
            unitCost: (p.unitPrice * 0.8).toFixed(2),
          },
        ]);
      }
    }
  }, [preselectedProductId, activeProducts]);

  // Quick-add Supplier Modal
  const [showSupplierModal, setShowSupplierModal] = useState(false);
  const [newSupName, setNewSupName] = useState('');
  const [newSupLocation, setNewSupLocation] = useState('');
  const [newSupPhone, setNewSupPhone] = useState('');
  const [newSupContact, setNewSupContact] = useState('');

  const totalUnits = useMemo(
    () => lines.reduce((sum, l) => sum + Math.max(0, parseInt(l.quantity, 10) || 0), 0),
    [lines]
  );

  const handleAddLine = () => {
    const defaultProd = activeProducts[0];
    setLines((prev) => [
      ...prev,
      {
        key: `line-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        productId: defaultProd?.id ?? '',
        quantity: '10',
        unitCost: defaultProd ? (defaultProd.unitPrice * 0.8).toFixed(2) : '0.00',
      },
    ]);
  };

  const handleRemoveLine = (key: string) => {
    if (lines.length <= 1) return;
    setLines((prev) => prev.filter((l) => l.key !== key));
  };

  const handleLineChange = (key: string, field: keyof LineDraft, value: string) => {
    setLines((prev) =>
      prev.map((l) => {
        if (l.key !== key) return l;
        if (field === 'productId') {
          const p = activeProducts.find((item) => item.id === value);
          return {
            ...l,
            productId: value,
            unitCost: p ? (p.unitPrice * 0.8).toFixed(2) : l.unitCost,
          };
        }
        return { ...l, [field]: value };
      })
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const parsedLines = lines.map((l) => ({
      productId: l.productId,
      quantity: Number(l.quantity),
      unitCost: parseFloat(l.unitCost) || 0,
    }));

    const res = recordStockIn({
      date,
      supplierId,
      receiptNo,
      note,
      lines: parsedLines,
    });

    if (!res.ok) {
      setErrorMsg(res.error ?? 'Ralat menyimpan rekod.');
      return;
    }

    setActivePage('dashboard');
  };

  const handleCreateSupplier = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSupName.trim()) return;
    const created = addSupplier({
      name: newSupName,
      location: newSupLocation,
      phone: newSupPhone,
      contactPerson: newSupContact,
    });
    setSupplierId(created.id);
    setNewSupName('');
    setNewSupLocation('');
    setNewSupPhone('');
    setNewSupContact('');
    setShowSupplierModal(false);
  };

  return (
    <Layout
      pageTitle={t(lang, 'stockInTitle')}
      pageSubtitle={t(lang, 'stockInSubtitle')}
      maxWidthClass="max-w-5xl"
    >
      <form
        onSubmit={handleSubmit}
        className="rounded-[16px] bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 backdrop-blur-xl border border-light-outline-variant/60 dark:border-dark-outline-variant/60 shadow-sm p-6 flex flex-col gap-6"
      >
        {errorMsg && (
          <div
            role="alert"
            className="rounded-[12px] bg-light-error-container text-light-on-error-container border border-light-error/30 p-4 flex items-center gap-3"
          >
            <span className="material-symbols-outlined text-[20px] shrink-0">error</span>
            <p className="font-body text-body-md font-medium">{errorMsg}</p>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
              {t(lang, 'dateRequired')}
            </span>
            <input
              type="text"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="min-h-[44px] w-full rounded-[12px] bg-light-surface-container-lowest/90 dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-2 font-body text-body-md text-light-on-surface dark:text-dark-on-surface tabular-nums focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 outline-none"
            />
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {t(lang, 'dateFormatHint')}
            </span>
          </label>

          <div className="flex flex-col gap-1.5 md:col-span-2">
            <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
              {t(lang, 'supplierRequired')}
            </span>
            <div className="flex flex-wrap sm:flex-nowrap gap-2">
              <select
                aria-label="Nama Kedai atau Pembekal"
                value={supplierId}
                onChange={(e) => setSupplierId(e.target.value)}
                className="min-h-[44px] flex-1 rounded-[12px] bg-light-surface-container-lowest/90 dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-2 font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 outline-none"
              >
                {activeSuppliers.map((sup) => (
                  <option key={sup.id} value={sup.id}>
                    {sup.name} ({sup.location})
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setShowSupplierModal(true)}
                className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-[12px] bg-light-surface-container-lowest/90 dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-highest transition-colors duration-120 cursor-pointer shrink-0 whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-[18px] text-light-primary dark:text-dark-primary" aria-hidden="true">
                  add
                </span>
                <span className="font-label text-label-lg">{t(lang, 'newBtn')}</span>
              </button>
            </div>
          </div>

          <label className="flex flex-col gap-1.5 md:col-span-2">
            <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
              {t(lang, 'receiptNoRequired')}
            </span>
            <input
              type="text"
              value={receiptNo}
              onChange={(e) => setReceiptNo(e.target.value)}
              placeholder="Contoh: INV-BM-78004"
              className="min-h-[44px] w-full rounded-[12px] bg-light-surface-container-lowest/90 dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-2 font-mono text-mono-md text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 outline-none"
            />
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {t(lang, 'receiptHint')}
            </span>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
              {t(lang, 'noteOptional')}
            </span>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={t(lang, 'noteInPlaceholder')}
              className="min-h-[44px] w-full rounded-[12px] bg-light-surface-container-lowest/90 dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-2 font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 outline-none"
            />
          </label>
        </div>

        {/* Multi-line items table */}
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface text-balance">
              {t(lang, 'receiptItemsTitle')}
            </h2>
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              {lines.length} {lang === 'ms' ? 'baris' : 'lines'} · {lang === 'ms' ? 'Jumlah' : 'Total'}{' '}
              {totalUnits.toLocaleString('en-MY')} {t(lang, 'unit')}
            </span>
          </div>

          <div className="overflow-x-auto rounded-[12px] border border-light-outline-variant/60 dark:border-dark-outline-variant/60 bg-light-surface-container-low/60 dark:bg-dark-surface-container-low/60">
            <table className="w-full text-left border-collapse">
              <thead className="border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 bg-light-surface-container-low dark:bg-dark-surface-container-high">
                <tr>
                  <th scope="col" className="px-3 py-2.5 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {t(lang, 'productRequired')}
                  </th>
                  <th scope="col" className="px-3 py-2.5 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant w-36">
                    {t(lang, 'qtyInRequired')}
                  </th>
                  <th scope="col" className="px-3 py-2.5 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant w-40">
                    {t(lang, 'unitCostLabel')}
                  </th>
                  <th scope="col" className="px-3 py-2.5 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant w-14 text-center">
                    {t(lang, 'deleteCol')}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant/40 dark:divide-dark-outline-variant/40">
                {lines.map((line) => (
                  <tr key={line.key}>
                    <td className="p-2.5">
                      <select
                        aria-label="Pilih Barang"
                        value={line.productId}
                        onChange={(e) => handleLineChange(line.key, 'productId', e.target.value)}
                        className="min-h-[44px] w-full rounded-[12px] bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 font-body text-body-md text-light-on-surface dark:text-dark-on-surface outline-none"
                      >
                        {activeProducts.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} ({p.sku} · {lang === 'ms' ? 'Stok' : 'Stock'}: {p.stock})
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="p-2.5">
                      <input
                        type="number"
                        min="1"
                        step="1"
                        inputMode="numeric"
                        aria-label="Kuantiti Masuk"
                        value={line.quantity}
                        onChange={(e) => handleLineChange(line.key, 'quantity', e.target.value)}
                        className="min-h-[44px] w-full rounded-[12px] bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 font-mono text-mono-md text-light-on-surface dark:text-dark-on-surface text-right tabular-nums outline-none"
                      />
                    </td>
                    <td className="p-2.5">
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        inputMode="decimal"
                        aria-label="Kos Seunit"
                        value={line.unitCost}
                        onChange={(e) => handleLineChange(line.key, 'unitCost', e.target.value)}
                        className="min-h-[44px] w-full rounded-[12px] bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 font-mono text-mono-md text-light-on-surface dark:text-dark-on-surface text-right tabular-nums outline-none"
                      />
                    </td>
                    <td className="p-2.5 text-center">
                      <button
                        type="button"
                        disabled={lines.length <= 1}
                        onClick={() => handleRemoveLine(line.key)}
                        aria-label="Buang baris"
                        className="inline-flex items-center justify-center w-11 h-11 rounded-[12px] text-light-error dark:text-dark-error hover:bg-light-error-container/50 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[20px]">close</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <button
              type="button"
              onClick={handleAddLine}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-[12px] bg-light-surface-container-lowest/90 dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-highest transition-colors duration-120 cursor-pointer whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[18px] text-light-primary dark:text-dark-primary" aria-hidden="true">
                add
              </span>
              <span className="font-label text-label-lg">{t(lang, 'addLine')}</span>
            </button>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setActivePage('dashboard')}
                className="inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 rounded-[12px] bg-light-surface-container-lowest/90 dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low transition-colors duration-120 cursor-pointer whitespace-nowrap"
              >
                <span className="font-label text-label-lg">{t(lang, 'cancel')}</span>
              </button>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-[12px] bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm hover:bg-light-primary-container transition-colors duration-120 cursor-pointer whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  check
                </span>
                <span className="font-label text-label-lg">{t(lang, 'saveStockIn')}</span>
              </button>
            </div>
          </div>
        </div>
      </form>

      {/* Atomic Transaction Notice */}
      <div className="rounded-[16px] bg-light-surface-container-lowest/75 dark:bg-dark-surface-container/75 backdrop-blur-xl border border-light-outline-variant/60 dark:border-dark-outline-variant/60 p-4 flex items-start gap-3">
        <span className="material-symbols-outlined text-[20px] text-accent shrink-0 mt-0.5" aria-hidden="true">
          verified_user
        </span>
        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {t(lang, 'atomicNotice')}
        </p>
      </div>

      {/* Add Supplier Quick Modal */}
      {showSupplierModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-sup-title"
            className="w-full max-w-md rounded-[16px] bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant shadow-xl p-6 flex flex-col gap-4"
          >
            <div className="flex items-center justify-between">
              <h2 id="add-sup-title" className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                {lang === 'ms' ? 'Daftar Pembekal Baharu' : 'Register New Supplier'}
              </h2>
              <button
                type="button"
                onClick={() => setShowSupplierModal(false)}
                className="w-9 h-9 rounded-[8px] flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container-low cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <form onSubmit={handleCreateSupplier} className="flex flex-col gap-3">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">
                  {t(lang, 'colSupplier')} *
                </span>
                <input
                  type="text"
                  required
                  value={newSupName}
                  onChange={(e) => setNewSupName(e.target.value)}
                  placeholder="Contoh: Pemborong Harmoni Sdn Bhd"
                  className="min-h-[44px] rounded-[12px] bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-2 font-body text-body-md outline-none"
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">
                    {lang === 'ms' ? 'Lokasi' : 'Location'}
                  </span>
                  <input
                    type="text"
                    value={newSupLocation}
                    onChange={(e) => setNewSupLocation(e.target.value)}
                    placeholder="Shah Alam"
                    className="min-h-[44px] rounded-[12px] bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-2 font-body text-body-md outline-none"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">
                    {lang === 'ms' ? 'No. Telefon' : 'Phone'}
                  </span>
                  <input
                    type="text"
                    value={newSupPhone}
                    onChange={(e) => setNewSupPhone(e.target.value)}
                    placeholder="03-5510 1234"
                    className="min-h-[44px] rounded-[12px] bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-2 font-body text-body-md outline-none"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">
                  {lang === 'ms' ? 'Pegawai Dihubungi' : 'Contact Person'}
                </span>
                <input
                  type="text"
                  value={newSupContact}
                  onChange={(e) => setNewSupContact(e.target.value)}
                  placeholder="Encik Razak"
                  className="min-h-[44px] rounded-[12px] bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-2 font-body text-body-md outline-none"
                />
              </label>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowSupplierModal(false)}
                  className="min-h-[44px] px-4 py-2 rounded-[12px] border border-light-outline-variant font-label text-label-lg cursor-pointer"
                >
                  {t(lang, 'cancel')}
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] px-5 py-2 rounded-[12px] bg-light-primary text-light-on-primary font-label text-label-lg cursor-pointer"
                >
                  {lang === 'ms' ? 'Simpan Pembekal' : 'Save Supplier'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </Layout>
  );
};
