import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  INITIAL_CATEGORIES,
  INITIAL_COUPONS,
  INITIAL_PRODUCTS,
  INITIAL_REVIEWS,
  INITIAL_SETTINGS,
} from '../data/seedData';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  testFirestoreConnection,
} from '../lib/firebase';
import type {
  AccountTab,
  Address,
  AdminTab,
  CartItem,
  Category,
  CheckoutFormInput,
  Coupon,
  CustomerPage,
  EffectiveRole,
  InventoryLog,
  Order,
  OrderStatus,
  PaymentGateway,
  PaymentRecord,
  PaymentStatus,
  Product,
  Review,
  ReviewStatus,
  StoreNotification,
  StoreSettings,
  UserProfile,
} from '../types/store';
import {
  calculateCartTotals,
  canCancelOrder,
  canDeleteReview,
  canEditReview,
  canReportReview,
  canTransitionPaymentByAdmin,
  generateOrderNumber,
  generatePaymentRef,
  getEffectiveUnitPrice,
  slugify,
  validateCartAvailability,
  validateCoupon,
} from '../utils/commerce';

interface ToastMessage {
  id: string;
  text: string;
  tone: 'success' | 'error' | 'info';
}

interface StoredState {
  cart: CartItem[];
  wishlist: string[];
  recentlyViewed: string[];
  appliedCouponCode: string;
  orders: Order[];
  payments: PaymentRecord[];
  addresses: Address[];
  products: Product[];
  categories: Category[];
  coupons: Coupon[];
  reviews: Review[];
  customers: UserProfile[];
  inventoryLogs: InventoryLog[];
  notifications: StoreNotification[];
  settings: StoreSettings;
  subscribers: string[];
}

const STORAGE_KEY = 'greenmart_state_v2';
const GUEST_CART_KEY = 'greenmart_guest_cart_v1';

function toIsoString(val: unknown, fallback: string = new Date().toISOString()): string {
  if (val && typeof val === 'object' && 'toDate' in val) {
    try {
      return (val as { toDate: () => Date }).toDate().toISOString();
    } catch {
      return fallback;
    }
  }
  if (typeof val === 'string' && val.trim()) return val;
  return fallback;
}

function loadGuestCart(): CartItem[] {
  try {
    const raw = sessionStorage.getItem(GUEST_CART_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    }
  } catch {
    // Ignore invalid session storage
  }
  return [];
}

function saveGuestCart(cart: CartItem[]): void {
  try {
    sessionStorage.setItem(GUEST_CART_KEY, JSON.stringify(cart));
  } catch {
    // Ignore quota errors
  }
}

function loadInitialState(): StoredState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredState>;
      return {
        cart: [],
        wishlist: [],
        recentlyViewed: Array.isArray(parsed.recentlyViewed) ? parsed.recentlyViewed : [],
        appliedCouponCode: typeof parsed.appliedCouponCode === 'string' ? parsed.appliedCouponCode : '',
        orders: [],
        payments: [],
        addresses: [],
        products: Array.isArray(parsed.products) && parsed.products.length > 0 ? parsed.products : INITIAL_PRODUCTS,
        categories: Array.isArray(parsed.categories) && parsed.categories.length > 0 ? parsed.categories : INITIAL_CATEGORIES,
        coupons: Array.isArray(parsed.coupons) && parsed.coupons.length > 0 ? parsed.coupons : INITIAL_COUPONS,
        reviews: Array.isArray(parsed.reviews) && parsed.reviews.length > 0 ? parsed.reviews : INITIAL_REVIEWS,
        customers: [],
        inventoryLogs: [],
        notifications: [],
        settings: parsed.settings ? { ...INITIAL_SETTINGS, ...parsed.settings } : INITIAL_SETTINGS,
        subscribers: [],
      };
    }
  } catch {
    // Ignore invalid storage
  }
  return {
    cart: [],
    wishlist: [],
    recentlyViewed: [],
    appliedCouponCode: '',
    orders: [],
    payments: [],
    addresses: [],
    products: INITIAL_PRODUCTS,
    categories: INITIAL_CATEGORIES,
    coupons: INITIAL_COUPONS,
    reviews: INITIAL_REVIEWS,
    customers: [],
    inventoryLogs: [],
    notifications: [],
    settings: INITIAL_SETTINGS,
    subscribers: [],
  };
}

interface StoreContextValue {
  // Navigation
  page: CustomerPage;
  selectedProductId: string | null;
  selectedCategory: string;
  searchQuery: string;
  accountTab: AccountTab;
  adminTab: AdminTab;
  lastOrderResult: { order: Order; success: boolean; gateway: PaymentGateway } | null;
  trackingLookupCode: string;
  navigate: (page: CustomerPage, options?: { productId?: string; category?: string; search?: string; accountTab?: AccountTab; adminTab?: AdminTab; trackingCode?: string }) => void;
  setSearchQuery: (q: string) => void;
  setSelectedCategory: (catId: string) => void;
  setAccountTab: (tab: AccountTab) => void;
  setAdminTab: (tab: AdminTab) => void;

  // Auth
  authReady: boolean;
  firebaseUser: FirebaseUser | null;
  userProfile: UserProfile | null;
  isAdmin: boolean;
  effectiveRole: EffectiveRole;
  signInWithGoogle: () => Promise<{ ok: boolean; role: EffectiveRole }>;
  signOutUser: () => Promise<void>;
  updateProfile: (updates: { displayName: string; phone: string }) => Promise<void>;

  // Data (role-scoped for privacy)
  categories: Category[];
  products: Product[];
  reviews: Review[];
  cart: CartItem[];
  wishlist: string[];
  recentlyViewed: string[];
  appliedCoupon: Coupon | null;
  orders: Order[];
  customerOrders: Order[];
  payments: PaymentRecord[];
  customerPayments: PaymentRecord[];
  addresses: Address[];
  coupons: Coupon[];
  customers: UserProfile[];
  inventoryLogs: InventoryLog[];
  notifications: StoreNotification[];
  customerNotifications: StoreNotification[];
  settings: StoreSettings;
  subscribers: string[];

  // Cart & Totals
  cartTotals: ReturnType<typeof calculateCartTotals>;
  addToCart: (productId: string, quantity?: number) => void;
  updateCartQty: (productId: string, quantity: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  toggleWishlist: (productId: string) => void;
  applyCouponCode: (code: string) => { ok: boolean; message: string };
  removeCoupon: () => void;

  // Checkout & Orders
  placeOrder: (input: CheckoutFormInput, simulateFailure?: boolean) => Promise<Order>;
  findOrderForTracking: (orderNumber: string) => Promise<Order | null>;
  cancelCustomerOrder: (orderId: string) => Promise<void>;
  retryFailedPayment: (orderId: string) => Promise<void>;

  // Reviews & Addresses & Newsletter
  submitReview: (productId: string, rating: number, comment: string, authorName?: string) => Promise<void>;
  updateReview: (reviewId: string, rating: number, comment: string) => Promise<boolean>;
  deleteReview: (reviewId: string) => Promise<boolean>;
  reportReview: (reviewId: string) => Promise<boolean>;
  saveAddress: (address: Omit<Address, 'id' | 'createdAt'> & { id?: string }) => Promise<void>;
  deleteAddress: (addressId: string) => Promise<void>;
  subscribeNewsletter: (email: string) => Promise<void>;

  // Admin CRUD
  seedCatalogToFirestore: () => Promise<void>;
  saveProduct: (product: Omit<Product, 'id' | 'slug' | 'rating' | 'reviewCount' | 'soldCount' | 'updatedAt'> & { id?: string }) => Promise<void>;
  deleteProduct: (productId: string) => Promise<void>;
  toggleProductActive: (productId: string) => Promise<void>;
  adjustStock: (productId: string, delta: number, reason: string) => Promise<void>;
  saveCategory: (cat: Omit<Category, 'id'> & { id?: string }) => Promise<void>;
  deleteCategory: (categoryId: string) => Promise<void>;
  updateOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;
  updateOrderDelivery: (orderId: string, delivery: { addressLine: string; city: string; postalCode: string; instructions: string }) => Promise<void>;
  updatePaymentStatus: (paymentId: string, status: PaymentStatus) => Promise<void>;
  updateCustomerStatus: (uid: string, status: 'active' | 'suspended') => Promise<void>;
  saveCoupon: (coupon: Coupon) => Promise<void>;
  deleteCoupon: (couponId: string) => Promise<void>;
  updateReviewStatus: (reviewId: string, status: ReviewStatus) => Promise<void>;
  markNotificationRead: (notificationId: string) => Promise<void>;
  createNotification: (title: string, message: string, type: StoreNotification['type'], userId?: string) => Promise<void>;
  updateStoreSettings: (next: Partial<StoreSettings>) => Promise<void>;

  // Toasts
  toasts: ToastMessage[];
  showToast: (text: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: string) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export const StoreProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [state, setState] = useState<StoredState>(() => loadInitialState());
  const [page, setPage] = useState<CustomerPage>('home');
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [accountTab, setAccountTab] = useState<AccountTab>('overview');
  const [adminTab, setAdminTab] = useState<AdminTab>('overview');
  const [trackingLookupCode, setTrackingLookupCode] = useState<string>('');
  const [lastOrderResult, setLastOrderResult] = useState<{
    order: Order;
    success: boolean;
    gateway: PaymentGateway;
  } | null>(null);

  const [guestCart, setGuestCart] = useState<CartItem[]>(() => loadGuestCart());
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const effectiveRole: EffectiveRole = !firebaseUser
    ? 'guest'
    : isAdmin
      ? 'admin'
      : 'customer';

  const activeCart = firebaseUser ? state.cart : guestCart;

  const showToast = useCallback((text: string, tone: ToastMessage['tone'] = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-1), { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3000);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Persist guest cart in sessionStorage only
  useEffect(() => {
    if (!firebaseUser) {
      saveGuestCart(guestCart);
    }
  }, [firebaseUser, guestCart]);

  // Persist local catalog/store state
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }, [state]);

