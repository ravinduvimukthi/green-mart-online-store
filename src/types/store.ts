export type UserRole = 'customer' | 'admin';

export type EffectiveRole = 'guest' | 'customer' | 'admin';

export type ProductUnit = 'kg' | 'g' | 'pack' | 'piece';

export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Processing'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled';

export type PaymentMethod = 'online_card' | 'cod';

export type PaymentGateway = 'PayHere' | 'WEBXPAY' | 'COD';

export type PaymentStatus = 'Pending' | 'Paid' | 'Failed' | 'Refunded';

export type ReviewStatus = 'pending' | 'approved' | 'hidden';

export type NotificationType = 'order' | 'payment' | 'stock' | 'promo';

export type CustomerPage =
  | 'home'
  | 'shop'
  | 'product'
  | 'cart'
  | 'checkout'
  | 'payment-result'
  | 'tracking'
  | 'account'
  | 'auth'
  | 'admin';

export type AccountTab =
  | 'overview'
  | 'orders'
  | 'tracking'
  | 'wishlist'
  | 'addresses'
  | 'payments'
  | 'profile';

export type AdminTab =
  | 'overview'
  | 'products'
  | 'categories'
  | 'inventory'
  | 'orders'
  | 'payments'
  | 'customers'
  | 'coupons'
  | 'reviews'
  | 'reports'
  | 'notifications'
  | 'settings';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  phone: string;
  role: UserRole;
  status: 'active' | 'suspended';
  totalOrders?: number;
  totalSpent?: number;
  createdAt: string;
  updatedAt: string;
}

export interface Address {
  id: string;
  label: string;
  recipientName: string;
  phone: string;
  addressLine: string;
  city: string;
  postalCode: string;
  isDefault: boolean;
  createdAt: string;
}

export interface Category {
  id: string;
  name: string;
  description: string;
  imageUrl: string;
  active: boolean;
  sortOrder: number;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  categoryId: string;
  description: string;
  origin: string;
  price: number;
  discountPrice: number | null;
  unit: ProductUnit;
  unitLabel: string;
  stock: number;
  lowStockThreshold: number;
  active: boolean;
  featured: boolean;
  bestSeller: boolean;
  imageUrl: string;
  rating: number;
  reviewCount: number;
  soldCount: number;
  updatedAt: string;
}

export interface Review {
  id: string;
  productId: string;
  userId: string;
  authorName: string;
  rating: number;
  comment: string;
  status: ReviewStatus;
  reported?: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface CartItem {
  productId: string;
  quantity: number;
}

export interface OrderItem {
  productId: string;
  productName: string;
  unitPrice: number;
  unitLabel: string;
  quantity: number;
  lineTotal: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  customerName: string;
  email: string;
  phone: string;
  addressLine: string;
  city: string;
  postalCode: string;
  instructions: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paymentRef: string;
  couponCode: string;
  subtotal: number;
  discountAmount: number;
  deliveryFee: number;
  total: number;
  itemCount: number;
  items: OrderItem[];
  createdAt: string;
  updatedAt: string;
}

export interface PaymentRecord {
  id: string;
  orderId: string;
  orderNumber: string;
  userId: string;
  customerName: string;
  method: PaymentMethod;
  gateway: PaymentGateway;
  transactionRef: string;
  amount: number;
  currency: 'LKR';
  status: PaymentStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Coupon {
  id: string;
  code: string;
  type: 'percentage' | 'fixed';
  value: number;
  minOrderAmount: number;
  usageLimit: number;
  usedCount: number;
  startsAt?: string;
  expiresAt: string;
  active: boolean;
}

export interface InventoryLog {
  id: string;
  productId: string;
  productName: string;
  delta: number;
  newStock: number;
  reason: string;
  actorUid: string;
  createdAt: string;
}

export interface StoreNotification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export interface StoreSettings {
  storeName: string;
  tagline: string;
  phone: string;
  email: string;
  address: string;
  deliveryFee: number;
  freeDeliveryThreshold: number;
  payhereSandboxEnabled: boolean;
  currency: 'LKR';
  updatedAt: string;
}

export interface CheckoutFormInput {
  customerName: string;
  email: string;
  phone: string;
  addressLine: string;
  city: string;
  postalCode: string;
  instructions: string;
  paymentMethod: PaymentMethod;
  gateway?: PaymentGateway;
}

export interface CartTotals {
  subtotal: number;
  discountAmount: number;
  deliveryFee: number;
  total: number;
  itemCount: number;
  freeDeliveryRemaining: number;
}
