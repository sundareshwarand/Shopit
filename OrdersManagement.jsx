import { useState, useEffect } from 'react';
import { api } from '../../api';

const STATUS_STYLES = {
  pending: { bg: 'bg-yellow-900/20', text: 'text-yellow-400', label: 'Pending' },
  confirmed: { bg: 'bg-blue-900/20', text: 'text-blue-400', label: 'Confirmed' },
  shipped: { bg: 'bg-purple-900/20', text: 'text-purple-400', label: 'Shipped' },
  delivered: { bg: 'bg-green-900/20', text: 'text-green-400', label: 'Delivered' },
  cancelled: { bg: 'bg-red-900/20', text: 'text-red-400', label: 'Cancelled' },
};

export default function OrdersManagement() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    api.getOrders()
      .then(setOrders)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const handleStatusUpdate = async (orderId, newStatus) => {
    try {
      await api.updateOrderStatus(orderId, newStatus);
      setOrders((prev) => prev.map((o) => o.id === orderId ? { ...o, status: newStatus } : o));
    } catch (err) {
      console.error('Failed to update status:', err);
    }
  };

  const filteredOrders = filter === 'all' ? orders : orders.filter((o) => o.status === filter);

  return (
    <div className="max-w-7xl mx-auto px-4 py-10 animate-fadeIn">
      <h1 className="text-3xl font-extrabold text-white mb-2">Orders Management</h1>
      <p className="text-surface-400 mb-6">View and manage all customer orders</p>

      {/* Filters */}
      <div className="flex gap-2 mb-6 flex-wrap">
        {['all', 'pending', 'confirmed', 'shipped', 'delivered', 'cancelled'].map((s) => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all cursor-pointer border-none ${
              filter === s ? 'bg-brand-500 text-white' : 'bg-surface-800/50 text-surface-400 hover:text-white'
            }`}
          >
            {s === 'all' ? 'All' : STATUS_STYLES[s]?.label}
            {s === 'all' ? ` (${orders.length})` : ` (${orders.filter(o => o.status === s).length})`}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">{[1, 2, 3].map(i => <div key={i} className="glass-card p-6 h-20 skeleton" />)}</div>
      ) : filteredOrders.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-surface-500">No orders found.</p>
        </div>
      ) : (
        <div className="glass-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Customer</th>
                  <th>Date</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.map((order) => {
                  const style = STATUS_STYLES[order.status] || STATUS_STYLES.pending;
                  return (
                    <tr key={order.id}>
                      <td className="font-mono text-sm text-surface-300">#{order.id}</td>
                      <td className="text-sm text-surface-300">Customer #{order.customer_id}</td>
                      <td className="text-sm text-surface-500">{order.date ? new Date(order.date).toLocaleDateString() : 'N/A'}</td>
                      <td className="text-sm text-surface-400">{order.items?.length || 0} items</td>
                      <td className="text-sm font-semibold text-white">${order.total_value.toFixed(2)}</td>
                      <td><span className={`badge ${style.bg} ${style.text}`}>{style.label}</span></td>
                      <td>
                        <select
                          value={order.status}
                          onChange={(e) => handleStatusUpdate(order.id, e.target.value)}
                          className="input-field py-1.5 px-3 text-xs w-auto"
                        >
                          <option value="pending">Pending</option>
                          <option value="confirmed">Confirmed</option>
                          <option value="shipped">Shipped</option>
                          <option value="delivered">Delivered</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
