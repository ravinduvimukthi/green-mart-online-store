import React, { useMemo, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { IMAGES } from '../data/seedData';
import { useStore } from '../context/StoreContext';
import { calculateDiscountPercent, formatLKR } from '../utils/commerce';
import { ProductCard } from '../components/ProductCard';
import { SafeImage } from '../components/SafeImage';

export const HomePage: React.FC = () => {
  const { categories, products, navigate, settings, subscribeNewsletter } = useStore();
  const [heroSearch, setHeroSearch] = useState('');
  const [collectionTab, setCollectionTab] = useState<'featured' | 'bestsellers' | 'offers'>('featured');
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const displayedProducts = useMemo(() => {
    const active = products.filter((p) => p.active);
    if (collectionTab === 'bestsellers') {
      return [...active].sort((a, b) => b.soldCount - a.soldCount).slice(0, 6);
    }
    if (collectionTab === 'offers') {
      return active.filter((p) => calculateDiscountPercent(p) > 0).slice(0, 6);
    }
    return active.filter((p) => p.featured).slice(0, 6);
  }, [products, collectionTab]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    navigate('shop', { search: heroSearch.trim(), category: 'all' });
  };

  const handleNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim() || !newsletterEmail.includes('@')) return;
    await subscribeNewsletter(newsletterEmail);
    setNewsletterEmail('');
    setSubscribed(true);
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-10 pb-8 space-y-16 sm:space-y-20">
      {/* 1. Hero Campaign Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
        <div className="lg:col-span-5 flex flex-col justify-center py-2">
          <p className="text-sm font-medium text-[#218838] mb-3">
            Colombo · Kandy · Galle · Negombo
          </p>
          <h1
            className="font-display font-bold text-[#0F2617] tracking-tight leading-[1.08] mb-5"
            style={{
              fontSize: 'clamp(2.25rem, 4vw, 3.6rem)',
              textWrap: 'balance',
            }}
          >
            Freshness at Your Doorstep
          </h1>
          <p className="text-base text-[#425B4B] leading-relaxed max-w-lg mb-7">
            Daily-picked Sri Lankan fruits, highland vegetables, chilled butcher cuts, and Negombo coastal seafood delivered straight to your kitchen in LKR pricing with transparent weights.
          </p>

          <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-2.5 max-w-lg mb-6">
            <label htmlFor="hero-search" className="sr-only">
              Search fresh groceries
            </label>
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#5B7465] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="hero-search"
                type="search"
                value={heroSearch}
                onChange={(e) => setHeroSearch(e.target.value)}
                placeholder="Search mangoes, snapper, carrots..."
                className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-[#CEDFD3] rounded-lg text-[#0F2617] placeholder:text-[#6B8474] focus:outline-none focus:border-[#218838] focus:ring-2 focus:ring-[#218838]/20"
              />
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 bg-[#218838] text-white text-sm font-medium rounded-lg hover:bg-[#1B722E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Search
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-5 text-sm">
            <button
              type="button"
              onClick={() => navigate('shop', { category: 'all' })}
              className="inline-flex items-center gap-1.5 font-semibold text-[#14532D] hover:text-[#218838] transition-colors cursor-pointer"
            >
              <span>Browse full catalog</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <span className="hidden sm:inline text-[#9AB1A2]" aria-hidden="true">·</span>
            <span className="text-[#4A6353] tabular-nums">
              Free delivery over {formatLKR(settings.freeDeliveryThreshold)}
            </span>
          </div>
        </div>

        <div className="lg:col-span-7">
          <div className="relative h-full min-h-[280px] sm:min-h-[380px] lg:min-h-[440px] rounded-2xl overflow-hidden bg-[#E5EFE8]">
            <SafeImage
              src={IMAGES.hero}
              alt="Fresh Sri Lankan mangoes, tomatoes, greens, and king coconuts arranged on a wooden harvest table"
              fallbackLabel="Fresh Sri Lankan Market Harvest"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0F2617]/90 via-[#0F2617]/55 to-transparent p-5 sm:p-8 flex items-end justify-between gap-4">
              <div className="text-white">
                <p className="text-xs font-medium text-[#BBF7D0] mb-1">Seasonal Code · FRESH10</p>
                <p className="font-display text-lg sm:text-xl font-semibold">
                  10% off orders above LKR 2,500
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('shop', { category: 'all' })}
                className="px-4 py-2 bg-white text-[#14532D] text-xs sm:text-sm font-semibold rounded-lg hover:bg-[#F0FDF4] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Shop now
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Shop by Category */}
      <section>
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0F2617] tracking-tight">
              Shop by Category
            </h2>
            <p className="text-sm text-[#4A6353] mt-1">
              Four core fresh departments restocked every morning.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('shop', { category: 'all' })}
            className="text-sm font-medium text-[#218838] hover:text-[#14532D] transition-colors cursor-pointer self-start sm:self-auto"
          >
            View all products →
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {categories
            .filter((c) => c.active)
            .sort((a, b) => a.sortOrder - b.sortOrder)
            .map((category) => {
              const count = products.filter((p) => p.active && p.categoryId === category.id).length;
              return (
                <button
                  key={category.id}
                  type="button"
                  onClick={() => navigate('shop', { category: category.id })}
                  className="group text-left bg-white border border-[#E1EBE4] rounded-xl overflow-hidden transition-transform duration-200 hover:-translate-y-0.5 hover:border-[#BDD6C5] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#218838]"
                >
                  <div className="aspect-[4/3] bg-[#F4F8F5] overflow-hidden">
                    <SafeImage
                      src={category.imageUrl}
                      alt={category.name}
                      fallbackLabel={category.name}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="p-4">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="font-display text-lg font-semibold text-[#0F2617]">
                        {category.name}
                      </h3>
                      <span className="text-xs text-[#5B7465] tabular-nums">
                        {count} items
                      </span>
                    </div>
                    <p className="text-xs text-[#4A6353] mt-1 line-clamp-2 leading-relaxed">
                      {category.description}
                    </p>
                  </div>
                </button>
              );
            })}
        </div>
      </section>

      {/* 3. Featured / Best Sellers / Special Offers */}
      <section>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-7">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0F2617] tracking-tight">
              Fresh Picks This Week
            </h2>
            <p className="text-sm text-[#4A6353] mt-1">
              Hand-selected produce, chilled cuts, and daily coastal catches priced transparently in LKR.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Product collection filter"
            className="inline-flex items-center gap-1 p-1 bg-[#E5F2E8] rounded-lg self-start md:self-auto"
          >
            {(
              [
                { id: 'featured', label: 'Featured' },
                { id: 'bestsellers', label: 'Best Sellers' },
                { id: 'offers', label: 'Special Offers' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={collectionTab === tab.id}
                onClick={() => setCollectionTab(tab.id)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  collectionTab === tab.id
                    ? 'bg-white text-[#14532D] shadow-sm'
                    : 'text-[#3F5948] hover:text-[#14532D]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {displayedProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* 4. Why Choose Green Mart + Testimonials + Newsletter */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch bg-white border border-[#DCE8E0] rounded-2xl overflow-hidden">
        <div className="lg:col-span-5 min-h-[260px]">
          <SafeImage
            src={IMAGES.editorial}
            alt="Packed Green Mart crate filled with leafy kale, bell peppers, avocados, and farm eggs"
            fallbackLabel="Packed with morning freshness"
            className="w-full h-full object-cover"
          />
        </div>

        <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between gap-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0F2617] tracking-tight mb-4">
              Why households choose Green Mart
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-2 pb-6 border-b border-[#E6EFE9]">
              <div>
                <p className="font-display text-base font-semibold text-[#14532D]">
                  Same-day chill chain
                </p>
                <p className="text-xs text-[#4A6353] mt-1 leading-relaxed">
                  Harvested before dawn in Nuwara Eliya & Negombo and delivered inside insulated crates.
                </p>
              </div>
              <div>
                <p className="font-display text-base font-semibold text-[#14532D]">
                  Exact weight billing
                </p>
                <p className="text-xs text-[#4A6353] mt-1 leading-relaxed">
                  Clear per-kg, 500 g, pack, or piece pricing with zero hidden packing surcharges.
                </p>
              </div>
              <div>
                <p className="font-display text-base font-semibold text-[#14532D]">
                  Flexible checkout
                </p>
                <p className="text-xs text-[#4A6353] mt-1 leading-relaxed">
                  Pay securely online via PayHere or WEBXPAY, or select Cash on Delivery at your door.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 py-6 border-b border-[#E6EFE9]">
              <figure>
                <blockquote className="text-sm text-[#243C2E] leading-relaxed">
                  “The Negombo snapper and heirloom carrots consistently arrive fresher than my morning market run.”
                </blockquote>
                <figcaption className="text-xs text-[#5B7465] mt-2">
                  Kavindi Perera · Cinnamon Gardens, Colombo 07
                </figcaption>
              </figure>
              <figure>
                <blockquote className="text-sm text-[#243C2E] leading-relaxed">
                  “Order tracking and PayHere confirmation give me complete confidence ordering groceries for my parents.”
                </blockquote>
                <figcaption className="text-xs text-[#5B7465] mt-2">
                  Dinesh Jayawardena · Nugegoda
                </figcaption>
              </figure>
            </div>
          </div>

          <form onSubmit={handleNewsletter} className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
            <div className="flex-1">
              <label htmlFor="newsletter-email" className="block text-xs font-medium text-[#14532D] mb-1">
                Weekly harvest prices & seasonal coupons
              </label>
              <input
                id="newsletter-email"
                type="email"
                required
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="Enter your email address"
                className="w-full px-3.5 py-2.5 text-sm bg-[#F8FCF9] border border-[#CEDFD3] rounded-lg focus:outline-none focus:border-[#218838]"
              />
            </div>
            <button
              type="submit"
              className="sm:self-end px-5 py-2.5 bg-[#14532D] text-white text-sm font-medium rounded-lg hover:bg-[#0F3F22] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {subscribed ? 'Subscribed' : 'Subscribe'}
            </button>
          </form>
        </div>
      </section>
    </main>
  );
};
