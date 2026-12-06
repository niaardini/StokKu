import React, { useMemo, useState } from 'react';
import { Layout } from '../components/Layout';
import { useStokKu } from '../context/StokKuContext';
import { t } from '../i18n';

export const SuppliersPage: React.FC = () => {
  const { suppliers, stockInRecords, lang, addSupplier, toggleSupplierActive } = useStokKu();
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [phone, setPhone] = useState('');
  const [contactPerson, setContactPerson] = useState('');

  const supplierStats = useMemo(() => {
    const map = new Map<string, { receipts: number; units: number }>();
    for (const r of stockInRecords) {
      if (r.status !== 'Aktif') continue;
      const prev = map.get(r.supplierId) ?? { receipts: 0, units: 0 };
      map.set(r.supplierId, {
        receipts: prev.receipts + 1,
        units: prev.units + r.quantity,
      });
    }
    return map;
  }, [stockInRecords]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return suppliers.filter(
      (s) =>
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.location.toLowerCase().includes(q) ||
        s.contactPerson.toLowerCase().includes(q)
    );
  }, [suppliers, search]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    addSupplier({ name, location, phone, contactPerson });
    setName('');
    setLocation('');
    setPhone('');
    setContactPerson('');
    setShowAdd(false);
  };

  return (
    <Layout
      pageTitle={t(lang, 'navSuppliers')}
      pageSubtitle={
        lang === 'ms'
          ? 'Direktori pembekal aktif, lokasi & rekod penghantaran'
          : 'Active supplier directory, locations & delivery volume'
      }
    >
      <section className="rounded-[16px] bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 backdrop-blur-xl border border-light-outline-variant/60 dark:border-dark-outline-variant/60 shadow-sm p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="relative flex items-center w-full sm:w-80">
          <span className="material-symbols-outlined text-[20px] text-light-outline absolute left-3.5 pointer-events-none">
            search
          </span>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={lang === 'ms' ? 'Cari pembekal atau lokasi…' : 'Search supplier or location…'}
            className="min-h-[44px] w-full rounded-[12px] bg-light-surface-container-lowest/90 dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant pl-10 pr-3.5 py-2 font-body text-body-md outline-none focus:border-light-primary"
          />
        </div>

        <button
          type="button"
          onClick={() => setShowAdd(true)}
          className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2 rounded-[12px] bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg cursor-pointer whitespace-nowrap"
        >
          <span className="material-symbols-outlined text-[20px]">add</span>
          <span>{lang === 'ms' ? 'Tambah Pembekal' : 'Add Supplier'}</span>
        </button>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((sup) => {
          const st = supplierStats.get(sup.id) ?? { receipts: 0, units: 0 };
          return (
            <article
              key={sup.id}
              className="rounded-[16px] bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 backdrop-blur-xl border border-light-outline-variant/60 dark:border-dark-outline-variant/60 shadow-sm p-5 flex flex-col justify-between gap-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                    {sup.name}
                  </h2>
                  <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {sup.location} · {sup.contactPerson}
                  </p>
                </div>
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full font-label text-label-sm whitespace-nowrap ${
                    sup.active
                      ? 'bg-success-container text-on-success-container'
                      : 'bg-light-surface-container-high text-light-on-surface-variant'
                  }`}
                >
                  {sup.active ? t(lang, 'statusAktif') : lang === 'ms' ? 'Tidak Aktif' : 'Inactive'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-3 border-t border-light-outline-variant/40 dark:border-dark-outline-variant/40 text-body-md">
                <div>
                  <div className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {lang === 'ms' ? 'Telefon' : 'Phone'}
                  </div>
                  <div className="font-mono text-mono-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                    {sup.phone}
                  </div>
                </div>
                <div>
                  <div className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {lang === 'ms' ? 'Bekalan Aktif' : 'Active Supply'}
                  </div>
                  <div className="font-mono text-mono-md text-light-primary dark:text-dark-primary tabular-nums">
                    {st.units} {t(lang, 'unit')} ({st.receipts} {lang === 'ms' ? 'rekod' : 'logs'})
                  </div>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => toggleSupplierActive(sup.id)}
                  className="px-3.5 py-1.5 rounded-[10px] border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low cursor-pointer"
                >
                  {sup.active
                    ? lang === 'ms'
                      ? 'Nyahaktif'
                      : 'Deactivate'
                    : lang === 'ms'
                    ? 'Aktifkan'
                    : 'Activate'}
                </button>
              </div>
            </article>
          );
        })}
      </section>

      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-[16px] bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant shadow-xl p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-md">
                {lang === 'ms' ? 'Tambah Pembekal Baharu' : 'Add New Supplier'}
              </h2>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="w-9 h-9 rounded-[8px] flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>
            <form onSubmit={handleAdd} className="flex flex-col gap-3">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm">{t(lang, 'colSupplier')} *</span>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="min-h-[44px] rounded-[12px] bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant px-3.5 py-2 font-body text-body-md outline-none"
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm">{lang === 'ms' ? 'Lokasi' : 'Location'}</span>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="min-h-[44px] rounded-[12px] bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant px-3.5 py-2 font-body text-body-md outline-none"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm">{lang === 'ms' ? 'Telefon' : 'Phone'}</span>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="min-h-[44px] rounded-[12px] bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant px-3.5 py-2 font-body text-body-md outline-none"
                  />
                </label>
              </div>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm">
                  {lang === 'ms' ? 'Pegawai Dihubungi' : 'Contact Person'}
                </span>
                <input
                  type="text"
                  value={contactPerson}
                  onChange={(e) => setContactPerson(e.target.value)}
                  className="min-h-[44px] rounded-[12px] bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant px-3.5 py-2 font-body text-body-md outline-none"
                />
              </label>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
                  className="min-h-[44px] px-4 py-2 rounded-[12px] border border-light-outline-variant font-label text-label-lg cursor-pointer"
                >
                  {t(lang, 'cancel')}
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] px-5 py-2 rounded-[12px] bg-light-primary text-light-on-primary font-label text-label-lg cursor-pointer"
                >
                  {lang === 'ms' ? 'Simpan' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </Layout>
  );
};

export const AuditPage: React.FC = () => {
  const { auditLogs, lang } = useStokKu();
  const [filterAction, setFilterAction] = useState<string>('ALL');

  const filtered = useMemo(
    () => auditLogs.filter((a) => filterAction === 'ALL' || a.action === filterAction),
    [auditLogs, filterAction]
  );

  return (
    <Layout
      pageTitle={t(lang, 'navAudit')}
      pageSubtitle={
        lang === 'ms'
          ? 'Jejak audit kekal bagi setiap perubahan stok, katalog dan pembatalan'
          : 'Immutable audit trail for all stock movements, catalog edits and voids'
      }
    >
      <section className="rounded-[16px] bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 backdrop-blur-xl border border-light-outline-variant/60 dark:border-dark-outline-variant/60 shadow-sm p-4 flex flex-wrap items-center gap-2">
        {[
          { id: 'ALL', label: lang === 'ms' ? 'Semua Aktiviti' : 'All Actions' },
          { id: 'STOK_MASUK', label: t(lang, 'navStockIn') },
          { id: 'STOK_KELUAR', label: t(lang, 'navStockOut') },
          { id: 'BATAL_REKOD', label: lang === 'ms' ? 'Pembatalan' : 'Voids' },
          { id: 'PRODUK', label: lang === 'ms' ? 'Katalog' : 'Catalog' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setFilterAction(item.id)}
            className={`min-h-[40px] px-4 py-1.5 rounded-[10px] font-label text-label-sm cursor-pointer transition-colors ${
              filterAction === item.id
                ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                : 'bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            {item.label}
          </button>
        ))}
      </section>

      <section className="rounded-[16px] bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 backdrop-blur-xl border border-light-outline-variant/60 dark:border-dark-outline-variant/60 shadow-sm overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead className="bg-light-surface-container-low/80 dark:bg-dark-surface-container-high/80 border-b border-light-outline-variant/60">
            <tr>
              <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">
                {lang === 'ms' ? 'Masa (MYT)' : 'Timestamp (MYT)'}
              </th>
              <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">
                {lang === 'ms' ? 'Pengguna' : 'User'}
              </th>
              <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">
                {lang === 'ms' ? 'Tindakan' : 'Action'}
              </th>
              <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">
                {lang === 'ms' ? 'Rujukan' : 'Reference'}
              </th>
              <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">
                {lang === 'ms' ? 'Ringkasan' : 'Summary'}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-light-outline-variant/40 dark:divide-dark-outline-variant/40">
            {filtered.map((entry) => (
              <tr key={entry.id} className="hover:bg-light-surface-container-low/50 dark:hover:bg-dark-surface-container-high/50">
                <td className="px-4 py-3 font-mono text-mono-md tabular-nums whitespace-nowrap">
                  {entry.timestamp}
                </td>
                <td className="px-4 py-3 font-body text-body-md font-medium whitespace-nowrap">
                  {entry.user}
                </td>
                <td className="px-4 py-3 whitespace-nowrap">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high font-label text-label-sm">
                    {entry.action}
                  </span>
                </td>
                <td className="px-4 py-3 font-mono text-mono-md text-light-primary dark:text-dark-primary whitespace-nowrap">
                  {entry.targetId}
                </td>
                <td className="px-4 py-3 font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {entry.summary}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </Layout>
  );
};

export const UsersPage: React.FC = () => {
  const {
    users,
    currentUser,
    lang,
    switchUser,
    firebaseUser,
    isCloudSynced,
    cloudBusy,
    signInWithGoogle,
    signOutFirebase,
  } = useStokKu();

  return (
    <Layout
      pageTitle={t(lang, 'navUsers')}
      pageSubtitle={
        lang === 'ms'
          ? 'Akaun Firebase Google & pengurusan profil staf bertugas'
          : 'Firebase Google Account & active staff profile management'
      }
    >
      <section className="rounded-[16px] bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 backdrop-blur-xl border border-light-outline-variant/60 dark:border-dark-outline-variant/60 shadow-sm p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-full bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[24px]">
              {firebaseUser ? 'verified_user' : 'cloud_off'}
            </span>
          </div>
          <div>
            <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              {firebaseUser
                ? firebaseUser.displayName || firebaseUser.email
                : lang === 'ms'
                ? 'Mod Demo Tempatan (Belum Log Masuk Firebase)'
                : 'Local Demo Mode (Not Signed Into Firebase)'}
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {firebaseUser
                ? `${firebaseUser.email} · ${
                    isCloudSynced
                      ? lang === 'ms'
                        ? 'Disegerak ke Cloud Firestore'
                        : 'Synced to Cloud Firestore'
                      : lang === 'ms'
                      ? 'Menunggu penyediaan kedai'
                      : 'Awaiting store setup'
                  }`
                : lang === 'ms'
                ? 'Log masuk dengan Google untuk menyimpan dan menyegerak stok ke Firestore.'
                : 'Sign in with Google to persist and sync inventory across devices.'}
            </p>
          </div>
        </div>

        {firebaseUser ? (
          <button
            type="button"
            disabled={cloudBusy}
            onClick={() => void signOutFirebase()}
            className="min-h-[44px] px-5 py-2 rounded-[12px] border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-lg cursor-pointer"
          >
            {lang === 'ms' ? 'Log Keluar Firebase' : 'Sign Out'}
          </button>
        ) : (
          <button
            type="button"
            disabled={cloudBusy}
            onClick={() => void signInWithGoogle()}
            className="min-h-[44px] px-5 py-2 rounded-[12px] bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg cursor-pointer"
          >
            {lang === 'ms' ? 'Log Masuk dengan Google' : 'Sign in with Google'}
          </button>
        )}
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {users.map((u) => {
          const isCurrent = !firebaseUser && u.id === currentUser.id;
          return (
            <article
              key={u.id}
              className={`rounded-[16px] backdrop-blur-xl border shadow-sm p-5 flex flex-col justify-between gap-4 ${
                isCurrent
                  ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container border-light-primary dark:border-dark-primary'
                  : 'bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 border-light-outline-variant/60 dark:border-dark-outline-variant/60'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-light-primary-container text-light-on-primary-container flex items-center justify-center font-headline text-title-md shrink-0">
                  {u.initials}
                </div>
                <div className="min-w-0">
                  <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                    {u.name}
                  </h2>
                  <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                    {lang === 'ms' ? u.roleMs : u.roleEn}
                  </p>
                </div>
              </div>

              <div className="font-mono text-mono-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {u.email}
              </div>

              <button
                type="button"
                disabled={isCurrent || Boolean(firebaseUser)}
                onClick={() => switchUser(u.id)}
                className={`min-h-[44px] w-full rounded-[12px] font-label text-label-lg transition-colors cursor-pointer disabled:opacity-60 ${
                  isCurrent
                    ? 'bg-success-container text-on-success-container cursor-default'
                    : 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container'
                }`}
              >
                {firebaseUser
                  ? lang === 'ms'
                    ? 'Akaun Google Aktif'
                    : 'Google Account Active'
                  : isCurrent
                  ? lang === 'ms'
                    ? 'Pengguna Aktif Semasa'
                    : 'Current Active User'
                  : lang === 'ms'
                  ? 'Tukar ke Pengguna Ini'
                  : 'Switch to User'}
              </button>
            </article>
          );
        })}
      </section>
    </Layout>
  );
};

export const SettingsPage: React.FC = () => {
  const { settings, lang, updateSettings, toggleLanguage, resetDemoData, showToast } = useStokKu();
  const [storeName, setStoreName] = useState(settings.storeName);
  const [location, setLocation] = useState(settings.location);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      storeName: storeName.trim() || 'Kedai Runcit Berkat Jaya',
      location: location.trim() || 'Shah Alam, Selangor',
    });
    showToast(
      'success',
      lang === 'ms' ? 'Tetapan kedai berjaya disimpan.' : 'Store settings saved.'
    );
  };

  return (
    <Layout
      pageTitle={t(lang, 'navSettings')}
      pageSubtitle={
        lang === 'ms'
          ? 'Konfigurasi maklumat kedai, paparan tema & data demo'
          : 'Configure store profile, display theme & demo data'
      }
      maxWidthClass="max-w-4xl"
    >
      <form
        onSubmit={handleSave}
        className="rounded-[16px] bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 backdrop-blur-xl border border-light-outline-variant/60 dark:border-dark-outline-variant/60 shadow-sm p-6 flex flex-col gap-5"
      >
        <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
          {lang === 'ms' ? 'Profil Kedai' : 'Store Profile'}
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-lg">
              {lang === 'ms' ? 'Nama Perniagaan' : 'Business Name'}
            </span>
            <input
              type="text"
              value={storeName}
              onChange={(e) => setStoreName(e.target.value)}
              className="min-h-[44px] rounded-[12px] bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant px-3.5 py-2 font-body text-body-md outline-none"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-lg">
              {lang === 'ms' ? 'Lokasi Cawangan' : 'Branch Location'}
            </span>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="min-h-[44px] rounded-[12px] bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant px-3.5 py-2 font-body text-body-md outline-none"
            />
          </label>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="min-h-[44px] px-5 py-2 rounded-[12px] bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg cursor-pointer"
          >
            {lang === 'ms' ? 'Simpan Profil' : 'Save Profile'}
          </button>
        </div>
      </form>

      <section className="rounded-[16px] bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 backdrop-blur-xl border border-light-outline-variant/60 dark:border-dark-outline-variant/60 shadow-sm p-6 flex flex-col gap-4">
        <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
          {lang === 'ms' ? 'Paparan & Bahasa' : 'Display & Language'}
        </h2>

        <div className="flex flex-wrap items-center justify-between gap-4 py-2 border-b border-light-outline-variant/40 dark:border-dark-outline-variant/40">
          <div>
            <div className="font-title text-title-md">
              {lang === 'ms' ? 'Mod Tema Antara Muka' : 'Interface Theme Mode'}
            </div>
            <div className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {settings.theme === 'light'
                ? lang === 'ms'
                  ? 'Mod Cerah (Kaca Lalai)'
                  : 'Light Mode (Default Glass)'
                : lang === 'ms'
                ? 'Mod Gelap'
                : 'Dark Mode'}
            </div>
          </div>
          <div className="inline-flex rounded-[12px] bg-light-surface-container-low dark:bg-dark-surface-container-low p-1 border border-light-outline-variant/50">
            <button
              type="button"
              onClick={() => updateSettings({ theme: 'light' })}
              className={`min-h-[40px] px-4 py-1.5 rounded-[8px] font-label text-label-sm cursor-pointer ${
                settings.theme === 'light'
                  ? 'bg-light-primary text-light-on-primary'
                  : 'text-light-on-surface-variant'
              }`}
            >
              {lang === 'ms' ? 'Cerah' : 'Light'}
            </button>
            <button
              type="button"
              onClick={() => updateSettings({ theme: 'dark' })}
              className={`min-h-[40px] px-4 py-1.5 rounded-[8px] font-label text-label-sm cursor-pointer ${
                settings.theme === 'dark'
                  ? 'bg-light-primary text-light-on-primary'
                  : 'text-light-on-surface-variant'
              }`}
            >
              {lang === 'ms' ? 'Gelap' : 'Dark'}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 py-2 border-b border-light-outline-variant/40 dark:border-dark-outline-variant/40">
          <div>
            <div className="font-title text-title-md">
              {lang === 'ms' ? 'Bahasa Utama' : 'Primary Language'}
            </div>
            <div className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {lang === 'ms' ? 'Bahasa Melayu (BM)' : 'English (EN)'}
            </div>
          </div>
          <button
            type="button"
            onClick={toggleLanguage}
            className="min-h-[44px] px-4 py-2 rounded-[12px] border border-light-outline-variant font-label text-label-lg cursor-pointer"
          >
            {lang === 'ms' ? 'Tukar ke English' : 'Switch to Bahasa Melayu'}
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <div>
            <div className="font-title text-title-md text-light-error dark:text-dark-error">
              {lang === 'ms' ? 'Tetapkan Semula Data Demo' : 'Reset Demo Data'}
            </div>
            <div className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {lang === 'ms'
                ? 'Pulihkan 16 SKU asal, pembekal dan rekod inventori awal'
                : 'Restore original 16 SKUs, suppliers and initial inventory logs'}
            </div>
          </div>
          <button
            type="button"
            onClick={resetDemoData}
            className="min-h-[44px] px-4 py-2 rounded-[12px] bg-light-error-container text-light-on-error-container font-label text-label-lg cursor-pointer"
          >
            {lang === 'ms' ? 'Set Semula Data' : 'Reset Data'}
          </button>
        </div>
      </section>
    </Layout>
  );
};
