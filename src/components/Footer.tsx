import React from 'react';
import { useStore } from '../context/StoreContext';

export const Footer: React.FC = () => {
  const { navigate, settings } = useStore();

  return (
    <footer className="bg-[#14532D] text-[#E6F4EA] mt-16 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 pb-10 border-b border-white/15">
          <div>
            <p className="font-display text-xl font-bold text-white tracking-tight">
              {settings.storeName}
            </p>
            <p className="text-sm text-[#CBE7D3] mt-1">{settings.tagline}</p>
            <p className="text-sm text-[#B7DEC3] mt-4 leading-relaxed max-w-xs">
              Daily-harvested Sri Lankan produce, responsibly sourced butcher cuts, and coastal seafood delivered chilled to your door.
            </p>
          </div>

          <div>
            <h3 className="font-display text-sm font-semibold text-white mb-4">
              Categories
            </h3>
            <ul className="space-y-2.5 text-sm text-[#CBE7D3]">
              {[
                { id: 'fruits', label: 'Fruits' },
                { id: 'vegetables', label: 'Vegetables' },
                { id: 'meat', label: 'Meat' },
                { id: 'fish', label: 'Fish' },
              ].map((cat) => (
                <li key={cat.id}>
                  <button
                    type="button"
                    onClick={() => navigate('shop', { category: cat.id })}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    {cat.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-display text-sm font-semibold text-white mb-4">
              Customer Care
            </h3>
            <ul className="space-y-2.5 text-sm text-[#CBE7D3]">
              <li>
                <button
                  type="button"
                  onClick={() => navigate('tracking')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Track an Order
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('account', { accountTab: 'orders' })}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Order History
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('account', { accountTab: 'wishlist' })}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Saved Wishlist
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('cart')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Shopping Cart
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-display text-sm font-semibold text-white mb-4">
              Contact
            </h3>
            <div className="space-y-2 text-sm text-[#CBE7D3]">
              <p>{settings.address}</p>
              <p className="tabular-nums">{settings.phone}</p>
              <p>{settings.email}</p>
              <p className="text-[#9FD3AF] pt-1">Daily Delivery: 7:00 AM – 8:30 PM</p>
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#B7DEC3]">
          <p>© {new Date().getFullYear()} {settings.storeName} Sri Lanka. All rights reserved.</p>
          <p>Online Card Payments (PayHere · WEBXPAY) and Cash on Delivery accepted.</p>
        </div>
      </div>
    </footer>
  );
};
