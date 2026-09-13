import {
  collection,
  doc,
  getDocs,
  getDoc,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
  where,
  writeBatch
} from 'firebase/firestore';
import { db, auth } from '../firebase';
import { Product, Order, OrderStatus, AppNotification, NotificationType } from '../types';
import { INITIAL_PRODUCTS } from '../data/initialProducts';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map((provider) => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

const PRODUCTS_COLLECTION = 'products';
const ORDERS_COLLECTION = 'orders';
const NOTIFICATIONS_COLLECTION = 'notifications';

/**
 * Initialize or synchronize products in Firestore with English names & Rupee pricing
 */
export async function ensureInitialProductsSeeded(): Promise<void> {
  try {
    const productsRef = collection(db, PRODUCTS_COLLECTION);
    const snapshot = await getDocs(productsRef);

    // Only seed when the collection is completely empty so we never delete user listings!
    if (snapshot.empty) {
      console.log('Firestore products collection is empty. Seeding initial artworks...');
      const batch = writeBatch(db);
      for (const prod of INITIAL_PRODUCTS) {
        const newDocRef = doc(productsRef);
        batch.set(newDocRef, {
          ...prod,
          createdAt: Date.now() - Math.floor(Math.random() * 1000000),
        });
      }
      await batch.commit();
      console.log('Initial catalog seeding complete.');
    }
  } catch (err) {
    console.warn('Could not seed initial products directly (might be network/permissions):', err);
  }
}

/**
 * Subscribe to all products in real time
 */
export function subscribeToProducts(callback: (products: Product[]) => void) {
  const productsRef = collection(db, PRODUCTS_COLLECTION);

  // We listen to the collection directly so documents missing createdAt or without index never break the stream
  return onSnapshot(
    productsRef,
    (snapshot) => {
      if (snapshot.empty) {
        // If snapshot is empty, trigger initial seeding in background
        ensureInitialProductsSeeded();
        callback([]);
        return;
      }

      const items: Product[] = [];
      snapshot.forEach((docSnap) => {
        items.push({
          id: docSnap.id,
          ...(docSnap.data() as Omit<Product, 'id'>)
        });
      });

      // Sort newest first client-side
      items.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      callback(items);
    },
    (error) => {
      console.error('Error in subscribeToProducts onSnapshot:', error);
      // Fallback: trigger background seed if possible
      ensureInitialProductsSeeded();
    }
  );
}

function sanitizeData<T extends Record<string, any>>(data: T): Partial<T> {
  const sanitized: Record<string, any> = {};
  for (const [key, val] of Object.entries(data)) {
    if (val !== undefined) {
      sanitized[key] = val;
    }
  }
  return sanitized as Partial<T>;
}

/**
 * Add a new product listing
 */
export async function createProduct(
  productData: Omit<Product, 'id' | 'createdAt'>
): Promise<string> {
  const path = PRODUCTS_COLLECTION;
  try {
    const productsRef = collection(db, PRODUCTS_COLLECTION);
    const cleanProductData = sanitizeData(productData);
    const payload = {
      ...cleanProductData,
      createdAt: Date.now(),
      inStock: true,
    };
    const docRef = await addDoc(productsRef, payload);
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

/**
 * Update an existing product listing
 */
export async function updateProduct(
  productId: string,
  updatedData: Partial<Product>
): Promise<void> {
  const path = `${PRODUCTS_COLLECTION}/${productId}`;
  try {
    const productRef = doc(db, PRODUCTS_COLLECTION, productId);
    const cleanData = sanitizeData(updatedData);
    await updateDoc(productRef, cleanData);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

/**
 * Delete a product listing
 */
export async function deleteProduct(productId: string): Promise<void> {
  const path = `${PRODUCTS_COLLECTION}/${productId}`;
  try {
    const productRef = doc(db, PRODUCTS_COLLECTION, productId);
    await deleteDoc(productRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export type TargetUser = string | { uid: string; email?: string | null };

/**
 * Create a new order (OLX-style buy request sent to the seller)
 */
export async function createOrder(
  orderData: Omit<Order, 'id' | 'createdAt' | 'status'>
): Promise<string> {
  const ordersRef = collection(db, ORDERS_COLLECTION);
  const now = Date.now();
  
  const rawPayload = {
    ...orderData,
    sellerId: orderData.sellerId || 'system_artisan',
    sellerEmail: orderData.sellerEmail ? orderData.sellerEmail.trim().toLowerCase() : null,
    buyerEmail: orderData.buyerEmail ? orderData.buyerEmail.trim().toLowerCase() : '',
    status: 'Pending' as const, // Awaiting seller confirmation
    createdAt: now,
    updatedAt: now,
  };

  const cleanPayload = sanitizeData(rawPayload) as Omit<Order, 'id'>;
  const docRef = await addDoc(ordersRef, cleanPayload);
  const orderId = docRef.id;

  // Real-time alert directly sent to the seller's account & dashboard
  try {
    const notificationsRef = collection(db, NOTIFICATIONS_COLLECTION);
    const sellerNotifData = sanitizeData({
      userId: cleanPayload.sellerId,
      userEmail: cleanPayload.sellerEmail || null,
      orderId,
      productId: cleanPayload.productId,
      productName: cleanPayload.productName,
      productImage: cleanPayload.productImage,
      type: 'new_buy_request' as const,
      title: `New Buy Request: ${cleanPayload.productName}`,
      message: `${cleanPayload.buyerName} placed an offer to purchase this artwork for ₹${cleanPayload.totalAmount.toLocaleString('en-IN')}. Please review in Seller Hub to accept or arrange delivery.`,
      buyerName: cleanPayload.buyerName,
      buyerPhone: cleanPayload.shippingAddress?.phone || '',
      buyerEmail: cleanPayload.buyerEmail,
      amount: cleanPayload.totalAmount,
      read: false,
      createdAt: now,
    });

    await addDoc(notificationsRef, sellerNotifData);

    // Also send an acknowledgment notification to the buyer if buyerId is valid
    if (cleanPayload.buyerId) {
      const buyerNotifData = sanitizeData({
        userId: cleanPayload.buyerId,
        userEmail: cleanPayload.buyerEmail || null,
        orderId,
        productId: cleanPayload.productId,
        productName: cleanPayload.productName,
        productImage: cleanPayload.productImage,
        type: 'new_buy_request' as const,
        title: `Order Submitted: ${cleanPayload.productName}`,
        message: `Your buy request for ₹${cleanPayload.totalAmount.toLocaleString('en-IN')} was placed with artisan ${cleanPayload.sellerName}. You will be notified as soon as they accept or dispatch.`,
        amount: cleanPayload.totalAmount,
        read: false,
        createdAt: now,
      });
      await addDoc(notificationsRef, buyerNotifData);
    }
  } catch (notifErr) {
    console.warn('Could not post real-time notification document:', notifErr);
  }

  return orderId;
}

/**
 * Update order status (Seller accepts, declines, marks in transit, or delivered)
 */
export async function updateOrderStatus(
  orderId: string,
  newStatus: OrderStatus,
  details?: {
    sellerNote?: string;
    deliveryMethod?: string;
    trackingNumber?: string;
  }
): Promise<void> {
  const orderRef = doc(db, ORDERS_COLLECTION, orderId);
  const now = Date.now();

  const rawUpdate: Partial<Order> = {
    status: newStatus,
    updatedAt: now,
    ...(details?.sellerNote !== undefined && { sellerNote: details.sellerNote }),
    ...(details?.deliveryMethod !== undefined && { deliveryMethod: details.deliveryMethod }),
    ...(details?.trackingNumber !== undefined && { trackingNumber: details.trackingNumber }),
  };

  await updateDoc(orderRef, sanitizeData(rawUpdate));

  // Fetch the order to notify the buyer about the seller's action
  try {
    const snap = await getDoc(orderRef);
    if (snap.exists()) {
      const order = snap.data() as Order;
      const notificationsRef = collection(db, NOTIFICATIONS_COLLECTION);

      let title = '';
      let message = '';
      let type: AppNotification['type'] = 'sale_accepted';

      if (newStatus === 'Accepted') {
        type = 'sale_accepted';
        title = `Offer Accepted: ${order.productName}`;
        message = `Artisan ${order.sellerName} accepted your buy request! They are now preparing to fulfill and deliver your artwork.${details?.sellerNote ? ` Message: "${details.sellerNote}"` : ''}`;
      } else if (newStatus === 'In Transit') {
        type = 'order_shipped';
        title = `Out for Delivery: ${order.productName}`;
        message = `Artisan ${order.sellerName} dispatched your artwork${details?.deliveryMethod ? ` via ${details.deliveryMethod}` : ''}.${details?.trackingNumber ? ` Reference/Tracking: ${details.trackingNumber}` : ''}`;
      } else if (newStatus === 'Delivered') {
        type = 'order_delivered';
        title = `Delivery Completed: ${order.productName}`;
        message = `Artisan ${order.sellerName} marked this artwork as delivered. Thank you for supporting human creativity!`;
      } else if (newStatus === 'Declined') {
        type = 'sale_declined';
        title = `Request Declined: ${order.productName}`;
        message = `Artisan ${order.sellerName} was unable to fulfill this request at this time.${details?.sellerNote ? ` Reason: "${details.sellerNote}"` : ''}`;
      } else if (newStatus === 'Cancelled') {
        type = 'order_cancelled';
        title = `Order Cancelled: ${order.productName}`;
        message = `Order #${order.id.slice(0, 8)} for "${order.productName}" was cancelled.${details?.sellerNote ? ` Reason: "${details.sellerNote}"` : ''}`;
      }

      if (title && (order.buyerId || order.buyerEmail)) {
        const notifData = sanitizeData({
          userId: order.buyerId || '',
          userEmail: order.buyerEmail ? order.buyerEmail.toLowerCase() : null,
          orderId,
          productId: order.productId,
          productName: order.productName,
          productImage: order.productImage,
          type,
          title,
          message,
          amount: order.totalAmount,
          read: false,
          createdAt: now,
        });
        await addDoc(notificationsRef, notifData);
      }
    }
  } catch (err) {
    console.warn('Could not post buyer notification on status change:', err);
  }
}

/**
 * Cancel an order (initiated by buyer or maker)
 * Updates order status to 'Cancelled' and delivers immediate notification to the counterparty
 */
export async function cancelOrder(
  orderId: string,
  reason: string = 'Order cancelled by buyer',
  cancelledBy: 'buyer' | 'seller' = 'buyer'
): Promise<void> {
  const orderRef = doc(db, ORDERS_COLLECTION, orderId);
  const snap = await getDoc(orderRef);
  if (!snap.exists()) {
    throw new Error('Order not found');
  }

  const order = snap.data() as Order;
  const now = Date.now();

  await updateDoc(
    orderRef,
    sanitizeData({
      status: 'Cancelled' as OrderStatus,
      updatedAt: now,
      sellerNote: reason,
    })
  );

  // Send real-time notification to the counterparty
  try {
    const notificationsRef = collection(db, NOTIFICATIONS_COLLECTION);
    const targetUserId = cancelledBy === 'buyer' ? (order.sellerId || '') : (order.buyerId || '');
    const targetUserEmail =
      cancelledBy === 'buyer'
        ? order.sellerEmail ? order.sellerEmail.toLowerCase() : null
        : order.buyerEmail ? order.buyerEmail.toLowerCase() : null;

    const title =
      cancelledBy === 'buyer'
        ? `Order Cancelled by Buyer: ${order.productName}`
        : `Order Cancelled by Maker: ${order.productName}`;

    const message =
      cancelledBy === 'buyer'
        ? `Buyer ${order.buyerName} cancelled purchase request #${order.id.slice(0, 8)} for "${order.productName}".${reason ? ` Reason: "${reason}"` : ''}`
        : `Artisan ${order.sellerName} cancelled order #${order.id.slice(0, 8)} for "${order.productName}".${reason ? ` Reason: "${reason}"` : ''}`;

    if (targetUserId || targetUserEmail) {
      await addDoc(
        notificationsRef,
        sanitizeData({
          userId: targetUserId,
          userEmail: targetUserEmail,
          orderId,
          productId: order.productId,
          productName: order.productName,
          productImage: order.productImage,
          type: 'order_cancelled' as NotificationType,
          title,
          message,
          buyerName: order.buyerName,
          amount: order.totalAmount,
          read: false,
          createdAt: now,
        })
      );
    }
  } catch (err) {
    console.warn('Could not post cancellation notification:', err);
  }
}

/**
 * Permanently delete an order record from Firestore
 */
export async function deleteOrder(orderId: string): Promise<void> {
  const path = `${ORDERS_COLLECTION}/${orderId}`;
  try {
    const orderRef = doc(db, ORDERS_COLLECTION, orderId);
    await deleteDoc(orderRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/**
 * Subscribe to orders placed by a specific buyer
 * Robust map merging across UID, Email, and local order IDs
 */
export function subscribeToBuyerOrders(
  target: TargetUser | null,
  callback: (orders: Order[]) => void,
  extraOrderIds?: string[]
) {
  const uid = target ? (typeof target === 'string' ? target : target.uid) : null;
  const email = target ? (typeof target === 'string' ? null : (target.email ? target.email.trim().toLowerCase() : null)) : null;

  const ordersRef = collection(db, ORDERS_COLLECTION);
  const uidDocs = new Map<string, Order>();
  const emailDocs = new Map<string, Order>();
  const extraDocs = new Map<string, Order>();

  const emit = () => {
    const combined = new Map<string, Order>();
    uidDocs.forEach((val, key) => combined.set(key, val));
    emailDocs.forEach((val, key) => combined.set(key, val));
    extraDocs.forEach((val, key) => combined.set(key, val));
    const list = Array.from(combined.values()).sort(
      (a, b) => (b.createdAt || 0) - (a.createdAt || 0)
    );
    callback(list);
  };

  let unsubUid: (() => void) | null = null;
  if (uid) {
    const qUid = query(ordersRef, where('buyerId', '==', uid));
    unsubUid = onSnapshot(
      qUid,
      (snapshot) => {
        uidDocs.clear();
        snapshot.docs.forEach((docSnap) => {
          uidDocs.set(docSnap.id, {
            id: docSnap.id,
            ...(docSnap.data() as Omit<Order, 'id'>),
          });
        });
        emit();
      },
      (error) => {
        console.warn('Error fetching buyer orders by UID:', error);
      }
    );
  }

  let unsubEmail: (() => void) | null = null;
  if (email) {
    const qEmail = query(ordersRef, where('buyerEmail', '==', email));
    unsubEmail = onSnapshot(
      qEmail,
      (snapshot) => {
        emailDocs.clear();
        snapshot.docs.forEach((docSnap) => {
          emailDocs.set(docSnap.id, {
            id: docSnap.id,
            ...(docSnap.data() as Omit<Order, 'id'>),
          });
        });
        emit();
      },
      (error) => {
        console.warn('Error fetching buyer orders by email:', error);
      }
    );
  }

  // If local order IDs exist (placed on this device as guest or user)
  if (extraOrderIds && extraOrderIds.length > 0) {
    const validIds = extraOrderIds.filter(Boolean).slice(0, 30);
    Promise.all(
      validIds.map(async (oid) => {
        try {
          const snap = await getDoc(doc(db, ORDERS_COLLECTION, oid));
          if (snap.exists()) {
            extraDocs.set(snap.id, {
              id: snap.id,
              ...(snap.data() as Omit<Order, 'id'>),
            });
          }
        } catch (e) {
          console.warn('Failed to fetch extra order id:', oid, e);
        }
      })
    ).then(() => {
      emit();
    });
  }

  // Trigger initial emit if neither query exists
  if (!uid && !email && (!extraOrderIds || extraOrderIds.length === 0)) {
    emit();
  }

  return () => {
    if (unsubUid) unsubUid();
    if (unsubEmail) unsubEmail();
  };
}

/**
 * Subscribe to orders/buy requests received by a seller (OLX style)
 * Robust: Queries by UID AND seller email using doc maps to prevent desync
 */
export function subscribeToSellerOrders(
  target: TargetUser,
  callback: (orders: Order[]) => void
) {
  const uid = typeof target === 'string' ? target : target.uid;
  const email = typeof target === 'string' ? null : (target.email ? target.email.trim().toLowerCase() : null);

  const ordersRef = collection(db, ORDERS_COLLECTION);
  const uidDocs = new Map<string, Order>();
  const emailDocs = new Map<string, Order>();

  const emit = () => {
    const combined = new Map<string, Order>();
    uidDocs.forEach((val, key) => combined.set(key, val));
    emailDocs.forEach((val, key) => combined.set(key, val));
    const list = Array.from(combined.values()).sort(
      (a, b) => (b.createdAt || 0) - (a.createdAt || 0)
    );
    callback(list);
  };

  // Primary listener: sellerId matches user's UID
  const qUid = query(ordersRef, where('sellerId', '==', uid));
  const unsubUid = onSnapshot(
    qUid,
    (snapshot) => {
      uidDocs.clear();
      snapshot.docs.forEach((docSnap) => {
        uidDocs.set(docSnap.id, {
          id: docSnap.id,
          ...(docSnap.data() as Omit<Order, 'id'>),
        });
      });
      emit();
    },
    (error) => {
      console.warn('Error listening to seller orders by UID:', error);
    }
  );

  let unsubEmail: (() => void) | null = null;
  if (email) {
    const qEmail = query(ordersRef, where('sellerEmail', '==', email));
    unsubEmail = onSnapshot(
      qEmail,
      (snapshot) => {
        emailDocs.clear();
        snapshot.docs.forEach((docSnap) => {
          emailDocs.set(docSnap.id, {
            id: docSnap.id,
            ...(docSnap.data() as Omit<Order, 'id'>),
          });
        });
        emit();
      },
      (error) => {
        console.warn('Error listening to seller orders by email:', error);
      }
    );
  }

  return () => {
    unsubUid();
    if (unsubEmail) unsubEmail();
  };
}

/**
 * Subscribe to notifications for any user (Seller or Buyer)
 * Robust: Queries by UID AND userEmail, sorting in memory to prevent missing index errors
 */
export function subscribeToNotifications(
  target: TargetUser,
  callback: (notifications: AppNotification[]) => void
) {
  const uid = typeof target === 'string' ? target : target.uid;
  const email = typeof target === 'string' ? null : (target.email ? target.email.trim().toLowerCase() : null);

  const notifRef = collection(db, NOTIFICATIONS_COLLECTION);
  const uidDocs = new Map<string, AppNotification>();
  const emailDocs = new Map<string, AppNotification>();

  const emit = () => {
    const combined = new Map<string, AppNotification>();
    uidDocs.forEach((val, key) => combined.set(key, val));
    emailDocs.forEach((val, key) => combined.set(key, val));
    const list = Array.from(combined.values()).sort(
      (a, b) => (b.createdAt || 0) - (a.createdAt || 0)
    );
    callback(list);
  };

  const qUid = query(notifRef, where('userId', '==', uid));
  const unsubUid = onSnapshot(
    qUid,
    (snapshot) => {
      uidDocs.clear();
      snapshot.docs.forEach((docSnap) => {
        uidDocs.set(docSnap.id, {
          id: docSnap.id,
          ...(docSnap.data() as Omit<AppNotification, 'id'>),
        });
      });
      emit();
    },
    (error) => {
      console.warn('Error fetching notifications by UID:', error);
    }
  );

  let unsubEmail: (() => void) | null = null;
  if (email) {
    const qEmail = query(notifRef, where('userEmail', '==', email));
    unsubEmail = onSnapshot(
      qEmail,
      (snapshot) => {
        emailDocs.clear();
        snapshot.docs.forEach((docSnap) => {
          emailDocs.set(docSnap.id, {
            id: docSnap.id,
            ...(docSnap.data() as Omit<AppNotification, 'id'>),
          });
        });
        emit();
      },
      (error) => {
        console.warn('Error fetching notifications by email:', error);
      }
    );
  }

  return () => {
    unsubUid();
    if (unsubEmail) unsubEmail();
  };
}

/**
 * Fetch orders matching an email address directly (for guest lookup or manual search)
 */
export async function getOrdersByEmail(email: string): Promise<Order[]> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail) return [];
  const ordersRef = collection(db, ORDERS_COLLECTION);
  const q = query(ordersRef, where('buyerEmail', '==', cleanEmail));
  const snap = await getDocs(q);
  const list: Order[] = [];
  snap.forEach((d) => {
    list.push({ id: d.id, ...(d.data() as Omit<Order, 'id'>) });
  });
  return list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

/**
 * Fetch a single order by ID
 */
export async function getOrderById(orderId: string): Promise<Order | null> {
  if (!orderId) return null;
  const snap = await getDoc(doc(db, ORDERS_COLLECTION, orderId));
  if (!snap.exists()) return null;
  return { id: snap.id, ...(snap.data() as Omit<Order, 'id'>) };
}

/**
 * Mark a single notification as read
 */
export async function markNotificationAsRead(notificationId: string): Promise<void> {
  const ref = doc(db, NOTIFICATIONS_COLLECTION, notificationId);
  await updateDoc(ref, { read: true });
}

/**
 * Mark all notifications as read for a user
 */
export async function markAllNotificationsAsRead(notifications: AppNotification[]): Promise<void> {
  const unread = notifications.filter((n) => !n.read);
  if (unread.length === 0) return;

  const batch = writeBatch(db);
  for (const n of unread) {
    const ref = doc(db, NOTIFICATIONS_COLLECTION, n.id);
    batch.update(ref, { read: true });
  }
  await batch.commit();
}

/**
 * Delete a notification
 */
export async function deleteNotification(notificationId: string): Promise<void> {
  const ref = doc(db, NOTIFICATIONS_COLLECTION, notificationId);
  await deleteDoc(ref);
}

/**
 * Send a test simulated buy request for demonstration/testing
 */
export async function createDemoBuyRequestForSeller(
  sellerTarget: TargetUser,
  product: Product
): Promise<string> {
  const sellerId = typeof sellerTarget === 'string' ? sellerTarget : sellerTarget.uid;
  const sellerEmail =
    typeof sellerTarget === 'string'
      ? product.sellerEmail || null
      : sellerTarget.email || product.sellerEmail || null;

  return createOrder({
    productId: product.id,
    productName: product.name,
    productImage: product.image,
    productCategory: product.category,
    unitPrice: product.price,
    quantity: 1,
    shippingFee: 150,
    totalAmount: product.price + 150,
    sellerId,
    sellerName: product.sellerName,
    sellerEmail: sellerEmail || undefined,
    buyerId: `collector_demo_${Date.now()}`,
    buyerName: 'Aarav Mehta',
    buyerEmail: 'aarav.mehta@collectorsguild.in',
    shippingAddress: {
      fullName: 'Aarav Mehta',
      email: 'aarav.mehta@collectorsguild.in',
      phone: '+91 98201 44520',
      addressLine1: 'B-402, Lotus Grand Residences, Indiranagar',
      city: 'Bengaluru',
      stateProvince: 'Karnataka',
      postalCode: '560038',
      country: 'India',
    },
    customNotes: 'I love this piece! Can you please hand-deliver or send via insured courier with certificates of authenticity?',
    paymentMethod: 'Direct Transfer',
  });
}
