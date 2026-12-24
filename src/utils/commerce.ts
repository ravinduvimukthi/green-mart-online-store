import type {
  CartItem,
  CartTotals,
  CheckoutFormInput,
  Coupon,
  CustomerPage,
  EffectiveRole,
  Order,
  OrderStatus,
  PaymentGateway,
  PaymentMethod,
  PaymentStatus,
  Product,
} from '../types/store';

export const ORDER_TIMELINE_STEPS: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Processing',
  'Out for Delivery',
  'Delivered',
];

export const ALL_ORDER_STATUSES: OrderStatus[] = [
  ...ORDER_TIMELINE_STEPS,
  'Cancelled',
];

export function formatLKR(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `LKR ${safe.toLocaleString('en-LK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function getEffectiveUnitPrice(product: Pick<Product, 'price' | 'discountPrice'>): number {
  if (
    typeof product.discountPrice === 'number' &&
    product.discountPrice > 0 &&
    product.discountPrice < product.price
  ) {
    return product.discountPrice;
  }
  return product.price;
}

export function calculateDiscountPercent(product: Pick<Product, 'price' | 'discountPrice'>): number {
  if (
    typeof product.discountPrice !== 'number' ||
    product.discountPrice <= 0 ||
    product.discountPrice >= product.price ||
    product.price <= 0
  ) {
    return 0;
  }
  return Math.round(((product.price - product.discountPrice) / product.price) * 100);
}

export function validateCoupon(
  coupon: Coupon | null | undefined,
  subtotal: number,
  nowIso: string = new Date().toISOString()
): { valid: boolean; reason?: string; discount: number } {
  if (!coupon) {
    return { valid: false, reason: 'Coupon code not found.', discount: 0 };
  }
  if (!coupon.active) {
    return { valid: false, reason: 'This coupon is currently inactive.', discount: 0 };
  }
  if (coupon.startsAt && new Date(coupon.startsAt).getTime() > new Date(nowIso).getTime()) {
    return { valid: false, reason: 'This coupon is not active yet.', discount: 0 };
  }
  if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() < new Date(nowIso).getTime()) {
    return { valid: false, reason: 'This coupon has expired.', discount: 0 };
  }
  if (coupon.usedCount >= coupon.usageLimit) {
    return { valid: false, reason: 'This coupon has reached its usage limit.', discount: 0 };
  }
  if (subtotal < coupon.minOrderAmount) {
    return {
      valid: false,
      reason: `Minimum order of ${formatLKR(coupon.minOrderAmount)} required.`,
      discount: 0,
    };
  }

  const rawDiscount =
    coupon.type === 'percentage' ? subtotal * (coupon.value / 100) : coupon.value;
  const discount = Math.min(subtotal, Math.max(0, Math.round(rawDiscount * 100) / 100));

  return { valid: true, discount };
}

export function calculateCartTotals(
  cartItems: CartItem[],
  products: Product[],
  coupon: Coupon | null,
  baseDeliveryFee: number,
  freeDeliveryThreshold: number,
  nowIso?: string
): CartTotals {
  const productMap = new Map(products.map((p) => [p.id, p]));
  let subtotal = 0;
  let itemCount = 0;

  for (const item of cartItems) {
    if (item.quantity <= 0) continue;
    const product = productMap.get(item.productId);
    if (!product) continue;
    subtotal += getEffectiveUnitPrice(product) * item.quantity;
    itemCount += item.quantity;
  }

  subtotal = Math.round(subtotal * 100) / 100;

  const couponCheck = coupon ? validateCoupon(coupon, subtotal, nowIso) : { valid: false, discount: 0 };
  const discountAmount = couponCheck.valid ? couponCheck.discount : 0;
  const afterDiscount = Math.max(0, subtotal - discountAmount);

  const deliveryFee =
    itemCount === 0 || afterDiscount >= freeDeliveryThreshold ? 0 : Math.max(0, baseDeliveryFee);
  const freeDeliveryRemaining =
    itemCount === 0 || afterDiscount >= freeDeliveryThreshold
      ? 0
      : Math.round((freeDeliveryThreshold - afterDiscount) * 100) / 100;

  const total = Math.round((afterDiscount + deliveryFee) * 100) / 100;

  return {
    subtotal,
    discountAmount,
    deliveryFee,
    total,
    itemCount,
    freeDeliveryRemaining,
  };
}

export interface ProductFilterOptions {
  categoryId?: string;
  search?: string;
  maxPrice?: number;
  inStockOnly?: boolean;
  onSaleOnly?: boolean;
  sortBy?: 'popular' | 'newest' | 'price_asc' | 'price_desc' | 'rating' | 'name';
  includeInactive?: boolean;
}

export function filterAndSortProducts(
  products: Product[],
  options: ProductFilterOptions
): Product[] {
  const q = (options.search ?? '').trim().toLowerCase();
  const filtered = products.filter((p) => {
    if (!options.includeInactive && !p.active) return false;
    if (options.categoryId && options.categoryId !== 'all' && p.categoryId !== options.categoryId) {
      return false;
    }
    if (q) {
      const haystack = `${p.name} ${p.description} ${p.origin} ${p.categoryId}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    if (typeof options.maxPrice === 'number' && options.maxPrice > 0) {
      if (getEffectiveUnitPrice(p) > options.maxPrice) return false;
    }
    if (options.inStockOnly && p.stock <= 0) return false;
    if (options.onSaleOnly && calculateDiscountPercent(p) <= 0) return false;
    return true;
  });

  const sorted = [...filtered];
  switch (options.sortBy) {
    case 'newest':
      sorted.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
      break;
    case 'price_asc':
      sorted.sort((a, b) => getEffectiveUnitPrice(a) - getEffectiveUnitPrice(b));
      break;
    case 'price_desc':
      sorted.sort((a, b) => getEffectiveUnitPrice(b) - getEffectiveUnitPrice(a));
      break;
    case 'rating':
      sorted.sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount);
      break;
    case 'name':
      sorted.sort((a, b) => a.name.localeCompare(b.name));
      break;
    case 'popular':
    default:
      sorted.sort((a, b) => b.soldCount - a.soldCount || b.rating - a.rating);
      break;
  }

  return sorted;
}

