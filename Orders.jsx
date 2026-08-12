import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api';

const STATUS_STYLES = {
  pending: { bg: 'bg-yellow-900/20', text: 'text-yellow-400', border: 'border-yellow-500/20', label: 'Pending' },
  confirmed: { bg: 'bg-blue-900/20', text: 'text-blue-400', border: 'border-blue-500/20', label: 'Confirmed' },
  shipped: { bg: 'bg-purple-900/20', text: 'text-purple-400', border: 'border-purple-500/20', label: 'Shipped' },
  delivered: { bg: 'bg-green-900/20', text: 'text-green-400', border: 'border-green-500/20', label: 'Delivered' },
  cancelled: { bg: 'bg-red-900/20', text: 'text-red-400', border: 'border-red-500/20', label: 'Cancelled' },
};

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getOrders()
      .then(setOrders)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-10">
        <div className="h-8 skeleton w-40 mb-8" />
        {[1, 2, 3].map((i) => (
          <div key={i} className="glass-card p-6 mb-4">
            <div className="h-5 skeleton w-1/3 mb-3" />
            <div className="h-4 skeleton w-1/2 mb-2" />
            <div className="h-4 skeleton w-1/4" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-10 animate-fadeIn">
      <h1 className="text-3xl font-extrabold text-white mb-8">My Orders</h1>

      {orders.length === 0 ? (
        <div className="text-center py-16">
          <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-surface-800 flex items-center justify-center">
            <svg className="w-10 h-10 text-surface-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
            </svg>
          </div>
          <h3 className="text-xl font-semibold text-surface-300 mb-2">No orders yet</h3>
          <p className="text-surface-500 mb-4">Start shopping to see your orders here.</p>
          <Link to="/" className="btn-primary no-underline">Browse Products</Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order, i) => {
            const statusStyle = STATUS_STYLES[order.status] || STATUS_STYLES.pending;
            return (
              <div key={order.id} className="glass-card p-6 animate-fadeIn" style={{ animationDelay: `${i * 0.05}s`, opacity: 0 }}>
                {/* Header */}
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-lg font-bold text-white">Order #{order.id}</h3>
                    <p className="text-xs text-surface-500">
                      {order.date ? new Date(order.date).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`badge ${statusStyle.bg} ${statusStyle.text} ${statusStyle.border} border`}>
                      {statusStyle.label}
                    </span>
                    <span className="text-lg font-bold text-white">${order.total_value.toFixed(2)}</span>
                  </div>
                </div>

                {/* Items */}
                <div className="space-y-3">
                  {order.items?.map((item) => (
                    <div key={item.id} className="flex items-center gap-4 py-2 border-t border-surface-700/20">
                      {item.product && (
                        <img src={item.product.image_url} alt={item.product.name} className="w-12 h-12 rounded-lg object-cover" />
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-surface-200 truncate">
                          {item.product?.name || `Product #${item.product_id}`}
                        </p>
                        <p className="text-xs text-surface-500">
                          Qty: {item.quantity} · ${item.price.toFixed(2)} each
                          {item.size && ` · ${item.size}`}
                          {item.color && ` · ${item.color}`}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-white">${(item.price * item.quantity).toFixed(2)}</span>
                        {order.status === 'delivered' && (
                          <Link
                            to={`/return/${item.id}`}
                            className="btn-secondary py-1.5 px-3 text-xs no-underline"
                          >
                            Return
                          </Link>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
