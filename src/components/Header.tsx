import React, { useState } from 'react';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { CustomerPage } from '../types/store';

export const Header: React.FC = () => {
  const { page, navigate, cartTotals, effectiveRole } = useStore();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: { label: string; target: CustomerPage }[] =
    effectiveRole === 'admin'
      ? [
          { label: 'Home', target: 'home' },
          { label: 'Shop', target: 'shop' },
          { label: 'Track Order', target: 'tracking' },
          { label: 'Account', target: 'account' },
          { label: 'Admin', target: 'admin' },
        ]
      : effectiveRole === 'customer'
        ? [
            { label: 'Home', target: 'home' },
            { label: 'Shop', target: 'shop' },
            { label: 'Track Order', target: 'tracking' },
            { label: 'Account', target: 'account' },
          ]
        : [
            { label: 'Home', target: 'home' },
            { label: 'Shop', target: 'shop' },
            { label: 'Track Order', target: 'tracking' },
            { label: 'Sign In', target: 'auth' },
          ];

  const handleNav = (target: CustomerPage) => {
    setMobileOpen(false);
    navigate(target);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-[#DCE8E0] no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="font-display text-xl font-bold tracking-tight text-[#14532D] whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#218838] rounded"
        >
          Green Mart
        </button>

        {/* Zone 2: 5 Single-Line Navigation Links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#3F5948]"
        >
          {navItems.map((item) => {
            const active =
              page === item.target ||
              (item.target === 'shop' && page === 'product') ||
              (item.target === 'account' && page === 'auth');
            return (
              <button
                key={item.target}
                type="button"
                onClick={() => handleNav(item.target)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#218838] rounded ${
                  active
                    ? 'text-[#14532D] font-semibold'
                    : 'hover:text-[#14532D]'
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute left-0 right-0 -bottom-[21px] h-[2px] bg-[#218838]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleNav('cart')}
            aria-label={`Open shopping cart with ${cartTotals.itemCount} items`}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#218838] rounded-lg hover:bg-[#1B722E] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#218838]"
          >
            <ShoppingBag className="w-4 h-4" strokeWidth={2} />
            <span className="tabular-nums">Cart ({cartTotals.itemCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-[#DCE8E0] text-[#14532D] hover:bg-[#F0FDF4] cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-[#DCE8E0] bg-white px-4 py-3 space-y-1"
        >
          {navItems.map((item) => {
            const active = page === item.target;
            return (
              <button
                key={item.target}
                type="button"
                onClick={() => handleNav(item.target)}
                className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium cursor-pointer ${
                  active
                    ? 'bg-[#F0FDF4] text-[#14532D]'
                    : 'text-[#3F5948] hover:bg-[#F7FBF8]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      )}
    </header>
  );
};
