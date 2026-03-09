import { Navigate, Route, Routes } from 'react-router-dom';
import AppNavbar from './components/AppNavbar';
import AdminRoute from './components/AdminRoute';
import ProtectedRoute from './components/ProtectedRoute';
import SiteFooter from './components/SiteFooter';
import { useAuth } from './context/AuthContext';
import AdminDashboardPage from './pages/AdminDashboardPage';
import AdminLoginPage from './pages/AdminLoginPage';
import CartPage from './pages/CartPage';
import CustomerServicePage from './pages/CustomerServicePage';
import HomePage from './pages/HomePage';
import InfoPage from './pages/InfoPage';
import LoginPage from './pages/LoginPage';
import MarketDashboardPage from './pages/MarketDashboardPage';
import NotFoundPage from './pages/NotFoundPage';
import OrdersPage from './pages/OrdersPage';
import ProductDetailPage from './pages/ProductDetailPage';
import ProductsPage from './pages/ProductsPage';
import RegisterPage from './pages/RegisterPage';
import './App.css';

function GuestOnlyRoute({ children }) {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <Navigate to="/products" replace /> : children;
}

export default function App() {
  return (
    <div className="app-shell">
      <AppNavbar />
      <main className="container app-main py-3">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/info/:slug" element={<InfoPage />} />
          <Route path="/products" element={<ProductsPage />} />
          <Route path="/products/:id" element={<ProductDetailPage />} />
          <Route
            path="/market"
            element={(
              <AdminRoute>
                <MarketDashboardPage />
              </AdminRoute>
            )}
          />

          <Route
            path="/cart"
            element={(
              <ProtectedRoute>
                <CartPage />
              </ProtectedRoute>
            )}
          />

          <Route
            path="/orders"
            element={(
              <ProtectedRoute>
                <OrdersPage />
              </ProtectedRoute>
            )}
          />

          <Route
            path="/customer-service"
            element={(
              <AdminRoute>
                <CustomerServicePage />
              </AdminRoute>
            )}
          />

          <Route
            path="/admin"
            element={(
              <AdminRoute>
                <AdminDashboardPage />
              </AdminRoute>
            )}
          />

          <Route path="/admin-login" element={<AdminLoginPage />} />
          <Route path="/login" element={<GuestOnlyRoute><LoginPage /></GuestOnlyRoute>} />
          <Route path="/register" element={<GuestOnlyRoute><RegisterPage /></GuestOnlyRoute>} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      <SiteFooter />
    </div>
  );
}