export function validateCartAvailability(
  cartItems: CartItem[],
  products: Product[]
): { valid: boolean; issues: string[] } {
  const productMap = new Map(products.map((p) => [p.id, p]));
  const issues: string[] = [];

  for (const item of cartItems) {
    if (item.quantity <= 0) continue;
    const product = productMap.get(item.productId);
    if (!product || !product.active) {
      issues.push('One of the items in your cart is no longer available.');
      continue;
    }
    if (product.stock <= 0) {
      issues.push(`${product.name} is currently out of stock.`);
    } else if (item.quantity > product.stock) {
      issues.push(`Only ${product.stock} left in stock for ${product.name} (you selected ${item.quantity}).`);
    }
  }

  return { valid: issues.length === 0, issues };
}

export function validateCheckoutForm(
  input: CheckoutFormInput
): { valid: boolean; errors: Partial<Record<keyof CheckoutFormInput, string>> } {
  const errors: Partial<Record<keyof CheckoutFormInput, string>> = {};

  if (input.customerName.trim().length < 2) {
    errors.customerName = 'Please enter your full name.';
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(input.email.trim())) {
    errors.email = 'Please enter a valid email address.';
  }
  const digits = input.phone.replace(/\D/g, '');
  if (digits.length < 9 || digits.length > 15) {
    errors.phone = 'Enter a valid Sri Lankan contact number (e.g. 077 123 4567).';
  }
  if (input.addressLine.trim().length < 6) {
    errors.addressLine = 'Please enter a complete street address.';
  }
  if (input.city.trim().length < 2) {
    errors.city = 'Please enter your delivery city.';
  }
  if (input.postalCode.trim().length < 3 || input.postalCode.trim().length > 12) {
    errors.postalCode = 'Please enter a valid postal code.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function canTransitionOrderStatus(from: OrderStatus, to: OrderStatus): boolean {
  if (from === to) return true;
  if (from === 'Delivered' || from === 'Cancelled') return false;
  if (to === 'Cancelled') return from === 'Pending' || from === 'Confirmed';

  const fromIdx = ORDER_TIMELINE_STEPS.indexOf(from);
  const toIdx = ORDER_TIMELINE_STEPS.indexOf(to);
  if (fromIdx === -1 || toIdx === -1) return false;
  return toIdx >= fromIdx;
}

export function getStockStatus(product: Pick<Product, 'stock' | 'lowStockThreshold'>): 'in_stock' | 'low_stock' | 'out_of_stock' {
  if (product.stock <= 0) return 'out_of_stock';
  if (product.stock <= product.lowStockThreshold) return 'low_stock';
  return 'in_stock';
}

export function generateOrderNumber(seedNumber: number): string {
  const padded = String(Math.max(1000, Math.floor(seedNumber)));
  return `GM-${padded}`;
}

export function generatePaymentRef(gateway: PaymentGateway, orderNumber: string): string {
  const prefix = gateway === 'PayHere' ? 'PH' : gateway === 'WEBXPAY' ? 'WX' : 'COD';
  const suffix = orderNumber.replace(/\D/g, '').slice(-6);
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${suffix}-${rand}`;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
}

export function safeExternalUrl(url: string | undefined): string {
  if (!url) return '';
  if (url.startsWith('/')) return url;
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

export function buildCsvExport(headers: string[], rows: (string | number)[][]): string {
  const escapeCell = (cell: string | number): string => {
    const str = String(cell ?? '');
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  return [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\n');
}

// Role-Based Access Control (RBAC) helpers

export function getPostLoginRoute(role: EffectiveRole): CustomerPage {
  if (role === 'admin') return 'admin';
  if (role === 'customer') return 'account';
  return 'home';
}

export function canAccessPage(role: EffectiveRole, targetPage: CustomerPage): boolean {
  switch (targetPage) {
    case 'admin':
      return role === 'admin';
    case 'account':
    case 'checkout':
    case 'payment-result':
      return role === 'customer' || role === 'admin';
    case 'home':
    case 'shop':
    case 'product':
    case 'cart':
    case 'tracking':
    case 'auth':
    default:
      return true;
  }
}

export function canManageCatalog(role: EffectiveRole): boolean {
  return role === 'admin';
}

export function canEditReview(
  role: EffectiveRole,
  currentUid: string | null | undefined,
  reviewUserId: string
): boolean {
  if (role === 'guest' || !currentUid) return false;
  return currentUid === reviewUserId;
}

export function canDeleteReview(
  role: EffectiveRole,
  currentUid: string | null | undefined,
  reviewUserId: string
): boolean {
  if (role === 'guest' || !currentUid) return false;
  return role === 'admin' || currentUid === reviewUserId;
}

export function canReportReview(
  role: EffectiveRole,
  currentUid: string | null | undefined,
  reviewUserId: string
): boolean {
  if (role === 'guest' || !currentUid) return false;
  return currentUid !== reviewUserId;
}

export function canCancelOrder(
  role: EffectiveRole,
  currentUid: string | null | undefined,
  order: Pick<Order, 'userId' | 'status'>
): boolean {
  if (role === 'guest' || !currentUid) return false;
  if (order.status !== 'Pending') return false;
  return role === 'admin' || order.userId === currentUid;
}

export function canTransitionPaymentByAdmin(
  method: PaymentMethod,
  from: PaymentStatus,
  to: PaymentStatus
): { allowed: boolean; reason?: string } {
  if (from === to) return { allowed: true };

  if (method === 'online_card') {
    // Online gateway confirmations must come from verified gateway webhooks, not manual admin toggles.
    if (to === 'Paid' && from !== 'Paid') {
      return {
        allowed: false,
        reason: 'Online card payments can only be confirmed by a verified payment gateway notification.',
      };
    }
    if (from === 'Paid' && to === 'Refunded') {
      return { allowed: true };
    }
    if (from === 'Pending' && to === 'Failed') {
      return { allowed: true };
    }
    return {
      allowed: false,
      reason: `Cannot manually change an online payment from ${from} to ${to}.`,
    };
  }

  // Cash on Delivery (COD) can be settled manually once cash is collected, or refunded if already paid.
  if (method === 'cod') {
    if (from === 'Pending' && (to === 'Paid' || to === 'Failed')) {
      return { allowed: true };
    }
    if (from === 'Paid' && to === 'Refunded') {
      return { allowed: true };
    }
    return {
      allowed: false,
      reason: `Cannot change a COD payment from ${from} to ${to}.`,
    };
  }

  return { allowed: false, reason: 'Unsupported payment transition.' };
}

export function getAllowedAdminPaymentStatuses(
  method: PaymentMethod,
  currentStatus: PaymentStatus
): PaymentStatus[] {
  const candidates: PaymentStatus[] = ['Pending', 'Paid', 'Failed', 'Refunded'];
  return candidates.filter((status) => canTransitionPaymentByAdmin(method, currentStatus, status).allowed);
}

