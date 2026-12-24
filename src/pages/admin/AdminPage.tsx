import React from 'react';
import {
  BarChart3,
  Bell,
  FolderTree,
  LayoutDashboard,
  Lock,
  MessageSquare,
  Package,
  Settings,
  ShoppingCart,
  Tag,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import type { AdminTab } from '../../types/store';
import { getPostLoginRoute } from '../../utils/commerce';
import { AdminCategories, AdminInventory, AdminProducts } from './AdminCatalog';
import {
  AdminCoupons,
  AdminCustomers,
  AdminNotifications,
  AdminOrders,
  AdminPayments,
  AdminReports,
  AdminReviews,
  AdminSettings,
} from './AdminOperations';
import { AdminOverview } from './AdminOverview';

export const AdminPage: React.FC = () => {
  const {
    adminTab,
    setAdminTab,
    firebaseUser,
    isAdmin,
    effectiveRole,
    signInWithGoogle,
    navigate,
  } = useStore();

  if (!firebaseUser || !isAdmin || effectiveRole !== 'admin') {
    const isGuest = !firebaseUser || effectiveRole === 'guest';
    return (
      <main className="max-w-2xl mx-auto px-4 py-16 text-center">
        <div className="bg-white border border-[#DCE8E0] rounded-2xl p-8 sm:p-10 space-y-5">
          <div className="w-12 h-12 rounded-full bg-[#F0FDF4] text-[#14532D] inline-flex items-center justify-center mx-auto">
            <Lock className="w-5 h-5" />
          </div>
          <h1 className="font-display text-2xl font-bold text-[#0F2617]">
            Administrator access required
          </h1>
          <p className="text-sm text-[#4A6353] max-w-md mx-auto leading-relaxed">
            {isGuest
              ? 'The Green Mart admin dashboard is restricted to authorized store administrators. Please sign in with your administrator Google account.'
              : `You are signed in as ${firebaseUser.email} with Customer permissions. Customers cannot access the admin dashboard, edit catalog items, or manage store operations.`}
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            {isGuest ? (
              <button
                type="button"
                onClick={async () => {
                  const res = await signInWithGoogle();
                  if (res.ok) navigate(getPostLoginRoute(res.role));
                }}
                className="px-6 py-2.5 bg-[#14532D] text-white text-sm font-semibold rounded-lg hover:bg-[#0F3F22] cursor-pointer"
              >
                Admin Sign In with Google
              </button>
            ) : (
              <button
                type="button"
                onClick={() => navigate('account')}
                className="px-6 py-2.5 bg-[#218838] text-white text-sm font-semibold rounded-lg hover:bg-[#1B722E] cursor-pointer"
              >
                Go to Customer Account
              </button>
            )}
            <button
              type="button"
              onClick={() => navigate('shop')}
              className="px-5 py-2.5 border border-[#CEDFD3] text-[#14532D] text-sm font-medium rounded-lg hover:bg-[#F0FDF4] cursor-pointer"
            >
              Return to Shop
            </button>
          </div>
        </div>
      </main>
    );
  }

  const nav: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'products', label: 'Products', icon: Package },
    { id: 'categories', label: 'Categories', icon: FolderTree },
    { id: 'inventory', label: 'Inventory', icon: BarChart3 },
    { id: 'orders', label: 'Orders', icon: ShoppingCart },
    { id: 'payments', label: 'Payments', icon: Wallet },
    { id: 'customers', label: 'Customers', icon: Users },
    { id: 'coupons', label: 'Coupons', icon: Tag },
    { id: 'reviews', label: 'Reviews', icon: MessageSquare },
    { id: 'reports', label: 'Reports', icon: TrendingUp },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const renderPanel = () => {
    switch (adminTab) {
      case 'products':
        return <AdminProducts />;
      case 'categories':
        return <AdminCategories />;
      case 'inventory':
        return <AdminInventory />;
      case 'orders':
        return <AdminOrders />;
      case 'payments':
        return <AdminPayments />;
      case 'customers':
        return <AdminCustomers />;
      case 'coupons':
        return <AdminCoupons />;
      case 'reviews':
        return <AdminReviews />;
      case 'reports':
        return <AdminReports />;
      case 'notifications':
        return <AdminNotifications />;
      case 'settings':
        return <AdminSettings />;
      case 'overview':
      default:
        return <AdminOverview />;
    }
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#DCE8E0] pb-5">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#0F2617] tracking-tight">
            Admin Dashboard
          </h1>
          <p className="text-sm text-[#4A6353] mt-1">
            Store Administrator <span aria-hidden="true">·</span> {firebaseUser.email}
          </p>
        </div>
      </div>

      {/* Mobile selector */}
      <div className="lg:hidden">
        <label htmlFor="admin-mobile-tab" className="sr-only">
          Choose admin section
        </label>
        <select
          id="admin-mobile-tab"
          value={adminTab}
          onChange={(e) => setAdminTab(e.target.value as AdminTab)}
          className="w-full px-3.5 py-2.5 text-sm font-medium bg-white border border-[#CEDFD3] rounded-lg"
        >
          {nav.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside className="hidden lg:block lg:col-span-3 xl:col-span-2 bg-white border border-[#DCE8E0] rounded-xl p-2 space-y-0.5 sticky top-24">
          {nav.map((item) => {
            const Icon = item.icon;
            const active = adminTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setAdminTab(item.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#14532D] text-white'
                    : 'text-[#3F5948] hover:bg-[#F0FDF4] hover:text-[#14532D]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </aside>

        <section className="lg:col-span-9 xl:col-span-10 min-w-0">
          {renderPanel()}
        </section>
      </div>
    </main>
  );
};
