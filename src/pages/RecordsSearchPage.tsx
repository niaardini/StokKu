import React, { useMemo, useState } from 'react';
import { Layout } from '../components/Layout';
import { useStokKu } from '../context/StokKuContext';
import { reasonTranslations, STOCK_OUT_REASONS, t } from '../i18n';
import { StockInRecord, StockOutRecord } from '../types';

type TabMode = 'in' | 'out';
type DateRange = 'dec2026' | '7days' | 'nov2026' | 'all';
type RecStatusFilter = 'all' | 'Aktif' | 'Batal';

export const RecordsSearchPage: React.FC = () => {
  const {
    stockInRecords,
    stockOutRecords,
    suppliers,
    lang,
    voidStockIn,
    voidStockOut,
    showToast,
  } = useStokKu();

  const [tab, setTab] = useState<TabMode>('in');
  const [searchQuery, setSearchQuery] = useState('');
  const [supplierFilter, setSupplierFilter] = useState<string>('all');
  const [reasonFilter, setReasonFilter] = useState<string>('all');
  const [dateRange, setDateRange] = useState<DateRange>('all');
  const [statusFilter, setStatusFilter] = useState<RecStatusFilter>('all');
  const [sortDesc, setSortDesc] = useState(true);
  const [visibleLimit, setVisibleLimit] = useState(15);

  // Void Modal state
  const [voidTarget, setVoidTarget] = useState<{
    kind: TabMode;
    record: StockInRecord | StockOutRecord;
  } | null>(null);
  const [voidReason, setVoidReason] = useState('');
  const [voidError, setVoidError] = useState<string | null>(null);

  const matchesDateRange = (isoDate: string) => {
    if (dateRange === 'all') return true;
    if (dateRange === 'dec2026') return isoDate.startsWith('2026-12');
    if (dateRange === 'nov2026') return isoDate.startsWith('2026-11');
    if (dateRange === '7days') return isoDate >= '2026-11-29' && isoDate <= '2026-12-05';
    return true;
  };

  const filteredIn = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return stockInRecords
      .filter((r) => {
        const matchQ =
          !q ||
          r.logId.toLowerCase().includes(q) ||
          r.productName.toLowerCase().includes(q) ||
          r.productSku.toLowerCase().includes(q) ||
          r.supplierName.toLowerCase().includes(q) ||
          r.receiptNo.toLowerCase().includes(q);
        const matchSup = supplierFilter === 'all' || r.supplierId === supplierFilter;
        const matchDate = matchesDateRange(r.isoDate);
        const matchStatus = statusFilter === 'all' || r.status === statusFilter;
        return matchQ && matchSup && matchDate && matchStatus;
      })
      .sort((a, b) => {
        const cmp = a.isoDate.localeCompare(b.isoDate) || a.logId.localeCompare(b.logId);
        return sortDesc ? -cmp : cmp;
      });
  }, [stockInRecords, searchQuery, supplierFilter, dateRange, statusFilter, sortDesc]);

  const filteredOut = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return stockOutRecords
      .filter((r) => {
        const matchQ =
          !q ||
          r.logId.toLowerCase().includes(q) ||
          r.productName.toLowerCase().includes(q) ||
          r.productSku.toLowerCase().includes(q) ||
          r.reason.toLowerCase().includes(q) ||
          (r.note ?? '').toLowerCase().includes(q);
        const matchReason = reasonFilter === 'all' || r.reason === reasonFilter;
        const matchDate = matchesDateRange(r.isoDate);
        const matchStatus = statusFilter === 'all' || r.status === statusFilter;
        return matchQ && matchReason && matchDate && matchStatus;
      })
      .sort((a, b) => {
        const cmp = a.isoDate.localeCompare(b.isoDate) || a.logId.localeCompare(b.logId);
        return sortDesc ? -cmp : cmp;
      });
  }, [stockOutRecords, searchQuery, reasonFilter, dateRange, statusFilter, sortDesc]);

  const activeRows = tab === 'in' ? filteredIn : filteredOut;
  const paginatedRows = activeRows.slice(0, visibleLimit);

  const summary = useMemo(() => {
    if (tab === 'in') {
      const active = filteredIn.filter((r) => r.status === 'Aktif');
      const voided = filteredIn.length - active.length;
      const units = active.reduce((sum, r) => sum + r.quantity, 0);
      return { activeCount: active.length, voidCount: voided, totalUnits: units };
    } else {
      const active = filteredOut.filter((r) => r.status === 'Aktif');
      const voided = filteredOut.length - active.length;
      const units = active.reduce((sum, r) => sum + r.quantity, 0);
      return { activeCount: active.length, voidCount: voided, totalUnits: units };
    }
  }, [tab, filteredIn, filteredOut]);

  const activeChips = useMemo(() => {
    const chips: { key: string; label: string; onClear: () => void }[] = [];
    if (searchQuery.trim()) {
      chips.push({
        key: 'q',
        label: `"${searchQuery.trim()}"`,
        onClear: () => setSearchQuery(''),
      });
    }
    if (tab === 'in' && supplierFilter !== 'all') {
      const sup = suppliers.find((s) => s.id === supplierFilter);
      if (sup) {
        chips.push({
          key: 'sup',
          label: sup.name,
          onClear: () => setSupplierFilter('all'),
        });
      }
    }
    if (tab === 'out' && reasonFilter !== 'all') {
      chips.push({
        key: 'reason',
        label: reasonFilter,
        onClear: () => setReasonFilter('all'),
      });
    }
    if (dateRange !== 'all') {
      const label =
        dateRange === 'dec2026'
          ? t(lang, 'thisMonth')
          : dateRange === '7days'
          ? t(lang, 'last7Days')
          : t(lang, 'lastMonth');
      chips.push({
        key: 'date',
        label,
        onClear: () => setDateRange('all'),
      });
    }
    if (statusFilter !== 'all') {
      chips.push({
        key: 'status',
        label: statusFilter === 'Aktif' ? t(lang, 'activeOnly') : t(lang, 'voidOnly'),
        onClear: () => setStatusFilter('all'),
      });
    }
    return chips;
  }, [searchQuery, tab, supplierFilter, reasonFilter, dateRange, statusFilter, suppliers, lang]);

  const handleExportCsv = () => {
    const escapeCsv = (val: string | number) => `"${String(val).replace(/"/g, '""')}"`;
    let csvContent = '';
    if (tab === 'in') {
      const header = ['Log ID', 'Tarikh', 'SKU', 'Nama Barang', 'Kuantiti', 'Pembekal', 'No. Resit', 'Direkod Oleh', 'Status'];
      const rows = filteredIn.map((r) =>
        [r.logId, r.date, r.productSku, r.productName, r.quantity, r.supplierName, r.receiptNo, r.recordedBy, r.status]
          .map(escapeCsv)
          .join(',')
      );
      csvContent = [header.join(','), ...rows].join('\n');
    } else {
      const header = ['Log ID', 'Tarikh', 'SKU', 'Nama Barang', 'Kuantiti', 'Sebab', 'Nota', 'Direkod Oleh', 'Status'];
      const rows = filteredOut.map((r) =>
        [r.logId, r.date, r.productSku, r.productName, r.quantity, r.reason, r.note ?? '', r.recordedBy, r.status]
          .map(escapeCsv)
          .join(',')
      );
      csvContent = [header.join(','), ...rows].join('\n');
    }

    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `stokku-${tab === 'in' ? 'stok-masuk' : 'stok-keluar'}-2026-12-05.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    showToast(
      'success',
      lang === 'ms' ? 'Fail CSV berjaya dieksport.' : 'CSV file exported successfully.'
    );
  };

  const handleConfirmVoid = (e: React.FormEvent) => {
    e.preventDefault();
    if (!voidTarget) return;
    setVoidError(null);
    const res =
      voidTarget.kind === 'in'
        ? voidStockIn(voidTarget.record.id, voidReason)
        : voidStockOut(voidTarget.record.id, voidReason);
    if (!res.ok) {
      setVoidError(res.error ?? 'Ralat membatalkan rekod.');
      return;
    }
    setVoidTarget(null);
    setVoidReason('');
  };

  return (
    <Layout pageTitle={t(lang, 'searchTitle')} pageSubtitle={t(lang, 'searchSubtitle')}>
      {/* Tabs + Search & Filter Card */}
      <section className="rounded-[16px] bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 backdrop-blur-xl border border-light-outline-variant/60 dark:border-dark-outline-variant/60 shadow-sm p-4 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="tablist"
            className="inline-flex rounded-[12px] bg-light-surface-container-low dark:bg-dark-surface-container-low p-1 border border-light-outline-variant/50 dark:border-dark-outline-variant/50"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'in'}
              onClick={() => {
                setTab('in');
                setVisibleLimit(15);
              }}
              className={`min-h-[44px] px-4 py-2 rounded-[8px] font-label text-label-lg cursor-pointer transition-colors whitespace-nowrap ${
                tab === 'in'
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              {t(lang, 'navStockIn')}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'out'}
              onClick={() => {
                setTab('out');
                setVisibleLimit(15);
              }}
              className={`min-h-[44px] px-4 py-2 rounded-[8px] font-label text-label-lg cursor-pointer transition-colors whitespace-nowrap ${
                tab === 'out'
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              {t(lang, 'navStockOut')}
            </button>
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-[12px] bg-light-surface-container-lowest/90 dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low transition-colors duration-120 cursor-pointer whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[18px] text-light-primary dark:text-dark-primary" aria-hidden="true">
              download
            </span>
            <span className="font-label text-label-lg">{t(lang, 'exportCsv')}</span>
          </button>
        </div>

        {/* Global Search & Filter Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <label className="lg:col-span-2 flex flex-col gap-1">
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {t(lang, 'globalSearch')}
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
                placeholder={t(lang, 'globalSearchPlaceholder')}
                className="min-h-[44px] w-full rounded-[12px] bg-light-surface-container-lowest/90 dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant pl-10 pr-3.5 py-2 font-body text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-outline focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 outline-none"
              />
            </div>
          </label>

          {tab === 'in' ? (
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {t(lang, 'supplierFilterLabel')}
              </span>
              <select
                value={supplierFilter}
                onChange={(e) => setSupplierFilter(e.target.value)}
                className="min-h-[44px] rounded-[12px] bg-light-surface-container-lowest/90 dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 font-body text-body-md text-light-on-surface dark:text-dark-on-surface outline-none"
              >
                <option value="all">{t(lang, 'allSuppliers')}</option>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {t(lang, 'reasonFilterLabel')}
              </span>
              <select
                value={reasonFilter}
                onChange={(e) => setReasonFilter(e.target.value)}
                className="min-h-[44px] rounded-[12px] bg-light-surface-container-lowest/90 dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 font-body text-body-md text-light-on-surface dark:text-dark-on-surface outline-none"
              >
                <option value="all">{t(lang, 'allReasons')}</option>
                {STOCK_OUT_REASONS.map((r) => (
                  <option key={r} value={r}>
                    {reasonTranslations[r][lang]}
                  </option>
                ))}
              </select>
            </label>
          )}

          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {t(lang, 'dateFilterLabel')}
            </span>
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value as DateRange)}
              className="min-h-[44px] rounded-[12px] bg-light-surface-container-lowest/90 dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 font-body text-body-md text-light-on-surface dark:text-dark-on-surface outline-none"
            >
              <option value="all">{t(lang, 'allDates')}</option>
              <option value="dec2026">{t(lang, 'thisMonth')}</option>
              <option value="7days">{t(lang, 'last7Days')}</option>
              <option value="nov2026">{t(lang, 'lastMonth')}</option>
            </select>
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {t(lang, 'recordStatusLabel')}
            </span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as RecStatusFilter)}
              className="min-h-[44px] rounded-[12px] bg-light-surface-container-lowest/90 dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 font-body text-body-md text-light-on-surface dark:text-dark-on-surface outline-none"
            >
              <option value="all">{t(lang, 'allRecStatuses')}</option>
              <option value="Aktif">{t(lang, 'activeOnly')}</option>
              <option value="Batal">{t(lang, 'voidOnly')}</option>
            </select>
          </label>
        </div>

        {/* Active Filter Chips */}
        {activeChips.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {t(lang, 'activeFilters')}
            </span>
            {activeChips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={chip.onClear}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-light-primary/10 dark:bg-dark-primary/15 text-light-primary dark:text-dark-primary font-label text-label-sm hover:bg-light-primary/20 cursor-pointer"
              >
                <span>{chip.label}</span>
                <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                  close
                </span>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Search Results Table */}
      <section className="w-full overflow-x-auto rounded-[16px] bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 backdrop-blur-xl border border-light-outline-variant/60 dark:border-dark-outline-variant/60 shadow-sm">
        <table className="w-full text-left border-collapse">
          <thead className="bg-light-surface-container-low/80 dark:bg-dark-surface-container-high/80 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60">
            <tr>
              <th scope="col" className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {t(lang, 'colLogId')}
              </th>
              <th scope="col" className="px-4 py-3 font-label text-label-sm">
                <button
                  type="button"
                  onClick={() => setSortDesc((v) => !v)}
                  className="text-light-primary dark:text-dark-primary font-label text-label-sm cursor-pointer hover:underline whitespace-nowrap"
                >
                  {t(lang, 'colDate')} {sortDesc ? '↓' : '↑'}
                </button>
              </th>
              <th scope="col" className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {t(lang, 'colProductName')}
              </th>
              <th scope="col" className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">
                {t(lang, 'colQty')}
              </th>
              <th scope="col" className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {tab === 'in' ? t(lang, 'colSupplier') : t(lang, 'colReason')}
              </th>
              <th scope="col" className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {tab === 'in' ? t(lang, 'colReceiptNo') : t(lang, 'colNote')}
              </th>
              <th scope="col" className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {t(lang, 'colRecordedBy')}
              </th>
              <th scope="col" className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {t(lang, 'colStatus')}
              </th>
              <th scope="col" className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">
                {t(lang, 'colAction')}
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-light-outline-variant/40 dark:divide-dark-outline-variant/40">
            {paginatedRows.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-4 py-12 text-center text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <div className="flex flex-col items-center gap-2">
                    <span className="material-symbols-outlined text-[32px] opacity-60">manage_search</span>
                    <p className="font-body text-body-md">
                      {lang === 'ms' ? 'Tiada rekod ditemui untuk carian ini.' : 'No records found for this query.'}
                    </p>
                  </div>
                </td>
              </tr>
            ) : tab === 'in' ? (
              (paginatedRows as StockInRecord[]).map((rec) => {
                const isVoid = rec.status === 'Batal';
                return (
                  <tr
                    key={rec.id}
                    className={
                      isVoid
                        ? 'bg-light-surface-container-low/60 dark:bg-dark-surface-container-low/40'
                        : 'hover:bg-light-surface-container-low/50 dark:hover:bg-dark-surface-container-high/50'
                    }
                  >
                    <td
                      className={`px-4 py-3 font-mono text-mono-md whitespace-nowrap ${
                        isVoid
                          ? 'text-light-on-surface-variant dark:text-dark-on-surface-variant line-through'
                          : 'text-light-on-surface dark:text-dark-on-surface'
                      }`}
                    >
                      {rec.logId}
                    </td>
                    <td
                      className={`px-4 py-3 font-body text-body-md tabular-nums whitespace-nowrap ${
                        isVoid ? 'line-through text-light-on-surface-variant dark:text-dark-on-surface-variant' : ''
                      }`}
                    >
                      {rec.date}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => setSearchQuery(rec.productName)}
                        className={`text-left font-body text-body-md cursor-pointer ${
                          isVoid
                            ? 'line-through text-light-on-surface-variant dark:text-dark-on-surface-variant'
                            : 'font-medium text-light-primary dark:text-dark-primary underline decoration-light-primary/40'
                        }`}
                      >
                        {rec.productName}
                      </button>
                    </td>
                    <td
                      className={`px-4 py-3 font-mono text-mono-md text-right tabular-nums font-semibold whitespace-nowrap ${
                        isVoid ? 'line-through text-light-on-surface-variant dark:text-dark-on-surface-variant' : ''
                      }`}
                    >
                      {rec.quantity}
                    </td>
                    <td
                      className={`px-4 py-3 font-body text-body-md ${
                        isVoid
                          ? 'line-through text-light-on-surface-variant dark:text-dark-on-surface-variant'
                          : 'text-light-on-surface dark:text-dark-on-surface'
                      }`}
                    >
                      {rec.supplierName}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setSearchQuery(rec.receiptNo)}
                        className={`font-mono text-mono-md cursor-pointer ${
                          isVoid
                            ? 'line-through text-light-on-surface-variant dark:text-dark-on-surface-variant'
                            : 'text-light-primary dark:text-dark-primary underline decoration-light-primary/40'
                        }`}
                      >
                        {rec.receiptNo}
                      </button>
                    </td>
                    <td className="px-4 py-3 font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant whitespace-nowrap">
                      {rec.recordedBy}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {isVoid ? (
                        <span
                          title={rec.voidReason}
                          className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-light-error-container text-light-on-error-container font-label text-label-sm"
                        >
                          {t(lang, 'statusBatal')}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-label-sm">
                          {t(lang, 'statusAktif')}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      {!isVoid ? (
                        <button
                          type="button"
                          onClick={() => {
                            setVoidTarget({ kind: 'in', record: rec });
                            setVoidReason('');
                            setVoidError(null);
                          }}
                          className="px-3 py-1.5 rounded-[8px] border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm text-light-error dark:text-dark-error hover:bg-light-error-container/50 cursor-pointer"
                        >
                          {t(lang, 'voidBtn')}
                        </button>
                      ) : (
                        <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          —
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })
            ) : (
              (paginatedRows as StockOutRecord[]).map((rec) => {
                const isVoid = rec.status === 'Batal';
                return (
                  <tr
                    key={rec.id}
                    className={
                      isVoid
                        ? 'bg-light-surface-container-low/60 dark:bg-dark-surface-container-low/40'
                        : 'hover:bg-light-surface-container-low/50 dark:hover:bg-dark-surface-container-high/50'
                    }
                  >
                    <td
                      className={`px-4 py-3 font-mono text-mono-md whitespace-nowrap ${
                        isVoid
                          ? 'text-light-on-surface-variant dark:text-dark-on-surface-variant line-through'
                          : 'text-light-on-surface dark:text-dark-on-surface'
                      }`}
                    >
                      {rec.logId}
                    </td>
                    <td
                      className={`px-4 py-3 font-body text-body-md tabular-nums whitespace-nowrap ${
                        isVoid ? 'line-through text-light-on-surface-variant dark:text-dark-on-surface-variant' : ''
                      }`}
                    >
                      {rec.date}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => setSearchQuery(rec.productName)}
                        className={`text-left font-body text-body-md cursor-pointer ${
                          isVoid
                            ? 'line-through text-light-on-surface-variant dark:text-dark-on-surface-variant'
                            : 'font-medium text-light-primary dark:text-dark-primary underline decoration-light-primary/40'
                        }`}
                      >
                        {rec.productName}
                      </button>
                    </td>
                    <td
                      className={`px-4 py-3 font-mono text-mono-md text-right tabular-nums font-semibold whitespace-nowrap ${
                        isVoid ? 'line-through text-light-on-surface-variant dark:text-dark-on-surface-variant' : ''
                      }`}
                    >
                      {rec.quantity}
                    </td>
                    <td
                      className={`px-4 py-3 font-body text-body-md whitespace-nowrap ${
                        isVoid
                          ? 'line-through text-light-on-surface-variant dark:text-dark-on-surface-variant'
                          : 'text-light-on-surface dark:text-dark-on-surface'
                      }`}
                    >
                      {reasonTranslations[rec.reason][lang]}
                    </td>
                    <td className="px-4 py-3 font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {rec.note || '—'}
                    </td>
                    <td className="px-4 py-3 font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant whitespace-nowrap">
                      {rec.recordedBy}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {isVoid ? (
                        <span
                          title={rec.voidReason}
                          className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-light-error-container text-light-on-error-container font-label text-label-sm"
                        >
                          {t(lang, 'statusBatal')}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-label-sm">
                          {t(lang, 'statusAktif')}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      {!isVoid ? (
                        <button
                          type="button"
                          onClick={() => {
                            setVoidTarget({ kind: 'out', record: rec });
                            setVoidReason('');
                            setVoidError(null);
                          }}
                          className="px-3 py-1.5 rounded-[8px] border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm text-light-error dark:text-dark-error hover:bg-light-error-container/50 cursor-pointer"
                        >
                          {t(lang, 'voidBtn')}
                        </button>
                      ) : (
                        <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          —
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>

        {/* Footer Summary + Pagination */}
        <footer className="bg-light-surface-container-low/80 dark:bg-dark-surface-container-high/80 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
            <strong>
              {lang === 'ms' ? 'Jumlah:' : 'Total:'} {summary.activeCount}{' '}
              {lang === 'ms' ? 'rekod aktif' : 'active records'} ·{' '}
              {summary.totalUnits.toLocaleString('en-MY')} {t(lang, 'unit')}
            </strong>{' '}
            ({summary.voidCount}{' '}
            {lang === 'ms'
              ? 'rekod batal dikecualikan daripada kiraan stok'
              : 'voided records excluded from stock calculation'}
            )
          </span>

          {visibleLimit < activeRows.length && (
            <button
              type="button"
              onClick={() => setVisibleLimit((n) => n + 15)}
              className="inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded-[12px] bg-light-surface-container-lowest/90 dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low transition-colors duration-120 cursor-pointer"
            >
              <span className="font-label text-label-lg">{t(lang, 'loadMore')}</span>
            </button>
          )}
        </footer>
      </section>

      {/* Void Confirmation Modal */}
      {voidTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="void-title"
            className="w-full max-w-md rounded-[16px] bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant shadow-xl p-6 flex flex-col gap-4"
          >
            <div className="flex items-center justify-between">
              <h2 id="void-title" className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                {lang === 'ms' ? `Batalkan Rekod ${voidTarget.record.logId}?` : `Void Record ${voidTarget.record.logId}?`}
              </h2>
              <button
                type="button"
                onClick={() => setVoidTarget(null)}
                className="w-9 h-9 rounded-[8px] flex items-center justify-center text-light-on-surface-variant cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            {voidError && (
              <div className="rounded-[10px] bg-light-error-container text-light-on-error-container p-3 font-body text-body-md">
                {voidError}
              </div>
            )}

            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {lang === 'ms'
                ? `Tindakan ini akan menandakan rekod ${voidTarget.record.logId} (${voidTarget.record.productName}, ${voidTarget.record.quantity} unit) sebagai Batal dan melaraskan Total Stok secara automatik.`
                : `This will mark record ${voidTarget.record.logId} (${voidTarget.record.productName}, ${voidTarget.record.quantity} units) as Void and automatically reverse the stock quantity.`}
            </p>

            <form onSubmit={handleConfirmVoid} className="flex flex-col gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">
                  {lang === 'ms' ? 'Sebab Pembatalan' : 'Void Reason'}
                </span>
                <input
                  type="text"
                  value={voidReason}
                  onChange={(e) => setVoidReason(e.target.value)}
                  placeholder={lang === 'ms' ? 'Contoh: Silap kuantiti / invois berganda' : 'Example: Wrong quantity / duplicate invoice'}
                  className="min-h-[44px] rounded-[12px] bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-2 font-body text-body-md outline-none"
                />
              </label>

              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setVoidTarget(null)}
                  className="min-h-[44px] px-4 py-2 rounded-[12px] border border-light-outline-variant font-label text-label-lg cursor-pointer"
                >
                  {t(lang, 'cancel')}
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] px-5 py-2 rounded-[12px] bg-light-error text-light-on-error font-label text-label-lg cursor-pointer"
                >
                  {lang === 'ms' ? 'Sahkan Batal' : 'Confirm Void'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </Layout>
  );
};
