import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'sonner';

import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/auth/ProtectedRoute';
import AdminRoute from './components/auth/AdminRoute';
import SuperAdminRoute from './components/auth/SuperAdminRoute';

import Layout from './components/layout/Layout';
import AdminLayout from './components/admin/AdminLayout';
import SuperAdminLayout from './components/superadmin/SuperAdminLayout';

// Auth Pages
import LoginPage from './pages/Auth/LoginPage';
import AdminLoginPage from './pages/Auth/AdminLoginPage';
import RegisterPage from './pages/Auth/RegisterPage';
import ForgotPasswordPage from './pages/Auth/ForgotPasswordPage';

// Super Admin Pages
import SuperAdminLoginPage from './pages/SuperAdmin/SuperAdminLoginPage';
import SuperAdminDashboardPage from './pages/SuperAdmin/SuperAdminDashboardPage';
import SuperAdminCompaniesPage from './pages/SuperAdmin/SuperAdminCompaniesPage';
import SuperAdminCompanyDetailPage from './pages/SuperAdmin/SuperAdminCompanyDetailPage';
import SuperAdminGatePassesPage from './pages/SuperAdmin/SuperAdminGatePassesPage';
import SuperAdminInwardPage from './pages/SuperAdmin/SuperAdminInwardPage';
import SuperAdminUsersPage from './pages/SuperAdmin/SuperAdminUsersPage';
import SuperAdminCompanyAdminsPage from './pages/SuperAdmin/SuperAdminCompanyAdminsPage';
import SuperAdminReportsPage from './pages/SuperAdmin/SuperAdminReportsPage';
import SuperAdminAuditLogsPage from './pages/SuperAdmin/SuperAdminAuditLogsPage';
import SuperAdminAlertsPage from './pages/SuperAdmin/SuperAdminAlertsPage';
import SuperAdminSettingsPage from './pages/SuperAdmin/SuperAdminSettingsPage';

// User Module Pages
import DashboardPage from './pages/Dashboard/DashboardPage';
import AddGatePass from './pages/GatePass/AddGatePass';
import ManageGatePass from './pages/GatePass/ManageGatePass';
import MaterialInward from './pages/MaterialInward/MaterialInward';
import ManageMaterialInward from './pages/MaterialInward/ManageMaterialInward';
import Reports from './pages/Reports/Reports';
import ItemMasterPage from './pages/MasterData/ItemMasterPage';
import VendorMasterPage from './pages/MasterData/VendorMasterPage';

// Admin Panel Pages
import AdminDashboardPage from './pages/Admin/AdminDashboardPage';
import AdminUsersPage from './pages/Admin/AdminUsersPage';
import AdminRolesPage from './pages/Admin/AdminRolesPage';
import AdminGatePassesPage from './pages/Admin/AdminGatePassesPage';
import AdminReturnablePage from './pages/Admin/AdminReturnablePage';
import AdminMasterDataPage from './pages/Admin/AdminMasterDataPage';
import AdminReportsPage from './pages/Admin/AdminReportsPage';
import AdminAuditLogsPage from './pages/Admin/AdminAuditLogsPage';

// Enterprise Notifications & Audit Pages
import NotificationsPage from './pages/Notifications/NotificationsPage';
import EmployeeActivityPage from './pages/AuditLogs/EmployeeActivityPage';

// Document Print Pages
import GatePassPrintView from './pages/Documents/GatePassPrintView';
import MaterialInwardPrintView from './pages/Documents/MaterialInwardPrintView';
import CorporateReportPrintView from './pages/Documents/CorporateReportPrintView';
import MasterDataPrintView from './pages/Documents/MasterDataPrintView';

// Profile Page
import ProfilePage from './pages/Profile/ProfilePage';

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Toaster position="top-right" richColors />
        <Routes>
          {/* Public Auth Routes */}
          <Route path="/select-company" element={<Navigate to="/login" replace />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />

          {/* Super Admin Public Login */}
          <Route path="/superadmin/login" element={<SuperAdminLoginPage />} />

          {/* Super Admin Protected Panel Routes */}
          <Route
            path="/superadmin"
            element={
              <SuperAdminRoute>
                <SuperAdminLayout />
              </SuperAdminRoute>
            }
          >
            <Route index element={<Navigate to="/superadmin/dashboard" replace />} />
            <Route path="dashboard" element={<SuperAdminDashboardPage />} />
            <Route path="companies" element={<SuperAdminCompaniesPage />} />
            <Route path="companies/:code/details" element={<SuperAdminCompanyDetailPage />} />
            <Route path="gate-passes" element={<SuperAdminGatePassesPage />} />
            <Route path="inward-returnables" element={<SuperAdminInwardPage />} />
            <Route path="users" element={<SuperAdminUsersPage />} />
            <Route path="company-admins" element={<SuperAdminCompanyAdminsPage />} />
            <Route path="notifications" element={<NotificationsPage />} />
            <Route path="reports" element={<SuperAdminReportsPage />} />
            <Route path="audit-logs" element={<SuperAdminAuditLogsPage />} />
            <Route path="alerts" element={<SuperAdminAlertsPage />} />
            <Route path="profile" element={<ProfilePage isSuperAdmin={true} />} />
            <Route path="settings" element={<SuperAdminSettingsPage />} />
          </Route>

          {/* Standard User Operational Routes */}
          <Route
            path="/"