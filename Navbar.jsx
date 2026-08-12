import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useCart } from '../contexts/CartContext';
import { useState } from 'react';

export default function Navbar() {
  const { user, role, logout } = useAuth();
  const { totalItems } = useCart();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/?search=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery('');
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="fixed top-0 left-0 right-0 z-50" style={{
      background: 'rgba(2, 6, 23, 0.85)',
      backdropFilter: 'blur(20px)',
      WebkitBackdropFilter: 'blur(20px)',
      borderBottom: '1px solid rgba(148, 163, 184, 0.08)',
    }}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to={role === 'retailer' ? '/retailer' : '/'} className="flex items-center gap-2 no-underline">
            <div className="w-8 h-8 rounded-lg gradient-brand flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
              </svg>
            </div>
            <span className="text-xl font-extrabold tracking-tight text-white">SHOP<span className="gradient-text">IT</span></span>
          </Link>

          {/* Search (customer only) */}
          {role !== 'retailer' && (
            <form onSubmit={handleSearch} className="hidden md:flex flex-1 max-w-md mx-8">
              <div className="relative w-full">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search products..."
                  className="input-field pl-10 py-2.5"
                />
                <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
            </form>
          )}

          {/* Nav Links */}
          <div className="flex items-center gap-3">
            {!user ? (
              <>
                <Link to="/login" className="btn-secondary py-2 px-4 text-sm no-underline">Log In</Link>
                <Link to="/register" className="btn-primary py-2 px-4 text-sm no-underline">Sign Up</Link>
              </>
            ) : role === 'customer' ? (
              <>
                <Link to="/" className="text-surface-400 hover:text-white transition-colors text-sm font-medium no-underline hidden sm:block">Shop</Link>
                <Link to="/orders" className="text-surface-400 hover:text-white transition-colors text-sm font-medium no-underline hidden sm:block">Orders</Link>
                <Link to="/dashboard" className="text-surface-400 hover:text-white transition-colors text-sm font-medium no-underline hidden sm:block">Dashboard</Link>

                {/* Cart */}
                <Link to="/cart" className="relative p-2 text-surface-400 hover:text-white transition-colors no-underline">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 100 4 2 2 0 000-4z" />
                  </svg>
                  {totalItems > 0 && (
                    <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-brand-500 text-white text-xs font-bold flex items-center justify-center">
                      {totalItems}
                    </span>
                  )}
                </Link>

                {/* User menu */}
                <div className="relative">
                  <button onClick={() => setMenuOpen(!menuOpen)} className="flex items-center gap-2 text-surface-300 hover:text-white transition-colors cursor-pointer bg-transparent border-none">
                    <div className="w-8 h-8 rounded-full bg-brand-600 flex items-center justify-center text-white text-sm font-bold">
                      {user.name?.[0]?.toUpperCase() || 'U'}
                    </div>
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                  </button>
                  {menuOpen && (
                    <div className="absolute right-0 top-12 w-48 glass-card py-2 shadow-xl" onClick={() => setMenuOpen(false)}>
                      <div className="px-4 py-2 border-b border-surface-700/50">
                        <p className="text-sm font-semibold text-white">{user.name}</p>
                        <p className="text-xs text-surface-500">{user.email}</p>
                      </div>
                      <Link to="/dashboard" className="block px-4 py-2 text-sm text-surface-300 hover:bg-surface-800/50 hover:text-white no-underline">My Dashboard</Link>
                      <Link to="/orders" className="block px-4 py-2 text-sm text-surface-300 hover:bg-surface-800/50 hover:text-white no-underline">My Orders</Link>
                      <button onClick={handleLogout} className="w-full text-left px-4 py-2 text-sm text-red-400 hover:bg-surface-800/50 cursor-pointer bg-transparent border-none">Log Out</button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              /* Retailer Nav */
              <>
                <Link to="/retailer" className="text-surface-400 hover:text-white transition-colors text-sm font-medium no-underline hidden sm:block">Dashboard</Link>
                <Link to="/retailer/orders" className="text-surface-400 hover:text-white transition-colors text-sm font-medium no-underline hidden sm:block">Orders</Link>
                <Link to="/retailer/returns" className="text-surface-400 hover:text-white transition-colors text-sm font-medium no-underline hidden sm:block">Returns</Link>
                <Link to="/retailer/risk" className="text-surface-400 hover:text-white transition-colors text-sm font-medium no-underline hidden sm:block">Risk</Link>
                <div className="flex items-center gap-2 ml-2">
                  <div className="w-8 h-8 rounded-full bg-accent flex items-center justify-center text-white text-sm font-bold">R</div>
                  <button onClick={handleLogout} className="text-sm text-surface-400 hover:text-red-400 transition-colors cursor-pointer bg-transparent border-none">Logout</button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
