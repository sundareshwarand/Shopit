import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './contexts/AuthContext';
import Navbar from './components/Navbar';
import VoiceAssistant from './components/VoiceAssistant';

// Customer Pages
import Home from './pages/customer/Home';
import ProductPage from './pages/customer/ProductPage';
import Cart from './pages/customer/Cart';
import Checkout from './pages/customer/Checkout';
import Orders from './pages/customer/Orders';
import ReturnFlow from './pages/customer/ReturnFlow';
import Dashboard from './pages/customer/Dashboard';
import Login from './pages/customer/Login';
import Register from './pages/customer/Register';

// Retailer Pages
import RetailerHome from './pages/retailer/RetailerHome';
import OrdersManagement from './pages/retailer/OrdersManagement';
import ReturnsManagement from './pages/retailer/ReturnsManagement';
import RiskDashboard from './pages/retailer/RiskDashboard';
import CustomerReport from './pages/retailer/CustomerReport';

function ProtectedRoute({ children, allowedRole }) {
  const { user, role, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;
  if (allowedRole && role !== allowedRole) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  const { loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface-950">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-3 border-brand-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-surface-400 text-sm">Loading SHOPIT...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface-950">
      <Navbar />
      <main className="pt-16">
        <Routes>
          {/* Public */}
          <Route path="/" element={<Home />} />
          <Route path="/product/:id" element={<ProductPage />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Customer Protected */}
          <Route path="/cart" element={<ProtectedRoute allowedRole="customer"><Cart /></ProtectedRoute>} />
          <Route path="/checkout" element={<ProtectedRoute allowedRole="customer"><Checkout /></ProtectedRoute>} />
          <Route path="/orders" element={<ProtectedRoute allowedRole="customer"><Orders /></ProtectedRoute>} />
          <Route path="/return/:orderItemId" element={<ProtectedRoute allowedRole="customer"><ReturnFlow /></ProtectedRoute>} />
          <Route path="/dashboard" element={<ProtectedRoute allowedRole="customer"><Dashboard /></ProtectedRoute>} />

          {/* Retailer Protected */}
          <Route path="/retailer" element={<ProtectedRoute allowedRole="retailer"><RetailerHome /></ProtectedRoute>} />
          <Route path="/retailer/orders" element={<ProtectedRoute allowedRole="retailer"><OrdersManagement /></ProtectedRoute>} />
          <Route path="/retailer/returns" element={<ProtectedRoute allowedRole="retailer"><ReturnsManagement /></ProtectedRoute>} />
          <Route path="/retailer/risk" element={<ProtectedRoute allowedRole="retailer"><RiskDashboard /></ProtectedRoute>} />
          <Route path="/retailer/customer/:id" element={<ProtectedRoute allowedRole="retailer"><CustomerReport /></ProtectedRoute>} />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <VoiceAssistant />
    </div>
  );
}
