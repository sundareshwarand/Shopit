import { useState, useEffect } from 'react';
import { api } from '../../api';

const STATUS_STYLES = {
  pending: { bg: 'bg-yellow-900/20', text: 'text-yellow-400', label: 'Pending' },
  approved: { bg: 'bg-blue-900/20', text: 'text-blue-400', label: 'Approved' },
  denied: { bg: 'bg-red-900/20', text: 'text-red-400', label: 'Denied' },
  refund_issued: { bg: 'bg-green-900/20', text: 'text-green-400', label: 'Refund Issued' },
};

export default function ReturnsManagement() {
  const [returns, setReturns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('pending');

  useEffect(() => {
    api.getReturns()
      .then(setReturns)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const handleUpdateStatus = async (id, newStatus) => {
    try {
      await api.updateReturnStatus(id, newStatus);
      setReturns((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status: newStatus } : r))
      );
    } catch (err) {
      alert(err.message || 'Failed to update return');
    }
  };

  const filteredReturns = filter === 'all' ? returns : returns.filter(r => r.status === filter);

  return (
    <div className="max-w-7xl mx-auto px-4 py-10 animate-fadeIn">
      <h1 className="text-3xl font-extrabold text-white mb-2">Returns Management</h1>
      <p className="text-surface-400 mb-6">Review customer returns, approve or deny requests.</p>

      {/* Filters */}
      <div className="flex gap-2 mb-6 flex-wrap">
        {['all', 'pending', 'approved', 'denied', 'refund_issued'].map((s) => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all cursor-pointer border-none ${
              filter === s ? 'bg-brand-500 text-white' : 'bg-surface-800/50 text-surface-400 hover:text-white'
            }`}
          >
            {s === 'all' ? 'All' : STATUS_STYLES[s]?.label || s}
            {s === 'all' ? ` (${returns.length})` : ` (${returns.filter(r => r.status === s).length})`}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">{[1, 2, 3].map(i => <div key={i} className="glass-card p-6 h-24 skeleton" />)}</div>
      ) : filteredReturns.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-surface-500">No {filter !== 'all' ? filter : ''} returns found.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredReturns.map((ret, i) => {
            const style = STATUS_STYLES[ret.status] || STATUS_STYLES.pending;
            const productName = ret.order_item?.product?.name || `Item #${ret.order_item_id}`;
            const productImg = ret.order_item?.product?.image_url;

            return (
              <div key={ret.id} className="glass-card p-6 flex flex-col md:flex-row gap-6 items-start md:items-center animate-fadeIn" style={{ animationDelay: `${i * 0.05}s`, opacity: 0 }}>
                {/* Product thumbnail */}
                {productImg && (
                  <img src={productImg} alt={productName} className="w-16 h-16 rounded-xl object-cover flex-shrink-0" />
                )}

                {/* Details */}
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2 flex-wrap">
                    <h3 className="text-lg font-bold text-white">Return #{ret.id}</h3>
                    <span className={`badge ${style.bg} ${style.text}`}>{style.label}</span>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-x-4 gap-y-1 text-sm">
                    <p><span className="text-surface-500">Product:</span> <span className="text-surface-200">{productName}</span></p>
                    <p><span className="text-surface-500">Refund:</span> <span className="text-surface-200">${ret.refund_amount.toFixed(2)}</span></p>
                    <p><span className="text-surface-500">Reason:</span> <span className="text-surface-200">{ret.reason_text || 'N/A'}</span></p>
                    <p><span className="text-surface-500">Input:</span> <span className="text-surface-200 capitalize">{ret.reason_source}</span></p>
                    <p><span className="text-surface-500">Date:</span> <span className="text-surface-200">{ret.date_returned ? new Date(ret.date_returned).toLocaleDateString() : 'N/A'}</span></p>
                    <p><span className="text-surface-500">Qty:</span> <span className="text-surface-200">{ret.order_item?.quantity || 1}</span></p>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex flex-col gap-2 w-full md:w-auto flex-shrink-0">
                  {ret.status === 'pending' && (
                    <>
                      <button onClick={() => handleUpdateStatus(ret.id, 'approved')} className="btn-primary py-2 px-6">
                        Approve
                      </button>
                      <button onClick={() => handleUpdateStatus(ret.id, 'denied')} className="btn-danger py-2 px-6">
                        Deny
                      </button>
                    </>
                  )}
                  {ret.status === 'approved' && (
                    <button onClick={() => handleUpdateStatus(ret.id, 'refund_issued')} className="btn-primary py-2 px-6">
                      Issue Refund
                    </button>
                  )}
                  {(ret.status === 'refund_issued' || ret.status === 'denied') && (
                    <span className={`text-sm font-semibold text-center px-4 py-2 rounded-lg border ${
                      ret.status === 'refund_issued'
                        ? 'text-green-400 bg-green-900/10 border-green-500/20'
                        : 'text-red-400 bg-red-900/10 border-red-500/20'
                    }`}>
                      {ret.status === 'refund_issued' ? '✅ Refund Completed' : '❌ Return Denied'}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
