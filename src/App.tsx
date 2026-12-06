/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { StokKuProvider, useStokKu } from './context/StokKuContext';
import { CatalogPage } from './pages/CatalogPage';
import { DashboardPage } from './pages/DashboardPage';
import { RecordsSearchPage } from './pages/RecordsSearchPage';
import { AuditPage, SettingsPage, SuppliersPage, UsersPage } from './pages/SecondaryPages';
import { StockInPage } from './pages/StockInPage';
import { StockOutPage } from './pages/StockOutPage';

const StokKuRouter: React.FC = () => {
  const { activePage } = useStokKu();

  switch (activePage) {
    case 'dashboard':
      return <DashboardPage />;
    case 'catalog':
      return <CatalogPage />;
    case 'stock-in':
      return <StockInPage />;
    case 'stock-out':
      return <StockOutPage />;
    case 'search':
      return <RecordsSearchPage />;
    case 'suppliers':
      return <SuppliersPage />;
    case 'audit':
      return <AuditPage />;
    case 'users':
      return <UsersPage />;
    case 'settings':
      return <SettingsPage />;
    default:
      return <DashboardPage />;
  }
};

export default function App() {
  return (
    <ErrorBoundary>
      <StokKuProvider>
        <StokKuRouter />
      </StokKuProvider>
    </ErrorBoundary>
  );
}
