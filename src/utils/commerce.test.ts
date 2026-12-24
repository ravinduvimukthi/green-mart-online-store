import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCsvExport,
  calculateCartTotals,
  calculateDiscountPercent,
  canAccessPage,
  canCancelOrder,
  canDeleteReview,
  canEditReview,
  canManageCatalog,
  canReportReview,
  canTransitionOrderStatus,
  canTransitionPaymentByAdmin,
  filterAndSortProducts,
  formatLKR,
  getAllowedAdminPaymentStatuses,
  getEffectiveUnitPrice,
  getPostLoginRoute,
  getStockStatus,
  validateCartAvailability,
  validateCheckoutForm,
  validateCoupon,
} from './commerce';
import type { Coupon, Product } from '../types/store';

const sampleProducts: Product[] = [
  {
    id: 'p1',
    name: 'Karuthakolomban Mango',
    slug: 'karuthakolomban-mango',
    categoryId: 'fruits',
    description: 'Sweet Jaffna mangoes',
    origin: 'Jaffna',
    price: 1200,
    discountPrice: 960,
    unit: 'kg',
    unitLabel: '1 kg',
    stock: 20,
    lowStockThreshold: 5,
    active: true,
    featured: true,
    bestSeller: true,
    imageUrl: '/src/assets/images/mango.jpg',
    rating: 4.8,
    reviewCount: 12,
    soldCount: 80,
    updatedAt: '2026-12-01T00:00:00Z',
  },
  {
    id: 'p2',
    name: 'Indian Ocean Red Snapper',
    slug: 'red-snapper',
    categoryId: 'fish',
    description: 'Freshly caught snapper fillet',
    origin: 'Negombo',
    price: 2800,
    discountPrice: null,
    unit: 'kg',
    unitLabel: '500 g',
    stock: 3,
    lowStockThreshold: 5,
    active: true,
    featured: true,
    bestSeller: false,
    imageUrl: '/src/assets/images/snapper.jpg',
    rating: 4.9,
    reviewCount: 8,
    soldCount: 45,
    updatedAt: '2026-12-01T00:00:00Z',
  },
];

const pctCoupon: Coupon = {
  id: 'FRESH10',
  code: 'FRESH10',
  type: 'percentage',
  value: 10,
  minOrderAmount: 2000,
  usageLimit: 100,
  usedCount: 5,
  expiresAt: '2027-12-31T23:59:59Z',
  active: true,
};

test('formatLKR formats currency cleanly', () => {
  assert.equal(formatLKR(1250), 'LKR 1,250.00');
  assert.equal(formatLKR(0), 'LKR 0.00');
});

test('effective price and discount percentage calculation', () => {
  assert.equal(getEffectiveUnitPrice(sampleProducts[0]), 960);
  assert.equal(calculateDiscountPercent(sampleProducts[0]), 20);
  assert.equal(getEffectiveUnitPrice(sampleProducts[1]), 2800);
  assert.equal(calculateDiscountPercent(sampleProducts[1]), 0);
});

test('coupon validation enforces min order, expiry, usage limit, and active state', () => {
  const valid = validateCoupon(pctCoupon, 3000, '2026-12-24T00:00:00Z');
  assert.equal(valid.valid, true);
  assert.equal(valid.discount, 300);

  const tooLow = validateCoupon(pctCoupon, 1500, '2026-12-24T00:00:00Z');
  assert.equal(tooLow.valid, false);
  assert.equal(tooLow.discount, 0);

  const expired = validateCoupon(pctCoupon, 3000, '2028-01-01T00:00:00Z');
  assert.equal(expired.valid, false);

  const exhausted = validateCoupon({ ...pctCoupon, usedCount: 100 }, 3000, '2026-12-24T00:00:00Z');
  assert.equal(exhausted.valid, false);
});

