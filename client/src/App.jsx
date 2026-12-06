import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ServicesCatalogPage from './pages/ServicesCatalogPage';
import CustomerDashboard from './pages/CustomerDashboard';
import BookingDetailPage from './pages/BookingDetailPage';
import ReceiptPage from './pages/ReceiptPage';
import PublicTrackingPage from './pages/PublicTrackingPage';
import ProviderDashboard from './pages/ProviderDashboard';
import ProviderOnboardingPage from './pages/ProviderOnboardingPage';
import AdminDashboard from './pages/AdminDashboard';

export default function App() {
  return (
    <AuthProvider>
      <SocketProvider>
        <BrowserRouter>
          <div className="min-h-screen bg-slate-50">
            <Navbar />
            <main>
              <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/services" element={<ServicesCatalogPage />} />
                <Route path="/track/:trackingNumber" element={<PublicTrackingPage />} />

                <Route
                  path="/customer"
                  element={
                    <ProtectedRoute roles={['Customer']}>
                      <CustomerDashboard />
                    </ProtectedRoute>
                  }
                />

                <Route
                  path="/provider"
                  element={
                    <ProtectedRoute roles={['Provider']}>
                      <ProviderDashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/provider/onboarding"
                  element={
                    <ProtectedRoute roles={['Provider']}>
                      <ProviderOnboardingPage />
                    </ProtectedRoute>
                  }
                />

                <Route
                  path="/admin"
                  element={
                    <ProtectedRoute roles={['Admin']}>
                      <AdminDashboard />
                    </ProtectedRoute>
                  }
                />

                <Route
                  path="/bookings/:id"
                  element={
                    <ProtectedRoute roles={['Customer', 'Provider', 'Admin']}>
                      <BookingDetailPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/bookings/:id/receipt"
                  element={
                    <ProtectedRoute roles={['Customer', 'Provider', 'Admin']}>
                      <ReceiptPage />
                    </ProtectedRoute>
                  }
                />
              </Routes>
            </main>
          </div>
        </BrowserRouter>
      </SocketProvider>
    </AuthProvider>
  );
}
