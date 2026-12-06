import React, { useMemo } from 'react';
import { Layout } from '../components/Layout';
import { formatRM, getStockStatus, useStokKu } from '../context/StokKuContext';
import { reasonTranslations, t } from '../i18n';

export const DashboardPage: React.FC = () => {
  const { products, stockInRecords, stockOutRecords, lang, setActivePage } = useStokKu();

  const activeProducts = useMemo(() => products.filter((p) => p.active), [products]);

  const metrics = useMemo(() => {
    const totalSku = activeProducts.length;
    const totalUnits = activeProducts.reduce((sum, p) => sum + p.stock, 0);
    const totalValue = activeProducts.reduce((sum, p) => sum + p.stock * p.unitPrice, 0);
    const lowStockItems = activeProducts.filter((p) => getStockStatus(p) === 'Rendah');
    const outOfStockItems = activeProducts.filter((p) => getStockStatus(p) === 'Habis');

    // December 2026 active logs
    const decIn = stockInRecords.filter(
      (r) => r.status === 'Aktif' && r.isoDate.startsWith('2026-12')
    );
    const decOut = stockOutRecords.filter(
      (r) => r.status === 'Aktif' && r.isoDate.startsWith('2026-12')
    );

    const monthInUnits = decIn.reduce((sum, r) => sum + r.quantity, 0);
    const monthOutUnits = decOut.reduce((sum, r) => sum + r.quantity, 0);

    return {
      totalSku,
      totalUnits,
      totalValue,
      lowStockItems,
      outOfStockItems,
      monthInUnits,
      monthInCount: decIn.length,
      monthOutUnits,
      monthOutCount: decOut.length,
    };
  }, [activeProducts, stockInRecords, stockOutRecords]);

  // Low & Out-of-stock alert list (Habis first, then Rendah)
  const alertItems = useMemo(() => {
    return [...metrics.outOfStockItems, ...metrics.lowStockItems];
  }, [metrics]);

  // Top 5 Moving Items (30 Days: 05/11/2026 onwards, active Stock-Out)
  const top5Items = useMemo(() => {
    const map = new Map<string, { name: string; total: number }>();
    for (const rec of stockOutRecords) {
      if (rec.status !== 'Aktif') continue;
      if (rec.isoDate < '2026-11-05') continue;
      const prev = map.get(rec.productId);
      map.set(rec.productId, {
        name: rec.productName,
        total: (prev?.total ?? 0) + rec.quantity,
      });
    }
    const sorted = Array.from(map.values())
      .sort((a, b) => b.total - a.total)
      .slice(0, 5);
    const maxVal = sorted[0]?.total || 1;
    return sorted.map((item, idx) => ({
      ...item,
      pct: Math.round((item.total / maxVal) * 100),
      isPrimaryBar: idx < 2,
    }));
  }, [stockOutRecords]);

  // Recent Activity Feed (combined Stock-In and Stock-Out active records, latest 6)
  const recentActivity = useMemo(() => {
    const inItems = stockInRecords
      .filter((r) => r.status === 'Aktif')
      .map((r) => ({
        id: r.id,
        logId: r.logId,
        date: r.date,
        isoDate: r.isoDate,
        productName: r.productName,
        kind: 'in' as const,
        typeLabel: `${t(lang, 'inPrefix')} · ${r.receiptNo}`,
        qty: r.quantity,
        by: r.recordedBy,
      }));
    const outItems = stockOutRecords
      .filter((r) => r.status === 'Aktif')
      .map((r) => ({
        id: r.id,
        logId: r.logId,
        date: r.date,
        isoDate: r.isoDate,
        productName: r.productName,
        kind: 'out' as const,
        reason: r.reason,
        typeLabel: `${t(lang, 'outPrefix')} · ${reasonTranslations[r.reason][lang]}`,
        qty: r.quantity,
        by: r.recordedBy,
      }));

    return [...outItems, ...inItems]
      .sort((a, b) => {
        if (b.isoDate !== a.isoDate) return b.isoDate.localeCompare(a.isoDate);
        return b.logId.localeCompare(a.logId);
      })
      .slice(0, 5);
  }, [stockInRecords, stockOutRecords, lang]);

  return (
    <Layout pageTitle={t(lang, 'dashTitle')} pageSubtitle={t(lang, 'dashSubtitle')}>
      {/* Action-First Command Bar */}
      <section aria-label="Tindakan Pantas" className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <button
          type="button"
          onClick={() => setActivePage('stock-in')}
          className="text-left rounded-[16px] bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 backdrop-blur-xl border border-light-outline-variant/60 dark:border-dark-outline-variant/60 shadow-sm p-4 flex items-center justify-between gap-4 hover:bg-light-surface-container-lowest dark:hover:bg-dark-surface-container-high hover:border-light-primary/60 dark:hover:border-dark-primary/60 transition-colors duration-120 cursor-pointer"
        >
          <div className="flex items-center gap-4">
            <span className="w-12 h-12 rounded-[12px] bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                add_box
              </span>
            </span>
            <div>
              <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                {t(lang, 'ctaStockIn')}
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {t(lang, 'ctaStockInSub')}
              </p>
            </div>
          </div>
          <span
            className="material-symbols-outlined text-[22px] text-light-primary dark:text-dark-primary shrink-0"
            aria-hidden="true"
          >
            arrow_forward
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActivePage('stock-out')}
          className="text-left rounded-[16px] bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 backdrop-blur-xl border border-light-outline-variant/60 dark:border-dark-outline-variant/60 shadow-sm p-4 flex items-center justify-between gap-4 hover:bg-light-surface-container-lowest dark:hover:bg-dark-surface-container-high hover:border-light-primary/60 dark:hover:border-dark-primary/60 transition-colors duration-120 cursor-pointer"
        >
          <div className="flex items-center gap-4">
            <span className="w-12 h-12 rounded-[12px] bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-primary dark:text-dark-primary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                indeterminate_check_box
              </span>
            </span>
            <div>
              <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                {t(lang, 'ctaStockOut')}
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {t(lang, 'ctaStockOutSub')}
              </p>
            </div>
          </div>
          <span
            className="material-symbols-outlined text-[22px] text-light-primary dark:text-dark-primary shrink-0"
            aria-hidden="true"
          >
            arrow_forward
          </span>
        </button>
      </section>

      {/* 6 KPI Cards */}
      <section aria-label="Metrik Utama" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 items-stretch">
        {/* KPI 1 */}
        <article className="h-full rounded-[16px] bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 backdrop-blur-xl border border-light-outline-variant/60 dark:border-dark-outline-variant/60 shadow-sm p-4 flex flex-col justify-between gap-2">
          <header className="flex items-center justify-between gap-2">
            <h3 className="font-label text-label-lg text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {t(lang, 'kpiActiveSku')}
            </h3>
            <span className="material-symbols-outlined text-[20px] text-light-primary dark:text-dark-primary" aria-hidden="true">
              category
            </span>
          </header>
          <div>
            <p className="font-display text-display-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
              {metrics.totalSku}
            </p>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              {metrics.totalUnits.toLocaleString('en-MY')} {t(lang, 'kpiTotalUnitsSuffix')}
            </p>
          </div>
        </article>

        {/* KPI 2 */}
        <article className="h-full rounded-[16px] bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 backdrop-blur-xl border border-light-outline-variant/60 dark:border-dark-outline-variant/60 shadow-sm p-4 flex flex-col justify-between gap-2">
          <header className="flex items-center justify-between gap-2">
            <h3 className="font-label text-label-lg text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {t(lang, 'kpiStockValue')}
            </h3>
            <span className="material-symbols-outlined text-[20px] text-accent" aria-hidden="true">
              payments
            </span>
          </header>
          <div>
            <p className="font-display text-display-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
              {formatRM(metrics.totalValue)}
            </p>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {t(lang, 'kpiStockValueSub')}
            </p>
          </div>
        </article>

        {/* KPI 3 */}
        <article className="h-full rounded-[16px] bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 backdrop-blur-xl border border-light-outline-variant/60 dark:border-dark-outline-variant/60 shadow-sm p-4 flex flex-col justify-between gap-2">
          <header className="flex items-center justify-between gap-2">
            <h3 className="font-label text-label-lg text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {t(lang, 'kpiLowStock')}
            </h3>
            <span className="material-symbols-outlined text-[20px] text-warning dark:text-amber-400" aria-hidden="true">
              warning
            </span>
          </header>
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="font-display text-display-lg text-warning dark:text-amber-400 tabular-nums">
                {metrics.lowStockItems.length}
              </p>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {t(lang, 'kpiLowStockSub')}
              </p>
            </div>
            <span role="status" className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-warning-container text-on-warning-container whitespace-nowrap shrink-0">
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                warning
              </span>
              <span className="font-label text-label-sm">{t(lang, 'statusRendah')}</span>
            </span>
          </div>
        </article>

        {/* KPI 4 */}
        <article className="h-full rounded-[16px] bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 backdrop-blur-xl border border-light-outline-variant/60 dark:border-dark-outline-variant/60 shadow-sm p-4 flex flex-col justify-between gap-2">
          <header className="flex items-center justify-between gap-2">
            <h3 className="font-label text-label-lg text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {t(lang, 'kpiOutOfStock')}
            </h3>
            <span className="material-symbols-outlined text-[20px] text-light-error dark:text-dark-error" aria-hidden="true">
              error
            </span>
          </header>
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="font-display text-display-lg text-light-error dark:text-dark-error tabular-nums">
                {metrics.outOfStockItems.length}
              </p>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {t(lang, 'kpiOutOfStockSub')}
              </p>
            </div>
            <span role="status" className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-light-error-container text-light-on-error-container whitespace-nowrap shrink-0">
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                error
              </span>
              <span className="font-label text-label-sm">{t(lang, 'statusHabis')}</span>
            </span>
          </div>
        </article>

        {/* KPI 5 */}
        <article className="h-full rounded-[16px] bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 backdrop-blur-xl border border-light-outline-variant/60 dark:border-dark-outline-variant/60 shadow-sm p-4 flex flex-col justify-between gap-2">
          <header className="flex items-center justify-between gap-2">
            <h3 className="font-label text-label-lg text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {t(lang, 'kpiMonthIn')}
            </h3>
            <span className="material-symbols-outlined text-[20px] text-success dark:text-emerald-400" aria-hidden="true">
              south_west
            </span>
          </header>
          <div>
            <p className="font-display text-display-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
              {metrics.monthInUnits.toLocaleString('en-MY')}{' '}
              <span className="font-body text-title-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {t(lang, 'unit')}
              </span>
            </p>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              {metrics.monthInCount}{' '}
              {lang === 'ms' ? 'rekod resit (Dis 2026)' : 'receipt entries (Dec 2026)'}
            </p>
          </div>
        </article>

        {/* KPI 6 */}
        <article className="h-full rounded-[16px] bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 backdrop-blur-xl border border-light-outline-variant/60 dark:border-dark-outline-variant/60 shadow-sm p-4 flex flex-col justify-between gap-2">
          <header className="flex items-center justify-between gap-2">
            <h3 className="font-label text-label-lg text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {t(lang, 'kpiMonthOut')}
            </h3>
            <span className="material-symbols-outlined text-[20px] text-light-primary dark:text-dark-primary" aria-hidden="true">
              north_east
            </span>
          </header>
          <div>
            <p className="font-display text-display-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
              {metrics.monthOutUnits.toLocaleString('en-MY')}{' '}
              <span className="font-body text-title-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {t(lang, 'unit')}
              </span>
            </p>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              {metrics.monthOutCount}{' '}
              {lang === 'ms' ? 'rekod keluar (Dis 2026)' : 'stock-out entries (Dec 2026)'}
            </p>
          </div>
        </article>
      </section>

      {/* Low Stock Alert List & Top 5 Moving Items Chart */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        {/* Low Stock List */}
        <article className="xl:col-span-7 rounded-[16px] bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 backdrop-blur-xl border border-light-outline-variant/60 dark:border-dark-outline-variant/60 shadow-sm p-4 flex flex-col gap-4">
          <header className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                {t(lang, 'lowStockTitle')}
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {alertItems.length} {t(lang, 'lowStockNeedsRestock')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActivePage('catalog')}
              className="font-label text-label-lg text-light-primary dark:text-dark-primary hover:underline cursor-pointer whitespace-nowrap"
            >
              {t(lang, 'viewCatalog')}
            </button>
          </header>

          {alertItems.length === 0 ? (
            <div className="py-8 text-center flex flex-col items-center gap-2 text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <span className="material-symbols-outlined text-[32px] text-success">check_circle</span>
              <p className="font-body text-body-md">
                {lang === 'ms'
                  ? 'Semua barangan berada pada paras stok mencukupi!'
                  : 'All products are currently at sufficient stock levels!'}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-light-outline-variant/40 dark:divide-dark-outline-variant/40">
              {alertItems.map((item, index) => {
                const status = getStockStatus(item);
                const isHabis = status === 'Habis';
                return (
                  <div key={item.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-col gap-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-mono-md text-light-primary dark:text-dark-primary">
                          {item.sku}
                        </span>
                        {isHabis ? (
                          <span
                            role="status"
                            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-light-error-container text-light-on-error-container whitespace-nowrap"
                          >
                            <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                              error
                            </span>
                            <span className="font-label text-label-sm">{t(lang, 'statusHabis')}</span>
                          </span>
                        ) : (
                          <span
                            role="status"
                            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-warning-container text-on-warning-container whitespace-nowrap"
                          >
                            <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                              warning
                            </span>
                            <span className="font-label text-label-sm">{t(lang, 'statusRendah')}</span>
                          </span>
                        )}
                      </div>
                      <div className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                        {item.name}
                      </div>
                      <div className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                        {lang === 'ms' ? 'Stok' : 'Stock'}: {item.stock} {item.unitLabel} ·{' '}
                        {lang === 'ms' ? 'Minimum' : 'Minimum'}: {item.minStock}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setActivePage('stock-in', item.id)}
                      className={`inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-[12px] transition-colors duration-120 cursor-pointer whitespace-nowrap shrink-0 ${
                        index === 0
                          ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm hover:bg-light-primary-container'
                          : 'bg-light-surface-container-lowest/90 dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-highest'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        add
                      </span>
                      <span className="font-label text-label-lg">{t(lang, 'addStockInBtn')}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </article>

        {/* Top 5 Moving Items */}
        <article className="xl:col-span-5 rounded-[16px] bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 backdrop-blur-xl border border-light-outline-variant/60 dark:border-dark-outline-variant/60 shadow-sm p-4 flex flex-col justify-between gap-4">
          <header>
            <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
              {t(lang, 'top5Title')}
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {t(lang, 'top5Sub')}
            </p>
          </header>

          <div className="flex flex-col gap-3.5">
            {top5Items.map((item) => (
              <div key={item.name}>
                <div className="flex justify-between text-body-md mb-1 gap-2">
                  <span className="font-medium text-light-on-surface dark:text-dark-on-surface truncate">
                    {item.name}
                  </span>
                  <span className="font-mono text-mono-md text-light-primary dark:text-dark-primary tabular-nums whitespace-nowrap shrink-0">
                    {item.total} {t(lang, 'unit')}
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      item.isPrimaryBar ? 'bg-light-primary dark:bg-dark-primary' : 'bg-accent'
                    }`}
                    style={{ width: `${item.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <footer className="pt-2 border-t border-light-outline-variant/40 dark:border-dark-outline-variant/40 text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {t(lang, 'top5Period')}
          </footer>
        </article>
      </section>

      {/* Recent Activity Feed */}
      <section className="rounded-[16px] bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 backdrop-blur-xl border border-light-outline-variant/60 dark:border-dark-outline-variant/60 shadow-sm p-4 flex flex-col gap-4">
        <header className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
              {t(lang, 'recentActivityTitle')}
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {t(lang, 'recentActivitySub')}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActivePage('search')}
            className="font-label text-label-lg text-light-primary dark:text-dark-primary hover:underline cursor-pointer whitespace-nowrap"
          >
            {t(lang, 'viewAllRecords')}
          </button>
        </header>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-light-surface-container-low/80 dark:bg-dark-surface-container-high/80 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60">
              <tr>
                <th scope="col" className="px-4 py-2.5 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {t(lang, 'colLogId')}
                </th>
                <th scope="col" className="px-4 py-2.5 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {t(lang, 'colDate')}
                </th>
                <th scope="col" className="px-4 py-2.5 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {t(lang, 'colProductName')}
                </th>
                <th scope="col" className="px-4 py-2.5 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {t(lang, 'colType')}
                </th>
                <th scope="col" className="px-4 py-2.5 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">
                  {t(lang, 'colQty')}
                </th>
                <th scope="col" className="px-4 py-2.5 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {t(lang, 'colBy')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant/40 dark:divide-dark-outline-variant/40">
              {recentActivity.map((act) => {
                const badgeClass =
                  act.kind === 'in'
                    ? 'bg-success-container text-on-success-container'
                    : act.reason === 'Rosak'
                    ? 'bg-warning-container text-on-warning-container'
                    : 'bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface';
                return (
                  <tr key={act.id} className="hover:bg-light-surface-container-low/50 dark:hover:bg-dark-surface-container-high/50">
                    <td className="px-4 py-2.5 font-mono text-mono-md text-light-primary dark:text-dark-primary whitespace-nowrap">
                      {act.logId}
                    </td>
                    <td className="px-4 py-2.5 font-body text-body-md text-light-on-surface dark:text-dark-on-surface tabular-nums whitespace-nowrap">
                      {act.date}
                    </td>
                    <td className="px-4 py-2.5 font-body text-body-md text-light-on-surface dark:text-dark-on-surface font-medium">
                      {act.productName}
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full font-label text-label-sm ${badgeClass}`}>
                        {act.typeLabel}
                      </span>
                    </td>
                    <td
                      className={`px-4 py-2.5 font-mono text-mono-md text-right tabular-nums whitespace-nowrap ${
                        act.kind === 'in'
                          ? 'text-success dark:text-emerald-400'
                          : 'text-light-error dark:text-dark-error'
                      }`}
                    >
                      {act.kind === 'in' ? `+${act.qty}` : `−${act.qty}`}
                    </td>
                    <td className="px-4 py-2.5 font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant whitespace-nowrap">
                      {act.by}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </Layout>
  );
};
