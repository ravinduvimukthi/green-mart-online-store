import React, { useMemo, useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { filterAndSortProducts, formatLKR, getEffectiveUnitPrice } from '../utils/commerce';
import { ProductCard } from '../components/ProductCard';

export const ShopPage: React.FC = () => {
  const {
    products,
    categories,
    selectedCategory,
    setSelectedCategory,
    searchQuery,
    setSearchQuery,
    recentlyViewed,
    navigate,
  } = useStore();

  const [maxPrice, setMaxPrice] = useState<number>(6000);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [onSaleOnly, setOnSaleOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'popular' | 'newest' | 'price_asc' | 'price_desc' | 'rating' | 'name'>('popular');
  const [showSuggestions, setShowSuggestions] = useState(false);

  const suggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return products
      .filter((p) => p.active && p.name.toLowerCase().includes(q))
      .slice(0, 5);
  }, [products, searchQuery]);

  const filtered = useMemo(
    () =>
      filterAndSortProducts(products, {
        categoryId: selectedCategory,
        search: searchQuery,
        maxPrice,
        inStockOnly,
        onSaleOnly,
        sortBy,
      }),
    [products, selectedCategory, searchQuery, maxPrice, inStockOnly, onSaleOnly, sortBy]
  );

  const recentProducts = useMemo(() => {
    const visibleIds = new Set(filtered.map((p) => p.id));
    return recentlyViewed
      .filter((id) => !visibleIds.has(id))
      .map((id) => products.find((p) => p.id === id && p.active))
      .filter((p): p is NonNullable<typeof p> => Boolean(p))
      .slice(0, 3);
  }, [recentlyViewed, products, filtered]);

  const resetFilters = () => {
    setSelectedCategory('all');
    setSearchQuery('');
    setMaxPrice(6000);
    setInStockOnly(false);
    setOnSaleOnly(false);
    setSortBy('popular');
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#DCE8E0] pb-6">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#0F2617] tracking-tight">
            Fresh Grocery Market
          </h1>
          <p className="text-sm text-[#4A6353] mt-1 tabular-nums">
            Showing {filtered.length} {filtered.length === 1 ? 'product' : 'products'} priced in LKR
          </p>
        </div>

        {/* Live Search with suggestions */}
        <div className="relative w-full md:w-80">
          <label htmlFor="shop-search" className="sr-only">
            Search groceries by name or origin
          </label>
          <Search className="w-4 h-4 text-[#5B7465] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="shop-search"
            type="search"
            value={searchQuery}
            onFocus={() => setShowSuggestions(true)}
            onBlur={() => window.setTimeout(() => setShowSuggestions(false), 180)}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setShowSuggestions(true);
            }}
            placeholder="Search products or origin..."
            className="w-full pl-10 pr-9 py-2.5 text-sm bg-white border border-[#CEDFD3] rounded-lg focus:outline-none focus:border-[#218838] focus:ring-2 focus:ring-[#218838]/20"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search query"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#5B7465] hover:text-[#14532D] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          {showSuggestions && suggestions.length > 0 && (
            <div className="absolute left-0 right-0 mt-1.5 bg-white border border-[#CEDFD3] rounded-lg shadow-lg z-20 overflow-hidden">
              {suggestions.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onMouseDown={() => navigate('product', { productId: item.id })}
                  className="w-full px-3.5 py-2.5 text-left hover:bg-[#F0FDF4] flex items-center justify-between gap-2 text-sm border-b last:border-b-0 border-[#EFF5F1] cursor-pointer"
                >
                  <span className="text-[#0F2617] font-medium truncate">{item.name}</span>
                  <span className="font-mono text-xs text-[#218838] tabular-nums shrink-0">
                    {formatLKR(getEffectiveUnitPrice(item))}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Category & Filter Bar */}
      <div className="bg-white border border-[#DCE8E0] rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div
            role="tablist"
            aria-label="Filter by grocery category"
            className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0"
          >
            <button
              role="tab"
              type="button"
              aria-selected={selectedCategory === 'all'}
              onClick={() => setSelectedCategory('all')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                selectedCategory === 'all'
                  ? 'bg-[#14532D] text-white'
                  : 'bg-[#F0F7F2] text-[#3F5948] hover:text-[#14532D]'
              }`}
            >
              All Categories
            </button>
            {categories
              .filter((c) => c.active)
              .sort((a, b) => a.sortOrder - b.sortOrder)
              .map((cat) => (
                <button
                  key={cat.id}
                  role="tab"
                  type="button"
                  aria-selected={selectedCategory === cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    selectedCategory === cat.id
                      ? 'bg-[#14532D] text-white'
                      : 'bg-[#F0F7F2] text-[#3F5948] hover:text-[#14532D]'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-[#3F5948]">
            <label className="inline-flex items-center gap-2">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#218838]" />
              <span className="whitespace-nowrap">Max:</span>
              <input
                type="range"
                min={500}
                max={6000}
                step={250}
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="w-24 accent-[#218838]"
                aria-label="Maximum price in LKR"
              />
              <span className="font-mono font-medium text-[#14532D] tabular-nums w-20">
                {formatLKR(maxPrice).replace('.00', '')}
              </span>
            </label>

            <label className="inline-flex items-center gap-1.5 cursor-pointer select-none whitespace-nowrap">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => setInStockOnly(e.target.checked)}
                className="rounded accent-[#218838]"
              />
              In stock only
            </label>

            <label className="inline-flex items-center gap-1.5 cursor-pointer select-none whitespace-nowrap">
              <input
                type="checkbox"
                checked={onSaleOnly}
                onChange={(e) => setOnSaleOnly(e.target.checked)}
                className="rounded accent-[#218838]"
              />
              On offer
            </label>

            <label className="inline-flex items-center gap-2 whitespace-nowrap">
              <span>Sort:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="bg-[#F8FCF9] border border-[#CEDFD3] rounded-md px-2.5 py-1.5 text-xs text-[#0F2617] focus:outline-none focus:border-[#218838]"
              >
                <option value="popular">Most Popular</option>
                <option value="newest">Newest Arrivals</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="rating">Highest Rated</option>
                <option value="name">Name (A–Z)</option>
              </select>
            </label>
          </div>
        </div>
      </div>

      {/* Results Grid */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-[#DCE8E0] rounded-xl py-16 px-6 text-center">
          <h2 className="font-display text-xl font-semibold text-[#0F2617]">
            No matching groceries found
          </h2>
          <p className="text-sm text-[#4A6353] mt-2 mb-6 max-w-md mx-auto">
            Try clearing your search term, increasing the maximum price limit, or switching to another category.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="px-5 py-2.5 bg-[#218838] text-white text-sm font-medium rounded-lg hover:bg-[#1B722E] cursor-pointer"
          >
            Reset all filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}

      {/* Recently Viewed */}
      {recentProducts.length > 0 && (
        <section className="pt-8 border-t border-[#DCE8E0]">
          <h2 className="font-display text-xl font-bold text-[#0F2617] mb-5">
            Recently Viewed
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {recentProducts.map((product) => (
              <ProductCard key={`recent-${product.id}`} product={product} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
};
