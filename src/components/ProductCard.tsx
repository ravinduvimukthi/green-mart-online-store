import React from 'react';
import { Heart, Plus, Star } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { Product } from '../types/store';
import {
  calculateDiscountPercent,
  formatLKR,
  getEffectiveUnitPrice,
} from '../utils/commerce';
import { SafeImage } from './SafeImage';

interface ProductCardProps {
  product: Product;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const { addToCart, toggleWishlist, wishlist, navigate, categories } = useStore();
  const isSaved = wishlist.includes(product.id);
  const effectivePrice = getEffectiveUnitPrice(product);
  const discountPct = calculateDiscountPercent(product);
  const outOfStock = product.stock <= 0;
  const categoryName =
    categories.find((c) => c.id === product.categoryId)?.name || product.categoryId;

  return (
    <article className="group bg-white border border-[#E1EBE4] rounded-xl overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5 hover:border-[#BDD6C5]">
      <div className="relative aspect-[4/3] bg-[#F4F8F5] overflow-hidden">
        <button
          type="button"
          onClick={() => navigate('product', { productId: product.id })}
          className="block w-full h-full text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#218838]"
          aria-label={`View details for ${product.name}`}
        >
          <SafeImage
            src={product.imageUrl}
            alt={product.name}
            fallbackLabel={product.name}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </button>

        <button
          type="button"
          onClick={() => toggleWishlist(product.id)}
          aria-label={isSaved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/95 border border-[#DCE8E0] flex items-center justify-center text-[#14532D] hover:bg-[#F0FDF4] transition-colors cursor-pointer"
        >
          <Heart
            className={`w-4 h-4 ${isSaved ? 'fill-[#218838] text-[#218838]' : ''}`}
            strokeWidth={1.8}
          />
        </button>
      </div>

      <div className="p-4 flex flex-col flex-1">
        <div className="flex items-center justify-between gap-2 text-xs text-[#4F6B59] mb-1">
          <span className="truncate">
            {categoryName} <span aria-hidden="true">·</span> {product.unitLabel}
          </span>
          <span className="inline-flex items-center gap-1 tabular-nums shrink-0 text-[#14532D]">
            <Star className="w-3.5 h-3.5 fill-[#218838] text-[#218838]" />
            {product.rating.toFixed(1)}
          </span>
        </div>

        <button
          type="button"
          onClick={() => navigate('product', { productId: product.id })}
          className="text-left font-display text-base font-semibold text-[#0F2617] hover:text-[#218838] transition-colors line-clamp-1 cursor-pointer"
        >
          {product.name}
        </button>

        <p className="text-xs text-[#5B7465] mt-1 line-clamp-1">{product.origin}</p>

        <div className="mt-auto pt-4 flex items-end justify-between gap-3">
          <div>
            <p className="font-mono text-sm font-semibold text-[#14532D] tabular-nums">
              {formatLKR(effectivePrice)}
            </p>
            <p className="text-xs text-[#5B7465] tabular-nums min-h-[1rem]">
              {discountPct > 0 ? (
                <>
                  <span className="line-through mr-1.5">{formatLKR(product.price)}</span>
                  <span className="text-[#218838] font-medium">Save {discountPct}%</span>
                </>
              ) : outOfStock ? (
                <span className="text-[#9B2C2C] font-medium">Out of stock</span>
              ) : product.stock <= product.lowStockThreshold ? (
                <span className="text-[#9A5B13] font-medium">Only {product.stock} left</span>
              ) : (
                <span>In stock</span>
              )}
            </p>
          </div>

          <button
            type="button"
            disabled={outOfStock}
            onClick={() => addToCart(product.id, 1)}
            aria-label={`Add ${product.name} to cart`}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              outOfStock
                ? 'bg-[#EEF3F0] text-[#7D9184] cursor-not-allowed'
                : 'bg-[#218838] text-white hover:bg-[#1B722E] cursor-pointer'
            }`}
          >
            <Plus className="w-3.5 h-3.5" strokeWidth={2.2} />
            <span>{outOfStock ? 'Sold out' : 'Add'}</span>
          </button>
        </div>
      </div>
    </article>
  );
};
