import { Suspense } from 'react';
import { Outlet, Navigate, useRoutes } from 'react-router-dom';

import { AuthSplitLayout } from 'src/layouts/auth-split';
import { DashboardLayout } from 'src/layouts/dashboard';

import { LoadingScreen } from 'src/components/loading-screen';

import { AuthGuard, GuestGuard } from 'src/auth/guard';

import { SignInView } from 'src/sections/auth/sign-in-view';
import { SignUpView } from 'src/sections/auth/sign-up-view';
import { DashboardView } from 'src/sections/overview/dashboard-view';
import { UserListView } from 'src/sections/user/views/user-list-view';
import { SettingsView } from 'src/sections/masters/settings-view';
import { DriverListView } from 'src/sections/driver/views/driver-list-view';
import { AdvanceListView } from 'src/sections/advance/advance-list-view';
import { VehicleListView } from 'src/sections/vehicle/views/vehicle-list-view';
import { CustomerListView } from 'src/sections/customer/views/customer-list-view';
import { VehicleDetailView } from 'src/sections/masters/vehicle-detail-view';
import { CustomerDetailView } from 'src/sections/masters/customer-detail-view';
import { BillingListView } from 'src/sections/billing/billing-list-view';
import { ContractListView } from 'src/sections/contract/contract-list-view';
import { ContractFormView } from 'src/sections/contract/contract-form-view';
import { TransporterListView } from 'src/sections/transporter/views/transporter-list-view';
import { TransporterDetailView } from 'src/sections/masters/transporter-detail-view';
import { BillingDetailsView } from 'src/sections/billing/billing-details-view';
import { DeploymentListView } from 'src/sections/deployment/deployment-list-view';
import { AttendanceDailyView } from 'src/sections/attendance/attendance-daily-view';
import { AttendanceMatrixView } from 'src/sections/attendance/attendance-matrix-view';
import { MonthlySlabBillingForm } from 'src/sections/billing/monthly-slab-billing-form';
import { VehicleRequestListView } from 'src/sections/vehicle-request/vehicle-request-list-view';

export function Router() {
  return useRoutes([
    { path: '/', element: <Navigate to="/dashboard" replace /> },
    {
      path: 'auth',
      element: (
        <GuestGuard>
          <AuthSplitLayout>
            <Outlet />
          </AuthSplitLayout>
        </GuestGuard>
      ),
      children: [
        { path: 'sign-in', element: <SignInView /> },
        { path: 'sign-up', element: <SignUpView /> },
      ],
    },
    {
      path: 'dashboard',
      element: (
        <AuthGuard>
          <DashboardLayout>
            <Suspense fallback={<LoadingScreen />}>
              <Outlet />
            </Suspense>
          </DashboardLayout>
        </AuthGuard>
      ),
      children: [
        { index: true, element: <DashboardView /> },
        { path: 'request', element: <VehicleRequestListView /> },
        { path: 'deployment', element: <DeploymentListView /> },
        {
          path: 'attendance',
          children: [
            { index: true, element: <AttendanceDailyView /> },
            { path: 'matrix', element: <AttendanceMatrixView /> },
          ],
        },
        {
          path: 'invoice',
          children: [
            { index: true, element: <BillingListView mode="customer" /> },
            { path: 'new', element: <MonthlySlabBillingForm mode="customer" /> },
            { path: ':id', element: <BillingDetailsView mode="customer" /> },
          ],
        },
        {
          path: 'transporter-payment',
          children: [
            { index: true, element: <BillingListView mode="transporter" /> },
            { path: 'new', element: <MonthlySlabBillingForm mode="transporter" /> },
            { path: ':id', element: <BillingDetailsView mode="transporter" /> },
          ],
        },
        { path: 'advance', element: <AdvanceListView /> },
        {
          path: 'contract',
          children: [
            { index: true, element: <ContractListView /> },
            { path: 'new', element: <ContractFormView /> },
            { path: ':id/edit', element: <ContractFormView /> },
          ],
        },
        {
          path: 'customer',
          children: [
            { index: true, element: <CustomerListView /> },
            { path: ':id', element: <CustomerDetailView /> },
          ],
        },
        {
          path: 'transporter',
          children: [
            { index: true, element: <TransporterListView /> },
            { path: ':id', element: <TransporterDetailView /> },
          ],
        },
        {
          path: 'vehicle',
          children: [
            { index: true, element: <VehicleListView /> },
            { path: ':id', element: <VehicleDetailView /> },
          ],
        },
        { path: 'driver', element: <DriverListView /> },
        { path: 'user', element: <UserListView /> },
        { path: 'settings', element: <SettingsView /> },
      ],
    },
    { path: '*', element: <Navigate to="/dashboard" replace /> },
  ]);
}
