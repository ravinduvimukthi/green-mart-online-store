import React, { useMemo, useState } from 'react';
import { ArrowLeft, Heart, Minus, Plus, Star } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  calculateDiscountPercent,
  canDeleteReview,
  canEditReview,
  canReportReview,
  formatLKR,
  getEffectiveUnitPrice,
} from '../utils/commerce';
import { ProductCard } from '../components/ProductCard';
import { SafeImage } from '../components/SafeImage';

export const ProductDetailPage: React.FC = () => {
  const {
    products,
    categories,
    reviews,
    selectedProductId,
    addToCart,
    toggleWishlist,
    wishlist,
    submitReview,
    updateReview,
    deleteReview,
    reportReview,
    firebaseUser,
    effectiveRole,
    navigate,
    userProfile,
  } = useStore();

  const product = useMemo(
    () => products.find((p) => p.id === selectedProductId) || products[0],
    [products, selectedProductId]
  );

  const [qty, setQty] = useState(1);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewAuthor, setReviewAuthor] = useState(userProfile?.displayName || '');
  const [reviewComment, setReviewComment] = useState('');
  const [reviewError, setReviewError] = useState('');
  const [editingReviewId, setEditingReviewId] = useState<string | null>(null);
  const [editRating, setEditRating] = useState(5);
  const [editComment, setEditComment] = useState('');

  if (!product) {
    return (
      <main className="max-w-7xl mx-auto px-4 py-16 text-center">
        <p className="text-[#4A6353]">Product not found.</p>
      </main>
    );
  }

  const category = categories.find((c) => c.id === product.categoryId);
  const effectivePrice = getEffectiveUnitPrice(product);
  const discountPct = calculateDiscountPercent(product);
  const isSaved = wishlist.includes(product.id);
  const outOfStock = product.stock <= 0;

  const productReviews = reviews.filter(
    (r) => r.productId === product.id && r.status === 'approved'
  );
  const related = products
    .filter((p) => p.active && p.categoryId === product.categoryId && p.id !== product.id)
    .slice(0, 3);

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (reviewComment.trim().length < 5) {
      setReviewError('Please write at least 5 characters for your review.');
      return;
    }
    setReviewError('');
    await submitReview(product.id, reviewRating, reviewComment, reviewAuthor);
    setReviewComment('');
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-14">
      <button
        type="button"
        onClick={() => navigate('shop', { category: product.categoryId })}
        className="inline-flex items-center gap-2 text-sm font-medium text-[#3F5948] hover:text-[#14532D] cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to {category?.name || 'Shop'}
      </button>

      {/* Contiguous Purchase Module */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        <div className="lg:col-span-7">
          <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-white border border-[#DCE8E0]">
            <SafeImage
              src={product.imageUrl}
              alt={product.name}
              fallbackLabel={product.name}
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-[#DCE8E0] rounded-2xl p-6 sm:p-8 space-y-6">
          <div>
            <p className="text-xs font-medium text-[#4F6B59] mb-2">
              {category?.name || product.categoryId} <span aria-hidden="true">·</span> {product.origin}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F2617] tracking-tight">
              {product.name}
            </h1>
            <div className="flex items-center gap-2 mt-2 text-sm text-[#4A6353]">
              <span className="inline-flex items-center gap-1 font-medium text-[#14532D] tabular-nums">
                <Star className="w-4 h-4 fill-[#218838] text-[#218838]" />
                {product.rating.toFixed(1)}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{productReviews.length} customer reviews</span>
            </div>
          </div>

          <div className="pb-5 border-b border-[#E6EFE9]">
            <div className="flex items-baseline gap-3">
              <span className="font-mono text-2xl font-bold text-[#14532D] tabular-nums">
                {formatLKR(effectivePrice)}
              </span>
              {discountPct > 0 && (
                <>
                  <span className="font-mono text-sm text-[#6E8577] line-through tabular-nums">
                    {formatLKR(product.price)}
                  </span>
                  <span className="text-xs font-semibold text-[#218838]">
                    Save {discountPct}%
                  </span>
                </>
              )}
            </div>
            <p className="text-xs text-[#4A6353] mt-1.5 tabular-nums">
              Sold per {product.unitLabel} ({product.unit}) <span aria-hidden="true">·</span>{' '}
              {outOfStock ? (
                <span className="text-[#9B2C2C] font-medium">Currently out of stock</span>
              ) : product.stock <= product.lowStockThreshold ? (
                <span className="text-[#9A5B13] font-medium">Low stock: {product.stock} remaining</span>
              ) : (
                <span className="text-[#218838] font-medium">In stock ({product.stock} available)</span>
              )}
            </p>
          </div>

          <p className="text-sm text-[#314A3B] leading-relaxed">{product.description}</p>

          <div className="space-y-3 pt-2">
            <div className="flex items-center gap-3">
              <div className="inline-flex items-center border border-[#CEDFD3] rounded-lg bg-[#F8FCF9]">
                <button
                  type="button"
                  onClick={() => setQty((n) => Math.max(1, n - 1))}
                  aria-label="Decrease quantity"
                  className="p-2.5 text-[#14532D] hover:bg-[#EAF4ED] rounded-l-lg cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-10 text-center text-sm font-semibold tabular-nums">
                  {qty}
                </span>
                <button
                  type="button"
                  onClick={() => setQty((n) => Math.min(Math.max(1, product.stock), n + 1))}
                  aria-label="Increase quantity"
                  className="p-2.5 text-[#14532D] hover:bg-[#EAF4ED] rounded-r-lg cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={outOfStock}
                onClick={() => addToCart(product.id, qty)}
                className={`flex-1 py-2.5 px-5 rounded-lg text-sm font-semibold transition-colors ${
                  outOfStock
                    ? 'bg-[#EEF3F0] text-[#7D9184] cursor-not-allowed'
                    : 'bg-[#218838] text-white hover:bg-[#1B722E] cursor-pointer'
                }`}
              >
                {outOfStock ? 'Out of Stock' : `Add to Cart · ${formatLKR(effectivePrice * qty)}`}
              </button>
            </div>

            <button
              type="button"
              onClick={() => toggleWishlist(product.id)}
              className="w-full py-2.5 px-4 border border-[#CEDFD3] rounded-lg text-sm font-medium text-[#14532D] hover:bg-[#F0FDF4] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Heart className={`w-4 h-4 ${isSaved ? 'fill-[#218838] text-[#218838]' : ''}`} />
              <span>
                {effectiveRole === 'guest'
                  ? 'Sign in to Save Wishlist'
                  : isSaved
                    ? 'Saved to Wishlist'
                    : 'Add to Wishlist'}
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* Customer Reviews */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-8 border-t border-[#DCE8E0]">
        <div className="lg:col-span-7 space-y-5">
          <h2 className="font-display text-2xl font-bold text-[#0F2617]">
            Customer Reviews
          </h2>
          {productReviews.length === 0 ? (
            <p className="text-sm text-[#4A6353] bg-white border border-[#DCE8E0] rounded-xl p-6">
              No reviews yet for this product. Be the first to share your experience.
            </p>
          ) : (
            <div className="space-y-4">
              {productReviews.map((rev) => {
                const isEditing = editingReviewId === rev.id;
                const editable = canEditReview(effectiveRole, firebaseUser?.uid, rev.userId);
                const deletable = canDeleteReview(effectiveRole, firebaseUser?.uid, rev.userId);
                const reportable = canReportReview(effectiveRole, firebaseUser?.uid, rev.userId);

                return (
                  <article
                    key={rev.id}
                    className="bg-white border border-[#DCE8E0] rounded-xl p-5"
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <p className="font-medium text-sm text-[#0F2617]">{rev.authorName}</p>
                      <p className="text-xs text-[#5B7465] tabular-nums">
                        {new Date(rev.createdAt).toLocaleDateString('en-LK', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                        })}
                        {rev.updatedAt ? ' · Edited' : ''}
                      </p>
                    </div>

                    {isEditing ? (
                      <div className="space-y-3 mt-2">
                        <div className="flex items-center gap-1.5">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              key={star}
                              type="button"
                              onClick={() => setEditRating(star)}
                              aria-label={`Set edited rating to ${star} stars`}
                              className="p-0.5 cursor-pointer"
                            >
                              <Star
                                className={`w-4 h-4 ${
                                  star <= editRating ? 'fill-[#218838] text-[#218838]' : 'text-[#CEDFD3]'
                                }`}
                              />
                            </button>
                          ))}
                        </div>
                        <textarea
                          rows={2}
                          value={editComment}
                          onChange={(e) => setEditComment(e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-[#CEDFD3] rounded-lg focus:outline-none focus:border-[#218838]"
                        />
                        <div className="flex items-center gap-2 text-xs">
                          <button
                            type="button"
                            onClick={async () => {
                              const ok = await updateReview(rev.id, editRating, editComment);
                              if (ok) setEditingReviewId(null);
                            }}
                            className="px-3 py-1.5 bg-[#218838] text-white font-medium rounded-md cursor-pointer"
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingReviewId(null)}
                            className="px-3 py-1.5 border border-[#CEDFD3] text-[#4A6353] rounded-md cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-center gap-0.5 mb-2" aria-label={`Rated ${rev.rating} out of 5`}>
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star
                              key={i}
                              className={`w-3.5 h-3.5 ${
                                i < rev.rating ? 'fill-[#218838] text-[#218838]' : 'text-[#CEDFD3]'
                              }`}
                            />
                          ))}
                        </div>
                        <p className="text-sm text-[#314A3B] leading-relaxed">{rev.comment}</p>
                        {(editable || deletable || reportable) && (
                          <div className="flex items-center gap-4 mt-3 pt-2 border-t border-[#EFF5F1] text-xs">
                            {editable && (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingReviewId(rev.id);
                                  setEditRating(rev.rating);
                                  setEditComment(rev.comment);
                                }}
                                className="font-medium text-[#218838] hover:underline cursor-pointer"
                              >
                                Edit
                              </button>
                            )}
                            {deletable && (
                              <button
                                type="button"
                                onClick={() => deleteReview(rev.id)}
                                className="font-medium text-[#9B2C2C] hover:underline cursor-pointer"
                              >
                                Delete
                              </button>
                            )}
                            {reportable && (
                              <button
                                type="button"
                                disabled={Boolean(rev.reported)}
                                onClick={() => reportReview(rev.id)}
                                className={`font-medium ${
                                  rev.reported
                                    ? 'text-[#7D9184] cursor-default'
                                    : 'text-[#5B7465] hover:text-[#9A5B13] hover:underline cursor-pointer'
                                }`}
                              >
                                {rev.reported ? 'Reported for review' : 'Report'}
                              </button>
                            )}
                          </div>
                        )}
                      </>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-5">
          {effectiveRole === 'guest' ? (
            <div className="bg-white border border-[#DCE8E0] rounded-xl p-6 space-y-3">
              <h3 className="font-display text-lg font-semibold text-[#0F2617]">
                Write a review
              </h3>
              <p className="text-sm text-[#4A6353] leading-relaxed">
                Sign in with a registered Green Mart customer account to rate products and share feedback.
              </p>
              <button
                type="button"
                onClick={() => navigate('auth')}
                className="w-full py-2.5 bg-[#14532D] text-white text-sm font-medium rounded-lg hover:bg-[#0F3F22] transition-colors cursor-pointer"
              >
                Sign In to Review
              </button>
            </div>
          ) : (
            <form
              onSubmit={handleReviewSubmit}
              className="bg-white border border-[#DCE8E0] rounded-xl p-6 space-y-4"
            >
              <h3 className="font-display text-lg font-semibold text-[#0F2617]">
                Write a review
              </h3>
              <div>
                <label htmlFor="review-author" className="block text-xs font-medium text-[#14532D] mb-1">
                  Your name
                </label>
                <input
                  id="review-author"
                  type="text"
                  value={reviewAuthor}
                  onChange={(e) => setReviewAuthor(e.target.value)}
                  placeholder="e.g. Kasun Bandara"
                  className="w-full px-3.5 py-2 text-sm border border-[#CEDFD3] rounded-lg focus:outline-none focus:border-[#218838]"
                />
              </div>
              <div>
                <span className="block text-xs font-medium text-[#14532D] mb-1">Rating</span>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewRating(star)}
                      aria-label={`Set rating to ${star} stars`}
                      className="p-1 cursor-pointer"
                    >
                      <Star
                        className={`w-5 h-5 ${
                          star <= reviewRating ? 'fill-[#218838] text-[#218838]' : 'text-[#CEDFD3]'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label htmlFor="review-comment" className="block text-xs font-medium text-[#14532D] mb-1">
                  Review
                </label>
                <textarea
                  id="review-comment"
                  rows={3}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="How fresh was the produce on arrival?"
                  className="w-full px-3.5 py-2 text-sm border border-[#CEDFD3] rounded-lg focus:outline-none focus:border-[#218838]"
                />
                {reviewError && <p className="text-xs text-[#9B2C2C] mt-1">{reviewError}</p>}
              </div>
              <button
                type="submit"
                className="w-full py-2.5 bg-[#14532D] text-white text-sm font-medium rounded-lg hover:bg-[#0F3F22] transition-colors cursor-pointer"
              >
                Submit Review
              </button>
            </form>
          )}
        </div>
      </section>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="pt-8 border-t border-[#DCE8E0]">
          <h2 className="font-display text-2xl font-bold text-[#0F2617] mb-6">
            Related Products
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
};
