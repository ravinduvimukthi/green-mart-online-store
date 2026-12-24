import React, { useEffect, useState } from 'react';
import { Check, Search } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { Order } from '../types/store';
import { formatLKR, ORDER_TIMELINE_STEPS } from '../utils/commerce';

export const OrderTrackingPage: React.FC = () => {
  const { orders, trackingLookupCode, findOrderForTracking } = useStore();
  const [inputCode, setInputCode] = useState(trackingLookupCode || 'GM-1042');
  const [tracked, setTracked] = useState<Order | null>(null);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);

  const performLookup = async (code: string) => {
    const clean = code.trim().toUpperCase();
    if (!clean) return;
    setLoading(true);
    setSearched(true);
    try {
      const found = await findOrderForTracking(clean);
      setTracked(found);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const initial = trackingLookupCode || 'GM-1042';
    setInputCode(initial);
    void performLookup(initial);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trackingLookupCode]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void performLookup(inputCode);
  };

  const currentIdx = tracked ? ORDER_TIMELINE_STEPS.indexOf(tracked.status) : -1;

  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold text-[#0F2617] tracking-tight">
          Track Your Order
        </h1>
        <p className="text-sm text-[#4A6353] mt-1">
          Enter your Green Mart order number (e.g. GM-1042) to see live delivery progress.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white border border-[#DCE8E0] rounded-xl p-5 flex flex-col sm:flex-row gap-3">
        <label htmlFor="tracking-code" className="sr-only">
          Order number
        </label>
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#5B7465] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="tracking-code"
            type="text"
            value={inputCode}
            onChange={(e) => setInputCode(e.target.value.toUpperCase())}
            placeholder="GM-1042"
            className="w-full pl-10 pr-4 py-2.5 text-sm font-mono border border-[#CEDFD3] rounded-lg focus:outline-none focus:border-[#218838]"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="px-6 py-2.5 bg-[#218838] text-white text-sm font-semibold rounded-lg hover:bg-[#1B722E] cursor-pointer whitespace-nowrap"
        >
          {loading ? 'Searching...' : 'Track Order'}
        </button>
      </form>

      <div className="flex flex-wrap items-center gap-3 text-xs text-[#5B7465]">
        <span>Recent sample orders:</span>
        {orders.slice(0, 4).map((ord) => (
          <button
            key={ord.id}
            type="button"
            onClick={() => {
              setInputCode(ord.orderNumber);
              void performLookup(ord.orderNumber);
            }}
            className="font-mono font-medium text-[#218838] hover:underline cursor-pointer"
          >
            {ord.orderNumber}
          </button>
        ))}
      </div>

      {searched && !tracked && !loading && (
        <div className="bg-white border border-[#DCE8E0] rounded-xl p-8 text-center">
          <h2 className="font-display text-lg font-semibold text-[#0F2617]">
            Order not found
          </h2>
          <p className="text-sm text-[#4A6353] mt-1">
            We couldn’t find an order matching <span className="font-mono">{inputCode}</span>. Please check your confirmation receipt and try again.
          </p>
        </div>
      )}

      {tracked && (
        <div className="bg-white border border-[#DCE8E0] rounded-2xl p-6 sm:p-8 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#E6EFE9]">
            <div>
              <p className="text-xs text-[#5B7465]">Order Number</p>
              <h2 className="font-mono text-2xl font-bold text-[#14532D] mt-0.5">
                {tracked.orderNumber}
              </h2>
            </div>
            <div className="sm:text-right">
              <p className="text-xs text-[#5B7465]">Current Status</p>
              <p
                className={`text-sm font-semibold mt-0.5 ${
                  tracked.status === 'Cancelled' ? 'text-[#9B2C2C]' : 'text-[#218838]'
                }`}
              >
                {tracked.status} · Payment {tracked.paymentStatus}
              </p>
            </div>
          </div>

          {tracked.status === 'Cancelled' ? (
            <div className="p-4 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#991B1B]">
              This order was cancelled. Eligible inventory items have been returned to stock.
            </div>
          ) : (
            <ol className="grid grid-cols-1 sm:grid-cols-5 gap-4">
              {ORDER_TIMELINE_STEPS.map((step, idx) => {
                const completed = idx <= currentIdx;
                const isCurrent = idx === currentIdx;
                return (
                  <li key={step} className="flex sm:flex-col items-center sm:text-center gap-3 sm:gap-2">
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center border text-xs font-semibold shrink-0 ${
                        completed
                          ? 'bg-[#218838] border-[#218838] text-white'
                          : 'bg-[#F4F8F5] border-[#CEDFD3] text-[#6B8474]'
                      }`}
                    >
                      {completed ? <Check className="w-4 h-4" /> : idx + 1}
                    </div>
                    <div>
                      <p
                        className={`text-xs font-semibold ${
                          isCurrent ? 'text-[#14532D]' : completed ? 'text-[#243C2E]' : 'text-[#738A7B]'
                        }`}
                      >
                        {step}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}

          <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6 border-t border-[#E6EFE9] text-sm">
            <div>
              <dt className="text-xs text-[#5B7465]">Delivery Destination</dt>
              <dd className="font-medium text-[#0F2617] mt-0.5">
                {tracked.addressLine}, {tracked.city}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#5B7465]">Payment Method</dt>
              <dd className="font-medium text-[#0F2617] mt-0.5">
                {tracked.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Online Card Payment'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#5B7465]">Order Total</dt>
              <dd className="font-mono font-semibold text-[#14532D] tabular-nums mt-0.5">
                {formatLKR(tracked.total)}
              </dd>
            </div>
          </dl>

          {tracked.items.length > 0 && (
            <div className="pt-6 border-t border-[#E6EFE9] space-y-2.5 text-sm">
              <h3 className="font-display font-semibold text-[#0F2617] mb-3">
                Ordered Items
              </h3>
              {tracked.items.map((item, idx) => (
                <div key={idx} className="flex justify-between text-[#314A3B]">
                  <span>
                    {item.productName} × {item.quantity} ({item.unitLabel})
                  </span>
                  <span className="font-mono tabular-nums">{formatLKR(item.lineTotal)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </main>
  );
};
