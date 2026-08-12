import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../../api';
import { useAuth } from '../../contexts/AuthContext';
import { useCart } from '../../contexts/CartContext';

export default function ProductPage() {
  const { id } = useParams();
  const { user, role } = useAuth();
  const { addItem } = useCart();
  const [product, setProduct] = useState(null);
  const [policy, setPolicy] = useState(null);
  const [loading, setLoading] = useState(true);
  const [added, setAdded] = useState(false);
  const [selectedSize, setSelectedSize] = useState(null);
  const [selectedColor, setSelectedColor] = useState(null);
  const [quantity, setQuantity] = useState(1);

  const sizes = ['XS', 'S', 'M', 'L', 'XL'];
  const colors = ['Black', 'White', 'Navy', 'Gray'];

  useEffect(() => {
    setLoading(true);
    api.getProduct(id)
      .then((p) => {
        setProduct(p);
        // Fetch policy if logged in as customer
        if (user && role === 'customer') {
          api.getPolicy(p.id).then(setPolicy).catch(console.error);
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [id, user, role]);

  const handleAddToCart = () => {
    if (!product) return;
    addItem(product, quantity, selectedSize, selectedColor);
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-12">
        <div className="grid md:grid-cols-2 gap-10">
          <div className="aspect-square skeleton rounded-2xl" />
          <div className="space-y-4">
            <div className="h-8 skeleton w-3/4" />
            <div className="h-4 skeleton w-1/4" />
            <div className="h-10 skeleton w-1/3" />
            <div className="h-20 skeleton" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-20 text-center">
        <h2 className="text-2xl font-bold text-surface-300">Product not found</h2>
      </div>
    );
  }

  const isClothing = product.category === 'Clothing' || product.category === 'Sports';

  return (
    <div className="max-w-6xl mx-auto px-4 py-12 animate-fadeIn">
      <div className="grid md:grid-cols-2 gap-10">
        {/* Image */}
        <div className="glass-card overflow-hidden rounded-2xl">
          <img
            src={product.image_url}
            alt={product.name}
            className="w-full h-full object-cover aspect-square"
          />
        </div>

        {/* Details */}
        <div className="flex flex-col gap-6">
          {/* Category */}
          <span className="badge badge-trusted w-fit">{product.category}</span>

          {/* Name */}
          <h1 className="text-3xl md:text-4xl font-extrabold text-white leading-tight">{product.name}</h1>

          {/* Price */}
          <div className="text-3xl font-bold text-brand-400">${product.price.toFixed(2)}</div>

          {/* Description */}
          <p className="text-surface-400 leading-relaxed">{product.description}</p>

          {/* Size selector (clothing only) */}
          {isClothing && (
            <div>
              <label className="text-sm font-semibold text-surface-300 mb-2 block">Size</label>
              <div className="flex gap-2">
                {sizes.map((size) => (
                  <button
                    key={size}
                    onClick={() => setSelectedSize(size)}
                    className={`w-12 h-12 rounded-xl text-sm font-semibold transition-all cursor-pointer border ${
                      selectedSize === size
                        ? 'bg-brand-500 text-white border-brand-500'
                        : 'bg-surface-800/50 text-surface-300 border-surface-700 hover:border-surface-500'
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Color selector (clothing only) */}
          {isClothing && (
            <div>
              <label className="text-sm font-semibold text-surface-300 mb-2 block">Color</label>
              <div className="flex gap-2">
                {colors.map((color) => (
                  <button
                    key={color}
                    onClick={() => setSelectedColor(color)}
                    className={`px-4 py-2 rounded-xl text-sm font-medium transition-all cursor-pointer border ${
                      selectedColor === color
                        ? 'bg-brand-500 text-white border-brand-500'
                        : 'bg-surface-800/50 text-surface-300 border-surface-700 hover:border-surface-500'
                    }`}
                  >
                    {color}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Quantity */}
          <div>
            <label className="text-sm font-semibold text-surface-300 mb-2 block">Quantity</label>
            <div className="flex items-center gap-3">
              <button onClick={() => setQuantity(Math.max(1, quantity - 1))} className="w-10 h-10 rounded-xl bg-surface-800/50 border border-surface-700 text-white flex items-center justify-center cursor-pointer hover:bg-surface-700/50 transition-colors">−</button>
              <span className="text-lg font-semibold text-white w-8 text-center">{quantity}</span>
              <button onClick={() => setQuantity(quantity + 1)} className="w-10 h-10 rounded-xl bg-surface-800/50 border border-surface-700 text-white flex items-center justify-center cursor-pointer hover:bg-surface-700/50 transition-colors">+</button>
            </div>
          </div>

          {/* Return Policy */}
          {policy && (
            <div className={`p-4 rounded-xl border ${
              policy.policy_type === 'full' ? 'bg-brand-900/10 border-brand-500/20' :
              policy.policy_type === 'standard' ? 'bg-blue-900/10 border-blue-500/20' :
              policy.policy_type === 'restricted' ? 'bg-yellow-900/10 border-yellow-500/20' :
              'bg-red-900/10 border-red-500/20'
            }`}>
              <div className="flex items-center gap-2 mb-1">
                <svg className="w-4 h-4 text-brand-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span className="text-sm font-semibold text-surface-200">Return Policy</span>
              </div>
              <p className="text-sm text-surface-400">{policy.message}</p>
            </div>
          )}

          {/* Add to Cart */}
          <button
            onClick={handleAddToCart}
            disabled={added}
            className={`btn-primary py-4 text-base w-full ${added ? 'bg-green-600' : ''}`}
          >
            {added ? (
              <>
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" /></svg>
                Added to Cart!
              </>
            ) : (
              <>
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 100 4 2 2 0 000-4z" /></svg>
                Add to Cart — ${(product.price * quantity).toFixed(2)}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