test('cart totals apply coupon and free delivery threshold correctly', () => {
  const totalsBelow = calculateCartTotals(
    [{ productId: 'p1', quantity: 2 }],
    sampleProducts,
    null,
    350,
    5000,
    '2026-12-24T00:00:00Z'
  );
  assert.equal(totalsBelow.subtotal, 1920);
  assert.equal(totalsBelow.deliveryFee, 350);
  assert.equal(totalsBelow.total, 2270);
  assert.equal(totalsBelow.freeDeliveryRemaining, 3080);

  const totalsFree = calculateCartTotals(
    [
      { productId: 'p1', quantity: 3 },
      { productId: 'p2', quantity: 1 },
    ],
    sampleProducts,
    pctCoupon,
    350,
    5000,
    '2026-12-24T00:00:00Z'
  );
  // subtotal: 3*960 + 2800 = 5680, 10% = 568, afterDiscount = 5112 >= 5000 -> free delivery
  assert.equal(totalsFree.subtotal, 5680);
  assert.equal(totalsFree.discountAmount, 568);
  assert.equal(totalsFree.deliveryFee, 0);
  assert.equal(totalsFree.total, 5112);
});

test('filterAndSortProducts filters by category, search, and sorts by price', () => {
  const fishOnly = filterAndSortProducts(sampleProducts, { categoryId: 'fish' });
  assert.equal(fishOnly.length, 1);
  assert.equal(fishOnly[0].id, 'p2');

  const searchMatch = filterAndSortProducts(sampleProducts, { search: 'jaffna' });
  assert.equal(searchMatch.length, 1);
  assert.equal(searchMatch[0].id, 'p1');

  const priceDesc = filterAndSortProducts(sampleProducts, { sortBy: 'price_desc' });
  assert.equal(priceDesc[0].id, 'p2');
});