  // Startup Firestore connectivity check & public catalog hydrate
  useEffect(() => {
    void testFirestoreConnection();

    const loadPublicCatalog = async () => {
      try {
        const [catSnap, prodSnap, settingsSnap, couponSnap] = await Promise.all([
          getDocs(query(collection(db, 'categories'), limit(20))),
          getDocs(query(collection(db, 'products'), limit(100))),
          getDoc(doc(db, 'settings', 'store')),
          getDocs(query(collection(db, 'coupons'), where('active', '==', true), limit(25))),
        ]);

        setState((prev) => {
          const next = { ...prev };
          if (!catSnap.empty) {
            next.categories = catSnap.docs
              .map((d) => d.data() as Category)
              .sort((a, b) => a.sortOrder - b.sortOrder);
          }
          if (!prodSnap.empty) {
            next.products = prodSnap.docs.map((d) => {
              const data = d.data() as Record<string, unknown>;
              return {
                ...data,
                updatedAt:
                  typeof data.updatedAt === 'object' && data.updatedAt && 'toDate' in data.updatedAt
                    ? (data.updatedAt as { toDate: () => Date }).toDate().toISOString()
                    : String(data.updatedAt || new Date().toISOString()),
              } as Product;
            });
          }
          if (settingsSnap.exists()) {
            const s = settingsSnap.data() as Record<string, unknown>;
            next.settings = {
              ...prev.settings,
              ...s,
              updatedAt:
                typeof s.updatedAt === 'object' && s.updatedAt && 'toDate' in s.updatedAt
                  ? (s.updatedAt as { toDate: () => Date }).toDate().toISOString()
                  : String(s.updatedAt || prev.settings.updatedAt),
            } as StoreSettings;
          }
          if (!couponSnap.empty) {
            next.coupons = couponSnap.docs.map((d) => {
              const c = d.data() as Record<string, unknown>;
              const startsAt =
                c.startsAt && typeof c.startsAt === 'object' && 'toDate' in c.startsAt
                  ? (c.startsAt as { toDate: () => Date }).toDate().toISOString()
                  : typeof c.startsAt === 'string' && c.startsAt
                    ? c.startsAt
                    : undefined;
              return {
                ...c,
                ...(startsAt ? { startsAt } : {}),
                expiresAt:
                  typeof c.expiresAt === 'object' && c.expiresAt && 'toDate' in c.expiresAt
                    ? (c.expiresAt as { toDate: () => Date }).toDate().toISOString()
                    : String(c.expiresAt || '2027-12-31T23:59:59Z'),
              } as Coupon;
            });
          }
          return next;
        });
      } catch {
        // Keep seeded local catalog smoothly when Firestore rules/docs are still initializing
      }
    };

    void loadPublicCatalog();
  }, []);

  // Firebase Auth listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);
      if (!fbUser) {
        setUserProfile(null);
        setIsAdmin(false);
        setState((prev) => ({
          ...prev,
          cart: [],
          wishlist: [],
          addresses: [],
          orders: [],
          payments: [],
          notifications: [],
          customers: [],
          inventoryLogs: [],
          subscribers: [],
          appliedCouponCode: '',
        }));
        setAuthReady(true);
        return;
      }

      const emailLower = (fbUser.email || '').toLowerCase();
      let adminFlag =
        emailLower === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase() && fbUser.emailVerified;

      if (!adminFlag) {
        try {
          const adminDoc = await getDoc(doc(db, 'admins', fbUser.uid));
          adminFlag = adminDoc.exists();
        } catch {
          adminFlag = false;
        }
      }
      setIsAdmin(adminFlag);

