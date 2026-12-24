import React, { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useStore } from '../../context/StoreContext';
import { DAILY_SALES_SERIES, MONTHLY_REVENUE_SERIES } from '../../data/seedData';
import { formatLKR } from '../../utils/commerce';

const CHART_COLORS = ['#218838', '#14532D', '#4CAF68', '#86C996', '#D97706', '#B91C1C'];

export const AdminOverview: React.FC = () => {
  const { orders, products, customers, payments, categories, setAdminTab } = useStore();

  const stats = useMemo(() => {
    const validOrders = orders.filter((o) => o.status !== 'Cancelled');
    const totalRevenue = validOrders.reduce((acc, o) => acc + o.total, 0);
    const pendingOrders = orders.filter((o) => o.status === 'Pending' || o.status === 'Processing').length;
    const completedOrders = orders.filter((o) => o.status === 'Delivered').length;
    const lowStock = products.filter((p) => p.stock <= p.lowStockThreshold).length;
    const failedPayments = payments.filter((p) => p.status === 'Failed').length;

    return {
      totalRevenue,
      totalOrders: orders.length,
      pendingOrders,
      completedOrders,
      totalCustomers: customers.length,
      totalProducts: products.length,
      lowStock,
      failedPayments,
    };
  }, [orders, products, customers, payments]);

  const ordersByStatus = useMemo(() => {
    const map = new Map<string, number>();
    orders.forEach((o) => map.set(o.status, (map.get(o.status) || 0) + 1));
    return Array.from(map.entries()).map(([name, value]) => ({ name, value }));
  }, [orders]);

  const salesByCategory = useMemo(() => {
    const map = new Map<string, number>();
    categories.forEach((c) => map.set(c.id, 0));
    products.forEach((p) => {
      const price = p.discountPrice && p.discountPrice > 0 ? p.discountPrice : p.price;
      map.set(p.categoryId, (map.get(p.categoryId) || 0) + price * p.soldCount);
    });
    return categories.map((c) => ({
      name: c.name,
      sales: Math.round(map.get(c.id) || 0),
    }));
  }, [categories, products]);

  const bestSellers = useMemo(
    () => [...products].sort((a, b) => b.soldCount - a.soldCount).slice(0, 5),
    [products]
  );

  const lowPerformers = useMemo(
    () => [...products].sort((a, b) => a.soldCount - b.soldCount).slice(0, 5),
    [products]
  );

  const annualRevenue = useMemo(
    () => MONTHLY_REVENUE_SERIES.reduce((acc, m) => acc + m.revenue, 0),
    []
  );

  const kpis = [
    { label: 'Total Revenue', value: formatLKR(stats.totalRevenue) },
    { label: 'Total Orders', value: String(stats.totalOrders) },
    { label: 'Pending Orders', value: String(stats.pendingOrders) },
    { label: 'Completed Orders', value: String(stats.completedOrders) },
    { label: 'Total Customers', value: String(stats.totalCustomers) },
    { label: 'Total Products', value: String(stats.totalProducts) },
    { label: 'Low Stock Alerts', value: String(stats.lowStock), warn: stats.lowStock > 0 },
    { label: 'Failed Payments', value: String(stats.failedPayments), warn: stats.failedPayments > 0 },
  ];

  return (
    <div className="space-y-6">
      {/* 8 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi) => (
          <div key={kpi.label} className="bg-white border border-[#DCE8E0] rounded-xl p-4">
            <p className="text-xs text-[#5B7465]">{kpi.label}</p>
            <p
              className={`font-mono text-lg sm:text-xl font-bold tabular-nums mt-1 ${
                kpi.warn ? 'text-[#9A5B13]' : 'text-[#14532D]'
              }`}
            >
              {kpi.value}
            </p>
          </div>
        ))}
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <section className="bg-white border border-[#DCE8E0] rounded-xl p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
            <h2 className="font-display text-base font-semibold text-[#0F2617]">
              Monthly Revenue (LKR)
            </h2>
            <p className="text-xs text-[#5B7465] tabular-nums">
              Annual Total: <span className="font-mono font-semibold text-[#14532D]">{formatLKR(annualRevenue)}</span>
            </p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={MONTHLY_REVENUE_SERIES}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E6EFE9" />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#4A6353' }} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#4A6353' }}
                  tickFormatter={(v) => `${Math.round(v / 1000)}k`}
                />
                <Tooltip formatter={(value) => formatLKR(Number(value))} />
                <Bar dataKey="revenue" fill="#218838" radius={[6, 6, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="bg-white border border-[#DCE8E0] rounded-xl p-5">
          <h2 className="font-display text-base font-semibold text-[#0F2617] mb-4">
            Daily Sales Trend (LKR)
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={DAILY_SALES_SERIES}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E6EFE9" />
                <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#4A6353' }} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#4A6353' }}
                  tickFormatter={(v) => `${Math.round(v / 1000)}k`}
                />
                <Tooltip formatter={(value) => formatLKR(Number(value))} />
                <Line
                  type="monotone"
                  dataKey="sales"
                  stroke="#14532D"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#218838' }}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <section className="bg-white border border-[#DCE8E0] rounded-xl p-5">
          <h2 className="font-display text-base font-semibold text-[#0F2617] mb-4">
            Orders by Status
          </h2>
          <div className="h-60 flex items-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={ordersByStatus}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  label={({ name, value }) => `${name} (${value})`}
                  isAnimationActive={false}
                >
                  {ordersByStatus.map((_, i) => (
                    <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="bg-white border border-[#DCE8E0] rounded-xl p-5">
          <h2 className="font-display text-base font-semibold text-[#0F2617] mb-4">
            Sales by Category (LKR)
          </h2>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={salesByCategory} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#E6EFE9" />
                <XAxis
                  type="number"
                  tick={{ fontSize: 11, fill: '#4A6353' }}
                  tickFormatter={(v) => `${Math.round(v / 1000)}k`}
                />
                <YAxis dataKey="name" type="category" tick={{ fontSize: 12, fill: '#0F2617' }} width={86} />
                <Tooltip formatter={(value) => formatLKR(Number(value))} />
                <Bar dataKey="sales" fill="#14532D" radius={[0, 6, 6, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Best Sellers, Slowest-Moving & Recent Orders */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <section className="bg-white border border-[#DCE8E0] rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-semibold text-[#0F2617]">
              Best-Selling Products
            </h2>
            <button
              type="button"
              onClick={() => setAdminTab('products')}
              className="text-xs font-medium text-[#218838] hover:underline cursor-pointer"
            >
              Manage →
            </button>
          </div>
          <div className="divide-y divide-[#EFF5F1] text-sm">
            {bestSellers.map((prod) => (
              <div key={prod.id} className="py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-medium text-[#0F2617] truncate">{prod.name}</p>
                  <p className="text-xs text-[#5B7465] capitalize">{prod.categoryId}</p>
                </div>
                <span className="font-mono text-xs text-[#14532D] tabular-nums shrink-0">
                  {prod.soldCount} sold
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-white border border-[#DCE8E0] rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-semibold text-[#0F2617]">
              Low-Performing Products
            </h2>
            <button
              type="button"
              onClick={() => setAdminTab('inventory')}
              className="text-xs font-medium text-[#218838] hover:underline cursor-pointer"
            >
              Review →
            </button>
          </div>
          <div className="divide-y divide-[#EFF5F1] text-sm">
            {lowPerformers.map((prod) => (
              <div key={prod.id} className="py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-medium text-[#0F2617] truncate">{prod.name}</p>
                  <p className="text-xs text-[#5B7465] capitalize">{prod.categoryId}</p>
                </div>
                <span className="font-mono text-xs text-[#9A5B13] tabular-nums shrink-0">
                  {prod.soldCount} sold
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-white border border-[#DCE8E0] rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-semibold text-[#0F2617]">
              Recent Orders
            </h2>
            <button
              type="button"
              onClick={() => setAdminTab('orders')}
              className="text-xs font-medium text-[#218838] hover:underline cursor-pointer"
            >
              View all →
            </button>
          </div>
          <div className="divide-y divide-[#EFF5F1] text-sm">
            {orders.slice(0, 5).map((ord) => (
              <div key={ord.id} className="py-2.5 flex items-center justify-between gap-3">
                <div>
                  <p className="font-mono font-semibold text-[#14532D]">{ord.orderNumber}</p>
                  <p className="text-xs text-[#5B7465]">{ord.customerName} · {ord.status}</p>
                </div>
                <span className="font-mono text-xs font-medium tabular-nums">
                  {formatLKR(ord.total)}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
