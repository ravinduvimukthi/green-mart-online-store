import React, { useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import type { Order, OrderStatus, PaymentStatus, StoreNotification } from '../../types/store';
import { ALL_ORDER_STATUSES, buildCsvExport, formatLKR, getAllowedAdminPaymentStatuses } from '../../utils/commerce';

export const AdminOrders: React.FC = () => {
  const { orders, updateOrderStatus, updateOrderDelivery } = useStore();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [dateFilter, setDateFilter] = useState<string>('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [deliveryDraft, setDeliveryDraft] = useState({
    addressLine: '',
    city: '',
    postalCode: '',
    instructions: '',
  });

  const selected: Order | null = selectedId
    ? orders.find((o) => o.id === selectedId) || null
    : null;

  const openOrder = (order: Order) => {
    setSelectedId(order.id);
    setDeliveryDraft({
      addressLine: order.addressLine,
      city: order.city,
      postalCode: order.postalCode,
      instructions: order.instructions,
    });
  };

  const visible = orders.filter((o) => {
    if (statusFilter !== 'all' && o.status !== statusFilter) return false;
    if (dateFilter && o.createdAt.slice(0, 10) !== dateFilter) return false;
    return `${o.orderNumber} ${o.customerName} ${o.city}`
      .toLowerCase()
      .includes(search.trim().toLowerCase());
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search order # or customer..."
          className="w-full sm:w-64 px-3.5 py-2 text-sm bg-white border border-[#CEDFD3] rounded-lg"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 text-sm bg-white border border-[#CEDFD3] rounded-lg"
        >
          <option value="all">All Statuses</option>
          {ALL_ORDER_STATUSES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          aria-label="Filter orders by date"
          className="px-3 py-2 text-sm bg-white border border-[#CEDFD3] rounded-lg"
        />
        {dateFilter && (
          <button
            type="button"
            onClick={() => setDateFilter('')}
            className="text-xs text-[#218838] hover:underline cursor-pointer"
          >
            Clear date
          </button>
        )}
      </div>

      <div className="bg-white border border-[#DCE8E0] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#F4F9F5] border-b border-[#DCE8E0] text-xs font-semibold text-[#14532D]">
              <tr>
                <th className="px-4 py-3">Order #</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">City</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFF5F1]">
              {visible.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-sm text-[#5B7465]">
                    No orders match the current filters.
                  </td>
                </tr>
              ) : (
                visible.map((o) => (
                  <tr key={o.id}>
                    <td className="px-4 py-3 font-mono font-semibold text-[#14532D]">
                      {o.orderNumber}
                    </td>
                    <td className="px-4 py-3">
                      {o.customerName}
                      <span className="block text-xs text-[#5B7465]">{o.paymentStatus}</span>
                    </td>
                    <td className="px-4 py-3 text-[#4A6353]">{o.city}</td>
                    <td className="px-4 py-3 font-mono tabular-nums">{formatLKR(o.total)}</td>
                    <td className="px-4 py-3">
                      <select
                        aria-label={`Order status for ${o.orderNumber}`}
                        value={o.status}
                        onChange={(e) => updateOrderStatus(o.id, e.target.value as OrderStatus)}
                        className="px-2.5 py-1 text-xs border border-[#CEDFD3] rounded-md bg-white"
                      >
                        {ALL_ORDER_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => openOrder(o)}
                        className="text-xs font-medium text-[#218838] hover:underline cursor-pointer"
                      >
                        Invoice
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selected && (
        <section className="bg-white border border-[#DCE8E0] rounded-xl p-6 space-y-5">
          <div className="flex items-start justify-between gap-4 border-b border-[#E6EFE9] pb-4">
            <div>
              <h3 className="font-display text-lg font-bold text-[#0F2617]">
                Invoice {selected.orderNumber}
              </h3>
              <p className="text-xs text-[#5B7465]">
                {selected.customerName} · {selected.addressLine}, {selected.city} {selected.postalCode}
              </p>
            </div>
            <div className="flex gap-2 no-print">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#CEDFD3] rounded-md cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                Print
              </button>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="px-3 py-1.5 text-xs text-[#4A6353] cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>

          <div className="space-y-2 text-sm">
            {selected.items.map((it, i) => (
              <div key={i} className="flex justify-between">
                <span>
                  {it.productName} × {it.quantity}
                </span>
                <span className="font-mono tabular-nums">{formatLKR(it.lineTotal)}</span>
              </div>
            ))}
            <div className="flex justify-between pt-3 border-t border-[#E6EFE9] font-bold text-[#14532D]">
              <span>Total ({selected.paymentStatus})</span>
              <span className="font-mono tabular-nums">{formatLKR(selected.total)}</span>
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void updateOrderDelivery(selected.id, deliveryDraft);
            }}
            className="pt-4 border-t border-[#E6EFE9] space-y-3 no-print"
          >
            <h4 className="font-display text-sm font-semibold text-[#0F2617]">
              Update Delivery Information
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <input
                type="text"
                required
                placeholder="Street address"
                value={deliveryDraft.addressLine}
                onChange={(e) =>
                  setDeliveryDraft({ ...deliveryDraft, addressLine: e.target.value })
                }
                className="sm:col-span-2 px-3 py-2 text-xs border border-[#CEDFD3] rounded-lg"
              />
              <input
                type="text"
                required
                placeholder="City"
                value={deliveryDraft.city}
                onChange={(e) => setDeliveryDraft({ ...deliveryDraft, city: e.target.value })}
                className="px-3 py-2 text-xs border border-[#CEDFD3] rounded-lg"
              />
              <input
                type="text"
                required
                placeholder="Postal code"
                value={deliveryDraft.postalCode}
                onChange={(e) =>
                  setDeliveryDraft({ ...deliveryDraft, postalCode: e.target.value })
                }
                className="px-3 py-2 text-xs font-mono border border-[#CEDFD3] rounded-lg"
              />
              <input
                type="text"
                placeholder="Delivery instructions"
                value={deliveryDraft.instructions}
                onChange={(e) =>
                  setDeliveryDraft({ ...deliveryDraft, instructions: e.target.value })
                }
                className="sm:col-span-2 lg:col-span-3 px-3 py-2 text-xs border border-[#CEDFD3] rounded-lg"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-[#14532D] text-white text-xs font-semibold rounded-lg hover:bg-[#0F3F22] cursor-pointer"
              >
                Save Delivery Info
              </button>
            </div>
          </form>
        </section>
      )}
    </div>
  );
};

export const AdminPayments: React.FC = () => {
  const { payments, updatePaymentStatus } = useStore();
  const [search, setSearch] = useState('');
  const [methodFilter, setMethodFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [dateFilter, setDateFilter] = useState<string>('');

  const visible = payments.filter((p) => {
    if (methodFilter !== 'all' && p.method !== methodFilter) return false;
    if (statusFilter !== 'all' && p.status !== statusFilter) return false;
    if (dateFilter && p.createdAt.slice(0, 10) !== dateFilter) return false;
    return `${p.transactionRef} ${p.orderNumber} ${p.customerName}`
      .toLowerCase()
      .includes(search.trim().toLowerCase());
  });

  return (
    <div className="space-y-4">
      <div className="bg-[#F8FCF9] border border-[#DCE8E0] rounded-xl px-4 py-3 text-xs text-[#3F5948]">
        Online card payment confirmations (PayHere and WEBXPAY) require verified payment gateway notifications and cannot be manually flipped from Pending or Failed to Paid. Administrators may record refunds on paid orders and confirm Cash on Delivery settlements.
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search transaction reference..."
          className="w-full sm:w-64 px-3.5 py-2 text-sm bg-white border border-[#CEDFD3] rounded-lg"
        />
        <select
          value={methodFilter}
          onChange={(e) => setMethodFilter(e.target.value)}
          aria-label="Filter payments by method"
          className="px-3 py-2 text-sm bg-white border border-[#CEDFD3] rounded-lg"
        >
          <option value="all">All Methods</option>
          <option value="online_card">Online Card</option>
          <option value="cod">Cash on Delivery</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter payments by status"
          className="px-3 py-2 text-sm bg-white border border-[#CEDFD3] rounded-lg"
        >
          <option value="all">All Statuses</option>
          <option value="Pending">Pending</option>
          <option value="Paid">Paid</option>
          <option value="Failed">Failed</option>
          <option value="Refunded">Refunded</option>
        </select>
        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          aria-label="Filter payments by date"
          className="px-3 py-2 text-sm bg-white border border-[#CEDFD3] rounded-lg"
        />
        {dateFilter && (
          <button
            type="button"
            onClick={() => setDateFilter('')}
            className="text-xs text-[#218838] hover:underline cursor-pointer"
          >
            Clear date
          </button>
        )}
      </div>
      <div className="bg-white border border-[#DCE8E0] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#F4F9F5] border-b border-[#DCE8E0] text-xs font-semibold text-[#14532D]">
              <tr>
                <th className="px-4 py-3">Transaction Ref</th>
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Gateway</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFF5F1]">
              {visible.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-sm text-[#5B7465]">
                    No payment records match these filters.
                  </td>
                </tr>
              ) : (
                visible.map((pay) => {
                  const allowedOptions = getAllowedAdminPaymentStatuses(pay.method, pay.status);
                  const locked = allowedOptions.length <= 1;
                  return (
                    <tr key={pay.id}>
                      <td className="px-4 py-3 font-mono text-xs text-[#14532D]">
                        {pay.transactionRef}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs">{pay.orderNumber}</td>
                      <td className="px-4 py-3">{pay.gateway}</td>
                      <td className="px-4 py-3 font-mono tabular-nums">{formatLKR(pay.amount)}</td>
                      <td className="px-4 py-3">
                        <select
                          aria-label={`Payment status for ${pay.transactionRef}`}
                          value={pay.status}
                          disabled={locked}
                          onChange={(e) =>
                            updatePaymentStatus(pay.id, e.target.value as PaymentStatus)
                          }
                          className="px-2.5 py-1 text-xs border border-[#CEDFD3] rounded-md bg-white disabled:bg-[#F4F7F5] disabled:text-[#6E8577]"
                        >
                          {allowedOptions.map((statusOption) => (
                            <option key={statusOption} value={statusOption}>
                              {statusOption}
                            </option>
                          ))}
                        </select>
                        {pay.method === 'online_card' && pay.status === 'Pending' && (
                          <span className="block text-[11px] text-[#5B7465] mt-1">
                            Awaiting gateway confirmation
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export const AdminCustomers: React.FC = () => {
  const { customers, orders, updateCustomerStatus } = useStore();
  const [search, setSearch] = useState('');
  const [selectedUid, setSelectedUid] = useState<string | null>(null);

  const visible = customers.filter((c) =>
    `${c.displayName} ${c.email}`.toLowerCase().includes(search.trim().toLowerCase())
  );
  const selectedCustomer = customers.find((c) => c.uid === selectedUid) || null;
  const selectedOrders = selectedCustomer
    ? orders.filter((o) => o.userId === selectedCustomer.uid || o.email === selectedCustomer.email)
    : [];

  return (
    <div className="space-y-4">
      <input
        type="search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search customers..."
        className="w-full sm:w-72 px-3.5 py-2 text-sm bg-white border border-[#CEDFD3] rounded-lg"
      />
      <div className="bg-white border border-[#DCE8E0] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#F4F9F5] border-b border-[#DCE8E0] text-xs font-semibold text-[#14532D]">
              <tr>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Orders</th>
                <th className="px-4 py-3">Total Spent</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFF5F1]">
              {visible.map((c) => (
                <tr key={c.uid}>
                  <td className="px-4 py-3">
                    <p className="font-medium text-[#0F2617]">{c.displayName}</p>
                    <p className="text-xs text-[#5B7465]">{c.email}</p>
                  </td>
                  <td className="px-4 py-3 tabular-nums text-[#4A6353]">{c.phone}</td>
                  <td className="px-4 py-3 tabular-nums">{c.totalOrders ?? 0}</td>
                  <td className="px-4 py-3 font-mono tabular-nums">
                    {formatLKR(c.totalSpent ?? 0)}
                  </td>
                  <td className="px-4 py-3 text-right space-x-3 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => setSelectedUid(selectedUid === c.uid ? null : c.uid)}
                      className="text-xs font-medium text-[#14532D] hover:underline cursor-pointer"
                    >
                      {selectedUid === c.uid ? 'Hide Orders' : 'View Orders'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateCustomerStatus(c.uid, c.status === 'active' ? 'suspended' : 'active')
                      }
                      className={`text-xs font-medium cursor-pointer hover:underline ${
                        c.status === 'active' ? 'text-[#218838]' : 'text-[#9B2C2C]'
                      }`}
                    >
                      {c.status === 'active' ? 'Active' : 'Suspended'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {selectedCustomer && (
        <section className="bg-white border border-[#DCE8E0] rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-semibold text-[#0F2617]">
              Order history · {selectedCustomer.displayName}
            </h3>
            <button
              type="button"
              onClick={() => setSelectedUid(null)}
              className="text-xs text-[#4A6353] hover:underline cursor-pointer"
            >
              Close
            </button>
          </div>
          {selectedOrders.length === 0 ? (
            <p className="text-xs text-[#5B7465]">No orders recorded for this customer.</p>
          ) : (
            <div className="divide-y divide-[#EFF5F1] text-sm">
              {selectedOrders.map((o) => (
                <div key={o.id} className="py-2.5 flex items-center justify-between gap-4">
                  <div>
                    <span className="font-mono font-semibold text-[#14532D]">{o.orderNumber}</span>
                    <span className="text-xs text-[#5B7465] ml-2">
                      {new Date(o.createdAt).toLocaleDateString('en-LK')} · {o.status}
                    </span>
                  </div>
                  <span className="font-mono tabular-nums text-xs font-medium">
                    {formatLKR(o.total)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
};

export const AdminCoupons: React.FC = () => {
  const { coupons, saveCoupon, deleteCoupon } = useStore();
  const [form, setForm] = useState({
    code: '',
    type: 'percentage' as 'percentage' | 'fixed',
    value: 10,
    minOrderAmount: 2500,
    usageLimit: 100,
    startsAt: '',
    expiresAt: '2027-12-31',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.code.trim()) return;
    await saveCoupon({
      id: form.code.toUpperCase(),
      code: form.code.toUpperCase(),
      type: form.type,
      value: Number(form.value),
      minOrderAmount: Number(form.minOrderAmount),
      usageLimit: Number(form.usageLimit),
      usedCount: 0,
      ...(form.startsAt ? { startsAt: `${form.startsAt}T00:00:00Z` } : {}),
      expiresAt: `${form.expiresAt}T23:59:59Z`,
      active: true,
    });
    setForm({ ...form, code: '', startsAt: '' });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-7 bg-white border border-[#DCE8E0] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#F4F9F5] border-b border-[#DCE8E0] text-xs font-semibold text-[#14532D]">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Discount</th>
                <th className="px-4 py-3">Validity</th>
                <th className="px-4 py-3">Used</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFF5F1]">
              {coupons.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-3">
                    <span className="font-mono font-semibold text-[#14532D]">{c.code}</span>
                    <span className="block text-xs text-[#5B7465] tabular-nums">
                      Min {formatLKR(c.minOrderAmount)}
                    </span>
                  </td>
                  <td className="px-4 py-3 tabular-nums">
                    {c.type === 'percentage' ? `${c.value}%` : formatLKR(c.value)}
                  </td>
                  <td className="px-4 py-3 text-xs text-[#4A6353] tabular-nums whitespace-nowrap">
                    {c.startsAt ? `${c.startsAt.slice(0, 10)} → ` : 'Until '}
                    {c.expiresAt.slice(0, 10)}
                  </td>
                  <td className="px-4 py-3 tabular-nums text-xs">
                    {c.usedCount}/{c.usageLimit}
                  </td>
                  <td className="px-4 py-3 text-right space-x-3 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => saveCoupon({ ...c, active: !c.active })}
                      className={`text-xs font-medium cursor-pointer hover:underline ${
                        c.active ? 'text-[#218838]' : 'text-[#738A7B]'
                      }`}
                    >
                      {c.active ? 'Active' : 'Inactive'}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteCoupon(c.id)}
                      className="text-xs text-[#9B2C2C] hover:underline cursor-pointer"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="lg:col-span-5 bg-white border border-[#DCE8E0] rounded-xl p-6 space-y-3.5"
      >
        <h2 className="font-display text-lg font-semibold text-[#0F2617]">
          Create Discount Coupon
        </h2>
        <input
          type="text"
          required
          placeholder="Code (e.g. HARVEST15)"
          value={form.code}
          onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
          className="w-full px-3.5 py-2 text-sm font-mono border border-[#CEDFD3] rounded-lg"
        />
        <div className="grid grid-cols-2 gap-3">
          <select
            value={form.type}
            onChange={(e) =>
              setForm({ ...form, type: e.target.value as 'percentage' | 'fixed' })
            }
            className="px-3 py-2 text-sm border border-[#CEDFD3] rounded-lg bg-white"
          >
            <option value="percentage">Percentage (%)</option>
            <option value="fixed">Fixed (LKR)</option>
          </select>
          <input
            type="number"
            min={1}
            value={form.value}
            onChange={(e) => setForm({ ...form, value: Number(e.target.value) })}
            className="px-3 py-2 text-sm font-mono border border-[#CEDFD3] rounded-lg"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <input
            type="number"
            min={0}
            placeholder="Min order"
            value={form.minOrderAmount}
            onChange={(e) => setForm({ ...form, minOrderAmount: Number(e.target.value) })}
            className="px-3 py-2 text-sm font-mono border border-[#CEDFD3] rounded-lg"
          />
          <input
            type="number"
            min={1}
            placeholder="Usage limit"
            value={form.usageLimit}
            onChange={(e) => setForm({ ...form, usageLimit: Number(e.target.value) })}
            className="px-3 py-2 text-sm font-mono border border-[#CEDFD3] rounded-lg"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="coupon-start" className="block text-[11px] text-[#5B7465] mb-1">
              Start date (optional)
            </label>
            <input
              id="coupon-start"
              type="date"
              value={form.startsAt}
              onChange={(e) => setForm({ ...form, startsAt: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#CEDFD3] rounded-lg"
            />
          </div>
          <div>
            <label htmlFor="coupon-end" className="block text-[11px] text-[#5B7465] mb-1">
              Expiry date
            </label>
            <input
              id="coupon-end"
              type="date"
              required
              value={form.expiresAt}
              onChange={(e) => setForm({ ...form, expiresAt: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#CEDFD3] rounded-lg"
            />
          </div>
        </div>
        <button
          type="submit"
          className="w-full py-2.5 bg-[#218838] text-white text-sm font-semibold rounded-lg hover:bg-[#1B722E] cursor-pointer"
        >
          Save Coupon
        </button>
      </form>
    </div>
  );
};

export const AdminReviews: React.FC = () => {
  const { reviews, products, updateReviewStatus, deleteReview } = useStore();
  const [filter, setFilter] = useState<'all' | 'reported' | 'hidden'>('all');

  const visible = reviews.filter((r) => {
    if (filter === 'reported') return Boolean(r.reported);
    if (filter === 'hidden') return r.status === 'hidden';
    return true;
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-xs">
        {(['all', 'reported', 'hidden'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilter(tab)}
            className={`px-3.5 py-1.5 rounded-lg font-medium capitalize cursor-pointer ${
              filter === tab
                ? 'bg-[#14532D] text-white'
                : 'bg-white border border-[#DCE8E0] text-[#3F5948]'
            }`}
          >
            {tab}
            {tab === 'reported' ? ` (${reviews.filter((r) => r.reported).length})` : ''}
          </button>
        ))}
      </div>

      <div className="bg-white border border-[#DCE8E0] rounded-xl divide-y divide-[#EFF5F1]">
        {visible.length === 0 ? (
          <p className="p-6 text-sm text-[#5B7465]">No reviews match this filter.</p>
        ) : (
          visible.map((r) => {
            const prodName = products.find((p) => p.id === r.productId)?.name || r.productId;
            return (
              <div key={r.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-[#0F2617]">
                    {prodName}{' '}
                    <span className="text-[#5B7465] font-normal">
                      · {r.authorName} · {r.rating}/5
                      {r.reported ? ' · Reported' : ''}
                    </span>
                  </p>
                  <p className="text-sm text-[#314A3B] mt-1">{r.comment}</p>
                </div>
                <div className="flex items-center gap-3 text-xs shrink-0">
                  <span className="font-medium capitalize text-[#4A6353]">{r.status}</span>
                  <button
                    type="button"
                    onClick={() => updateReviewStatus(r.id, 'approved')}
                    className="font-medium text-[#218838] hover:underline cursor-pointer"
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => updateReviewStatus(r.id, 'hidden')}
                    className="font-medium text-[#9A5B13] hover:underline cursor-pointer"
                  >
                    Hide
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteReview(r.id)}
                    className="font-medium text-[#9B2C2C] hover:underline cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export const AdminReports: React.FC = () => {
  const { orders, products, payments } = useStore();

  const downloadFile = (name: string, content: string) => {
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
      <div className="bg-white border border-[#DCE8E0] rounded-xl p-6 space-y-3">
        <h3 className="font-display font-semibold text-[#0F2617]">Sales & Orders Report</h3>
        <p className="text-xs text-[#4A6353] tabular-nums">
          {orders.length} orders recorded with item totals and delivery cities.
        </p>
        <button
          type="button"
          onClick={() =>
            downloadFile(
              'greenmart-orders-report.csv',
              buildCsvExport(
                ['Order', 'Customer', 'City', 'Total LKR', 'Status', 'Payment'],
                orders.map((o) => [o.orderNumber, o.customerName, o.city, o.total, o.status, o.paymentStatus])
              )
            )
          }
          className="inline-flex items-center gap-2 px-4 py-2 bg-[#218838] text-white text-xs font-semibold rounded-lg cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          Export CSV
        </button>
      </div>

      <div className="bg-white border border-[#DCE8E0] rounded-xl p-6 space-y-3">
        <h3 className="font-display font-semibold text-[#0F2617]">Inventory Valuation</h3>
        <p className="text-xs text-[#4A6353] tabular-nums">
          {products.length} catalog SKUs with stock counts and pricing.
        </p>
        <button
          type="button"
          onClick={() =>
            downloadFile(
              'greenmart-inventory-report.csv',
              buildCsvExport(
                ['SKU', 'Name', 'Category', 'Price LKR', 'Stock', 'Sold'],
                products.map((p) => [p.id, p.name, p.categoryId, p.price, p.stock, p.soldCount])
              )
            )
          }
          className="inline-flex items-center gap-2 px-4 py-2 bg-[#218838] text-white text-xs font-semibold rounded-lg cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          Export CSV
        </button>
      </div>

      <div className="bg-white border border-[#DCE8E0] rounded-xl p-6 space-y-3">
        <h3 className="font-display font-semibold text-[#0F2617]">Payments Audit Report</h3>
        <p className="text-xs text-[#4A6353] tabular-nums">
          {payments.length} gateway transaction references (PayHere, WEBXPAY, COD).
        </p>
        <button
          type="button"
          onClick={() =>
            downloadFile(
              'greenmart-payments-report.csv',
              buildCsvExport(
                ['Ref', 'Order', 'Gateway', 'Amount LKR', 'Status'],
                payments.map((p) => [p.transactionRef, p.orderNumber, p.gateway, p.amount, p.status])
              )
            )
          }
          className="inline-flex items-center gap-2 px-4 py-2 bg-[#218838] text-white text-xs font-semibold rounded-lg cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          Export CSV
        </button>
      </div>
    </div>
  );
};

export const AdminNotifications: React.FC = () => {
  const { notifications, createNotification } = useStore();
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [type, setType] = useState<StoreNotification['type']>('promo');

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) return;
    await createNotification(title, message, type);
    setTitle('');
    setMessage('');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-7 bg-white border border-[#DCE8E0] rounded-xl divide-y divide-[#EFF5F1]">
        {notifications.map((n) => (
          <div key={n.id} className="p-4">
            <p className="text-sm font-semibold text-[#0F2617]">{n.title}</p>
            <p className="text-xs text-[#4A6353] mt-0.5">{n.message}</p>
            <p className="text-xs text-[#738A7B] mt-1 capitalize">
              {n.type} · {new Date(n.createdAt).toLocaleDateString('en-LK')}
            </p>
          </div>
        ))}
      </div>

      <form
        onSubmit={handleSend}
        className="lg:col-span-5 bg-white border border-[#DCE8E0] rounded-xl p-6 space-y-3.5"
      >
        <h3 className="font-display text-lg font-semibold text-[#0F2617]">
          Broadcast Notification
        </h3>
        <select
          value={type}
          onChange={(e) => setType(e.target.value as StoreNotification['type'])}
          className="w-full px-3.5 py-2 text-sm border border-[#CEDFD3] rounded-lg bg-white"
        >
          <option value="promo">Promotional</option>
          <option value="order">Order Update</option>
          <option value="payment">Payment Notice</option>
          <option value="stock">Low-Stock Alert</option>
        </select>
        <input
          type="text"
          required
          placeholder="Notification title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full px-3.5 py-2 text-sm border border-[#CEDFD3] rounded-lg"
        />
        <textarea
          rows={3}
          required
          placeholder="Message body"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className="w-full px-3.5 py-2 text-sm border border-[#CEDFD3] rounded-lg"
        />
        <button
          type="submit"
          className="w-full py-2.5 bg-[#218838] text-white text-sm font-semibold rounded-lg cursor-pointer"
        >
          Send Notification
        </button>
      </form>
    </div>
  );
};

export const AdminSettings: React.FC = () => {
  const {
    settings,
    updateStoreSettings,
    seedCatalogToFirestore,
    isAdmin,
    userProfile,
    firebaseUser,
    updateProfile,
    inventoryLogs,
    orders,
    payments,
    subscribers,
  } = useStore();
  const [form, setForm] = useState(settings);
  const [adminName, setAdminName] = useState(userProfile?.displayName || firebaseUser?.displayName || '');
  const [adminPhone, setAdminPhone] = useState(userProfile?.phone || '');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateStoreSettings(form);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateProfile({ displayName: adminName, phone: adminPhone });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <form
        onSubmit={handleSave}
        className="lg:col-span-7 bg-white border border-[#DCE8E0] rounded-xl p-6 space-y-4"
      >
        <h2 className="font-display text-lg font-semibold text-[#0F2617]">
          Store Configuration
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input
            type="text"
            value={form.storeName}
            onChange={(e) => setForm({ ...form, storeName: e.target.value })}
            placeholder="Store name"
            className="px-3.5 py-2 text-sm border border-[#CEDFD3] rounded-lg"
          />
          <input
            type="text"
            value={form.tagline}
            onChange={(e) => setForm({ ...form, tagline: e.target.value })}
            placeholder="Tagline"
            className="px-3.5 py-2 text-sm border border-[#CEDFD3] rounded-lg"
          />
          <input
            type="tel"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            placeholder="Contact phone"
            className="px-3.5 py-2 text-sm border border-[#CEDFD3] rounded-lg"
          />
          <input
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            placeholder="Support email"
            className="px-3.5 py-2 text-sm border border-[#CEDFD3] rounded-lg"
          />
          <input
            type="number"
            min={0}
            value={form.deliveryFee}
            onChange={(e) => setForm({ ...form, deliveryFee: Number(e.target.value) })}
            placeholder="Delivery fee (LKR)"
            className="px-3.5 py-2 text-sm font-mono border border-[#CEDFD3] rounded-lg"
          />
          <input
            type="number"
            min={0}
            value={form.freeDeliveryThreshold}
            onChange={(e) => setForm({ ...form, freeDeliveryThreshold: Number(e.target.value) })}
            placeholder="Free delivery threshold (LKR)"
            className="px-3.5 py-2 text-sm font-mono border border-[#CEDFD3] rounded-lg"
          />
          <input
            type="text"
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            placeholder="Store address"
            className="sm:col-span-2 px-3.5 py-2 text-sm border border-[#CEDFD3] rounded-lg"
          />
        </div>

        <label className="inline-flex items-center gap-2 text-xs text-[#3F5948]">
          <input
            type="checkbox"
            checked={form.payhereSandboxEnabled}
            onChange={(e) => setForm({ ...form, payhereSandboxEnabled: e.target.checked })}
            className="accent-[#218838]"
          />
          Enable PayHere / WEBXPAY sandbox checkout mode
        </label>

        <div className="pt-2 flex flex-wrap items-center gap-3">
          <button
            type="submit"
            className="px-5 py-2.5 bg-[#218838] text-white text-sm font-semibold rounded-lg hover:bg-[#1B722E] cursor-pointer"
          >
            Save Settings
          </button>
          {isAdmin && (
            <button
              type="button"
              onClick={seedCatalogToFirestore}
              className="px-4 py-2.5 border border-[#CEDFD3] text-[#14532D] text-sm font-medium rounded-lg hover:bg-[#F0FDF4] cursor-pointer"
            >
              Sync Catalog to Cloud
            </button>
          )}
        </div>
      </form>

      <div className="lg:col-span-5 space-y-6">
        <form
          onSubmit={handleSaveProfile}
          className="bg-white border border-[#DCE8E0] rounded-xl p-6 space-y-3.5"
        >
          <h2 className="font-display text-lg font-semibold text-[#0F2617]">
            Admin Profile
          </h2>
          <input
            type="text"
            required
            placeholder="Administrator name"
            value={adminName}
            onChange={(e) => setAdminName(e.target.value)}
            className="w-full px-3.5 py-2 text-sm border border-[#CEDFD3] rounded-lg"
          />
          <input
            type="tel"
            placeholder="Contact phone"
            value={adminPhone}
            onChange={(e) => setAdminPhone(e.target.value)}
            className="w-full px-3.5 py-2 text-sm border border-[#CEDFD3] rounded-lg"
          />
          <p className="text-xs text-[#5B7465]">
            Password and 2-step security settings are managed through your Google Account.
          </p>
          <button
            type="submit"
            className="px-5 py-2 bg-[#14532D] text-white text-sm font-semibold rounded-lg hover:bg-[#0F3F22] cursor-pointer"
          >
            Update Profile
          </button>
        </form>

        <section className="bg-white border border-[#DCE8E0] rounded-xl p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#0F2617]">
            Store Activity Summary
          </h2>
          <dl className="grid grid-cols-3 gap-3 text-center border-b border-[#EFF5F1] pb-4">
            <div>
              <dt className="text-[11px] text-[#5B7465]">Orders</dt>
              <dd className="font-mono text-base font-bold text-[#14532D] tabular-nums">
                {orders.length}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] text-[#5B7465]">Failed Pay</dt>
              <dd className="font-mono text-base font-bold text-[#9A5B13] tabular-nums">
                {payments.filter((p) => p.status === 'Failed').length}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] text-[#5B7465]">Subscribers</dt>
              <dd className="font-mono text-base font-bold text-[#14532D] tabular-nums">
                {subscribers.length}
              </dd>
            </div>
          </dl>
          <div className="divide-y divide-[#EFF5F1] text-xs">
            {inventoryLogs.slice(0, 4).map((log) => (
              <div key={log.id} className="py-2 flex items-center justify-between gap-3">
                <span className="truncate text-[#314A3B]">
                  {log.productName} <span className="text-[#5B7465]">· {log.reason}</span>
                </span>
                <span className="font-mono tabular-nums text-[#14532D] shrink-0">
                  {log.delta >= 0 ? `+${log.delta}` : log.delta}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
