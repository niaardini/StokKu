import React, { useState } from 'react';
import { useStokKu } from '../context/StokKuContext';
import { t } from '../i18n';
import { NavPage } from '../types';

interface LayoutProps {
  pageTitle: string;
  pageSubtitle: string;
  maxWidthClass?: string;
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({
  pageTitle,
  pageSubtitle,
  maxWidthClass = 'max-w-7xl',
  children,
}) => {
  const {
    activePage,
    setActivePage,
    lang,
    toggleLanguage,
    currentUser,
    settings,
    toasts,
    dismissToast,
    authReady,
    firebaseUser,
    cloudStoreExists,
    cloudBusy,
    isCloudSynced,
    signInWithGoogle,
    signOutFirebase,
    setupCloudWorkspace,
  } = useStokKu();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const primaryNav: { id: NavPage; icon: string; label: string }[] = [
    { id: 'dashboard', icon: 'dashboard', label: t(lang, 'navDashboard') },
    { id: 'catalog', icon: 'inventory_2', label: t(lang, 'navCatalog') },
    { id: 'stock-in', icon: 'add_box', label: t(lang, 'navStockIn') },
    { id: 'stock-out', icon: 'indeterminate_check_box', label: t(lang, 'navStockOut') },
    { id: 'search', icon: 'manage_search', label: t(lang, 'navSearch') },
  ];

  const secondaryNav: { id: NavPage; icon: string; label: string }[] = [
    { id: 'suppliers', icon: 'local_shipping', label: t(lang, 'navSuppliers') },
    { id: 'audit', icon: 'history', label: t(lang, 'navAudit') },
    { id: 'users', icon: 'group', label: t(lang, 'navUsers') },
    { id: 'settings', icon: 'settings', label: t(lang, 'navSettings') },
  ];

  const handleNavClick = (id: NavPage) => {
    setActivePage(id);
    setMobileMenuOpen(false);
  };

  const renderSidebarContent = () => (
    <>
      <div className="flex flex-col gap-6">
        <div className="flex items-center justify-between px-2 pt-1">
          <button
            type="button"
            onClick={() => handleNavClick('dashboard')}
            className="flex items-center gap-3 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded-md"
          >
            <div className="w-10 h-10 rounded-[12px] bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center shadow-sm shrink-0">
              <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                inventory_2
              </span>
            </div>
            <div>
              <div className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface leading-tight">
                StokKu
              </div>
              <div className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {settings.storeName}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Tutup menu"
            className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-[8px] text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        <nav aria-label="Navigasi Utama" className="flex flex-col gap-1">
          {primaryNav.map((item) => {
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex items-center gap-3 min-h-[44px] px-3 py-2 rounded-[12px] text-left transition-colors duration-120 cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low hover:text-light-on-surface dark:hover:text-dark-on-surface'
                }`}
              >
                <span className="material-symbols-outlined text-[20px] shrink-0" aria-hidden="true">
                  {item.icon}
                </span>
                <span className="font-label text-label-lg">{item.label}</span>
              </button>
            );
          })}

          <div className="my-2 border-t border-light-outline-variant/40 dark:border-dark-outline-variant/40" />

          {secondaryNav.map((item) => {
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex items-center gap-3 min-h-[44px] px-3 py-2 rounded-[12px] text-left transition-colors duration-120 cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low hover:text-light-on-surface dark:hover:text-dark-on-surface'
                }`}
              >
                <span className="material-symbols-outlined text-[20px] shrink-0" aria-hidden="true">
                  {item.icon}
                </span>
                <span className="font-label text-label-lg">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <button
        type="button"
        onClick={() => handleNavClick('users')}
        className="w-full text-left rounded-[16px] bg-light-surface-container-low/80 dark:bg-dark-surface-container-low/80 border border-light-outline-variant/60 dark:border-dark-outline-variant/60 p-3 flex items-center gap-3 hover:border-light-primary/50 dark:hover:border-dark-primary/50 transition-colors cursor-pointer"
      >
        <div className="w-10 h-10 rounded-full bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container flex items-center justify-center font-headline text-label-lg shrink-0">
          {currentUser.initials}
        </div>
        <div className="min-w-0">
          <div className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface truncate">
            {currentUser.name}
          </div>
          <div className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
            {lang === 'ms' ? currentUser.roleMs : currentUser.roleEn}
          </div>
        </div>
      </button>
    </>
  );

  return (
    <div className="bg-light-background dark:bg-dark-background text-light-on-background dark:text-dark-on-background font-body min-h-screen relative antialiased">
      {/* Ambient Glassmorphism Backdrop */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden -z-10" aria-hidden="true">
        <div className="absolute -top-32 -left-24 w-96 h-96 rounded-full bg-light-primary/15 dark:bg-dark-primary/10 blur-3xl" />
        <div className="absolute top-1/3 -right-24 w-96 h-96 rounded-full bg-accent/15 blur-3xl" />
        <div className="absolute -bottom-32 left-1/3 w-96 h-96 rounded-full bg-light-secondary-container/40 dark:bg-dark-secondary-container/15 blur-3xl" />
      </div>

      <div className="flex min-h-screen">
        {/* Persistent Desktop Glass Sidebar */}
        <aside className="w-64 shrink-0 min-h-screen hidden lg:flex flex-col justify-between bg-light-surface-container-lowest/75 dark:bg-dark-surface-container-low/75 backdrop-blur-xl border-r border-light-outline-variant/60 dark:border-dark-outline-variant/60 p-4 sticky top-0 h-screen">
          {renderSidebarContent()}
        </aside>

        {/* Mobile Drawer Overlay */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-40 lg:hidden flex">
            <div
              className="fixed inset-0 bg-black/40 backdrop-blur-xs"
              onClick={() => setMobileMenuOpen(false)}
              aria-hidden="true"
            />
            <aside className="relative z-10 w-72 max-w-[85vw] min-h-screen flex flex-col justify-between bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-r border-light-outline-variant/60 dark:border-dark-outline-variant/60 p-4 overflow-y-auto">
              {renderSidebarContent()}
            </aside>
          </div>
        )}

        {/* Main Workspace */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Shared Top Header */}
          <header className="sticky top-0 z-20 bg-[#ff5fb1] backdrop-blur-xl border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 px-6 py-4">
            <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(true)}
                  aria-label="Buka menu"
                  className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded-[12px] bg-light-surface-container-lowest/80 dark:bg-dark-surface-container-high/80 border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[22px]">menu</span>
                </button>
                <div>
                  <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
                    {pageTitle}
                  </h1>
                  <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {pageSubtitle}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-light-surface-container-lowest/80 dark:bg-dark-surface-container-high/80 border border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                  <span
                    role="status"
                    aria-label={t(lang, 'liveSync')}
                    className={`inline-block w-2.5 h-2.5 rounded-full ${
                      isCloudSynced ? 'bg-accent' : 'bg-light-outline dark:bg-dark-outline'
                    }`}
                  />
                  <span className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface whitespace-nowrap">
                    {isCloudSynced
                      ? lang === 'ms'
                        ? 'Awan Firebase Aktif'
                        : 'Firebase Cloud Live'
                      : t(lang, 'liveSync')}
                  </span>
                </span>

                {authReady &&
                  (firebaseUser ? (
                    <button
                      type="button"
                      disabled={cloudBusy}
                      onClick={() => void signOutFirebase()}
                      className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-[12px] bg-light-surface-container-lowest/80 dark:bg-dark-surface-container-high/80 border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-highest transition-colors duration-120 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <span className="material-symbols-outlined text-[18px] text-accent" aria-hidden="true">
                        logout
                      </span>
                      <span className="font-label text-label-lg">
                        {lang === 'ms' ? 'Keluar' : 'Sign Out'}
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={cloudBusy}
                      onClick={() => void signInWithGoogle()}
                      className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-[12px] bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm hover:bg-light-primary-container transition-colors duration-120 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        cloud_sync
                      </span>
                      <span className="font-label text-label-lg">
                        {lang === 'ms' ? 'Log Masuk Google' : 'Google Sign-In'}
                      </span>
                    </button>
                  ))}

                <button
                  type="button"
                  onClick={toggleLanguage}
                  className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-[12px] bg-light-surface-container-lowest/80 dark:bg-dark-surface-container-high/80 border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-highest transition-colors duration-120 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span
                    className="material-symbols-outlined text-[18px] text-light-primary dark:text-dark-primary"
                    aria-hidden="true"
                  >
                    translate
                  </span>
                  <span className="font-label text-label-lg">{t(lang, 'langButton')}</span>
                </button>
              </div>
            </div>
          </header>

          {/* Main Content */}
          <main className={`flex-1 px-6 py-6 ${maxWidthClass} w-full mx-auto flex flex-col gap-6`}>
            {firebaseUser && cloudStoreExists === false && (
              <section className="rounded-[16px] bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 backdrop-blur-xl border border-light-primary/40 dark:border-dark-primary/40 shadow-sm p-5 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <span className="w-11 h-11 rounded-[12px] bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[24px]">cloud_upload</span>
                  </span>
                  <div>
                    <h2 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                      {lang === 'ms'
                        ? 'Sediakan Ruang Kerja Firestore Anda'
                        : 'Initialize Your Firestore Cloud Workspace'}
                    </h2>
                    <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {lang === 'ms'
                        ? `Akaun ${firebaseUser.email} belum mempunyai pangkalan data awan. Pilih untuk memuatkan 16 SKU contoh atau mula dengan kedai kosong.`
                        : `Account ${firebaseUser.email} does not have a cloud store yet. Load the 16 sample SKUs or start fresh.`}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    disabled={cloudBusy}
                    onClick={() => void setupCloudWorkspace(false)}
                    className="min-h-[44px] px-4 py-2 rounded-[12px] border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-lg text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low cursor-pointer whitespace-nowrap"
                  >
                    {lang === 'ms' ? 'Mula Kosong' : 'Start Empty'}
                  </button>
                  <button
                    type="button"
                    disabled={cloudBusy}
                    onClick={() => void setupCloudWorkspace(true)}
                    className="min-h-[44px] px-5 py-2 rounded-[12px] bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg shadow-sm hover:bg-light-primary-container cursor-pointer whitespace-nowrap"
                  >
                    {lang === 'ms' ? 'Muatkan 16 SKU Contoh' : 'Load 16 Sample SKUs'}
                  </button>
                </div>
              </section>
            )}
            {children}
          </main>
        </div>
      </div>

      {/* Toast Notifications */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-md w-[calc(100%-2.5rem)] sm:w-auto"
        >
          {toasts.map((toast) => {
            const palette =
              toast.type === 'success'
                ? 'bg-success-container text-on-success-container border-success/30'
                : toast.type === 'warning'
                ? 'bg-warning-container text-on-warning-container border-warning/30'
                : 'bg-light-error-container text-light-on-error-container border-light-error/30';
            const icon =
              toast.type === 'success' ? 'check_circle' : toast.type === 'warning' ? 'warning' : 'error';
            return (
              <div
                key={toast.id}
                className={`rounded-[12px] border shadow-lg px-4 py-3 flex items-center justify-between gap-3 backdrop-blur-xl ${palette}`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="material-symbols-outlined text-[20px] shrink-0" aria-hidden="true">
                    {icon}
                  </span>
                  <span className="font-body text-body-md font-medium">{toast.text}</span>
                </div>
                <button
                  type="button"
                  onClick={() => dismissToast(toast.id)}
                  aria-label="Tutup"
                  className="shrink-0 opacity-75 hover:opacity-100 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">close</span>
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
