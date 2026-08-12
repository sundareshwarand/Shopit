import { Link } from 'react-router-dom';

export default function ProductCard({ product, index = 0 }) {
  return (
    <Link
      to={`/product/${product.id}`}
      className={`glass-card glass-card-hover overflow-hidden no-underline animate-fadeIn stagger-${(index % 6) + 1}`}
      style={{ opacity: 0 }}
    >
      {/* Image */}
      <div className="relative overflow-hidden aspect-square bg-surface-900">
        <img
          src={product.image_url}
          alt={product.name}
          className="w-full h-full object-cover transition-transform duration-500 hover:scale-110"
          loading="lazy"
        />
        {/* Category badge */}
        <span className="absolute top-3 left-3 px-3 py-1 rounded-full text-xs font-semibold"
          style={{
            background: 'rgba(2, 6, 23, 0.7)',
            backdropFilter: 'blur(8px)',
            color: '#a7f3d0',
            border: '1px solid rgba(167, 243, 208, 0.2)',
          }}>
          {product.category}
        </span>
      </div>

      {/* Content */}
      <div className="p-4">
        <h3 className="text-sm font-semibold text-surface-100 mb-1 line-clamp-2 leading-snug">
          {product.name}
        </h3>
        <p className="text-xs text-surface-500 mb-3 line-clamp-2">
          {product.description}
        </p>
        <div className="flex items-center justify-between">
          <span className="text-lg font-bold text-white">${product.price.toFixed(2)}</span>
          <span className="text-xs text-surface-500">
            {product.base_return_days > 0
              ? `${product.base_return_days}-day returns`
              : 'Final sale'}
          </span>
        </div>
      </div>
    </Link>
  );
}
