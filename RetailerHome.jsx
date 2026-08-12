import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api';
import {
  PieChart, Pie, Cell, Tooltip as ReTooltip, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
} from 'recharts';

const PIE_COLORS = ['#34d399', '#60a5fa', '#fbbf24', '#f87171'];

export default function RetailerHome() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getDashboardStats()
      .then(setStats)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-10">
        <div className="h-10 skeleton w-64 mb-8" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
          {[1, 2, 3, 4].map((i) => <div key={i} className="glass-card p-6 h-32 skeleton" />)}
        </div>
      </div>
    );
  }

  const statCards = [
    { label: 'Total Orders', value: stats?.total_orders || 0, icon: '📦', color: 'text-blue-400', bg: 'bg-blue-500/10' },
    { label: 'Total Returns', value: stats?.total_returns || 0, icon: '↩️', color: 'text-yellow-400', bg: 'bg-yellow-500/10' },
    { label: 'Active Customers', value: stats?.total_customers || 0, icon: '👥', color: 'text-brand-400', bg: 'bg-brand-500/10' },
    { label: 'Flagged Accounts', value: stats?.flagged_accounts || 0, icon: '🚩', color: 'text-red-400', bg: 'bg-red-500/10' },
    { label: 'Total Revenue', value: `$${(stats?.total_revenue || 0).toLocaleString()}`, icon: '💰', color: 'text-green-400', bg: 'bg-green-500/10' },
    { label: 'Return Value', value: `$${(stats?.return_value || 0).toLocaleString()}`, icon: '💸', color: 'text-orange-400', bg: 'bg-orange-500/10' },
    { label: 'Return Rate', value: `${stats?.return_rate || 0}%`, icon: '📊', color: 'text-purple-400', bg: 'bg-purple-500/10' },
    { label: 'Net Revenue', value: `$${((stats?.total_revenue || 0) - (stats?.return_value || 0)).toLocaleString()}`, icon: '✅', color: 'text-teal-400', bg: 'bg-teal-500/10' },
  ];

  const riskDist = stats?.risk_distribution || {};
  const pieData = Object.entries(riskDist).map(([name, value]) => ({ name, value }));
  const categoryData = stats?.returns_by_category || [];

  return (
    <div className="max-w-7xl mx-auto px-4 py-10 animate-fadeIn">
      <div className="flex items-center justify-between mb-8 flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-white">Retailer Dashboard</h1>
          <p className="text-surface-400 mt-1">Overview of your store performance and fraud metrics</p>
        </div>
        <div className="flex gap-3">
          <Link to="/retailer/risk" className="btn-secondary no-underline">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
            Risk Dashboard
          </Link>
          <Link to="/retailer/returns" className="btn-primary no-underline">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" /></svg>
            Manage Returns
          </Link>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 mb-10">
        {statCards.map((card, i) => (
          <div key={i} className="glass-card glass-card-hover p-6 animate-fadeIn" style={{ animationDelay: `${i * 0.05}s`, opacity: 0 }}>
            <div className={`w-10 h-10 rounded-xl ${card.bg} flex items-center justify-center text-lg mb-3`}>
              {card.icon}
            </div>
            <p className="text-xs text-surface-500 font-medium uppercase tracking-wider mb-1">{card.label}</p>
            <p className={`text-2xl font-extrabold ${card.color}`}>{card.value}</p>
          </div>
        ))}
      </div>

      {/* Charts + Quick Actions Row */}
      <div className="grid md:grid-cols-3 gap-6">
        {/* Risk Distribution Pie */}
        <div className="glass-card p-6">
          <h2 className="text-lg font-bold text-white mb-4">Risk Distribution</h2>
          {pieData.some(d => d.value > 0) ? (
            <>
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={45} outerRadius={75} paddingAngle={3} dataKey="value" animationBegin={0} animationDuration={800}>
                    {pieData.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <ReTooltip contentStyle={{ background: '#1e293b', border: '1px solid rgba(148,163,184,0.15)', borderRadius: '12px', color: '#e2e8f0', fontSize: '13px' }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex flex-wrap gap-3 mt-2 justify-center">
                {pieData.map((d, i) => (
                  <div key={d.name} className="flex items-center gap-1.5 text-xs text-surface-400">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ background: PIE_COLORS[i] }} />
                    {d.name} ({d.value})
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="h-48 flex items-center justify-center text-surface-500 text-sm">No customer data yet</div>
          )}
        </div>

        {/* Returns by Category */}
        <div className="glass-card p-6">
          <h2 className="text-lg font-bold text-white mb-4">Most Returned Categories</h2>
          {categoryData.length > 0 ? (
            <ResponsiveContainer width="100%" height={210}>
              <BarChart data={categoryData} margin={{ top: 5, right: 5, left: -15, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.08)" />
                <XAxis dataKey="category" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
                <ReTooltip contentStyle={{ background: '#1e293b', border: '1px solid rgba(148,163,184,0.15)', borderRadius: '12px', color: '#e2e8f0', fontSize: '13px' }} />
                <Bar dataKey="count" fill="#8b5cf6" radius={[6, 6, 0, 0]} animationDuration={800} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-48 flex items-center justify-center text-surface-500 text-sm">No return data yet</div>
          )}
        </div>

        {/* Quick Actions */}
        <div className="glass-card p-6">
          <h2 className="text-lg font-bold text-white mb-4">Quick Actions</h2>
          <div className="space-y-3">
            <Link to="/retailer/orders" className="flex items-center gap-3 p-3 rounded-xl bg-surface-900/40 border border-surface-700/20 hover:border-surface-600/30 transition-all no-underline group">
              <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-400 group-hover:scale-110 transition-transform">📦</div>
              <div>
                <p className="text-sm font-semibold text-white">Manage Orders</p>
                <p className="text-xs text-surface-500">View and update order statuses</p>
              </div>
            </Link>
            <Link to="/retailer/returns" className="flex items-center gap-3 p-3 rounded-xl bg-surface-900/40 border border-surface-700/20 hover:border-surface-600/30 transition-all no-underline group">
              <div className="w-10 h-10 rounded-xl bg-yellow-500/10 flex items-center justify-center text-yellow-400 group-hover:scale-110 transition-transform">↩️</div>
              <div>
                <p className="text-sm font-semibold text-white">Review Returns</p>
                <p className="text-xs text-surface-500">Approve or deny pending returns</p>
              </div>
            </Link>
            <Link to="/retailer/risk" className="flex items-center gap-3 p-3 rounded-xl bg-surface-900/40 border border-surface-700/20 hover:border-surface-600/30 transition-all no-underline group">
              <div className="w-10 h-10 rounded-xl bg-red-500/10 flex items-center justify-center text-red-400 group-hover:scale-110 transition-transform">🚩</div>
              <div>
                <p className="text-sm font-semibold text-white">Risk Dashboard</p>
                <p className="text-xs text-surface-500">Analyze customer risk and trends</p>
              </div>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
