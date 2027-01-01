/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AdminLayout } from './components/AdminLayout';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthProvider } from './context/AuthContext';
import { CatalogProvider } from './context/CatalogContext';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AdminItemsPage } from './pages/AdminItemsPage';
import { AdminTeamPage } from './pages/AdminTeamPage';
import { MenuPage } from './pages/MenuPage';
import { SecretSignInPage } from './pages/SecretSignInPage';
import { ADMIN_TEAM_PATH } from './utils/adminRoles';
import {
  ADMIN_DASHBOARD_PATH,
  ADMIN_ITEMS_PATH,
  SECRET_ADMIN_SIGNIN_PATH,
} from './utils/catalog';

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <CatalogProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<MenuPage />} />
              <Route path={SECRET_ADMIN_SIGNIN_PATH} element={<SecretSignInPage />} />
              <Route
                path={ADMIN_DASHBOARD_PATH}
                element={
                  <AdminLayout>
                    <AdminDashboardPage />
                  </AdminLayout>
                }
              />
              <Route
                path={ADMIN_ITEMS_PATH}
                element={
                  <AdminLayout>
                    <AdminItemsPage />
                  </AdminLayout>
                }
              />
              <Route
                path={ADMIN_TEAM_PATH}
                element={
                  <AdminLayout>
                    <AdminTeamPage />
                  </AdminLayout>
                }
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </CatalogProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
