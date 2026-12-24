import React, { useState } from 'react';
import { Minus, Plus, Trash2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatLKR, getEffectiveUnitPrice, validateCartAvailability } from '../utils/commerce';
import { SafeImage } from '../components/SafeImage';

export const CartPage: React.FC = () => {
  const {
    cart,
    products,
    cartTotals,
    appliedCoupon,
    settings,
    updateCartQty,
    removeFromCart,
    applyCouponCode,
    removeCoupon,
    effectiveRole,
    navigate,
  } = useStore();

  const [couponInput, setCouponInput] = useState('');
  const [couponFeedback, setCouponFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  const lines = cart
    .map((item) => {
      const product = products.find((p) => p.id === item.productId);
      if (!product) return null;
      return { ...item, product };
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  const stockCheck = validateCartAvailability(cart, products);

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    const res = applyCouponCode(couponInput);
    setCouponFeedback(res);
    if (res.ok) setCouponInput('');
  };

  if (lines.length === 0) {
    return (
      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-20 text-center">
        <div className="bg-white border border-[#DCE8E0] rounded-2xl p-10">
          <h1 className="font-display text-2xl font-bold text-[#0F2617]">
            Your shopping cart is empty
          </h1>
          <p className="text-sm text-[#4A6353] mt-2 mb-6 max-w-md mx-auto">
            Browse our fresh Sri Lankan fruits, organic vegetables, butcher cuts, and daily coastal seafood to fill your basket.
          </p>
          <button
            type="button"
            onClick={() => navigate('shop', { category: 'all' })}
            className="px-6 py-2.5 bg-[#218838] text-white text-sm font-semibold rounded-lg hover:bg-[#1B722E] cursor-pointer"
          >
            Start Shopping
          </button>
        </div>
      </main>
    );
  }

  const progressPct = Math.min(
    100,
    Math.round(((settings.freeDeliveryThreshold - cartTotals.freeDeliveryRemaining) / Math.max(1, settings.freeDeliveryThreshold)) * 100)
  );

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-7">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#0F2617] tracking-tight">
            Shopping Cart
          </h1>
          <p className="text-sm text-[#4A6353] mt-1 tabular-nums">
            {cartTotals.itemCount} {cartTotals.itemCount === 1 ? 'item' : 'items'} in your basket
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('shop')}
          className="text-sm font-medium text-[#218838] hover:text-[#14532D] cursor-pointer self-start sm:self-auto"
        >
          ← Continue shopping
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 space-y-4">
          {/* Free Delivery Progress */}
          <div className="bg-white border border-[#DCE8E0] rounded-xl p-4">
            <div className="flex items-center justify-between text-xs font-medium text-[#14532D] mb-2">
              <span>
                {cartTotals.freeDeliveryRemaining > 0
                  ? `Add ${formatLKR(cartTotals.freeDeliveryRemaining)} more for free island-wide delivery`
                  : 'You qualify for free delivery!'}
              </span>
              <span className="tabular-nums">{progressPct}%</span>
            </div>
            <div className="h-2 bg-[#E6F1EA] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#218838] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          <div className="bg-white border border-[#DCE8E0] rounded-xl divide-y divide-[#E6EFE9]">
            {lines.map(({ product, quantity }) => {
              const unitPrice = getEffectiveUnitPrice(product);
              return (
                <div
                  key={product.id}
                  className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4"
                >
                  <button
                    type="button"
                    onClick={() => navigate('product', { productId: product.id })}
                    className="w-24 h-20 rounded-lg overflow-hidden bg-[#F4F8F5] shrink-0 cursor-pointer"
                  >
                    <SafeImage
                      src={product.imageUrl}
                      alt={product.name}
                      fallbackLabel={product.name}
                      className="w-full h-full object-cover"
                    />
                  </button>

                  <div className="flex-1 min-w-0">
                    <button
                      type="button"
                      onClick={() => navigate('product', { productId: product.id })}
                      className="font-display font-semibold text-[#0F2617] hover:text-[#218838] text-left truncate block cursor-pointer"
                    >
                      {product.name}
                    </button>
                    <p className="text-xs text-[#5B7465] mt-0.5">
                      {product.unitLabel} <span aria-hidden="true">·</span>{' '}
                      <span className="font-mono tabular-nums">{formatLKR(unitPrice)}</span> each
                    </p>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4">
                    <div className="inline-flex items-center border border-[#CEDFD3] rounded-lg bg-[#F8FCF9]">
                      <button
                        type="button"
                        onClick={() => updateCartQty(product.id, quantity - 1)}
                        aria-label={`Decrease quantity for ${product.name}`}
                        className="p-2 text-[#14532D] hover:bg-[#EAF4ED] rounded-l-lg cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-8 text-center text-sm font-medium tabular-nums">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateCartQty(product.id, quantity + 1)}
                        aria-label={`Increase quantity for ${product.name}`}
                        className="p-2 text-[#14532D] hover:bg-[#EAF4ED] rounded-r-lg cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <p className="font-mono text-sm font-semibold text-[#14532D] tabular-nums w-28 text-right">
                      {formatLKR(unitPrice * quantity)}
                    </p>

                    <button
                      type="button"
                      onClick={() => removeFromCart(product.id)}
                      aria-label={`Remove ${product.name} from cart`}
                      className="p-2 text-[#6B8474] hover:text-[#9B2C2C] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Summary & Coupon */}
        <aside className="lg:col-span-4 bg-white border border-[#DCE8E0] rounded-xl p-6 space-y-5 lg:sticky lg:top-24">
          <h2 className="font-display text-lg font-bold text-[#0F2617]">
            Order Summary
          </h2>

          <form onSubmit={handleApplyCoupon} className="space-y-2">
            <label htmlFor="coupon-code" className="block text-xs font-medium text-[#14532D]">
              Discount coupon
            </label>
            <div className="flex gap-2">
              <input
                id="coupon-code"
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                placeholder="FRESH10"
                className="flex-1 px-3 py-2 text-sm font-mono border border-[#CEDFD3] rounded-lg focus:outline-none focus:border-[#218838]"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-[#14532D] text-white text-xs font-semibold rounded-lg hover:bg-[#0F3F22] cursor-pointer"
              >
                Apply
              </button>
            </div>
            <p className="text-xs text-[#5B7465]">
              Active codes: FRESH10 · WELCOME500 · SEAFOOD15
            </p>
            {couponFeedback && (
              <p className={`text-xs ${couponFeedback.ok ? 'text-[#218838]' : 'text-[#9B2C2C]'}`}>
                {couponFeedback.message}
              </p>
            )}
            {appliedCoupon && (
              <div className="flex items-center justify-between text-xs pt-1 text-[#218838]">
                <span className="font-mono font-medium">Applied: {appliedCoupon.code}</span>
                <button
                  type="button"
                  onClick={removeCoupon}
                  className="text-[#9B2C2C] hover:underline cursor-pointer"
                >
                  Remove
                </button>
              </div>
            )}
          </form>

          <dl className="space-y-2.5 pt-4 border-t border-[#E6EFE9] text-sm">
            <div className="flex justify-between text-[#4A6353]">
              <dt>Subtotal</dt>
              <dd className="font-mono tabular-nums text-[#0F2617]">
                {formatLKR(cartTotals.subtotal)}
              </dd>
            </div>
            {cartTotals.discountAmount > 0 && (
              <div className="flex justify-between text-[#218838]">
                <dt>Coupon discount</dt>
                <dd className="font-mono tabular-nums">
                  −{formatLKR(cartTotals.discountAmount)}
                </dd>
              </div>
            )}
            <div className="flex justify-between text-[#4A6353]">
              <dt>Delivery fee</dt>
              <dd className="font-mono tabular-nums text-[#0F2617]">
                {cartTotals.deliveryFee === 0 ? 'Free' : formatLKR(cartTotals.deliveryFee)}
              </dd>
            </div>
            <div className="flex justify-between pt-3 border-t border-[#E6EFE9] text-base font-bold text-[#14532D]">
              <dt>Total</dt>
              <dd className="font-mono tabular-nums">{formatLKR(cartTotals.total)}</dd>
            </div>
          </dl>

          {!stockCheck.valid && (
            <div role="alert" className="text-xs text-[#9B2C2C] bg-[#FFF5F5] border border-[#F5C6CB] rounded-lg p-3 space-y-1">
              <p className="font-semibold">Adjust your cart before checkout:</p>
              {stockCheck.issues.map((issue, idx) => (
                <p key={idx}>{issue}</p>
              ))}
            </div>
          )}

          {effectiveRole === 'guest' && (
            <p className="text-xs text-[#4A6353] bg-[#F8FCF9] border border-[#E1EBE4] rounded-lg p-3">
              Guest session cart: your basket is saved for this browser session. You will be asked to sign in or register before placing an order.
            </p>
          )}

          <button
            type="button"
            disabled={!stockCheck.valid}
            onClick={() => navigate('checkout')}
            className="w-full py-3 bg-[#218838] text-white text-sm font-semibold rounded-lg hover:bg-[#1B722E] transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {effectiveRole === 'guest' ? 'Sign In to Check Out' : 'Proceed to Checkout'}
          </button>
        </aside>
      </div>
    </main>
  );
};
