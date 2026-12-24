import React, { useEffect, useState } from 'react';
import { Lock, Printer, Trash2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { AccountTab, Order } from '../types/store';
import { formatLKR, getPostLoginRoute } from '../utils/commerce';
import { ProductCard } from '../components/ProductCard';

export const AccountPage: React.FC = () => {
  const {
    accountTab,
    setAccountTab,
    firebaseUser,
    userProfile,
    isAdmin,
    effectiveRole,
    signInWithGoogle,
    signOutUser,
    updateProfile,
    customerOrders,
    customerPayments,
    wishlist,
    products,
    addresses,
    saveAddress,
    deleteAddress,
    customerNotifications,
    markNotificationRead,
    cancelCustomerOrder,
    retryFailedPayment,
    navigate,
  } = useStore();

  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [profileName, setProfileName] = useState(userProfile?.displayName || '');
  const [profilePhone, setProfilePhone] = useState(userProfile?.phone || '');

  useEffect(() => {
    setProfileName(userProfile?.displayName || firebaseUser?.displayName || '');
    setProfilePhone(userProfile?.phone || '');
  }, [firebaseUser?.displayName, userProfile?.displayName, userProfile?.phone]);
  const [addrForm, setAddrForm] = useState({
    label: 'Home',
    recipientName: '',
    phone: '',
    addressLine: '',
    city: 'Colombo',
    postalCode: '00700',
    isDefault: false,
  });

  const tabs: { id: AccountTab; label: string }[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'orders', label: 'My Orders' },
    { id: 'wishlist', label: 'Wishlist' },
    { id: 'addresses', label: 'Saved Addresses' },
    { id: 'payments', label: 'Payment History' },
    { id: 'profile', label: 'Profile Settings' },
  ];

  if (!firebaseUser || effectiveRole === 'guest') {
    return (
      <main className="max-w-2xl mx-auto px-4 py-16 text-center">
        <div className="bg-white border border-[#DCE8E0] rounded-2xl p-8 sm:p-10 space-y-5">
          <div className="w-12 h-12 rounded-full bg-[#F0FDF4] text-[#14532D] inline-flex items-center justify-center mx-auto">
            <Lock className="w-5 h-5" />
          </div>
          <h1 className="font-display text-2xl font-bold text-[#0F2617]">
            Customer sign-in required
          </h1>
          <p className="text-sm text-[#4A6353] max-w-md mx-auto leading-relaxed">
            Your personal dashboard, order history, saved addresses, permanent wishlist, and payment receipts are private to registered accounts. Sign in or register with Google to continue.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={async () => {
                const res = await signInWithGoogle();
                if (res.ok) navigate(getPostLoginRoute(res.role));
              }}
              className="px-6 py-2.5 bg-[#218838] text-white text-sm font-semibold rounded-lg hover:bg-[#1B722E] cursor-pointer"
            >
              Sign in / Register with Google
            </button>
            <button
              type="button"
              onClick={() => navigate('shop')}
              className="px-5 py-2.5 border border-[#CEDFD3] text-[#14532D] text-sm font-medium rounded-lg hover:bg-[#F0FDF4] cursor-pointer"
            >
              Browse Shop
            </button>
          </div>
        </div>
      </main>
    );
  }

  const orders = customerOrders;
  const payments = customerPayments;
  const notifications = customerNotifications;

  const wishlistProducts = products.filter((p) => wishlist.includes(p.id));
  const totalSpent = orders
    .filter((o) => o.status !== 'Cancelled')
    .reduce((acc, o) => acc + o.total, 0);

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addrForm.recipientName.trim() || !addrForm.addressLine.trim()) return;
    await saveAddress(addrForm);
    setAddrForm({
      label: 'Home',
      recipientName: '',
      phone: '',
      addressLine: '',
      city: 'Colombo',
      postalCode: '00700',
      isDefault: false,
    });
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#DCE8E0] pb-6">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#0F2617] tracking-tight">
            Customer Account
          </h1>
          <p className="text-sm text-[#4A6353] mt-1">
            Signed in as {firebaseUser.email} {isAdmin ? '· Store Administrator' : '· Customer'}
          </p>
        </div>

        <div className="flex items-center gap-3">
          {isAdmin && (
            <button
              type="button"
              onClick={() => navigate('admin')}
              className="px-4 py-2 text-sm font-medium bg-[#14532D] text-white rounded-lg hover:bg-[#0F3F22] cursor-pointer"
            >
              Admin Dashboard
            </button>
          )}
          <button
            type="button"
            onClick={signOutUser}
            className="px-4 py-2 text-sm font-medium border border-[#CEDFD3] rounded-lg text-[#14532D] hover:bg-white cursor-pointer"
          >
            Sign out
          </button>
        </div>
      </div>

      {/* Horizontal Tab Bar */}
      <div role="tablist" aria-label="Customer account sections" className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            role="tab"
            type="button"
            aria-selected={accountTab === tab.id}
            onClick={() => setAccountTab(tab.id)}
            className={`px-4 py-2 text-sm font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              accountTab === tab.id
                ? 'bg-[#14532D] text-white'
                : 'bg-white border border-[#DCE8E0] text-[#3F5948] hover:text-[#14532D]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Overview */}
      {accountTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="bg-white border border-[#DCE8E0] rounded-xl p-5">
              <p className="text-xs text-[#5B7465]">Total Orders</p>
              <p className="font-mono text-2xl font-bold text-[#14532D] tabular-nums mt-1">
                {orders.length}
              </p>
            </div>
            <div className="bg-white border border-[#DCE8E0] rounded-xl p-5">
              <p className="text-xs text-[#5B7465]">Active Deliveries</p>
              <p className="font-mono text-2xl font-bold text-[#14532D] tabular-nums mt-1">
                {orders.filter((o) => o.status !== 'Delivered' && o.status !== 'Cancelled').length}
              </p>
            </div>
            <div className="bg-white border border-[#DCE8E0] rounded-xl p-5">
              <p className="text-xs text-[#5B7465]">Saved Wishlist Items</p>
              <p className="font-mono text-2xl font-bold text-[#14532D] tabular-nums mt-1">
                {wishlistProducts.length}
              </p>
            </div>
            <div className="bg-white border border-[#DCE8E0] rounded-xl p-5">
              <p className="text-xs text-[#5B7465]">Total Spent</p>
              <p className="font-mono text-xl font-bold text-[#14532D] tabular-nums mt-1">
                {formatLKR(totalSpent)}
              </p>
            </div>
          </div>

          <section className="bg-white border border-[#DCE8E0] rounded-xl p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-[#0F2617]">
              Recent Notifications
            </h2>
            {notifications.length === 0 ? (
              <p className="text-sm text-[#5B7465]">No notifications yet.</p>
            ) : (
              <div className="divide-y divide-[#EFF5F1]">
                {notifications.slice(0, 5).map((n) => (
                  <div key={n.id} className="py-3 flex items-start justify-between gap-4">
                    <div>
                      <p className="text-sm font-medium text-[#0F2617]">{n.title}</p>
                      <p className="text-xs text-[#4A6353] mt-0.5">{n.message}</p>
                    </div>
                    {!n.read && (
                      <button
                        type="button"
                        onClick={() => markNotificationRead(n.id)}
                        className="text-xs font-medium text-[#218838] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Mark read
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Orders */}
      {accountTab === 'orders' && (
        <div className="space-y-5">
          <section className="bg-white border border-[#DCE8E0] rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#F4F9F5] border-b border-[#DCE8E0] text-xs font-semibold text-[#14532D]">
                  <tr>
                    <th className="px-5 py-3">Order</th>
                    <th className="px-5 py-3">Date</th>
                    <th className="px-5 py-3">Items</th>
                    <th className="px-5 py-3">Total</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFF5F1]">
                  {orders.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-8 text-center text-sm text-[#5B7465]">
                        You have not placed any orders yet.
                      </td>
                    </tr>
                  ) : (
                    orders.map((order) => (
                      <tr key={order.id} className="hover:bg-[#FAFDFB]">
                        <td className="px-5 py-3.5 font-mono font-semibold text-[#14532D]">
                          {order.orderNumber}
                        </td>
                        <td className="px-5 py-3.5 text-[#4A6353] tabular-nums whitespace-nowrap">
                          {new Date(order.createdAt).toLocaleDateString('en-LK')}
                        </td>
                        <td className="px-5 py-3.5 tabular-nums">{order.itemCount}</td>
                        <td className="px-5 py-3.5 font-mono tabular-nums font-medium">
                          {formatLKR(order.total)}
                        </td>
                        <td className="px-5 py-3.5 text-xs font-medium text-[#14532D]">
                          {order.status} · {order.paymentStatus}
                        </td>
                        <td className="px-5 py-3.5 text-right space-x-3 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedOrder(selectedOrder?.id === order.id ? null : order)
                            }
                            className="text-xs font-medium text-[#14532D] hover:underline cursor-pointer"
                          >
                            Invoice
                          </button>
                          <button
                            type="button"
                            onClick={() => navigate('tracking', { trackingCode: order.orderNumber })}
                            className="text-xs font-medium text-[#218838] hover:underline cursor-pointer"
                          >
                            Track
                          </button>
                          {order.paymentMethod === 'online_card' && order.paymentStatus === 'Failed' && (
                            <button
                              type="button"
                              onClick={() => void retryFailedPayment(order.id)}
                              className="text-xs font-medium text-[#9A5B13] hover:underline cursor-pointer"
                            >
                              Retry Payment
                            </button>
                          )}
                          {order.status === 'Pending' && (
                            <button
                              type="button"
                              onClick={() => cancelCustomerOrder(order.id)}
                              className="text-xs font-medium text-[#9B2C2C] hover:underline cursor-pointer"
                            >
                              Cancel
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {selectedOrder && (
            <section className="bg-white border border-[#DCE8E0] rounded-xl p-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E6EFE9] pb-4">
                <div>
                  <h2 className="font-display text-lg font-bold text-[#0F2617]">
                    Order Invoice · {selectedOrder.orderNumber}
                  </h2>
                  <p className="text-xs text-[#5B7465] mt-1">
                    {new Date(selectedOrder.createdAt).toLocaleString('en-LK')} · {selectedOrder.status} · {selectedOrder.paymentStatus}
                  </p>
                  <p className="text-xs text-[#314A3B] mt-1">
                    Deliver to: {selectedOrder.customerName}, {selectedOrder.addressLine}, {selectedOrder.city} {selectedOrder.postalCode}
                  </p>
                </div>
                <div className="flex items-center gap-2 no-print">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#CEDFD3] rounded-md text-[#14532D] hover:bg-[#F0FDF4] cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    Print Invoice
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedOrder(null)}
                    className="px-3 py-1.5 text-xs text-[#4A6353] hover:text-[#0F2617] cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>

              <div className="space-y-2 text-sm">
                {selectedOrder.items.map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between gap-4">
                    <span className="text-[#314A3B]">
                      {item.productName} × {item.quantity}{' '}
                      {item.unitLabel ? <span className="text-xs text-[#5B7465]">({item.unitLabel})</span> : null}
                    </span>
                    <span className="font-mono tabular-nums text-[#0F2617]">
                      {formatLKR(item.lineTotal)}
                    </span>
                  </div>
                ))}
              </div>

              <dl className="pt-3 border-t border-[#E6EFE9] space-y-1.5 text-xs text-[#4A6353]">
                <div className="flex justify-between">
                  <dt>Subtotal</dt>
                  <dd className="font-mono tabular-nums">{formatLKR(selectedOrder.subtotal)}</dd>
                </div>
                {selectedOrder.discountAmount > 0 && (
                  <div className="flex justify-between text-[#218838]">
                    <dt>Discount ({selectedOrder.couponCode})</dt>
                    <dd className="font-mono tabular-nums">−{formatLKR(selectedOrder.discountAmount)}</dd>
                  </div>
                )}
                <div className="flex justify-between">
                  <dt>Delivery fee</dt>
                  <dd className="font-mono tabular-nums">
                    {selectedOrder.deliveryFee === 0 ? 'Free' : formatLKR(selectedOrder.deliveryFee)}
                  </dd>
                </div>
                <div className="flex justify-between pt-2 border-t border-[#E6EFE9] text-sm font-bold text-[#14532D]">
                  <dt>Total ({selectedOrder.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Online Card'})</dt>
                  <dd className="font-mono tabular-nums">{formatLKR(selectedOrder.total)}</dd>
                </div>
              </dl>
            </section>
          )}
        </div>
      )}

      {/* Wishlist */}
      {accountTab === 'wishlist' && (
        <div>
          {wishlistProducts.length === 0 ? (
            <div className="bg-white border border-[#DCE8E0] rounded-xl p-12 text-center">
              <p className="text-sm text-[#4A6353] mb-4">Your wishlist is currently empty.</p>
              <button
                type="button"
                onClick={() => navigate('shop')}
                className="px-5 py-2.5 bg-[#218838] text-white text-sm font-medium rounded-lg cursor-pointer"
              >
                Explore Products
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {wishlistProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Saved Addresses */}
      {accountTab === 'addresses' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-4">
            {addresses.map((addr) => (
              <div
                key={addr.id}
                className="bg-white border border-[#DCE8E0] rounded-xl p-5 flex items-start justify-between gap-4"
              >
                <div>
                  <p className="font-display font-semibold text-[#0F2617]">
                    {addr.label}{' '}
                    {addr.isDefault && (
                      <span className="text-xs font-normal text-[#218838] ml-1.5">· Default</span>
                    )}
                  </p>
                  <p className="text-sm text-[#314A3B] mt-1">{addr.recipientName}</p>
                  <p className="text-sm text-[#4A6353]">
                    {addr.addressLine}, {addr.city} {addr.postalCode}
                  </p>
                  <p className="text-xs text-[#5B7465] tabular-nums mt-1">{addr.phone}</p>
                </div>
                <button
                  type="button"
                  onClick={() => deleteAddress(addr.id)}
                  aria-label={`Delete ${addr.label} address`}
                  className="p-2 text-[#6B8474] hover:text-[#9B2C2C] cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleSaveAddress}
            className="lg:col-span-5 bg-white border border-[#DCE8E0] rounded-xl p-6 space-y-3.5"
          >
            <h2 className="font-display text-lg font-semibold text-[#0F2617]">
              Add Delivery Address
            </h2>
            <input
              type="text"
              placeholder="Label (Home, Office)"
              value={addrForm.label}
              onChange={(e) => setAddrForm({ ...addrForm, label: e.target.value })}
              className="w-full px-3.5 py-2 text-sm border border-[#CEDFD3] rounded-lg"
            />
            <input
              type="text"
              required
              placeholder="Recipient name"
              value={addrForm.recipientName}
              onChange={(e) => setAddrForm({ ...addrForm, recipientName: e.target.value })}
              className="w-full px-3.5 py-2 text-sm border border-[#CEDFD3] rounded-lg"
            />
            <input
              type="tel"
              required
              placeholder="Contact number"
              value={addrForm.phone}
              onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })}
              className="w-full px-3.5 py-2 text-sm border border-[#CEDFD3] rounded-lg"
            />
            <input
              type="text"
              required
              placeholder="Street address"
              value={addrForm.addressLine}
              onChange={(e) => setAddrForm({ ...addrForm, addressLine: e.target.value })}
              className="w-full px-3.5 py-2 text-sm border border-[#CEDFD3] rounded-lg"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                required
                placeholder="City"
                value={addrForm.city}
                onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-[#CEDFD3] rounded-lg"
              />
              <input
                type="text"
                required
                placeholder="Postal code"
                value={addrForm.postalCode}
                onChange={(e) => setAddrForm({ ...addrForm, postalCode: e.target.value })}
                className="w-full px-3.5 py-2 text-sm font-mono border border-[#CEDFD3] rounded-lg"
              />
            </div>
            <label className="inline-flex items-center gap-2 text-xs text-[#3F5948]">
              <input
                type="checkbox"
                checked={addrForm.isDefault}
                onChange={(e) => setAddrForm({ ...addrForm, isDefault: e.target.checked })}
                className="rounded accent-[#218838]"
              />
              Set as default delivery address
            </label>
            <button
              type="submit"
              className="w-full py-2.5 bg-[#218838] text-white text-sm font-semibold rounded-lg hover:bg-[#1B722E] cursor-pointer"
            >
              Save Address
            </button>
          </form>
        </div>
      )}

      {/* Payment History */}
      {accountTab === 'payments' && (
        <section className="bg-white border border-[#DCE8E0] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#F4F9F5] border-b border-[#DCE8E0] text-xs font-semibold text-[#14532D]">
                <tr>
                  <th className="px-5 py-3">Transaction Ref</th>
                  <th className="px-5 py-3">Order</th>
                  <th className="px-5 py-3">Gateway</th>
                  <th className="px-5 py-3">Amount</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFF5F1]">
                {payments.map((pay) => (
                  <tr key={pay.id}>
                    <td className="px-5 py-3.5 font-mono text-xs text-[#14532D]">{pay.transactionRef}</td>
                    <td className="px-5 py-3.5 font-mono text-xs">{pay.orderNumber}</td>
                    <td className="px-5 py-3.5">{pay.gateway}</td>
                    <td className="px-5 py-3.5 font-mono tabular-nums">{formatLKR(pay.amount)}</td>
                    <td className="px-5 py-3.5 text-xs font-medium">{pay.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Profile Settings */}
      {accountTab === 'profile' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void updateProfile({ displayName: profileName, phone: profilePhone });
          }}
          className="max-w-lg bg-white border border-[#DCE8E0] rounded-xl p-6 space-y-4"
        >
          <h2 className="font-display text-lg font-semibold text-[#0F2617]">
            Personal Profile
          </h2>
          <div>
            <label htmlFor="prof-name" className="block text-xs font-medium text-[#14532D] mb-1">
              Full name
            </label>
            <input
              id="prof-name"
              type="text"
              required
              value={profileName}
              onChange={(e) => setProfileName(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-[#CEDFD3] rounded-lg"
            />
          </div>
          <div>
            <label htmlFor="prof-phone" className="block text-xs font-medium text-[#14532D] mb-1">
              Contact number
            </label>
            <input
              id="prof-phone"
              type="tel"
              value={profilePhone}
              onChange={(e) => setProfilePhone(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-[#CEDFD3] rounded-lg"
            />
          </div>
          <p className="text-xs text-[#5B7465]">
            Password changes and account security are managed securely through your Google Account.
          </p>
          <button
            type="submit"
            className="px-5 py-2.5 bg-[#218838] text-white text-sm font-semibold rounded-lg hover:bg-[#1B722E] cursor-pointer"
          >
            Save Profile
          </button>
        </form>
      )}
    </main>
  );
};
