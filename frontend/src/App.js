import React from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { Toaster } from "./components/ui/sonner";
import { Navbar } from "./components/Navbar";

// Pages
import { Landing } from "./pages/Landing";
import { Login } from "./pages/Login";
import { Register } from "./pages/Register";
import { Packages } from "./pages/Packages";
import { PackageDetail } from "./pages/PackageDetail";
import { BookingForm } from "./pages/customer/BookingForm";
import { CustomerOrders } from "./pages/customer/CustomerOrders";
import { MUADashboard } from "./pages/mua/MUADashboard";
import { MUAProfile } from "./pages/mua/MUAProfile";
import { MUAPackages } from "./pages/mua/MUAPackages";
import { MUABookings } from "./pages/mua/MUABookings";
import { MUAReports } from "./pages/mua/MUAReports";
import { AdminDashboard } from "./pages/admin/AdminDashboard";
import { UserManagement } from "./pages/admin/UserManagement";
import { AdminReports } from "./pages/admin/AdminReports";
import { AdminPackages } from "./pages/admin/AdminPackages";
import { AdminBookings } from "./pages/admin/AdminBookings";
import { AdminSettings } from "./pages/admin/AdminSettings";

// Protected Route Component
const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center bg-stone-50">Loading...</div>;
  }

  if (!user) {
    return <Navigate to="/login" />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" />;
  }

  return children;
};

// Conditional Navbar wrapper
const ConditionalNavbar = ({ children }) => {
  const { user } = useAuth();
  const isDashboard = window.location.pathname.startsWith('/admin') || 
                     window.location.pathname.startsWith('/mua');
  
  return (
    <>
      {!isDashboard && <Navbar />}
      {children}
    </>
  );
};

function AppRoutes() {
  return (
    <>
      <ConditionalNavbar>
        <Routes>
          <Route path="/" element={<><Navbar /><Landing /></>} />
          <Route path="/login" element={<><Navbar /><Login /></>} />
          <Route path="/register" element={<><Navbar /><Register /></>} />
          <Route path="/packages" element={<><Navbar /><Packages /></>} />
          <Route path="/packages/:id" element={<><Navbar /><PackageDetail /></>} />
          
          {/* Customer Routes */}
          <Route
            path="/customer"
            element={
              <ProtectedRoute allowedRoles={['customer']}>
                <Navbar /><CustomerOrders />
              </ProtectedRoute>
            }
          />
          <Route
            path="/customer/orders"
            element={
              <ProtectedRoute allowedRoles={['customer']}>
                <Navbar /><CustomerOrders />
              </ProtectedRoute>
            }
          />
          <Route
            path="/customer/booking/:packageId"
            element={
              <ProtectedRoute allowedRoles={['customer']}>
                <Navbar /><BookingForm />
              </ProtectedRoute>
            }
          />
          
          {/* MUA Routes */}
          <Route
            path="/mua"
            element={
              <ProtectedRoute allowedRoles={['mua']}>
                <MUADashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/mua/profile"
            element={
              <ProtectedRoute allowedRoles={['mua']}>
                <MUAProfile />
              </ProtectedRoute>
            }
          />
          <Route
            path="/mua/packages"
            element={
              <ProtectedRoute allowedRoles={['mua']}>
                <MUAPackages />
              </ProtectedRoute>
            }
          />
          <Route
            path="/mua/bookings"
            element={
              <ProtectedRoute allowedRoles={['mua']}>
                <MUABookings />
              </ProtectedRoute>
            }
          />
          <Route
            path="/mua/reports"
            element={
              <ProtectedRoute allowedRoles={['mua']}>
                <MUAReports />
              </ProtectedRoute>
            }
          />
          
          {/* Admin Routes */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/users"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <UserManagement />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/packages"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminPackages />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/bookings"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminBookings />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/reports"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminReports />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/settings"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminSettings />
              </ProtectedRoute>
            }
          />
        </Routes>
      </ConditionalNavbar>
      <Toaster />
    </>
  );
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
