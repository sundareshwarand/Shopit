import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api';
import {
  PieChart, Pie, Cell, Tooltip as ReTooltip, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  LineChart, Line, Area, AreaChart,
} from 'recharts';

const PIE_COLORS = ['#34d399', '#60a5fa', '#fbbf24', '#f87171'];

export default function RiskDashboard() {
  const [customers, setCustomers] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sortField, setSortField] = useState('score');
  const [sortDir, setSortDir] = useState('asc');

  useEffect(() => {
    Promise.all([api.getCustomers(), api.getDashboardStats()])
      .then(([c, s]) => { setCustomers(c); setStats(s); })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const handleToggleBlock = async (id, currentStatus) => {
    try {
      if (currentStatus === 'active') {
        if (!window.confirm('Are you sure you want to block this customer?')) return;
        await api.blockCustomer(id);
        setCustomers((prev) => prev.map((c) => c.id === id ? { ...c, status: 'blocked' } : c));
      } else {
        await api.unblockCustomer(id);
        setCustomers((prev) => prev.map((c) => c.id === id ? { ...c, status: 'active' } : c));
      }
    } catch (err) {
      alert('Failed to update status');
    }
  };

  const getTierBadge = (tier, isNew) => {
    if (isNew) return 'badge-new';
    switch (tier) {
      case 'Trusted': return 'badge-trusted';
      case 'Standard': return 'badge-standard';
      case 'Watch': return 'badge-watch';
      case 'High Risk': return 'badge-high-risk';
      default: return 'badge-standard';
    }
  };

  const sortedCustomers = [...customers].sort((a, b) => {
    const dir = sortDir === 'asc' ? 1 : -1;
    if (sortField === 'score') return (a.score - b.score) * dir;
    if (sortField === 'name') return a.name.localeCompare(b.name) * dir;
    return 0;
  });

  const handleSort = (field) => {
    if (sortField === field) {
      setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDir('asc');
    }
  };

  // Prepare chart data
  const riskDist = stats?.risk_distribution || {};
  const pieData = Object.entries(riskDist).map(([name, value]) => ({ name, value }));
  const categoryData = stats?.returns_by_category || [];
  const trendData = stats?.return_trend || [];

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-10">
        <div className="h-10 skeleton w-64 mb-8" />
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <div className="glass-card h-64 skeleton" />
          <div className="glass-card h-64 skeleton" />
          <div className="glass-card h-64 skeleton" />
        </div>
        <div className="glass-card p-6 h-64 skeleton" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-10 animate-fadeIn">
      <div className="flex justify-between items-end mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-white">Risk Dashboard</h1>
          <p className="text-surface-400 mt-1">Monitor trust scores, trends, and identify return abusers.</p>
        </div>
      </div>

      {/* ── Charts Row ─── */}
      <div className="grid md:grid-cols-3 gap-6 mb-8">
        {/* Risk Distribution Pie */}
        <div className="glass-card p-6">
          <h3 className="text-sm font-semibold text-surface-300 mb-4 uppercase tracking-wider">Risk Distribution</h3>
          {pieData.some(d => d.value > 0) ? (
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3} dataKey="value" animationBegin={0} animationDuration={800}>
                  {pieData.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <ReTooltip contentStyle={{ background: '#1e293b', border: '1px solid rgba(148,163,184,0.15)', borderRadius: '12px', color: '#e2e8f0', fontSize: '13px' }} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-48 flex items-center justify-center text-surface-500 text-sm">No customer data yet</div>
          )}
          <div className="flex flex-wrap gap-3 mt-3 justify-center">
            {pieData.map((d, i) => (
              <div key={d.name} className="flex items-center gap-1.5 text-xs text-surface-400">
                <span className="w-2.5 h-2.5 rounded-full" style={{ background: PIE_COLORS[i] }} />
                {d.name} ({d.value})
              </div>
            ))}
          </div>
        </div>

        {/* Returns by Category Bar */}
        <div className="glass-card p-6">
          <h3 className="text-sm font-semibold text-surface-300 mb-4 uppercase tracking-wider">Returns by Category</h3>
          {categoryData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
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

        {/* Return Trend Line */}
        <div className="glass-card p-6">
          <h3 className="text-sm font-semibold text-surface-300 mb-4 uppercase tracking-wider">Return Trend (30d)</h3>
          {trendData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={trendData} margin={{ top: 5, right: 5, left: -15, bottom: 5 }}>
                <defs>
                  <linearGradient id="returnGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10b981" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.08)" />
                <XAxis dataKey="date" tick={{ fill: '#94a3b8', fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={(d) => d.slice(5)} />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
                <ReTooltip contentStyle={{ background: '#1e293b', border: '1px solid rgba(148,163,184,0.15)', borderRadius: '12px', color: '#e2e8f0', fontSize: '13px' }} />
                <Area type="monotone" dataKey="returns" stroke="#10b981" strokeWidth={2} fill="url(#returnGrad)" animationDuration={800} />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-48 flex items-center justify-center text-surface-500 text-sm">No trend data yet</div>
          )}
        </div>
      </div>

      {/* ── Customer Table ─── */}
      <div className="glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th className="cursor-pointer hover:text-white" onClick={() => handleSort('name')}>
                  Customer {sortField === 'name' && (sortDir === 'asc' ? '↑' : '↓')}
                </th>
                <th className="cursor-pointer hover:text-white" onClick={() => handleSort('score')}>
                  Score {sortField === 'score' && (sortDir === 'asc' ? '↑' : '↓')}
                </th>
                <th>Tier</th>
                <th>Status</th>
                <th>Joined</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {sortedCustomers.map((cust) => (
                <tr key={cust.id} className={cust.status === 'blocked' ? 'opacity-60' : ''}>
                  <td>
                    <p className="font-semibold text-white">{cust.name}</p>
                    <p className="text-xs text-surface-500">{cust.email}</p>
                  </td>
                  <td>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-white w-8">{Math.round(cust.score)}</span>
                      <div className="w-24 h-1.5 rounded-full bg-surface-800">
                        <div
                          className="h-full rounded-full transition-all duration-1000"
                          style={{ width: `${cust.score}%`, backgroundColor: cust.score < 50 ? '#f87171' : cust.score < 70 ? '#fbbf24' : '#34d399' }}
                        />
                      </div>
                    </div>
                  </td>
                  <td>
                    <span className={`badge ${getTierBadge(cust.tier, cust.is_new_customer)}`}>
                      {cust.is_new_customer ? 'New' : cust.tier}
                    </span>
                  </td>
                  <td>
                    <span className={`badge ${cust.status === 'active' ? 'badge-trusted' : 'badge-high-risk'}`}>
                      {cust.status}
                    </span>
                  </td>
                  <td className="text-sm text-surface-400">
                    {cust.signup_date ? new Date(cust.signup_date).toLocaleDateString() : 'N/A'}
                  </td>
                  <td>
                    <div className="flex gap-2">
                      <Link to={`/retailer/customer/${cust.id}`} className="btn-secondary py-1.5 px-3 text-xs no-underline">
                        Report
                      </Link>
                      <button
                        onClick={() => handleToggleBlock(cust.id, cust.status)}
                        className={`py-1.5 px-3 text-xs rounded-lg font-semibold border transition-colors cursor-pointer ${
                          cust.status === 'active'
                            ? 'bg-red-900/20 text-red-400 border-red-500/30 hover:bg-red-900/40'
                            : 'bg-green-900/20 text-green-400 border-green-500/30 hover:bg-green-900/40'
                        }`}
                      >
                        {cust.status === 'active' ? 'Block' : 'Unblock'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {customers.length === 0 && (
            <div className="p-8 text-center text-surface-400">No customers found.</div>
          )}
        </div>
      </div>
    </div>
  );
}
