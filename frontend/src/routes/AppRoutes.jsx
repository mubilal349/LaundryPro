import { Navigate, Route, Routes } from "react-router-dom";

import ProtectedRoute from "../components/auth/ProtectedRoute";

import SignInPage from "../pages/sign-in-page/SignInPage";
import SignUpPage from "../pages/sign-up-page/SignUp";
import DashboardPage from "../pages/DashboardPage";

// CUSTOMER ROUTES
import OrdersPage from "../pages/customer/OrdersPage";
import CreateOrderPage from "../pages/customer/CreateOrderPage";
import ProfilePage from "../pages/customer/ProfilePage";
import AddressesPage from "../pages/customer/AddressesPage";
import PaymentsPage from "../pages/customer/PaymentsPage";

// ADMIN ROUTES
import ServiceManagementPage from "../pages/admin/ServiceManagementPage";
import OrderManagementPage from "../pages/admin/OrderManagementPage";
import FulfillmentManagementPage from "../pages/admin/FulfillmentManagementPage";
import PaymentManagementPage from "../pages/admin/PaymentManagementPage";
import ReportsPage from "../pages/admin/ReportsPage";
import StaffManagementPage from "../pages/admin/StaffManagementPage";

// STAFF ROUTES
import AssignedTasksPage from "../pages/staff/AssignedTasksPage";
import StaffProfilePage from "../pages/staff/StaffProfilePage";
import MySchedulePage from "../pages/staff/MySchedulePage";

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/sign-in/*" element={<SignInPage />} />
      <Route path="/sign-up/*" element={<SignUpPage />} />

      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <DashboardPage />
          </ProtectedRoute>
        }
      />

      {/* Customer routes */}
      <Route
        path="/orders"
        element={
          <ProtectedRoute allowedRoles={["CUSTOMER"]}>
            <OrdersPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/orders/create"
        element={
          <ProtectedRoute allowedRoles={["CUSTOMER"]}>
            <CreateOrderPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/profile"
        element={
          <ProtectedRoute allowedRoles={["CUSTOMER"]}>
            <ProfilePage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/addresses"
        element={
          <ProtectedRoute allowedRoles={["CUSTOMER"]}>
            <AddressesPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/payments"
        element={
          <ProtectedRoute allowedRoles={["CUSTOMER"]}>
            <PaymentsPage />
          </ProtectedRoute>
        }
      />

      {/* Staff routes */}
      <Route
        path="/staff/tasks"
        element={
          <ProtectedRoute allowedRoles={["STAFF"]}>
            <AssignedTasksPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/staff/profile"
        element={
          <ProtectedRoute allowedRoles={["STAFF"]}>
            <StaffProfilePage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/staff/schedule"
        element={
          <ProtectedRoute allowedRoles={["STAFF"]}>
            <MySchedulePage />
          </ProtectedRoute>
        }
      />

      {/* Admin routes */}
      <Route
        path="/admin/services"
        element={
          <ProtectedRoute allowedRoles={["ADMIN"]}>
            <ServiceManagementPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/orders"
        element={
          <ProtectedRoute allowedRoles={["ADMIN"]}>
            <OrderManagementPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/payments"
        element={
          <ProtectedRoute allowedRoles={["ADMIN"]}>
            <PaymentManagementPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/reports"
        element={
          <ProtectedRoute allowedRoles={["ADMIN"]}>
            <ReportsPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/dashboard/fulfillments"
        element={
          <ProtectedRoute allowedRoles={["ADMIN"]}>
            <FulfillmentManagementPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/staff"
        element={
          <ProtectedRoute allowedRoles={["ADMIN"]}>
            <StaffManagementPage />
          </ProtectedRoute>
        }
      />

      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
