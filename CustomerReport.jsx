import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../../api';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as ReTooltip,
  ResponsiveContainer, ReferenceLine,
} from 'recharts';

export default function CustomerReport() {
  const { id } = useParams();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getCustomerReport(id)
      .then(setReport)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-10">
        <div className="h-8 skeleton w-48 mb-8" />
        <div className="grid md:grid-cols-3 gap-6">
          <div className="md:col-span-1 h-64 skeleton glass-card" />
          <div className="md:col-span-2 h-64 skeleton glass-card" />
        </div>
      </div>
    );
  }

  if (!report) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-10 text-center">
        <h2 className="text-2xl font-bold text-white mb-4">Customer not found</h2>
        <Link to="/retailer/risk" className="btn-primary no-underline">Back to Risk Dashboard</Link>
      </div>
    );
  }

  const { customer, behavior, score_history, flagged_events, linked_accounts, orders, returns, suggested_action } = report;

  const handleRecompute = async () => {
    try {
      await api.recomputeScore(id);
      const newReport = await api.getCustomerReport(id);
      setReport(newReport);
    } catch (err) {
      alert('Failed to recompute score.');
    }
  };

  // ── CSV Download ──
  const downloadCSV = () => {
    const rows = [
      ['Customer Report', customer.name],
      ['Email', customer.email],
      ['Score', customer.score],
      ['Tier', customer.tier],
      ['Status', customer.status],
      [''],
      ['Behavior Metrics'],
      ['Return Rate', `${(behavior.return_rate * 100).toFixed(1)}%`],
      ['Total Orders', behavior.total_orders],
      ['Total Returns', behavior.total_returns],
      ['Total Purchased', `$${behavior.total_purchased}`],
      ['Total Returned', `$${behavior.total_returned}`],
      ['Net Value', `$${behavior.net_value}`],
      ['Avg Return Days', behavior.avg_return_days || 'N/A'],
      ['Wardrobing Flags', behavior.wardrobing_flag_count],
      ['Bracket Buying Count', behavior.bracket_buying_count],
      [''],
      ['Suggested Action', suggested_action],
      [''],
      ['Score History'],
      ['Date', 'Score', 'Tier'],
      ...score_history.map(h => [new Date(h.timestamp).toLocaleDateString(), h.score, h.tier]),
      [''],
      ['Flagged Events'],
      ['Date', 'Type', 'Details'],
      ...flagged_events.map(e => [new Date(e.timestamp).toLocaleDateString(), e.event_type, JSON.stringify(e.details_json)]),
    ];

    const csv = rows.map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `customer_${customer.id}_report.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // ── PDF Download ──
  const downloadPDF = async () => {
    try {
      const { default: jsPDF } = await import('jspdf');
      const autoTableModule = await import('jspdf-autotable');
      // jspdf-autotable attaches itself to jsPDF prototype

      const doc = new jsPDF();

      // Title
      doc.setFontSize(18);
      doc.setTextColor(16, 185, 129);
      doc.text('SHOPIT — Customer Report', 14, 20);

      // Customer info
      doc.setFontSize(12);
      doc.setTextColor(60, 60, 60);
      doc.text(`Name: ${customer.name}`, 14, 35);
      doc.text(`Email: ${customer.email}`, 14, 42);
      doc.text(`Score: ${Math.round(customer.score)} (${customer.tier})`, 14, 49);
      doc.text(`Status: ${customer.status}`, 14, 56);
      doc.text(`Suggested Action: ${suggested_action}`, 14, 63);

      // Behavior table
      doc.setFontSize(14);
      doc.setTextColor(30, 30, 30);
      doc.text('Behavior Analytics', 14, 78);

      const behaviorRows = [
        ['Return Rate', `${(behavior.return_rate * 100).toFixed(1)}%`],
        ['Total Orders', String(behavior.total_orders)],
        ['Total Returns', String(behavior.total_returns)],
        ['Net Value', `$${behavior.net_value.toFixed(2)}`],
        ['Avg Return Days', behavior.avg_return_days ? `${behavior.avg_return_days.toFixed(1)} days` : 'N/A'],
        ['Wardrobing Flags', String(behavior.wardrobing_flag_count)],
        ['Bracket Buying', String(behavior.bracket_buying_count)],
      ];

      doc.autoTable({
        startY: 82,
        head: [['Metric', 'Value']],
        body: behaviorRows,
        theme: 'striped',
        headStyles: { fillColor: [16, 185, 129] },
        margin: { left: 14 },
      });

      // Linked accounts warning
      if (linked_accounts.length > 0) {
        const y = doc.lastAutoTable.finalY + 10;
        doc.setFontSize(14);
        doc.setTextColor(239, 68, 68);
        doc.text(`⚠ ${linked_accounts.length} Linked Account(s) Detected`, 14, y);
        doc.autoTable({
          startY: y + 5,
          head: [['Account ID', 'Email', 'Score']],
          body: linked_accounts.map(a => [String(a.id), a.email, String(Math.round(a.score))]),
          theme: 'striped',
          headStyles: { fillColor: [239, 68, 68] },
          margin: { left: 14 },
        });
      }

      doc.save(`customer_${customer.id}_report.pdf`);
    } catch (err) {
      console.error('PDF generation failed:', err);
      alert('PDF download failed. Try CSV export instead.');
    }
  };

  // Prepare score history chart data
  const chartData = score_history.map(h => ({
    date: new Date(h.timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    score: Math.round(h.score),
  }));

  return (
    <div className="max-w-5xl mx-auto px-4 py-10 animate-fadeIn">
      <div className="flex items-center justify-between mb-8 flex-wrap gap-4">
        <div>
          <Link to="/retailer/risk" className="text-brand-400 hover:text-brand-300 text-sm font-medium no-underline mb-2 inline-block">
            ← Back to Risk Dashboard
          </Link>
          <h1 className="text-3xl font-extrabold text-white">Customer Report: {customer.name}</h1>
        </div>
        <div className="flex gap-2">
          <button onClick={downloadCSV} className="btn-secondary text-sm">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
            CSV
          </button>
          <button onClick={downloadPDF} className="btn-secondary text-sm">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg>
            PDF
          </button>
          <button onClick={handleRecompute} className="btn-primary text-sm">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
            Recompute
          </button>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        {/* ── Profile Card ── */}
        <div className="md:col-span-1 space-y-6">
          <div className="glass-card p-6">
            <div className="w-16 h-16 rounded-full bg-brand-800 text-white flex items-center justify-center text-2xl font-bold mb-4">
              {customer.name[0]}
            </div>
            <h2 className="text-xl font-bold text-white mb-1">{customer.name}</h2>
            <p className="text-surface-400 text-sm mb-4">{customer.email}</p>
            <p className="text-xs text-surface-500 break-words mb-4">📍 {customer.address}</p>

            <div className="border-t border-surface-700/50 pt-4 space-y-2">
              <div className="flex justify-between">
                <span className="text-surface-400 text-sm">Status</span>
                <span className={`badge ${customer.status === 'active' ? 'badge-trusted' : 'badge-high-risk'}`}>
                  {customer.status}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-surface-400 text-sm">Joined</span>
                <span className="text-white text-sm font-medium">{customer.signup_date ? new Date(customer.signup_date).toLocaleDateString() : 'N/A'}</span>
              </div>
            </div>
          </div>

          {/* Score Card */}
          <div className="glass-card p-6 text-center">
            <h3 className="text-sm font-semibold text-surface-300 mb-2">Trust Score</h3>
            <div className="text-5xl font-extrabold text-white mb-2">{Math.round(customer.score)}</div>
            <span className={`badge ${
              customer.is_new_customer ? 'badge-new' :
              customer.tier === 'Trusted' ? 'badge-trusted' :
              customer.tier === 'Standard' ? 'badge-standard' :
              customer.tier === 'Watch' ? 'badge-watch' : 'badge-high-risk'
            }`}>
              {customer.is_new_customer ? 'New' : customer.tier}
            </span>
          </div>

          {/* Suggested Action */}
          <div className={`glass-card p-4 ${
            customer.score < 25 ? 'border-l-4 border-red-500' :
            customer.score < 50 ? 'border-l-4 border-yellow-500' :
            customer.score < 80 ? 'border-l-4 border-blue-500' : 'border-l-4 border-green-500'
          }`}>
            <p className="text-xs text-surface-500 mb-1">Recommended Action</p>
            <p className="text-sm text-surface-200 font-medium">{suggested_action}</p>
          </div>
        </div>

        {/* ── Main Content ── */}
        <div className="md:col-span-2 space-y-6">
          {/* Linked Accounts Warning */}
          {linked_accounts.length > 0 && (
            <div className="p-4 rounded-xl bg-red-900/20 border border-red-500/30 flex items-start gap-3">
              <span className="text-red-400 text-xl">🚩</span>
              <div>
                <h3 className="font-bold text-red-400 mb-1">Potential Multi-Account Abuse</h3>
                <p className="text-sm text-red-300/80 mb-2">
                  Found {linked_accounts.length} other account(s) using the same delivery address.
                </p>
                <div className="text-xs text-red-300/60 space-y-1">
                  {linked_accounts.map(acc => (
                    <div key={acc.id} className="flex gap-2">
                      <span>• ID #{acc.id}: {acc.email}</span>
                      <span className="font-mono">Score: {Math.round(acc.score)}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Behavior Stats */}
          <div className="glass-card p-6">
            <h2 className="text-lg font-bold text-white mb-4">Behavior Analytics</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {[
                { label: 'Return Rate', value: `${(behavior.return_rate * 100).toFixed(1)}%`, warn: behavior.return_rate > 0.3 },
                { label: 'Total Returns', value: behavior.total_returns, warn: behavior.total_returns > 5 },
                { label: 'Net Value', value: `$${behavior.net_value.toFixed(2)}`, warn: behavior.net_value < 0 },
                { label: 'Avg Return Speed', value: behavior.avg_return_days ? `${behavior.avg_return_days.toFixed(1)} days` : 'N/A', warn: behavior.avg_return_days !== null && behavior.avg_return_days < 3 },
                { label: 'Wardrobing Risk', value: behavior.wardrobing_flag_count, warn: behavior.wardrobing_flag_count > 0 },
                { label: 'Bracket Buying', value: behavior.bracket_buying_count, warn: behavior.bracket_buying_count > 0 },
              ].map((stat, i) => (
                <div key={i} className={`p-3 rounded-xl ${stat.warn ? 'bg-red-900/10 border border-red-500/20' : 'bg-surface-900/50'}`}>
                  <p className="text-xs text-surface-500 mb-1">{stat.label}</p>
                  <p className={`text-xl font-bold ${stat.warn ? 'text-red-400' : 'text-white'}`}>{stat.value}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Score History Chart */}
          <div className="glass-card p-6">
            <h2 className="text-lg font-bold text-white mb-4">Score History</h2>
            {chartData.length > 1 ? (
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={chartData} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.08)" />
                  <XAxis dataKey="date" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <ReTooltip contentStyle={{ background: '#1e293b', border: '1px solid rgba(148,163,184,0.15)', borderRadius: '12px', color: '#e2e8f0', fontSize: '13px' }} />
                  <ReferenceLine y={80} stroke="#34d399" strokeDasharray="3 3" label={{ value: 'Trusted', fill: '#34d399', fontSize: 10, position: 'left' }} />
                  <ReferenceLine y={50} stroke="#fbbf24" strokeDasharray="3 3" label={{ value: 'Watch', fill: '#fbbf24', fontSize: 10, position: 'left' }} />
                  <ReferenceLine y={25} stroke="#f87171" strokeDasharray="3 3" label={{ value: 'High Risk', fill: '#f87171', fontSize: 10, position: 'left' }} />
                  <Line type="monotone" dataKey="score" stroke="#10b981" strokeWidth={2.5} dot={{ r: 4, fill: '#10b981' }} animationDuration={800} />
                </LineChart>
              </ResponsiveContainer>
            ) : chartData.length === 1 ? (
              <div className="text-center py-8">
                <p className="text-3xl font-bold text-white mb-1">{chartData[0].score}</p>
                <p className="text-sm text-surface-500">Only one data point recorded on {chartData[0].date}</p>
              </div>
            ) : (
              <p className="text-surface-500 text-sm py-8 text-center">No score history recorded yet.</p>
            )}
          </div>

          {/* Flagged Events Timeline */}
          {flagged_events.length > 0 && (
            <div className="glass-card p-6">
              <h2 className="text-lg font-bold text-white mb-4">Flagged Events</h2>
              <div className="space-y-3">
                {flagged_events.map((evt, i) => (
                  <div key={evt.id || i} className="flex gap-3 items-start py-2 border-b border-surface-700/20 last:border-0">
                    <div className="w-8 h-8 rounded-full bg-red-900/30 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <span className="text-xs">🚩</span>
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-surface-200 capitalize">{evt.event_type.replace(/_/g, ' ')}</p>
                      <p className="text-xs text-surface-500">{evt.timestamp ? new Date(evt.timestamp).toLocaleString() : 'N/A'}</p>
                      {evt.details_json?.message && (
                        <p className="text-xs text-surface-400 mt-1">{evt.details_json.message}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Order History */}
          {orders.length > 0 && (
            <div className="glass-card p-6">
              <h2 className="text-lg font-bold text-white mb-4">Order History ({orders.length})</h2>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {orders.map(order => (
                  <div key={order.id} className="flex justify-between items-center py-2 border-b border-surface-700/20 last:border-0 text-sm">
                    <div>
                      <span className="text-surface-300 font-mono">#{order.id}</span>
                      <span className="text-surface-500 ml-2">{order.date ? new Date(order.date).toLocaleDateString() : ''}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-surface-400">{order.items?.length || 0} items</span>
                      <span className="font-semibold text-white">${order.total_value.toFixed(2)}</span>
                      <span className={`badge text-xs ${order.status === 'delivered' ? 'badge-trusted' : 'badge-standard'}`}>{order.status}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
