import { Link } from 'react-router-dom';
import { useCart } from '../../contexts/CartContext';

export default function Cart() {
  const { items, removeItem, updateQuantity, totalPrice } = useCart();

  if (items.length === 0) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center animate-fadeIn">
        <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-surface-800 flex items-center justify-center">
          <svg className="w-12 h-12 text-surface-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 100 4 2 2 0 000-4z" />
          </svg>
        </div>
        <h2 className="text-2xl font-bold text-surface-200 mb-2">Your cart is empty</h2>
        <p className="text-surface-500 mb-6">Discover amazing products and add them to your cart.</p>
        <Link to="/" className="btn-primary no-underline">Start Shopping</Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-10 animate-fadeIn">
      <h1 className="text-3xl font-extrabold text-white mb-8">Shopping Cart</h1>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Items */}
        <div className="lg:col-span-2 space-y-4">
          {items.map((item, i) => (
            <div key={`${item.product.id}-${item.size}-${item.color}`} className="glass-card p-4 flex gap-4 animate-fadeIn" style={{ animationDelay: `${i * 0.05}s`, opacity: 0 }}>
              <img src={item.product.image_url} alt={item.product.name} className="w-24 h-24 rounded-xl object-cover flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-semibold text-white mb-1 truncate">{item.product.name}</h3>
                <div className="flex gap-2 text-xs text-surface-500 mb-3">
                  {item.size && <span>Size: {item.size}</span>}
                  {item.color && <span>Color: {item.color}</span>}
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <button onClick={() => updateQuantity(item.product.id, item.quantity - 1, item.size, item.color)} className="w-8 h-8 rounded-lg bg-surface-800 border border-surface-700 text-white flex items-center justify-center cursor-pointer text-sm hover:bg-surface-700 transition-colors">−</button>
                    <span className="text-sm font-semibold text-white w-6 text-center">{item.quantity}</span>
                    <button onClick={() => updateQuantity(item.product.id, item.quantity + 1, item.size, item.color)} className="w-8 h-8 rounded-lg bg-surface-800 border border-surface-700 text-white flex items-center justify-center cursor-pointer text-sm hover:bg-surface-700 transition-colors">+</button>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-lg font-bold text-white">${(item.product.price * item.quantity).toFixed(2)}</span>
                    <button onClick={() => removeItem(item.product.id, item.size, item.color)} className="text-surface-500 hover:text-red-400 transition-colors cursor-pointer bg-transparent border-none p-1">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Summary */}
        <div className="lg:col-span-1">
          <div className="glass-card p-6 sticky top-24">
            <h3 className="text-lg font-bold text-white mb-4">Order Summary</h3>
            <div className="space-y-3 mb-6">
              <div className="flex justify-between text-sm">
                <span className="text-surface-400">Subtotal ({items.length} items)</span>
                <span className="text-white font-semibold">${totalPrice.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-surface-400">Shipping</span>
                <span className="text-brand-400 font-semibold">Free</span>
              </div>
              <div className="border-t border-surface-700/50 pt-3">
                <div className="flex justify-between">
                  <span className="text-white font-semibold">Total</span>
                  <span className="text-xl font-bold text-white">${totalPrice.toFixed(2)}</span>
                </div>
              </div>
            </div>
            <Link to="/checkout" className="btn-primary w-full py-3 no-underline text-center block">
              Proceed to Checkout
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