      try {
        const userRef = doc(db, 'users', fbUser.uid);
        const snap = await getDoc(userRef);
        const nowIso = new Date().toISOString();
        if (snap.exists()) {
          const data = snap.data() as Record<string, unknown>;
          setUserProfile({
            uid: fbUser.uid,
            displayName: String(data.displayName || fbUser.displayName || 'Customer'),
            email: String(data.email || fbUser.email || ''),
            phone: String(data.phone || ''),
            role: adminFlag ? 'admin' : ((data.role as 'customer' | 'admin') || 'customer'),
            status: (data.status as 'active' | 'suspended') || 'active',
            createdAt: toIsoString(data.createdAt, nowIso),
            updatedAt: toIsoString(data.updatedAt, nowIso),
          });
        } else if (fbUser.email && fbUser.emailVerified) {
          const newProfile: UserProfile = {
            uid: fbUser.uid,
            displayName: fbUser.displayName || fbUser.email.split('@')[0],
            email: fbUser.email,
            phone: fbUser.phoneNumber || '',
            role: adminFlag ? 'admin' : 'customer',
            status: 'active',
            createdAt: nowIso,
            updatedAt: nowIso,
          };
          await setDoc(userRef, {
            uid: fbUser.uid,
            displayName: newProfile.displayName,
            email: newProfile.email,
            phone: newProfile.phone,
            role: 'customer',
            status: 'active',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          setUserProfile(newProfile);
        }
      } catch (err) {
        console.warn('User profile sync skipped:', err);
      }

      // Hydrate user-scoped private data from Firestore (and store-wide ops for admins)
      try {
        const [addrSnap, cartSnap, wishSnap, ordersSnap, paySnap, notifSnap] = await Promise.all([
          getDocs(collection(db, 'users', fbUser.uid, 'addresses')).catch(() => null),
          getDocs(collection(db, 'users', fbUser.uid, 'cart')).catch(() => null),
          getDocs(collection(db, 'users', fbUser.uid, 'wishlist')).catch(() => null),
          getDocs(
            adminFlag
              ? query(collection(db, 'orders'), limit(100))
              : query(collection(db, 'orders'), where('userId', '==', fbUser.uid), limit(50))
          ).catch(() => null),
          getDocs(
            adminFlag
              ? query(collection(db, 'payments'), limit(100))
              : query(collection(db, 'payments'), where('userId', '==', fbUser.uid), limit(50))
          ).catch(() => null),
          getDocs(
            adminFlag
              ? query(collection(db, 'notifications'), limit(60))
              : query(collection(db, 'notifications'), where('userId', '==', fbUser.uid), limit(40))
          ).catch(() => null),
        ]);

        const loadedAddresses: Address[] = addrSnap
          ? addrSnap.docs.map((d) => {
              const raw = d.data() as Record<string, unknown>;
              return {
                id: String(raw.id || d.id),
                label: String(raw.label || 'Home'),
                recipientName: String(raw.recipientName || ''),
                phone: String(raw.phone || ''),
                addressLine: String(raw.addressLine || ''),
                city: String(raw.city || ''),
                postalCode: String(raw.postalCode || ''),
                isDefault: Boolean(raw.isDefault),
                createdAt: toIsoString(raw.createdAt),
              };
            })
          : [];

        const loadedCart: CartItem[] = cartSnap
          ? cartSnap.docs
              .map((d) => {
                const raw = d.data() as Record<string, unknown>;
                return {
                  productId: String(raw.productId || d.id),
                  quantity: Math.max(1, Math.min(99, Number(raw.quantity || 1))),
                };
              })
          : [];

        const loadedWishlist: string[] = wishSnap
          ? wishSnap.docs.map((d) => String((d.data() as Record<string, unknown>).productId || d.id))
          : [];

        let loadedOrders: Order[] = [];
        if (ordersSnap && !ordersSnap.empty) {
          loadedOrders = await Promise.all(
            ordersSnap.docs.map(async (d) => {
              const raw = d.data() as Record<string, unknown>;
              let items: Order['items'] = Array.isArray((raw as { items?: unknown }).items)
                ? (raw as { items: Order['items'] }).items
                : [];
              if (items.length === 0) {
                try {
                  const itemsSnap = await getDocs(collection(db, 'orders', d.id, 'items'));
                  items = itemsSnap.docs.map((itemDoc) => itemDoc.data() as Order['items'][number]);
                } catch {
                  items = [];
                }
              }
              return {
                ...(raw as unknown as Order),
                id: String(raw.id || d.id),
                items,
                createdAt: toIsoString(raw.createdAt),
                updatedAt: toIsoString(raw.updatedAt),
              };
            })
          );
          loadedOrders.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        }

        const loadedPayments: PaymentRecord[] = paySnap
          ? paySnap.docs
              .map((d) => {
                const raw = d.data() as Record<string, unknown>;
                return {
                  ...(raw as unknown as PaymentRecord),
                  id: String(raw.id || d.id),
                  customerName: String(raw.customerName || ''),
                  createdAt: toIsoString(raw.createdAt),
                  updatedAt: toIsoString(raw.updatedAt),
                };
              })
              .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
          : [];

        const loadedNotifications: StoreNotification[] = notifSnap
          ? notifSnap.docs
              .map((d) => {
                const raw = d.data() as Record<string, unknown>;
                return {
                  id: String(raw.id || d.id),
                  userId: String(raw.userId || fbUser.uid),
                  type: (raw.type as StoreNotification['type']) || 'order',
                  title: String(raw.title || ''),
                  message: String(raw.message || ''),
                  read: Boolean(raw.read),
                  createdAt: toIsoString(raw.createdAt),
                };
              })
              .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
          : [];

        // Hydrate admin-only management collections
        let loadedCustomers: UserProfile[] = [];
        let loadedLogs: InventoryLog[] = [];
        let loadedSubscribers: string[] = [];

        if (adminFlag) {
          const [usersSnap, logsSnap, subsSnap] = await Promise.all([
            getDocs(query(collection(db, 'users'), limit(100))).catch(() => null),
            getDocs(query(collection(db, 'inventory_logs'), limit(80))).catch(() => null),
            getDocs(query(collection(db, 'subscribers'), limit(100))).catch(() => null),
          ]);

          if (usersSnap) {
            const orderStats = new Map<string, { count: number; spent: number }>();
            loadedOrders.forEach((o) => {
              if (o.status === 'Cancelled') return;
              const prev = orderStats.get(o.userId) || { count: 0, spent: 0 };
              orderStats.set(o.userId, { count: prev.count + 1, spent: prev.spent + o.total });
            });
            loadedCustomers = usersSnap.docs.map((d) => {
              const raw = d.data() as Record<string, unknown>;
              const uid = String(raw.uid || d.id);
              const stats = orderStats.get(uid);
              return {
                uid,
                displayName: String(raw.displayName || 'Customer'),
                email: String(raw.email || ''),
                phone: String(raw.phone || ''),
                role: (raw.role as 'customer' | 'admin') || 'customer',
                status: (raw.status as 'active' | 'suspended') || 'active',
                totalOrders: stats?.count ?? 0,
                totalSpent: stats?.spent ?? 0,
                createdAt: toIsoString(raw.createdAt),
                updatedAt: toIsoString(raw.updatedAt),
              };
            });
          }

          if (logsSnap) {
            loadedLogs = logsSnap.docs
              .map((d) => {
                const raw = d.data() as Record<string, unknown>;
                return {
                  id: String(raw.id || d.id),
                  productId: String(raw.productId || ''),
                  productName: String(raw.productName || ''),
                  delta: Number(raw.delta || 0),
                  newStock: Number(raw.newStock || 0),
                  reason: String(raw.reason || ''),
                  actorUid: String(raw.actorUid || ''),
                  createdAt: toIsoString(raw.createdAt),
                };
              })
              .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
          }

          if (subsSnap) {
            loadedSubscribers = Array.from(
              new Set(
                subsSnap.docs
                  .map((d) => String((d.data() as Record<string, unknown>).email || ''))
                  .filter(Boolean)
              )
            );
          }
        }

        // Merge any guest session cart items into the signed-in user's cart
        const pendingGuestCart = loadGuestCart();
        const mergedCart = [...loadedCart];
        for (const gItem of pendingGuestCart) {
          const idx = mergedCart.findIndex((i) => i.productId === gItem.productId);
          const nextQty =
            idx >= 0 ? Math.min(99, mergedCart[idx].quantity + gItem.quantity) : gItem.quantity;
          if (idx >= 0) {
            mergedCart[idx] = { ...mergedCart[idx], quantity: nextQty };
          } else {
            mergedCart.push({ productId: gItem.productId, quantity: nextQty });
          }
          void setDoc(doc(db, 'users', fbUser.uid, 'cart', gItem.productId), {
            productId: gItem.productId,
            quantity: nextQty,
            updatedAt: serverTimestamp(),
          }).catch(() => {});
        }
        if (pendingGuestCart.length > 0) {
          setGuestCart([]);
          saveGuestCart([]);
        }

        setState((prev) => ({
          ...prev,
          cart: mergedCart,
          wishlist: loadedWishlist,
          addresses: loadedAddresses,
          orders: loadedOrders,
          payments: loadedPayments,
          notifications: loadedNotifications,
          customers: adminFlag ? loadedCustomers : [],
          inventoryLogs: adminFlag ? loadedLogs : [],
          subscribers: adminFlag ? loadedSubscribers : [],
        }));
      } catch (err) {
        console.warn('Firestore user hydration note:', err);
      }

      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const navigate = useCallback(
    (
      nextPage: CustomerPage,
      options?: {
        productId?: string;
        category?: string;
        search?: string;
        accountTab?: AccountTab;
        adminTab?: AdminTab;
        trackingCode?: string;
      }
    ) => {
      if (options?.productId) {
        const pid = options.productId;
        setSelectedProductId(pid);
        setState((prev) => ({
          ...prev,
          recentlyViewed: [
            pid,
            ...prev.recentlyViewed.filter((id) => id !== pid),
          ].slice(0, 6),
        }));
        // Hydrate approved product reviews from Firestore for live multi-user visibility
        void getDocs(
          query(collection(db, 'products', pid, 'reviews'), where('status', '==', 'approved'), limit(50))
        )
          .then((snap) => {
            if (snap.empty) return;
            const loaded: Review[] = snap.docs.map((d) => {
              const raw = d.data() as Record<string, unknown>;
              return {
                id: String(raw.id || d.id),
                productId: String(raw.productId || pid),
                userId: String(raw.userId || ''),
                authorName: String(raw.authorName || 'Customer'),
                rating: Number(raw.rating || 5),
                comment: String(raw.comment || ''),
                status: (raw.status as ReviewStatus) || 'approved',
                reported: Boolean(raw.reported),
                createdAt: toIsoString(raw.createdAt),
                ...(raw.updatedAt ? { updatedAt: toIsoString(raw.updatedAt) } : {}),
              };
            });
            setState((prev) => {
              const others = prev.reviews.filter((r) => r.productId !== pid);
              const mergedIds = new Set(loaded.map((r) => r.id));
              const localForProd = prev.reviews.filter(
                (r) => r.productId === pid && !mergedIds.has(r.id)
              );
              return {
                ...prev,
                reviews: [...loaded, ...localForProd, ...others],
              };
            });
          })
          .catch(() => {});
      }
      if (options?.category !== undefined) {
        setSelectedCategory(options.category);
      }
      if (options?.search !== undefined) {
        setSearchQuery(options.search);
      }
      if (options?.accountTab) {
        setAccountTab(options.accountTab);
      }
      if (options?.adminTab) {
        setAdminTab(options.adminTab);
      }
      if (options?.trackingCode !== undefined) {
        setTrackingLookupCode(options.trackingCode);
      }
      setPage(nextPage);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    []
  );

  const resolveAdminStatus = useCallback(async (fbUser: FirebaseUser): Promise<boolean> => {
    const emailLower = (fbUser.email || '').toLowerCase();
    if (emailLower === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase() && fbUser.emailVerified) {
      return true;
    }
    try {
      const adminDoc = await getDoc(doc(db, 'admins', fbUser.uid));
      return adminDoc.exists();
    } catch {
      return false;
    }
  }, []);

  const signInWithGoogle = useCallback(async (): Promise<{ ok: boolean; role: EffectiveRole }> => {
    try {
      const credential = await signInWithPopup(auth, googleProvider);
      const adminFlag = await resolveAdminStatus(credential.user);
      const resolvedRole: EffectiveRole = adminFlag ? 'admin' : 'customer';
      showToast(
        adminFlag ? 'Signed in as Store Administrator.' : 'Signed in successfully.',
        'success'
      );
      return { ok: true, role: resolvedRole };
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Sign-in cancelled.';
      showToast(msg.includes('popup-closed') ? 'Sign-in cancelled.' : 'Unable to sign in right now.', 'error');
      return { ok: false, role: 'guest' };
    }
  }, [resolveAdminStatus, showToast]);

  const signOutUser = useCallback(async () => {
    await signOut(auth);
    showToast('Signed out of Green Mart.', 'info');
    setPage('home');
  }, [showToast]);

  const updateProfile = useCallback(
    async (updates: { displayName: string; phone: string }) => {
      if (!firebaseUser) {
        showToast('Please sign in to update your profile.', 'error');
        return;
      }
      const cleanName = updates.displayName.trim();
      const cleanPhone = updates.phone.trim();
      if (!cleanName) return;

      try {
        await updateDoc(doc(db, 'users', firebaseUser.uid), {
          displayName: cleanName.slice(0, 120),
          phone: cleanPhone.slice(0, 32),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${firebaseUser.uid}`);
      }

      setUserProfile((prev) =>
        prev
          ? { ...prev, displayName: cleanName, phone: cleanPhone, updatedAt: new Date().toISOString() }
          : null
      );
      showToast('Profile details updated.');
    },
    [firebaseUser, showToast]
  );

  const appliedCoupon = useMemo(
    () =>
      state.appliedCouponCode
        ? state.coupons.find((c) => c.code.toUpperCase() === state.appliedCouponCode.toUpperCase()) || null
        : null,
    [state.appliedCouponCode, state.coupons]
  );

  const cartTotals = useMemo(
    () =>
      calculateCartTotals(
        activeCart,
        state.products,
        appliedCoupon,
        state.settings.deliveryFee,
        state.settings.freeDeliveryThreshold
      ),
    [activeCart, state.products, appliedCoupon, state.settings.deliveryFee, state.settings.freeDeliveryThreshold]
  );

  const addToCart = useCallback(
    (productId: string, quantity = 1) => {
      const product = state.products.find((p) => p.id === productId);
      if (!product) return;
      if (product.stock <= 0) {
        showToast(`${product.name} is currently out of stock.`, 'error');
        return;
      }

      if (!firebaseUser) {
        setGuestCart((prev) => {
          const existing = prev.find((item) => item.productId === productId);
          const nextQty = Math.min(product.stock, (existing?.quantity || 0) + quantity);
          return existing
            ? prev.map((item) => (item.productId === productId ? { ...item, quantity: nextQty } : item))
            : [...prev, { productId, quantity: Math.min(product.stock, quantity) }];
        });
        showToast(`Added ${product.name} to session cart.`);
        return;
      }

      setState((prev) => {
        const existing = prev.cart.find((item) => item.productId === productId);
        const nextQty = Math.min(product.stock, (existing?.quantity || 0) + quantity);
        const nextCart = existing
          ? prev.cart.map((item) => (item.productId === productId ? { ...item, quantity: nextQty } : item))
          : [...prev.cart, { productId, quantity: Math.min(product.stock, quantity) }];

        void setDoc(doc(db, 'users', firebaseUser.uid, 'cart', productId), {
          productId,
          quantity: nextQty,
          updatedAt: serverTimestamp(),
        }).catch(() => {});
        return { ...prev, cart: nextCart };
      });

      showToast(`Added ${product.name} to cart.`);
    },
    [firebaseUser, showToast, state.products]
  );

  const updateCartQty = useCallback(
    (productId: string, quantity: number) => {
      const product = state.products.find((p) => p.id === productId);
      if (!product) return;
      const clamped = quantity <= 0 ? 0 : Math.min(product.stock > 0 ? product.stock : 99, Math.min(99, quantity));

      if (!firebaseUser) {
        setGuestCart((prev) =>
          clamped <= 0
            ? prev.filter((i) => i.productId !== productId)
            : prev.map((i) => (i.productId === productId ? { ...i, quantity: clamped } : i))
        );
        return;
      }

      if (clamped <= 0) {
        setState((prev) => ({
          ...prev,
          cart: prev.cart.filter((i) => i.productId !== productId),
        }));
        void deleteDoc(doc(db, 'users', firebaseUser.uid, 'cart', productId)).catch(() => {});
        return;
      }
      setState((prev) => ({
        ...prev,
        cart: prev.cart.map((i) => (i.productId === productId ? { ...i, quantity: clamped } : i)),
      }));
      void setDoc(doc(db, 'users', firebaseUser.uid, 'cart', productId), {
        productId,
        quantity: clamped,
        updatedAt: serverTimestamp(),
      }).catch(() => {});
    },
    [firebaseUser, state.products]
  );

  const removeFromCart = useCallback(
    (productId: string) => {
      if (!firebaseUser) {
        setGuestCart((prev) => prev.filter((i) => i.productId !== productId));
        showToast('Item removed from cart.', 'info');
        return;
      }
      setState((prev) => ({
        ...prev,
        cart: prev.cart.filter((i) => i.productId !== productId),
      }));
      void deleteDoc(doc(db, 'users', firebaseUser.uid, 'cart', productId)).catch(() => {});
      showToast('Item removed from cart.', 'info');
    },
    [firebaseUser, showToast]
  );

  const clearCart = useCallback(() => {
    if (!firebaseUser) {
      setGuestCart([]);
      setState((prev) => ({ ...prev, appliedCouponCode: '' }));
      return;
    }
    setState((prev) => {
      for (const item of prev.cart) {
        void deleteDoc(doc(db, 'users', firebaseUser.uid, 'cart', item.productId)).catch(() => {});
      }
      return { ...prev, cart: [], appliedCouponCode: '' };
    });
  }, [firebaseUser]);

  const toggleWishlist = useCallback(
    (productId: string) => {
      if (!firebaseUser) {
        showToast('Sign in to save items to your permanent wishlist.', 'info');
        setPage('auth');
        return;
      }
      const product = state.products.find((p) => p.id === productId);
      setState((prev) => {
        const exists = prev.wishlist.includes(productId);
        const nextWishlist = exists
          ? prev.wishlist.filter((id) => id !== productId)
          : [productId, ...prev.wishlist];
        const ref = doc(db, 'users', firebaseUser.uid, 'wishlist', productId);
        if (exists) {
          void deleteDoc(ref).catch(() => {});
        } else {
          void setDoc(ref, { productId, addedAt: serverTimestamp() }).catch(() => {});
        }
        showToast(
          exists
            ? `Removed ${product?.name || 'item'} from wishlist.`
            : `Saved ${product?.name || 'item'} to wishlist.`,
          'info'
        );
        return { ...prev, wishlist: nextWishlist };
      });
    },
    [firebaseUser, showToast, state.products]
  );

  const applyCouponCode = useCallback(
    (rawCode: string): { ok: boolean; message: string } => {
      const code = rawCode.trim().toUpperCase();
      if (!code) return { ok: false, message: 'Enter a coupon code.' };
      const match = state.coupons.find((c) => c.code.toUpperCase() === code) || null;
      const result = validateCoupon(match, cartTotals.subtotal);
      if (!result.valid) {
        return { ok: false, message: result.reason || 'Invalid coupon code.' };
      }
      setState((prev) => ({ ...prev, appliedCouponCode: code }));
      showToast(`Coupon ${code} applied!`);
      return { ok: true, message: `Coupon ${code} applied.` };
    },
    [cartTotals.subtotal, showToast, state.coupons]
  );

  const removeCoupon = useCallback(() => {
    setState((prev) => ({ ...prev, appliedCouponCode: '' }));
    showToast('Coupon removed.', 'info');
  }, [showToast]);

  const placeOrder = useCallback(
    async (input: CheckoutFormInput, simulateFailure = false): Promise<Order> => {
      if (!firebaseUser) {
        showToast('Please sign in or register to place an order.', 'error');
        setPage('auth');
        throw new Error('Authentication required to place an order.');
      }
      const stockCheck = validateCartAvailability(activeCart, state.products);
      if (!stockCheck.valid) {
        showToast(stockCheck.issues[0], 'error');
        throw new Error(stockCheck.issues[0]);
      }
      const nowIso = new Date().toISOString();
      const seq = Number(`${String(Date.now()).slice(-6)}${Math.floor(10 + Math.random() * 89)}`);
      const orderNumber = generateOrderNumber(seq);
      const orderId = `ord-${orderNumber.toLowerCase()}`;
      const gateway: PaymentGateway =
        input.paymentMethod === 'cod' ? 'COD' : input.gateway || 'PayHere';
      const paymentRef = generatePaymentRef(gateway, orderNumber);

      const items = activeCart
        .map((line) => {
          const prod = state.products.find((p) => p.id === line.productId);
          if (!prod) return null;
          const unitPrice = getEffectiveUnitPrice(prod);
          return {
            productId: prod.id,
            productName: prod.name,
            unitPrice,
            unitLabel: prod.unitLabel,
            quantity: line.quantity,
            lineTotal: Math.round(unitPrice * line.quantity * 100) / 100,
          };
        })
        .filter((x): x is NonNullable<typeof x> => Boolean(x));

      // Online card payments remain Pending until verified gateway notification arrives
      const paymentStatus: PaymentStatus =
        input.paymentMethod === 'cod' ? 'Pending' : simulateFailure ? 'Failed' : 'Pending';
      const orderStatus: OrderStatus = 'Pending';

      const uid = firebaseUser.uid;
      const order: Order = {
        id: orderId,
        orderNumber,
        userId: uid,
        customerName: input.customerName.trim(),
        email: input.email.trim(),
        phone: input.phone.trim(),
        addressLine: input.addressLine.trim(),
        city: input.city.trim(),
        postalCode: input.postalCode.trim(),
        instructions: input.instructions.trim(),
        status: orderStatus,
        paymentMethod: input.paymentMethod,
        paymentStatus,
        paymentRef,
        couponCode: appliedCoupon ? appliedCoupon.code : '',
        subtotal: cartTotals.subtotal,
        discountAmount: cartTotals.discountAmount,
        deliveryFee: cartTotals.deliveryFee,
        total: cartTotals.total,
        itemCount: cartTotals.itemCount,
        items,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      const paymentRecord: PaymentRecord = {
        id: `pay-${orderNumber.toLowerCase()}`,
        orderId,
        orderNumber,
        userId: uid,
        customerName: order.customerName,
        method: input.paymentMethod,
        gateway,
        transactionRef: paymentRef,
        amount: order.total,
        currency: 'LKR',
        status: paymentStatus,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      // Write to Firestore if user is signed in & verified
      if (firebaseUser && firebaseUser.emailVerified) {
        try {
          const batch = writeBatch(db);
          batch.set(doc(db, 'orders', orderId), {
            id: order.id,
            orderNumber: order.orderNumber,
            userId: firebaseUser.uid,
            customerName: order.customerName,
            email: order.email,
            phone: order.phone,
            addressLine: order.addressLine,
            city: order.city,
            postalCode: order.postalCode,
            instructions: order.instructions,
            status: 'Pending',
            paymentMethod: order.paymentMethod,
            paymentStatus: order.paymentStatus,
            paymentRef: order.paymentRef,
            couponCode: order.couponCode,
            subtotal: order.subtotal,
            discountAmount: order.discountAmount,
            deliveryFee: order.deliveryFee,
            total: order.total,
            itemCount: order.itemCount,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          items.forEach((it, idx) => {
            batch.set(doc(db, 'orders', orderId, 'items', `item-${idx + 1}`), it);
          });
          batch.set(doc(db, 'order_tracking', orderNumber), {
            orderNumber,
            status: 'Pending',
            paymentStatus: order.paymentStatus,
            paymentMethod: order.paymentMethod,
            city: order.city,
            itemCount: order.itemCount,
            total: order.total,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          batch.set(doc(db, 'payments', paymentRecord.id), {
            id: paymentRecord.id,
            orderId: paymentRecord.orderId,
            orderNumber: paymentRecord.orderNumber,
            userId: firebaseUser.uid,
            method: paymentRecord.method,
            gateway: paymentRecord.gateway,
            transactionRef: paymentRecord.transactionRef,
            amount: paymentRecord.amount,
            currency: 'LKR',
            status: paymentRecord.status,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          await batch.commit();
        } catch (err) {
          console.warn('Order persisted locally; Firestore sync note:', err);
        }
      }

      // Reduce local stock & log inventory changes on non-failed orders
      setState((prev) => {
        const nextProducts = simulateFailure
          ? prev.products
          : prev.products.map((prod) => {
              const ordered = items.find((i) => i.productId === prod.id);
              if (!ordered) return prod;
              return {
                ...prod,
                stock: Math.max(0, prod.stock - ordered.quantity),
                soldCount: prod.soldCount + ordered.quantity,
                updatedAt: nowIso,
              };
            });

        const newLogs: InventoryLog[] = simulateFailure
          ? []
          : items.map((i, idx) => {
              const updatedProd = nextProducts.find((p) => p.id === i.productId);
              return {
                id: `log-${Date.now()}-${idx}`,
                productId: i.productId,
                productName: i.productName,
                delta: -i.quantity,
                newStock: updatedProd?.stock ?? 0,
                reason: `Order ${orderNumber} placed`,
                actorUid: uid,
                createdAt: nowIso,
              };
            });

        const notif: StoreNotification = {
          id: `not-${Date.now()}`,
          userId: uid,
          type: simulateFailure ? 'payment' : 'order',
          title: simulateFailure
            ? `Payment failed for ${orderNumber}`
            : `Order ${orderNumber} ${orderStatus.toLowerCase()}`,
          message: simulateFailure
            ? `Your ${gateway} transaction (${paymentRef}) could not be verified. Please retry payment.`
            : `Thank you! Your order totaling LKR ${order.total.toLocaleString('en-LK')} has been received.`,
          read: false,
          createdAt: nowIso,
        };

        const nextCoupons = appliedCoupon
          ? prev.coupons.map((c) =>
              c.code === appliedCoupon.code ? { ...c, usedCount: c.usedCount + 1 } : c
            )
          : prev.coupons;

        return {
          ...prev,
          orders: [order, ...prev.orders],
          payments: [paymentRecord, ...prev.payments],
          products: nextProducts,
          inventoryLogs: [...newLogs, ...prev.inventoryLogs].slice(0, 60),
          notifications: [notif, ...prev.notifications],
          coupons: nextCoupons,
          cart: simulateFailure ? prev.cart : [],
          appliedCouponCode: simulateFailure ? prev.appliedCouponCode : '',
        };
      });

      setLastOrderResult({ order, success: !simulateFailure, gateway });
      setTrackingLookupCode(orderNumber);
      setPage('payment-result');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return order;
    },
    [activeCart, appliedCoupon, cartTotals, firebaseUser, showToast, state.orders.length, state.products]
  );

  const findOrderForTracking = useCallback(
    async (rawCode: string): Promise<Order | null> => {
      const code = rawCode.trim().toUpperCase();
      if (!code) return null;
      const localMatch = state.orders.find((o) => o.orderNumber.toUpperCase() === code);
      if (localMatch) {
        // Expose full PII only to admin or the owning customer; guests receive non-PII tracking projection.
        const canViewFull =
          Boolean(firebaseUser) && (isAdmin || localMatch.userId === firebaseUser?.uid);
        if (canViewFull) return localMatch;
        return {
          ...localMatch,
          userId: '',
          customerName: 'Verified Customer',
          email: '',
          phone: '',
          addressLine: 'Confirmed Delivery Address',
          postalCode: '',
          instructions: '',
          paymentRef: '',
          items: [],
        };
      }
      try {
        const snap = await getDoc(doc(db, 'order_tracking', code));
        if (snap.exists()) {
          const data = snap.data() as Record<string, unknown>;
          return {
            id: code,
            orderNumber: String(data.orderNumber || code),
            userId: '',
            customerName: 'Verified Customer',
            email: '',
            phone: '',
            addressLine: 'Confirmed Delivery Address',
            city: String(data.city || 'Sri Lanka'),
            postalCode: '',
            instructions: '',
            status: (data.status as OrderStatus) || 'Pending',
            paymentMethod: (data.paymentMethod as Order['paymentMethod']) || 'cod',
            paymentStatus: (data.paymentStatus as PaymentStatus) || 'Pending',
            paymentRef: '',
            couponCode: '',
            subtotal: Number(data.total || 0),
            discountAmount: 0,
            deliveryFee: 0,
            total: Number(data.total || 0),
            itemCount: Number(data.itemCount || 1),
            items: [],
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
        }
      } catch {
        // Ignore lookup error
      }
      return null;
    },
    [firebaseUser, isAdmin, state.orders]
  );

  const cancelCustomerOrder = useCallback(
    async (orderId: string) => {
      if (!firebaseUser) {
        showToast('Sign in to cancel your order.', 'error');
        return;
      }
      const target = state.orders.find((o) => o.id === orderId);
      if (!target || !canCancelOrder(effectiveRole, firebaseUser.uid, target)) {
        showToast('Only pending orders owned by your account can be cancelled.', 'error');
        return;
      }
      if (firebaseUser.emailVerified) {
        try {
          await updateDoc(doc(db, 'orders', orderId), {
            status: 'Cancelled',
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          console.warn('Order cancellation local only:', err);
        }
      }
      const nowIso = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        orders: prev.orders.map((o) =>
          o.id === orderId ? { ...o, status: 'Cancelled', updatedAt: nowIso } : o
        ),
        products: prev.products.map((prod) => {
          const line = target.items.find((i) => i.productId === prod.id);
          return line ? { ...prod, stock: prod.stock + line.quantity } : prod;
        }),
      }));
      showToast(`Order ${target.orderNumber} cancelled and stock restored.`, 'info');
    },
    [effectiveRole, firebaseUser, showToast, state.orders]
  );

  const retryFailedPayment = useCallback(
    async (orderId: string) => {
      if (!firebaseUser) {
        showToast('Sign in to retry payment.', 'error');
        return;
      }
      const target = state.orders.find((o) => o.id === orderId);
      if (!target || target.userId !== firebaseUser.uid) {
        showToast('Only the order owner can retry this payment.', 'error');
        return;
      }
      if (target.paymentMethod !== 'online_card' || target.paymentStatus !== 'Failed') {
        showToast('Only failed online card payments can be retried.', 'error');
        return;
      }
      const matchingPay = state.payments.find((p) => p.orderId === orderId);
      const gateway: PaymentGateway = matchingPay?.gateway === 'WEBXPAY' ? 'WEBXPAY' : 'PayHere';
      const newRef = generatePaymentRef(gateway, target.orderNumber);
      const nowIso = new Date().toISOString();

      if (firebaseUser.emailVerified) {
        try {
          const batch = writeBatch(db);
          batch.update(doc(db, 'orders', orderId), {
            paymentStatus: 'Pending',
            paymentRef: newRef,
            updatedAt: serverTimestamp(),
          });
          if (matchingPay) {
            batch.update(doc(db, 'payments', matchingPay.id), {
              status: 'Pending',
              transactionRef: newRef,
              updatedAt: serverTimestamp(),
            });
          }
          await batch.commit();
        } catch (err) {
          console.warn('Payment retry updated locally:', err);
        }
      }

      setState((prev) => ({
        ...prev,
        orders: prev.orders.map((o) =>
          o.id === orderId
            ? { ...o, paymentStatus: 'Pending', paymentRef: newRef, updatedAt: nowIso }
            : o
        ),
        payments: prev.payments.map((p) =>
          p.orderId === orderId
            ? { ...p, status: 'Pending', transactionRef: newRef, updatedAt: nowIso }
            : p
        ),
        notifications: [
          {
            id: `not-${Date.now()}`,
            userId: target.userId,
            type: 'payment',
            title: `Payment retry initiated for ${target.orderNumber}`,
            message: `New ${gateway} reference ${newRef} is awaiting verified gateway confirmation.`,
            read: false,
            createdAt: nowIso,
          },
          ...prev.notifications,
        ],
      }));
      showToast(`Payment retry started (${newRef}). Awaiting gateway confirmation.`, 'info');
    },
    [firebaseUser, showToast, state.orders, state.payments]
  );

  const recomputeProductRating = (reviewsList: Review[], productsList: Product[], productId: string): Product[] => {
    const prodReviews = reviewsList.filter((r) => r.productId === productId && r.status === 'approved');
    const avg = prodReviews.reduce((acc, r) => acc + r.rating, 0) / Math.max(1, prodReviews.length);
    return productsList.map((p) =>
      p.id === productId
        ? { ...p, rating: prodReviews.length > 0 ? Math.round(avg * 10) / 10 : 0, reviewCount: prodReviews.length }
        : p
    );
  };

  const submitReview = useCallback(
    async (productId: string, rating: number, comment: string, authorName?: string) => {
      if (!firebaseUser) {
        showToast('Please sign in to submit a product review.', 'error');
        setPage('auth');
        return;
      }
      const nowIso = new Date().toISOString();
      const reviewId = `rev-${Date.now()}`;
      const name = (authorName || userProfile?.displayName || firebaseUser.displayName || 'Green Mart Customer').trim();
      const review: Review = {
        id: reviewId,
        productId,
        userId: firebaseUser.uid,
        authorName: name.slice(0, 120),
        rating: Math.max(1, Math.min(5, Math.round(rating))),
        comment: comment.trim().slice(0, 1000),
        status: 'approved',
        reported: false,
        createdAt: nowIso,
      };

      if (firebaseUser.emailVerified) {
        try {
          await setDoc(doc(db, 'products', productId, 'reviews', reviewId), {
            id: review.id,
            productId: review.productId,
            userId: firebaseUser.uid,
            authorName: review.authorName,
            rating: review.rating,
            comment: review.comment,
            status: 'approved',
            createdAt: serverTimestamp(),
          });
        } catch {
          // Graceful local fallback
        }
      }

      setState((prev) => {
        const nextReviews = [review, ...prev.reviews];
        return {
          ...prev,
          reviews: nextReviews,
          products: recomputeProductRating(nextReviews, prev.products, productId),
        };
      });
      showToast('Thank you for your review!');
    },
    [firebaseUser, showToast, userProfile]
  );

  const updateReview = useCallback(
    async (reviewId: string, rating: number, comment: string): Promise<boolean> => {
      const target = state.reviews.find((r) => r.id === reviewId);
      if (!target || !canEditReview(effectiveRole, firebaseUser?.uid, target.userId)) {
        showToast('You can only edit your own reviews.', 'error');
        return false;
      }
      const cleanComment = comment.trim().slice(0, 1000);
      const cleanRating = Math.max(1, Math.min(5, Math.round(rating)));
      if (cleanComment.length < 3) {
        showToast('Review must be at least 3 characters.', 'error');
        return false;
      }
      const nowIso = new Date().toISOString();
      if (firebaseUser && firebaseUser.emailVerified) {
        try {
          await updateDoc(doc(db, 'products', target.productId, 'reviews', reviewId), {
            rating: cleanRating,
            comment: cleanComment,
            updatedAt: serverTimestamp(),
          });
        } catch {
          // Keep local update
        }
      }
      setState((prev) => {
        const nextReviews = prev.reviews.map((r) =>
          r.id === reviewId
            ? { ...r, rating: cleanRating, comment: cleanComment, updatedAt: nowIso }
            : r
        );
        return {
          ...prev,
          reviews: nextReviews,
          products: recomputeProductRating(nextReviews, prev.products, target.productId),
        };
      });
      showToast('Your review has been updated.');
      return true;
    },
    [effectiveRole, firebaseUser, showToast, state.reviews]
  );

  const deleteReview = useCallback(
    async (reviewId: string): Promise<boolean> => {
      const target = state.reviews.find((r) => r.id === reviewId);
      if (!target || !canDeleteReview(effectiveRole, firebaseUser?.uid, target.userId)) {
        showToast('You do not have permission to delete this review.', 'error');
        return false;
      }
      if (firebaseUser && firebaseUser.emailVerified) {
        try {
          await deleteDoc(doc(db, 'products', target.productId, 'reviews', reviewId));
        } catch {
          // Local cleanup
        }
      }
      setState((prev) => {
        const nextReviews = prev.reviews.filter((r) => r.id !== reviewId);
        return {
          ...prev,
          reviews: nextReviews,
          products: recomputeProductRating(nextReviews, prev.products, target.productId),
        };
      });
      showToast('Review deleted.', 'info');
      return true;
    },
    [effectiveRole, firebaseUser, showToast, state.reviews]
  );

  const reportReview = useCallback(
    async (reviewId: string): Promise<boolean> => {
      if (!firebaseUser) {
        showToast('Please sign in to report a review.', 'error');
        setPage('auth');
        return false;
      }
      const target = state.reviews.find((r) => r.id === reviewId);
      if (!target || !canReportReview(effectiveRole, firebaseUser.uid, target.userId)) {
        return false;
      }
      if (firebaseUser.emailVerified) {
        try {
          await updateDoc(doc(db, 'products', target.productId, 'reviews', reviewId), {
            reported: true,
            updatedAt: serverTimestamp(),
          });
        } catch {
          // Local flag
        }
      }
      setState((prev) => ({
        ...prev,
        reviews: prev.reviews.map((r) =>
          r.id === reviewId ? { ...r, reported: true, updatedAt: new Date().toISOString() } : r
        ),
      }));
      showToast('Review flagged for administrator moderation.', 'info');
      return true;
    },
    [effectiveRole, firebaseUser, showToast, state.reviews]
  );

  const saveAddress = useCallback(
    async (address: Omit<Address, 'id' | 'createdAt'> & { id?: string }) => {
      if (!firebaseUser) {
        showToast('Sign in to save delivery addresses.', 'error');
        return;
      }
      const id = address.id || `addr-${Date.now()}`;
      const nowIso = new Date().toISOString();
      const full: Address = {
        ...address,
        id,
        createdAt: nowIso,
      };

      if (firebaseUser.emailVerified) {
        try {
          await setDoc(doc(db, 'users', firebaseUser.uid, 'addresses', id), {
            ...full,
            createdAt: serverTimestamp(),
          });
        } catch {
          // Keep local
        }
      }

      setState((prev) => {
        const base = address.isDefault
          ? prev.addresses.map((a) => ({ ...a, isDefault: false }))
          : prev.addresses;
        const exists = base.some((a) => a.id === id);
        return {
          ...prev,
          addresses: exists ? base.map((a) => (a.id === id ? full : a)) : [full, ...base],
        };
      });
      showToast('Delivery address saved.');
    },
    [firebaseUser, showToast]
  );

  const deleteAddress = useCallback(
    async (addressId: string) => {
      if (!firebaseUser) {
        showToast('Sign in to manage delivery addresses.', 'error');
        return;
      }
      if (firebaseUser.emailVerified) {
        void deleteDoc(doc(db, 'users', firebaseUser.uid, 'addresses', addressId)).catch(() => {});
      }
      setState((prev) => ({
        ...prev,
        addresses: prev.addresses.filter((a) => a.id !== addressId),
      }));
      showToast('Address removed.', 'info');
    },
    [firebaseUser, showToast]
  );

  const subscribeNewsletter = useCallback(
    async (email: string) => {
      const clean = email.trim().toLowerCase();
      if (!clean || !clean.includes('@')) return;
      const subId = `sub-${Date.now()}`;
      try {
        await setDoc(doc(db, 'subscribers', subId), {
          email: clean,
          createdAt: serverTimestamp(),
        });
      } catch {
        // Keep locally even before rules seed
      }
      setState((prev) => ({
        ...prev,
        subscribers: prev.subscribers.includes(clean) ? prev.subscribers : [clean, ...prev.subscribers],
      }));
      showToast('Subscribed to weekly harvest updates!');
    },
    [showToast]
  );

  // Admin: seed catalog to Firestore
  const seedCatalogToFirestore = useCallback(async () => {
    if (!firebaseUser || !isAdmin) {
      showToast('Sign in as the store admin to sync catalog to the cloud database.', 'error');
      return;
    }
    try {
      const batch = writeBatch(db);
      state.categories.forEach((cat) => {
        batch.set(doc(db, 'categories', cat.id), cat);
      });
      state.products.slice(0, 20).forEach((prod) => {
        batch.set(doc(db, 'products', prod.id), {
          ...prod,
          updatedAt: serverTimestamp(),
        });
      });
      state.coupons.forEach((coupon) => {
        const payload: Record<string, unknown> = {
          id: coupon.id,
          code: coupon.code,
          type: coupon.type,
          value: coupon.value,
          minOrderAmount: coupon.minOrderAmount,
          usageLimit: coupon.usageLimit,
          usedCount: coupon.usedCount,
          expiresAt: new Date(coupon.expiresAt),
          active: coupon.active,
        };
        if (coupon.startsAt) {
          payload.startsAt = new Date(coupon.startsAt);
        }
        batch.set(doc(db, 'coupons', coupon.id), payload);
      });
      batch.set(doc(db, 'settings', 'store'), {
        ...state.settings,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      showToast('Store catalog synced to cloud database.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'products');
    }
  }, [firebaseUser, isAdmin, showToast, state.categories, state.coupons, state.products, state.settings]);

  const saveProduct = useCallback(
    async (
      input: Omit<Product, 'id' | 'slug' | 'rating' | 'reviewCount' | 'soldCount' | 'updatedAt'> & {
        id?: string;
      }
    ) => {
      if (!firebaseUser || !isAdmin) {
        showToast('Administrator access required to manage products.', 'error');
        return;
      }
      const nowIso = new Date().toISOString();
      const id = input.id || `prod-${slugify(input.name)}-${Date.now().toString().slice(-4)}`;
      const existing = state.products.find((p) => p.id === id);
      const product: Product = {
        ...input,
        id,
        slug: slugify(input.name) || id,
        rating: existing?.rating ?? 4.8,
        reviewCount: existing?.reviewCount ?? 0,
        soldCount: existing?.soldCount ?? 0,
        updatedAt: nowIso,
      };
      try {
        await setDoc(doc(db, 'products', id), {
          ...product,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `products/${id}`);
      }
      setState((prev) => ({
        ...prev,
        products: existing
          ? prev.products.map((p) => (p.id === id ? product : p))
          : [product, ...prev.products],
      }));
      showToast(existing ? 'Product updated.' : 'Product added to catalog.');
    },
    [firebaseUser, isAdmin, showToast, state.products]
  );

  const deleteProduct = useCallback(
    async (productId: string) => {
      if (!firebaseUser || !isAdmin) {
        showToast('Administrator access required to delete products.', 'error');
        return;
      }
      const usedInOrder = state.orders.some((o) =>
        o.items.some((item) => item.productId === productId)
      );
      if (usedInOrder) {
        showToast(
          'Cannot delete a product linked to existing orders. Deactivate it instead.',
          'error'
        );
        return;
      }
      try {
        await deleteDoc(doc(db, 'products', productId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `products/${productId}`);
      }
      setState((prev) => ({
        ...prev,
        products: prev.products.filter((p) => p.id !== productId),
        cart: prev.cart.filter((i) => i.productId !== productId),
      }));
      showToast('Product deleted.', 'info');
    },
    [firebaseUser, isAdmin, showToast, state.orders]
  );

  const toggleProductActive = useCallback(
    async (productId: string) => {
      if (!firebaseUser || !isAdmin) {
        showToast('Administrator access required.', 'error');
        return;
      }
      const target = state.products.find((p) => p.id === productId);
      if (!target) return;
      const nextActive = !target.active;
      try {
        await updateDoc(doc(db, 'products', productId), {
          active: nextActive,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `products/${productId}`);
      }
      setState((prev) => ({
        ...prev,
        products: prev.products.map((p) =>
          p.id === productId ? { ...p, active: nextActive, updatedAt: new Date().toISOString() } : p
        ),
      }));
      showToast(nextActive ? `${target.name} activated.` : `${target.name} deactivated.`, 'info');
    },
    [firebaseUser, isAdmin, showToast, state.products]
  );

  const adjustStock = useCallback(
    async (productId: string, delta: number, reason: string) => {
      if (!firebaseUser || !isAdmin) {
        showToast('Administrator access required to modify inventory.', 'error');
        return;
      }
      const target = state.products.find((p) => p.id === productId);
      if (!target) return;
      const newStock = Math.max(0, target.stock + delta);
      const nowIso = new Date().toISOString();
      const logId = `log-${Date.now()}`;
      const log: InventoryLog = {
        id: logId,
        productId,
        productName: target.name,
        delta,
        newStock,
        reason: reason.trim() || 'Manual stock adjustment',
        actorUid: firebaseUser.uid,
        createdAt: nowIso,
      };
      try {
        const batch = writeBatch(db);
        batch.update(doc(db, 'products', productId), {
          stock: newStock,
          updatedAt: serverTimestamp(),
        });
        batch.set(doc(db, 'inventory_logs', logId), {
          ...log,
          createdAt: serverTimestamp(),
        });
        await batch.commit();
      } catch {
        // Keep local update
      }
      setState((prev) => ({
        ...prev,
        products: prev.products.map((p) =>
          p.id === productId ? { ...p, stock: newStock, updatedAt: nowIso } : p
        ),
        inventoryLogs: [log, ...prev.inventoryLogs].slice(0, 100),
      }));
      showToast(`Stock for ${target.name} updated to ${newStock}.`);
    },
    [firebaseUser, isAdmin, showToast, state.products]
  );

  const saveCategory = useCallback(
    async (cat: Omit<Category, 'id'> & { id?: string }) => {
      if (!firebaseUser || !isAdmin) {
        showToast('Administrator access required to manage categories.', 'error');
        return;
      }
      const id = cat.id || slugify(cat.name) || `cat-${Date.now()}`;
      const next: Category = { ...cat, id };
      try {
        await setDoc(doc(db, 'categories', id), next);
      } catch {
        // Local fallback
      }
      setState((prev) => {
        const exists = prev.categories.some((c) => c.id === id);
        return {
          ...prev,
          categories: exists
            ? prev.categories.map((c) => (c.id === id ? next : c))
            : [...prev.categories, next],
        };
      });
      showToast('Category saved.');
    },
    [firebaseUser, isAdmin, showToast]
  );

  const deleteCategory = useCallback(
    async (categoryId: string) => {
      if (!firebaseUser || !isAdmin) {
        showToast('Administrator access required to delete categories.', 'error');
        return;
      }
      void deleteDoc(doc(db, 'categories', categoryId)).catch(() => {});
      setState((prev) => ({
        ...prev,
        categories: prev.categories.filter((c) => c.id !== categoryId),
      }));
      showToast('Category removed.', 'info');
    },
    [firebaseUser, isAdmin, showToast]
  );

  const updateOrderStatus = useCallback(
    async (orderId: string, status: OrderStatus) => {
      if (!firebaseUser || !isAdmin) {
        showToast('Administrator access required to update orders.', 'error');
        return;
      }
      const target = state.orders.find((o) => o.id === orderId);
      if (!target) return;
      const nowIso = new Date().toISOString();
      const nextPaymentStatus: PaymentStatus =
        status === 'Delivered' && target.paymentMethod === 'cod'
          ? 'Paid'
          : target.paymentStatus;
      try {
        const batch = writeBatch(db);
        batch.update(doc(db, 'orders', orderId), {
          status,
          paymentStatus: nextPaymentStatus,
          updatedAt: serverTimestamp(),
        });
        batch.update(doc(db, 'order_tracking', target.orderNumber), {
          status,
          paymentStatus: nextPaymentStatus,
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
      } catch {
        // Keep local update
      }
      setState((prev) => {
        const restoring = status === 'Cancelled' && target.status !== 'Cancelled';
        return {
          ...prev,
          orders: prev.orders.map((o) =>
            o.id === orderId
              ? {
                  ...o,
                  status,
                  paymentStatus:
                    status === 'Delivered' && o.paymentMethod === 'cod' ? 'Paid' : o.paymentStatus,
                  updatedAt: nowIso,
                }
              : o
          ),
          products: restoring
            ? prev.products.map((prod) => {
                const line = target.items.find((i) => i.productId === prod.id);
                return line ? { ...prod, stock: prod.stock + line.quantity } : prod;
              })
            : prev.products,
          notifications: [
            {
              id: `not-${Date.now()}`,
              userId: target.userId,
              type: 'order',
              title: `Order ${target.orderNumber} updated to ${status}`,
              message: `Your Green Mart order is now marked as ${status}.`,
              read: false,
              createdAt: nowIso,
            },
            ...prev.notifications,
          ],
        };
      });
      showToast(`Order ${target.orderNumber} marked as ${status}.`);
    },
    [firebaseUser, isAdmin, showToast, state.orders]
  );

  const updateOrderDelivery = useCallback(
    async (
      orderId: string,
      delivery: { addressLine: string; city: string; postalCode: string; instructions: string }
    ) => {
      if (!firebaseUser || !isAdmin) {
        showToast('Administrator access required to update delivery details.', 'error');
        return;
      }
      const target = state.orders.find((o) => o.id === orderId);
      if (!target) return;
      const cleanAddress = delivery.addressLine.trim();
      const cleanCity = delivery.city.trim();
      const cleanPostal = delivery.postalCode.trim();
      const cleanInstructions = delivery.instructions.trim();
      if (cleanAddress.length < 3 || cleanCity.length < 2 || cleanPostal.length < 3) {
        showToast('Enter valid address, city, and postal code.', 'error');
        return;
      }
      const nowIso = new Date().toISOString();
      try {
        const batch = writeBatch(db);
        batch.update(doc(db, 'orders', orderId), {
          addressLine: cleanAddress,
          city: cleanCity,
          postalCode: cleanPostal,
          instructions: cleanInstructions,
          updatedAt: serverTimestamp(),
        });
        batch.update(doc(db, 'order_tracking', target.orderNumber), {
          city: cleanCity,
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
      } catch {
        // Keep local update
      }
      setState((prev) => ({
        ...prev,
        orders: prev.orders.map((o) =>
          o.id === orderId
            ? {
                ...o,
                addressLine: cleanAddress,
                city: cleanCity,
                postalCode: cleanPostal,
                instructions: cleanInstructions,
                updatedAt: nowIso,
              }
            : o
        ),
      }));
      showToast(`Delivery details updated for ${target.orderNumber}.`);
    },
    [firebaseUser, isAdmin, showToast, state.orders]
  );

  const updatePaymentStatus = useCallback(
    async (paymentId: string, status: PaymentStatus) => {
      if (!firebaseUser || !isAdmin) {
        showToast('Administrator access required to manage payments.', 'error');
        return;
      }
      const target = state.payments.find((p) => p.id === paymentId);
      if (!target) return;

      const check = canTransitionPaymentByAdmin(target.method, target.status, status);
      if (!check.allowed) {
        showToast(check.reason || 'Payment status transition not permitted.', 'error');
        return;
      }

      const nowIso = new Date().toISOString();
      try {
        await updateDoc(doc(db, 'payments', paymentId), {
          status,
          updatedAt: serverTimestamp(),
        });
      } catch {
        // Keep local update
      }
      setState((prev) => ({
        ...prev,
        payments: prev.payments.map((p) =>
          p.id === paymentId ? { ...p, status, updatedAt: nowIso } : p
        ),
        orders: prev.orders.map((o) =>
          o.id === target.orderId ? { ...o, paymentStatus: status, updatedAt: nowIso } : o
        ),
      }));
      showToast(`Payment ${target.transactionRef} marked as ${status}.`);
    },
    [firebaseUser, isAdmin, showToast, state.payments]
  );

  const updateCustomerStatus = useCallback(
    async (uid: string, status: 'active' | 'suspended') => {
      if (!firebaseUser || !isAdmin) {
        showToast('Administrator access required to manage customer accounts.', 'error');
        return;
      }
      void updateDoc(doc(db, 'users', uid), {
        status,
        updatedAt: serverTimestamp(),
      }).catch(() => {});
      setState((prev) => ({
        ...prev,
        customers: prev.customers.map((c) => (c.uid === uid ? { ...c, status } : c)),
      }));
      showToast(`Customer account marked ${status}.`, 'info');
    },
    [firebaseUser, isAdmin, showToast]
  );

  const saveCoupon = useCallback(
    async (coupon: Coupon) => {
      if (!firebaseUser || !isAdmin) {
        showToast('Administrator access required to manage coupons.', 'error');
        return;
      }
      const cleanCode = coupon.code.toUpperCase().replace(/[^A-Z0-9]/g, '');
      const normalized: Coupon = {
        ...coupon,
        id: cleanCode,
        code: cleanCode,
        ...(coupon.startsAt ? { startsAt: coupon.startsAt } : {}),
      };
      if (!coupon.startsAt) {
        delete normalized.startsAt;
      }
      try {
        const payload: Record<string, unknown> = {
          id: normalized.id,
          code: normalized.code,
          type: normalized.type,
          value: normalized.value,
          minOrderAmount: normalized.minOrderAmount,
          usageLimit: normalized.usageLimit,
          usedCount: normalized.usedCount,
          expiresAt: new Date(normalized.expiresAt),
          active: normalized.active,
        };
        if (normalized.startsAt) {
          payload.startsAt = new Date(normalized.startsAt);
        }
        await setDoc(doc(db, 'coupons', cleanCode), payload);
      } catch {
        // Keep local
      }
      setState((prev) => {
        const exists = prev.coupons.some((c) => c.id === cleanCode);
        return {
          ...prev,
          coupons: exists
            ? prev.coupons.map((c) => (c.id === cleanCode ? normalized : c))
            : [normalized, ...prev.coupons],
        };
      });
      showToast(`Coupon ${cleanCode} saved.`);
    },
    [firebaseUser, isAdmin, showToast]
  );

  const deleteCoupon = useCallback(
    async (couponId: string) => {
      if (!firebaseUser || !isAdmin) {
        showToast('Administrator access required to delete coupons.', 'error');
        return;
      }
      void deleteDoc(doc(db, 'coupons', couponId)).catch(() => {});
      setState((prev) => ({
        ...prev,
        coupons: prev.coupons.filter((c) => c.id !== couponId),
      }));
      showToast('Coupon deleted.', 'info');
    },
    [firebaseUser, isAdmin, showToast]
  );

  const updateReviewStatus = useCallback(
    async (reviewId: string, status: ReviewStatus) => {
      if (!firebaseUser || !isAdmin) {
        showToast('Administrator access required to moderate reviews.', 'error');
        return;
      }
      const target = state.reviews.find((r) => r.id === reviewId);
      if (!target) return;
      void updateDoc(doc(db, 'products', target.productId, 'reviews', reviewId), {
        status,
        reported: false,
        updatedAt: serverTimestamp(),
      }).catch(() => {});
      setState((prev) => {
        const nextReviews = prev.reviews.map((r) =>
          r.id === reviewId ? { ...r, status, reported: false, updatedAt: new Date().toISOString() } : r
        );
        return {
          ...prev,
          reviews: nextReviews,
          products: recomputeProductRating(nextReviews, prev.products, target.productId),
        };
      });
      showToast(`Review marked as ${status}.`, 'info');
    },
    [firebaseUser, isAdmin, showToast, state.reviews]
  );

  const markNotificationRead = useCallback(
    async (notificationId: string) => {
      if (!firebaseUser) return;
      const target = state.notifications.find((n) => n.id === notificationId);
      if (!target) return;
      if (!isAdmin && target.userId !== firebaseUser.uid && target.userId !== 'all') return;
      void updateDoc(doc(db, 'notifications', notificationId), { read: true }).catch(() => {});
      setState((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) =>
          n.id === notificationId ? { ...n, read: true } : n
        ),
      }));
    },
    [firebaseUser, isAdmin, state.notifications]
  );

  const createNotification = useCallback(
    async (
      title: string,
      message: string,
      type: StoreNotification['type'],
      userId = 'all'
    ) => {
      if (!firebaseUser || !isAdmin) {
        showToast('Administrator access required to send broadcasts.', 'error');
        return;
      }
      const id = `not-${Date.now()}`;
      const notif: StoreNotification = {
        id,
        userId,
        type,
        title: title.trim(),
        message: message.trim(),
        read: false,
        createdAt: new Date().toISOString(),
      };
      if (firebaseUser.emailVerified) {
        try {
          await setDoc(doc(db, 'notifications', id), {
            id: notif.id,
            userId: notif.userId,
            type: notif.type,
            title: notif.title.slice(0, 140),
            message: notif.message.slice(0, 400),
            read: false,
            createdAt: serverTimestamp(),
          });
        } catch {
          // Keep local notification
        }
      }
      setState((prev) => ({
        ...prev,
        notifications: [notif, ...prev.notifications],
      }));
      showToast('Notification sent.');
    },
    [firebaseUser, isAdmin, showToast]
  );

  const updateStoreSettings = useCallback(
    async (next: Partial<StoreSettings>) => {
      if (!firebaseUser || !isAdmin) {
        showToast('Administrator access required to update settings.', 'error');
        return;
      }
      const merged: StoreSettings = {
        ...state.settings,
        ...next,
        currency: 'LKR',
        updatedAt: new Date().toISOString(),
      };
      try {
        await setDoc(doc(db, 'settings', 'store'), {
          ...merged,
          updatedAt: serverTimestamp(),
        });
      } catch {
        // Local update
      }
      setState((prev) => ({ ...prev, settings: merged }));
      showToast('Store settings saved.');
    },
    [firebaseUser, isAdmin, showToast, state.settings]
  );

  // Role-scoped data projections (never expose PII or admin records to unauthorized roles)
  const customerOrders = useMemo(
    () => (firebaseUser ? state.orders.filter((o) => o.userId === firebaseUser.uid) : []),
    [firebaseUser, state.orders]
  );
  const customerPayments = useMemo(
    () => (firebaseUser ? state.payments.filter((p) => p.userId === firebaseUser.uid) : []),
    [firebaseUser, state.payments]
  );
  const customerNotifications = useMemo(
    () =>
      firebaseUser
        ? state.notifications.filter((n) => n.userId === firebaseUser.uid || n.userId === 'all')
        : [],
    [firebaseUser, state.notifications]
  );

  const visibleOrders = isAdmin ? state.orders : customerOrders;
  const visiblePayments = isAdmin ? state.payments : customerPayments;
  const visibleNotifications = isAdmin ? state.notifications : customerNotifications;
  const visibleCustomers = isAdmin ? state.customers : [];
  const visibleInventoryLogs = isAdmin ? state.inventoryLogs : [];
  const visibleWishlist = firebaseUser ? state.wishlist : [];
  const visibleAddresses = firebaseUser ? state.addresses : [];

  const value: StoreContextValue = {
    page,
    selectedProductId,
    selectedCategory,
    searchQuery,
    accountTab,
    adminTab,
    lastOrderResult,
    trackingLookupCode,
    navigate,
    setSearchQuery,
    setSelectedCategory,
    setAccountTab,
    setAdminTab,
    authReady,
    firebaseUser,
    userProfile,
    isAdmin,
    effectiveRole,
    signInWithGoogle,
    signOutUser,
    updateProfile,
    categories: state.categories,
    products: state.products,
    reviews: state.reviews,
    cart: activeCart,
    wishlist: visibleWishlist,
    recentlyViewed: state.recentlyViewed,
    appliedCoupon,
    orders: visibleOrders,
    customerOrders,
    payments: visiblePayments,
    customerPayments,
    addresses: visibleAddresses,
    coupons: state.coupons,
    customers: visibleCustomers,
    inventoryLogs: visibleInventoryLogs,
    notifications: visibleNotifications,
    customerNotifications,
    settings: state.settings,
    subscribers: isAdmin ? state.subscribers : [],
    cartTotals,
    addToCart,
    updateCartQty,
    removeFromCart,
    clearCart,
    toggleWishlist,
    applyCouponCode,
    removeCoupon,
    placeOrder,
    findOrderForTracking,
    cancelCustomerOrder,
    retryFailedPayment,
    submitReview,
    updateReview,
    deleteReview,
    reportReview,
    saveAddress,
    deleteAddress,
    subscribeNewsletter,
    seedCatalogToFirestore,
    saveProduct,
    deleteProduct,
    toggleProductActive,
    adjustStock,
    saveCategory,
    deleteCategory,
    updateOrderStatus,
    updateOrderDelivery,
    updatePaymentStatus,
    updateCustomerStatus,
    saveCoupon,
    deleteCoupon,
    updateReviewStatus,
    markNotificationRead,
    createNotification,
    updateStoreSettings,
    toasts,
    showToast,
    dismissToast,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
};

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore must be used inside StoreProvider');
  }
  return ctx;
}
