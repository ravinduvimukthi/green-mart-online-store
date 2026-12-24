import React from 'react';
import { CheckCircle2, Printer, XCircle } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatLKR } from '../utils/commerce';

export const PaymentResultPage: React.FC = () => {
  const { lastOrderResult, navigate, settings } = useStore();

  if (!lastOrderResult) {
    return (
      <main className="max-w-3xl mx-auto px-4 py-20 text-center">
        <div className="bg-white border border-[#DCE8E0] rounded-2xl p-10">
          <h1 className="font-display text-2xl font-bold text-[#0F2617]">
            No recent order found
          </h1>
          <button
            type="button"
            onClick={() => navigate('shop')}
            className="mt-6 px-6 py-2.5 bg-[#218838] text-white text-sm font-semibold rounded-lg hover:bg-[#1B722E] cursor-pointer"
          >
            Return to Shop
          </button>
        </div>
      </main>
    );
  }

  const { order, success, gateway } = lastOrderResult;

  return (
    <main className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
      <div className="bg-white border border-[#DCE8E0] rounded-2xl p-6 sm:p-10 space-y-6">
        <div className="flex flex-col items-center text-center pb-6 border-b border-[#E6EFE9]">
          {success ? (
            <CheckCircle2 className="w-12 h-12 text-[#218838] mb-3" strokeWidth={1.7} />
          ) : (
            <XCircle className="w-12 h-12 text-[#9B2C2C] mb-3" strokeWidth={1.7} />
          )}
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F2617]">
            {success
              ? order.paymentMethod === 'cod'
                ? `Order ${order.orderNumber} Placed`
                : `Order ${order.orderNumber} Awaiting Gateway Verification`
              : `Payment Failed for ${order.orderNumber}`}
          </h1>
          <p className="text-sm text-[#4A6353] mt-2 max-w-lg">
            {success
              ? order.paymentMethod === 'cod'
                ? 'Your Cash on Delivery order has been placed and queued for packing.'
                : `Your ${gateway} transaction reference (${order.paymentRef}) has been recorded as Pending until confirmed by a verified payment gateway notification.`
              : `The ${gateway} transaction could not be completed. Your cart items remain saved so you can retry safely.`}
          </p>
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm pb-6 border-b border-[#E6EFE9]">
          <div>
            <dt className="text-xs text-[#5B7465]">Order Number</dt>
            <dd className="font-mono font-semibold text-[#14532D] mt-0.5">{order.orderNumber}</dd>
          </div>
          <div>
            <dt className="text-xs text-[#5B7465]">Payment Reference</dt>
            <dd className="font-mono font-semibold text-[#0F2617] mt-0.5">{order.paymentRef}</dd>
          </div>
          <div>
            <dt className="text-xs text-[#5B7465]">Payment Method & Status</dt>
            <dd className="font-medium text-[#0F2617] mt-0.5">
              {gateway} · {order.paymentStatus}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#5B7465]">Delivery Address</dt>
            <dd className="font-medium text-[#0F2617] mt-0.5">
              {order.addressLine}, {order.city} {order.postalCode}
            </dd>
          </div>
        </dl>

        <div className="space-y-2 text-sm">
          <p className="font-display font-semibold text-[#0F2617] mb-2">
            Invoice Summary — {settings.storeName}
          </p>
          {order.items.map((item, idx) => (
            <div key={idx} className="flex justify-between text-[#314A3B]">
              <span>
                {item.productName} × {item.quantity} ({item.unitLabel})
              </span>
              <span className="font-mono tabular-nums">{formatLKR(item.lineTotal)}</span>
            </div>
          ))}
          <div className="flex justify-between pt-3 mt-3 border-t border-[#E6EFE9] font-bold text-[#14532D] text-base">
            <span>Total ({order.paymentStatus})</span>
            <span className="font-mono tabular-nums">{formatLKR(order.total)}</span>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 pt-4 no-print">
          {success ? (
            <>
              <button
                type="button"
                onClick={() => navigate('tracking', { trackingCode: order.orderNumber })}
                className="px-5 py-2.5 bg-[#218838] text-white text-sm font-semibold rounded-lg hover:bg-[#1B722E] cursor-pointer"
              >
                Track This Order
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 px-5 py-2.5 border border-[#CEDFD3] text-[#14532D] text-sm font-medium rounded-lg hover:bg-[#F0FDF4] cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                Print Invoice
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => navigate('checkout')}
              className="px-5 py-2.5 bg-[#218838] text-white text-sm font-semibold rounded-lg hover:bg-[#1B722E] cursor-pointer"
            >
              Retry Checkout
            </button>
          )}
          <button
            type="button"
            onClick={() => navigate('shop')}
            className="px-5 py-2.5 text-sm font-medium text-[#3F5948] hover:text-[#14532D] cursor-pointer"
          >
            Continue Shopping
          </button>
        </div>
      </div>
    </main>
  );
};