test('checkout form validation catches invalid fields and passes valid input', () => {
  const invalid = validateCheckoutForm({
    customerName: 'A',
    email: 'bad-email',
    phone: '123',
    addressLine: 'Rd',
    city: '',
    postalCode: '1',
    instructions: '',
    paymentMethod: 'cod',
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.customerName);
  assert.ok(invalid.errors.email);
  assert.ok(invalid.errors.phone);

  const valid = validateCheckoutForm({
    customerName: 'Kavindi Perera',
    email: 'kavindi@example.com',
    phone: '077 456 7890',
    addressLine: '42 Flower Road, Cinnamon Gardens',
    city: 'Colombo',
    postalCode: '00700',
    instructions: 'Ring front bell',
    paymentMethod: 'online_card',
    gateway: 'PayHere',
  });
  assert.equal(valid.valid, true);
});

test('order status transitions and stock levels', () => {
  assert.equal(canTransitionOrderStatus('Pending', 'Confirmed'), true);
  assert.equal(canTransitionOrderStatus('Pending', 'Cancelled'), true);
  assert.equal(canTransitionOrderStatus('Delivered', 'Pending'), false);
  assert.equal(canTransitionOrderStatus('Cancelled', 'Confirmed'), false);
  assert.equal(canTransitionOrderStatus('Processing', 'Cancelled'), false);

  assert.equal(getStockStatus(sampleProducts[0]), 'in_stock');
  assert.equal(getStockStatus(sampleProducts[1]), 'low_stock');
  assert.equal(getStockStatus({ stock: 0, lowStockThreshold: 5 }), 'out_of_stock');
});

test('CSV export properly escapes commas and quotes', () => {
  const csv = buildCsvExport(
    ['Order', 'Note'],
    [['GM-1001', 'Leave at gate, "blue door"']]
  );
  assert.equal(csv, 'Order,Note\nGM-1001,"Leave at gate, ""blue door"""');
});

test('RBAC page access matrix and post-login redirect enforce guest, customer, and admin roles', () => {
  assert.equal(getPostLoginRoute('guest'), 'home');
  assert.equal(getPostLoginRoute('customer'), 'account');
  assert.equal(getPostLoginRoute('admin'), 'admin');

  // Guest restrictions
  assert.equal(canAccessPage('guest', 'home'), true);
  assert.equal(canAccessPage('guest', 'shop'), true);
  assert.equal(canAccessPage('guest', 'product'), true);
  assert.equal(canAccessPage('guest', 'cart'), true);
  assert.equal(canAccessPage('guest', 'tracking'), true);
  assert.equal(canAccessPage('guest', 'checkout'), false);
  assert.equal(canAccessPage('guest', 'account'), false);
  assert.equal(canAccessPage('guest', 'admin'), false);
  assert.equal(canManageCatalog('guest'), false);

  // Customer restrictions
  assert.equal(canAccessPage('customer', 'checkout'), true);
  assert.equal(canAccessPage('customer', 'account'), true);
  assert.equal(canAccessPage('customer', 'admin'), false);
  assert.equal(canManageCatalog('customer'), false);

  // Admin access
  assert.equal(canAccessPage('admin', 'account'), true);
  assert.equal(canAccessPage('admin', 'admin'), true);
  assert.equal(canManageCatalog('admin'), true);
});

test('RBAC review ownership and order cancellation rules protect user records', () => {
  assert.equal(canEditReview('guest', null, 'u1'), false);
  assert.equal(canEditReview('customer', 'u1', 'u1'), true);
  assert.equal(canEditReview('customer', 'u2', 'u1'), false);
  assert.equal(canEditReview('admin', 'admin-1', 'u1'), false);

  assert.equal(canDeleteReview('guest', null, 'u1'), false);
  assert.equal(canDeleteReview('customer', 'u1', 'u1'), true);
  assert.equal(canDeleteReview('customer', 'u2', 'u1'), false);
  assert.equal(canDeleteReview('admin', 'admin-1', 'u1'), true);

  assert.equal(canReportReview('guest', null, 'u1'), false);
  assert.equal(canReportReview('customer', 'u1', 'u1'), false);
  assert.equal(canReportReview('customer', 'u2', 'u1'), true);

  assert.equal(canCancelOrder('guest', null, { userId: 'u1', status: 'Pending' }), false);
  assert.equal(canCancelOrder('customer', 'u1', { userId: 'u1', status: 'Pending' }), true);
  assert.equal(canCancelOrder('customer', 'u2', { userId: 'u1', status: 'Pending' }), false);
  assert.equal(canCancelOrder('customer', 'u1', { userId: 'u1', status: 'Processing' }), false);
  assert.equal(canCancelOrder('admin', 'admin-1', { userId: 'u1', status: 'Pending' }), true);
});

test('admin cannot manually confirm unverified online card payments as Paid', () => {
  assert.equal(canTransitionPaymentByAdmin('online_card', 'Pending', 'Paid').allowed, false);
  assert.equal(canTransitionPaymentByAdmin('online_card', 'Failed', 'Paid').allowed, false);
  assert.equal(canTransitionPaymentByAdmin('online_card', 'Paid', 'Refunded').allowed, true);
  assert.deepEqual(getAllowedAdminPaymentStatuses('online_card', 'Pending'), ['Pending', 'Failed']);
  assert.deepEqual(getAllowedAdminPaymentStatuses('online_card', 'Paid'), ['Paid', 'Refunded']);

  // COD settlement is allowed once cash is received
  assert.equal(canTransitionPaymentByAdmin('cod', 'Pending', 'Paid').allowed, true);
  assert.equal(canTransitionPaymentByAdmin('cod', 'Paid', 'Refunded').allowed, true);
  assert.equal(canTransitionPaymentByAdmin('cod', 'Failed', 'Paid').allowed, false);
});

test('coupon startsAt, newest sort, and checkout cart availability validation', () => {
  const futureCoupon = { ...pctCoupon, startsAt: '2027-06-01T00:00:00Z' };
  assert.equal(validateCoupon(futureCoupon, 3000, '2026-12-24T00:00:00Z').valid, false);
  assert.equal(validateCoupon(futureCoupon, 3000, '2027-06-15T00:00:00Z').valid, true);

  const datedProducts = [
    { ...sampleProducts[0], updatedAt: '2026-11-01T00:00:00Z' },
    { ...sampleProducts[1], updatedAt: '2026-12-20T00:00:00Z' },
  ];
  assert.equal(filterAndSortProducts(datedProducts, { sortBy: 'newest' })[0].id, 'p2');

  const stockCheckOk = validateCartAvailability([{ productId: 'p1', quantity: 2 }], sampleProducts);
  assert.equal(stockCheckOk.valid, true);

  const stockCheckOver = validateCartAvailability([{ productId: 'p2', quantity: 10 }], sampleProducts);
  assert.equal(stockCheckOver.valid, false);
  assert.ok(stockCheckOver.issues[0].includes('Only 3 left'));
});


