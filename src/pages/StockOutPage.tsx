import React, { useEffect, useMemo, useState } from 'react';
import { Layout } from '../components/Layout';
import { useStokKu } from '../context/StokKuContext';
import { reasonTranslations, STOCK_OUT_REASONS, t } from '../i18n';
import { StockOutReason } from '../types';

export const StockOutPage: React.FC = () => {
  const { products, lang, preselectedProductId, recordStockOut, setActivePage } = useStokKu();
  const activeProducts = useMemo(() => products.filter((p) => p.active), [products]);

  const defaultProd = useMemo(() => {
    if (preselectedProductId) {
      const found = activeProducts.find((p) => p.id === preselectedProductId);
      if (found) return found;
    }
    return activeProducts.find((p) => p.sku === 'STK-0009') ?? activeProducts[0];
  }, [activeProducts, preselectedProductId]);

  const [productId, setProductId] = useState(defaultProd?.id ?? '');
  const [quantityStr, setQuantityStr] = useState('1');
  const [date, setDate] = useState('05/12/2026');
  const [reason, setReason] = useState<StockOutReason>('Jualan');
  const [note, setNote] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (preselectedProductId) {
      setProductId(preselectedProductId);
    }
  }, [preselectedProductId]);

  const selectedProduct = useMemo(
    () => activeProducts.find((p) => p.id === productId) ?? activeProducts[0],
    [activeProducts, productId]
  );

  const qtyNum = parseInt(quantityStr, 10) || 0;
  const remaining = selectedProduct ? selectedProduct.stock - qtyNum : 0;
  const isNegative = selectedProduct ? qtyNum > selectedProduct.stock : false;
  const willBeOut = selectedProduct ? remaining === 0 && qtyNum > 0 : false;
  const willBeLow = selectedProduct
    ? remaining > 0 && remaining < selectedProduct.minStock
    : false;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!selectedProduct) return;

    const res = recordStockOut({
      productId: selectedProduct.id,
      quantity: qtyNum,
      date,
      reason,
      note,
    });

    if (!res.ok) {
      setErrorMsg(res.error ?? 'Ralat menyimpan rekod.');
      return;
    }

    setActivePage('dashboard');
  };

  return (
    <Layout
      pageTitle={t(lang, 'stockOutTitle')}
      pageSubtitle={t(lang, 'stockOutSubtitle')}
      maxWidthClass="max-w-4xl"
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

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1.5 md:col-span-2">
            <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
              {t(lang, 'productRequired')}
            </span>
            <select
              value={productId}
              onChange={(e) => {
                setProductId(e.target.value);
                setErrorMsg(null);
              }}
              className="min-h-[44px] w-full rounded-[12px] bg-light-surface-container-lowest/90 dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-2 font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 outline-none"
            >
              {activeProducts.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.sku} · {lang === 'ms' ? 'Stok Semasa' : 'Current Stock'}: {p.stock} {p.unitLabel})
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
              {t(lang, 'qtyOutRequired')}
            </span>
            <input
              type="number"
              min="1"
              step="1"
              inputMode="numeric"
              value={quantityStr}
              onChange={(e) => {
                setQuantityStr(e.target.value);
                setErrorMsg(null);
              }}
              className="min-h-[44px] w-full rounded-[12px] bg-light-surface-container-lowest/90 dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-2 font-mono text-mono-md text-light-on-surface dark:text-dark-on-surface tabular-nums focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 outline-none"
            />
            {selectedProduct && (
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                {t(lang, 'remainingBalance')}: {remaining} {selectedProduct.unitLabel} ({t(lang, 'minLevel')}:{' '}
                {selectedProduct.minStock})
              </span>
            )}
          </label>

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
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
              {t(lang, 'reasonOptional')}
            </span>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value as StockOutReason)}
              className="min-h-[44px] w-full rounded-[12px] bg-light-surface-container-lowest/90 dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-2 font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 outline-none"
            >
              {STOCK_OUT_REASONS.map((r) => (
                <option key={r} value={r}>
                  {reasonTranslations[r][lang]}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
              {t(lang, 'noteOptional')}
            </span>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={t(lang, 'noteOutPlaceholder')}
              className="min-h-[44px] w-full rounded-[12px] bg-light-surface-container-lowest/90 dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-2 font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 outline-none"
            />
          </label>
        </div>

        {/* Low Stock / Negative Stock Warning Preview */}
        {selectedProduct && isNegative && (
          <div className="rounded-[12px] bg-light-error-container border border-light-error/30 p-4 flex items-start gap-3">
            <span className="material-symbols-outlined text-[20px] text-light-on-error-container shrink-0 mt-0.5" aria-hidden="true">
              block
            </span>
            <p className="font-body text-body-md text-light-on-error-container">
              {lang === 'ms' ? (
                <>
                  Stok Tidak Mencukupi: Kuantiti keluar (<strong>{qtyNum}</strong>) melebihi stok semasa{' '}
                  <strong>{selectedProduct.name}</strong> ({selectedProduct.stock} {selectedProduct.unitLabel}).
                </>
              ) : (
                <>
                  Insufficient Stock: Outbound quantity (<strong>{qtyNum}</strong>) exceeds current stock of{' '}
                  <strong>{selectedProduct.name}</strong> ({selectedProduct.stock} {selectedProduct.unitLabel}).
                </>
              )}
            </p>
          </div>
        )}

        {selectedProduct && !isNegative && willBeOut && (
          <div className="rounded-[12px] bg-light-error-container border border-light-error/30 p-4 flex items-start gap-3">
            <span className="material-symbols-outlined text-[20px] text-light-on-error-container shrink-0 mt-0.5" aria-hidden="true">
              error
            </span>
            <p className="font-body text-body-md text-light-on-error-container">
              {lang === 'ms' ? (
                <>
                  Amaran Stok Habis: Stok <strong>{selectedProduct.name}</strong> akan menjadi{' '}
                  <strong>0 {selectedProduct.unitLabel}</strong> selepas transaksi ini.
                </>
              ) : (
                <>
                  Out-of-Stock Alert: <strong>{selectedProduct.name}</strong> will reach{' '}
                  <strong>0 {selectedProduct.unitLabel}</strong> after this transaction.
                </>
              )}
            </p>
          </div>
        )}

        {selectedProduct && !isNegative && willBeLow && (
          <div className="rounded-[12px] bg-warning-container/80 border border-warning/30 p-4 flex items-start gap-3">
            <span className="material-symbols-outlined text-[20px] text-on-warning-container shrink-0 mt-0.5" aria-hidden="true">
              warning
            </span>
            <p className="font-body text-body-md text-on-warning-container">
              {lang === 'ms' ? (
                <>
                  Amaran Stok Rendah: Stok <strong>{selectedProduct.name}</strong> akan tinggal{' '}
                  <strong>{remaining}</strong> — di bawah paras minimum ({selectedProduct.minStock}).
                </>
              ) : (
                <>
                  Low Stock Warning: <strong>{selectedProduct.name}</strong> will drop to{' '}
                  <strong>{remaining}</strong> — below minimum threshold ({selectedProduct.minStock}).
                </>
              )}
            </p>
          </div>
        )}

        <div className="flex items-center justify-end gap-3 pt-2 border-t border-light-outline-variant/40 dark:border-dark-outline-variant/40">
          <button
            type="button"
            onClick={() => setActivePage('dashboard')}
            className="inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 rounded-[12px] bg-light-surface-container-lowest/90 dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low transition-colors duration-120 cursor-pointer whitespace-nowrap"
          >
            <span className="font-label text-label-lg">{t(lang, 'cancel')}</span>
          </button>
          <button
            type="submit"
            disabled={isNegative || qtyNum <= 0}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-[12px] bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm hover:bg-light-primary-container disabled:opacity-45 disabled:cursor-not-allowed transition-colors duration-120 cursor-pointer whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              check
            </span>
            <span className="font-label text-label-lg">{t(lang, 'saveStockOut')}</span>
          </button>
        </div>
      </form>
    </Layout>
  );
};
