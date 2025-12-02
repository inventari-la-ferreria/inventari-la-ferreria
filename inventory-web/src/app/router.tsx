import { Navigate, createBrowserRouter } from 'react-router-dom';
import { AuthGate } from '../modules/auth/AuthGate';
import { LoginPage } from '../modules/auth/LoginPage';
import { ProfilePage } from '../modules/auth/ProfilePage';
import { NotRegistered } from '../modules/auth/NotRegistered';
import { RoleGuard } from '../modules/auth/RoleGuard';
import { AdminPage } from '../modules/inventory/pages/AdminPage';
import { AnalyticsPage } from '../modules/inventory/pages/AnalyticsPage';
import { AccessoriesPage } from '../modules/inventory/pages/AccessoriesPage';
import { DashboardPage } from '../modules/inventory/pages/DashboardPage';
import { PcsListPage } from '../modules/inventory/pages/PcsListPage';
import PcDetailPage from '../modules/inventory/pages/PcDetailPage';
import { ScannerPage } from '../modules/inventory/pages/ScannerPage';
import { AllIncidentsPage } from '../modules/inventory/pages/AllIncidentsPage';
import { ActionHistoryGlobalPage } from '../modules/inventory/pages/ActionHistoryGlobalPage';
import AssetsListPage from '../modules/assets/pages/AssetsListPage';
import AssetDetailPage from '../modules/assets/pages/AssetDetailPage';
import AssetIncidentsPage from '../modules/assets/pages/AssetIncidentsPage';
import AdvancedReportsPage from '../modules/reports/pages/AdvancedReportsPage';
import StatsPage from '../modules/stats/pages/StatsPage';
import ChecklistPage from '../modules/compliance/pages/ChecklistPage';
import { Layout } from '../shared/ui/Layout';
import { ClassroomsListPage } from '../modules/classrooms/pages/ClassroomsListPage';
import { ClassroomFormPage } from '../modules/classrooms/pages/ClassroomFormPage';
import { SyncPCsClassroomsPage } from '../modules/admin/pages/SyncPCsClassroomsPage';
import { MigratePCTagsPage } from '../modules/admin/pages/MigratePCTagsPage';
import { LabelGeneratorPage } from '../modules/inventory/pages/LabelGeneratorPage';
import { AgentInstallPage } from '../modules/inventory/pages/AgentInstallPage';

export const router = createBrowserRouter([
  {
    path: '/login',
    element: <LoginPage />,
  },
  {
    path: '/',
    element: (
      <AuthGate>
        <Layout />
      </AuthGate>
    ),
    children: [
      {
        index: true,
        element: <DashboardPage />,
      },
      {
        path: 'pcs',
        element: <PcsListPage />,
      },
      {
        path: 'pcs/:id',
        element: <PcDetailPage />,
      },
      {
        path: 'assets',
        element: <AssetsListPage />,
      },
      {
        path: 'assets/:id',
        element: <AssetDetailPage />,
      },
      {
        path: 'asset-incidents',
        element: <AssetIncidentsPage />,
      },
      {
        path: 'stats',
        element: (
          <RoleGuard allowed={['admin', 'operator', 'consultant']}>
            <StatsPage />
          </RoleGuard>
        ),
      },
      {
        path: 'checklist',
        element: (
          <RoleGuard allowed={['admin', 'operator']}>
            <ChecklistPage />
          </RoleGuard>
        ),
      },
      {
        path: 'accesorios',
        element: (
          <RoleGuard allowed={['admin', 'operator']}>
            <AccessoriesPage />
          </RoleGuard>
        ),
      },
      {
        path: 'classrooms',
        element: (
          <RoleGuard allowed={['admin', 'operator', 'consultant']}>
            <ClassroomsListPage />
          </RoleGuard>
        ),
      },
      {
        path: 'agent-install',
        element: (
          <RoleGuard allowed={['admin', 'operator']}>
            <AgentInstallPage />
          </RoleGuard>
        ),
      },
      {
        path: 'classrooms/create',
        element: (
          <RoleGuard allowed={['admin']}>
            <ClassroomFormPage />
          </RoleGuard>
        ),
      },
      {
        path: 'classrooms/:id',
        element: (
          <RoleGuard allowed={['admin']}>
            <ClassroomFormPage />
          </RoleGuard>
        ),
      },
      {
        path: 'analytics',
        element: (
          <RoleGuard allowed={['admin', 'operator', 'consultant']}>
            <AnalyticsPage />
          </RoleGuard>
        ),
      },
      {
        path: 'incidents',
        element: (
          <RoleGuard allowed={['admin', 'operator', 'consultant']}>
            <AllIncidentsPage />
          </RoleGuard>
        ),
      },
      {
        path: 'reports',
        element: (
          <RoleGuard allowed={['admin', 'operator', 'consultant']}>
            <AdvancedReportsPage />
          </RoleGuard>
        ),
      },
      {
        path: 'admin',
        element: (
          <RoleGuard allowed={['admin']}>
            <AdminPage />
          </RoleGuard>
        ),
      },
      {
        path: 'admin/history',
        element: (
          <RoleGuard allowed={['admin']}>
            <ActionHistoryGlobalPage />
          </RoleGuard>
        ),
      },
      {
        path: 'admin/sync-pcs',
        element: (
          <RoleGuard allowed={['admin']}>
            <SyncPCsClassroomsPage />
          </RoleGuard>
        ),
      },
      {
        path: 'admin/migrate-tags',
        element: (
          <RoleGuard allowed={['admin']}>
            <MigratePCTagsPage />
          </RoleGuard>
        ),
      },
      {
        path: 'labels',
        element: (
          <RoleGuard allowed={['admin', 'operator']}>
            <LabelGeneratorPage />
          </RoleGuard>
        ),
      },
      {
        path: 'profile',
        element: <ProfilePage />,
      },
      {
        path: 'not-registered',
        element: <NotRegistered />,
      },
      {
        path: 'scanner',
        element: <ScannerPage />,
      },
      {
        path: '*',
        element: <Navigate to="/" replace />,
      },
    ],
  },
]);
