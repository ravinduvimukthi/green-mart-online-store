import React, { useState } from 'react';
import { Lock, ShieldCheck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { CheckoutFormInput, PaymentGateway } from '../types/store';
import { formatLKR, getEffectiveUnitPrice, validateCartAvailability, validateCheckoutForm } from '../utils/commerce';

export const CheckoutPage: React.FC = () => {
  const {
    cart,
    products,
    cartTotals,
    addresses,
    userProfile,
    appliedCoupon,
    effectiveRole,
    signInWithGoogle,
    placeOrder,
    navigate,
  } = useStore();

  const defaultAddr = addresses.find((a) => a.isDefault) || addresses[0];

  const [form, setForm] = useState<CheckoutFormInput>({
    customerName: userProfile?.displayName || defaultAddr?.recipientName || '',
    email: userProfile?.email || '',
    phone: userProfile?.phone || defaultAddr?.phone || '',
    addressLine: defaultAddr?.addressLine || '',
    city: defaultAddr?.city || 'Colombo',
    postalCode: defaultAddr?.postalCode || '00700',
    instructions: '',
    paymentMethod: 'online_card',
    gateway: 'PayHere',
  });
  const [simulateFailure, setSimulateFailure] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<keyof CheckoutFormInput, string>>>({});
  const [submitting, setSubmitting] = useState(false);

  const lines = cart
    .map((item) => {
      const product = products.find((p) => p.id === item.productId);
      return product ? { ...item, product } : null;
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  const stockCheck = validateCartAvailability(cart, products);

  if (effectiveRole === 'guest') {
    return (
      <main className="max-w-2xl mx-auto px-4 py-16 text-center">
        <div className="bg-white border border-[#DCE8E0] rounded-2xl p-8 sm:p-10 space-y-5">
          <div className="w-12 h-12 rounded-full bg-[#F0FDF4] text-[#14532D] inline-flex items-center justify-center mx-auto">
            <Lock className="w-5 h-5" />
          </div>
          <h1 className="font-display text-2xl font-bold text-[#0F2617]">
            Sign in required to place an order
          </h1>
          <p className="text-sm text-[#4A6353] max-w-md mx-auto leading-relaxed">
            Guest shoppers can browse products and keep items in their session cart, but placing an order requires a registered Green Mart customer account. Your {cartTotals.itemCount} {cartTotals.itemCount === 1 ? 'item is' : 'items are'} preserved when you sign in.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={async () => {
                await signInWithGoogle();
              }}
              className="px-6 py-2.5 bg-[#218838] text-white text-sm font-semibold rounded-lg hover:bg-[#1B722E] cursor-pointer"
            >
              Sign in / Register with Google
            </button>
            <button
              type="button"
              onClick={() => navigate('cart')}
              className="px-5 py-2.5 border border-[#CEDFD3] text-[#14532D] text-sm font-medium rounded-lg hover:bg-[#F0FDF4] cursor-pointer"
            >
              Back to Cart
            </button>
          </div>
        </div>
      </main>
    );
  }

  if (lines.length === 0) {
    return (
      <main className="max-w-3xl mx-auto px-4 py-20 text-center">
        <div className="bg-white border border-[#DCE8E0] rounded-2xl p-10">
          <h1 className="font-display text-2xl font-bold text-[#0F2617]">
            Nothing to check out yet
          </h1>
          <p className="text-sm text-[#4A6353] mt-2 mb-6">
            Add fresh groceries to your cart before proceeding to checkout.
          </p>
          <button
            type="button"
            onClick={() => navigate('shop')}
            className="px-6 py-2.5 bg-[#218838] text-white text-sm font-semibold rounded-lg hover:bg-[#1B722E] cursor-pointer"
          >
            Browse Groceries
          </button>
        </div>
      </main>
    );
  }

  const applySavedAddress = (addrId: string) => {
    const match = addresses.find((a) => a.id === addrId);
    if (!match) return;
    setForm((prev) => ({
      ...prev,
      customerName: match.recipientName,
      phone: match.phone,
      addressLine: match.addressLine,
      city: match.city,
      postalCode: match.postalCode,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stockCheck.valid) return;
    const check = validateCheckoutForm(form);
    if (!check.valid) {
      setErrors(check.errors);
      return;
    }
    setErrors({});
    setSubmitting(true);
    try {
      await placeOrder(form, form.paymentMethod === 'online_card' && simulateFailure);
    } catch {
      // Error surfaced via toast
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      <h1 className="font-display text-3xl font-bold text-[#0F2617] tracking-tight mb-7">
        Checkout
      </h1>

      <form onSubmit={handleSubmit} noValidate className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-6">
          {/* Delivery Information */}
          <section className="bg-white border border-[#DCE8E0] rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-semibold text-[#0F2617]">
                Delivery Details
              </h2>
              {addresses.length > 0 && (
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-[#5B7465]">Saved:</span>
                  {addresses.map((addr) => (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() => applySavedAddress(addr.id)}
                      className="text-[#218838] font-medium hover:underline cursor-pointer"
                    >
                      {addr.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="chk-name" className="block text-xs font-medium text-[#14532D] mb-1">
                  Full name *
                </label>
                <input
                  id="chk-name"
                  type="text"
                  value={form.customerName}
                  onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm border border-[#CEDFD3] rounded-lg focus:outline-none focus:border-[#218838]"
                  placeholder="Kavindi Perera"
                />
                {errors.customerName && <p className="text-xs text-[#9B2C2C] mt-1">{errors.customerName}</p>}
              </div>

              <div>
                <label htmlFor="chk-email" className="block text-xs font-medium text-[#14532D] mb-1">
                  Email address *
                </label>
                <input
                  id="chk-email"
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm border border-[#CEDFD3] rounded-lg focus:outline-none focus:border-[#218838]"
                  placeholder="you@example.lk"
                />
                {errors.email && <p className="text-xs text-[#9B2C2C] mt-1">{errors.email}</p>}
              </div>

              <div>
                <label htmlFor="chk-phone" className="block text-xs font-medium text-[#14532D] mb-1">
                  Contact number *
                </label>
                <input
                  id="chk-phone"
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm border border-[#CEDFD3] rounded-lg focus:outline-none focus:border-[#218838]"
                  placeholder="077 123 4567"
                />
                {errors.phone && <p className="text-xs text-[#9B2C2C] mt-1">{errors.phone}</p>}
              </div>

              <div>
                <label htmlFor="chk-city" className="block text-xs font-medium text-[#14532D] mb-1">
                  City *
                </label>
                <input
                  id="chk-city"
                  type="text"
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm border border-[#CEDFD3] rounded-lg focus:outline-none focus:border-[#218838]"
                  placeholder="Colombo"
                />
                {errors.city && <p className="text-xs text-[#9B2C2C] mt-1">{errors.city}</p>}
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="chk-address" className="block text-xs font-medium text-[#14532D] mb-1">
                  Street address *
                </label>
                <input
                  id="chk-address"
                  type="text"
                  value={form.addressLine}
                  onChange={(e) => setForm({ ...form, addressLine: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm border border-[#CEDFD3] rounded-lg focus:outline-none focus:border-[#218838]"
                  placeholder="42 Flower Road, Cinnamon Gardens"
                />
                {errors.addressLine && <p className="text-xs text-[#9B2C2C] mt-1">{errors.addressLine}</p>}
              </div>

              <div>
                <label htmlFor="chk-postal" className="block text-xs font-medium text-[#14532D] mb-1">
                  Postal code *
                </label>
                <input
                  id="chk-postal"
                  type="text"
                  value={form.postalCode}
                  onChange={(e) => setForm({ ...form, postalCode: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm font-mono border border-[#CEDFD3] rounded-lg focus:outline-none focus:border-[#218838]"
                  placeholder="00700"
                />
                {errors.postalCode && <p className="text-xs text-[#9B2C2C] mt-1">{errors.postalCode}</p>}
              </div>

              <div>
                <label htmlFor="chk-notes" className="block text-xs font-medium text-[#14532D] mb-1">
                  Delivery instructions (optional)
                </label>
                <input
                  id="chk-notes"
                  type="text"
                  value={form.instructions}
                  onChange={(e) => setForm({ ...form, instructions: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm border border-[#CEDFD3] rounded-lg focus:outline-none focus:border-[#218838]"
                  placeholder="Gate code or preferred drop-off time"
                />
              </div>
            </div>
          </section>

          {/* Payment Method */}
          <section className="bg-white border border-[#DCE8E0] rounded-xl p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold text-[#0F2617]">
              Payment Method
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setForm({ ...form, paymentMethod: 'online_card', gateway: 'PayHere' })}
                className={`p-4 text-left rounded-xl border transition-colors cursor-pointer ${
                  form.paymentMethod === 'online_card'
                    ? 'border-[#218838] bg-[#F0FDF4]'
                    : 'border-[#DCE8E0] hover:border-[#BDD6C5]'
                }`}
              >
                <p className="font-display font-semibold text-sm text-[#0F2617]">
                  Online Card Payment
                </p>
                <p className="text-xs text-[#4A6353] mt-1">
                  Secure redirect via PayHere or WEBXPAY sandbox gateway.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setForm({ ...form, paymentMethod: 'cod', gateway: 'COD' })}
                className={`p-4 text-left rounded-xl border transition-colors cursor-pointer ${
                  form.paymentMethod === 'cod'
                    ? 'border-[#218838] bg-[#F0FDF4]'
                    : 'border-[#DCE8E0] hover:border-[#BDD6C5]'
                }`}
              >
                <p className="font-display font-semibold text-sm text-[#0F2617]">
                  Cash on Delivery
                </p>
                <p className="text-xs text-[#4A6353] mt-1">
                  Pay in cash when your groceries arrive at your doorstep.
                </p>
              </button>
            </div>

            {form.paymentMethod === 'online_card' && (
              <div className="pt-2 space-y-3">
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <span className="font-medium text-[#14532D]">Select Gateway:</span>
                  {(['PayHere', 'WEBXPAY'] as PaymentGateway[]).map((gw) => (
                    <button
                      key={gw}
                      type="button"
                      onClick={() => setForm({ ...form, gateway: gw })}
                      className={`px-3 py-1.5 rounded-md border font-medium cursor-pointer ${
                        form.gateway === gw
                          ? 'bg-[#14532D] border-[#14532D] text-white'
                          : 'bg-white border-[#CEDFD3] text-[#3F5948]'
                      }`}
                    >
                      {gw}
                    </button>
                  ))}
                </div>

                <div className="flex items-start gap-2.5 text-xs text-[#3F5948] bg-[#F8FCF9] border border-[#E1EBE4] rounded-lg p-3">
                  <ShieldCheck className="w-4 h-4 text-[#218838] shrink-0 mt-0.5" />
                  <span>
                    Green Mart never collects or stores card numbers or CVV values. Payments are verified with a gateway transaction reference only.
                  </span>
                </div>

                <label className="inline-flex items-center gap-2 text-xs text-[#5B7465] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={simulateFailure}
                    onChange={(e) => setSimulateFailure(e.target.checked)}
                    className="rounded accent-[#218838]"
                  />
                  Test failed-payment handling (sandbox simulation)
                </label>
              </div>
            )}
          </section>
        </div>

        {/* Order Summary */}
        <aside className="lg:col-span-5 bg-white border border-[#DCE8E0] rounded-xl p-6 space-y-5 lg:sticky lg:top-24">
          <h2 className="font-display text-lg font-bold text-[#0F2617]">
            Order Review
          </h2>

          <ul className="divide-y divide-[#EFF5F1] max-h-72 overflow-y-auto">
            {lines.map(({ product, quantity }) => (
              <li key={product.id} className="py-3 flex justify-between gap-3 text-sm">
                <div className="min-w-0">
                  <p className="font-medium text-[#0F2617] truncate">{product.name}</p>
                  <p className="text-xs text-[#5B7465] tabular-nums">
                    Qty {quantity} · {product.unitLabel}
                  </p>
                </div>
                <span className="font-mono tabular-nums text-[#14532D] shrink-0">
                  {formatLKR(getEffectiveUnitPrice(product) * quantity)}
                </span>
              </li>
            ))}
          </ul>

          <dl className="space-y-2.5 pt-4 border-t border-[#E6EFE9] text-sm">
            <div className="flex justify-between text-[#4A6353]">
              <dt>Subtotal</dt>
              <dd className="font-mono tabular-nums text-[#0F2617]">{formatLKR(cartTotals.subtotal)}</dd>
            </div>
            {cartTotals.discountAmount > 0 && (
              <div className="flex justify-between text-[#218838]">
                <dt>Discount ({appliedCoupon?.code})</dt>
                <dd className="font-mono tabular-nums">−{formatLKR(cartTotals.discountAmount)}</dd>
              </div>
            )}
            <div className="flex justify-between text-[#4A6353]">
              <dt>Delivery fee</dt>
              <dd className="font-mono tabular-nums text-[#0F2617]">
                {cartTotals.deliveryFee === 0 ? 'Free' : formatLKR(cartTotals.deliveryFee)}
              </dd>
            </div>
            <div className="flex justify-between pt-3 border-t border-[#E6EFE9] text-base font-bold text-[#14532D]">
              <dt>Final Total</dt>
              <dd className="font-mono tabular-nums">{formatLKR(cartTotals.total)}</dd>
            </div>
          </dl>

          {!stockCheck.valid && (
            <div role="alert" className="text-xs text-[#9B2C2C] bg-[#FFF5F5] border border-[#F5C6CB] rounded-lg p-3 space-y-1">
              <p className="font-semibold">Some items need adjustment:</p>
              {stockCheck.issues.map((issue, idx) => (
                <p key={idx}>{issue}</p>
              ))}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || !stockCheck.valid}
            className="w-full py-3 bg-[#218838] text-white text-sm font-semibold rounded-lg hover:bg-[#1B722E] transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {submitting
              ? 'Processing Order...'
              : form.paymentMethod === 'cod'
                ? `Place COD Order · ${formatLKR(cartTotals.total)}`
                : `Pay Securely via ${form.gateway} · ${formatLKR(cartTotals.total)}`}
          </button>
        </aside>
      </form>
    </main>
  );
};
