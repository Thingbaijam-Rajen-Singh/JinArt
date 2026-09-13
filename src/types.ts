export type ProductCategory =
  | 'Paintings'
  | 'Flower Pots'
  | 'Clay Pots'
  | 'Home Decor'
  | 'Crafts'
  | 'Other Handmade Items';

export const CATEGORIES: ProductCategory[] = [
  'Paintings',
  'Flower Pots',
  'Clay Pots',
  'Home Decor',
  'Crafts',
  'Other Handmade Items',
];

export interface Product {
  id: string;
  name: string;
  category: ProductCategory;
  price: number;
  originalPrice?: number;
  description: string;
  image: string;
  additionalImages?: string[];
  location: string;
  dimensions?: string;
  materials?: string;
  sellerId: string;
  sellerName: string;
  sellerEmail?: string;
  sellerAvatar?: string;
  featured?: boolean;
  archivalYear?: number;
  inStock: boolean;
  createdAt: number;
  likesCount?: number;
}

export interface ShippingAddress {
  fullName: string;
  email: string;
  phone: string;
  addressLine1: string;
  city: string;
  stateProvince?: string;
  postalCode: string;
  country: string;
}

export type OrderStatus =
  | 'Pending'           // Awaiting Seller Decision (OLX-style purchase request)
  | 'Accepted'          // Seller accepted & agreed to fulfill/deliver
  | 'In Transit'        // Hand-delivering or courier transit
  | 'Delivered'         // Delivered to buyer / deal completed
  | 'Declined'          // Seller declined / unavailable
  | 'Cancelled';

export type PaymentMethod = 'UPI' | 'Card' | 'Cash on Delivery' | 'Direct Transfer';

export interface Order {
  id: string;
  productId: string;
  productName: string;
  productImage: string;
  productCategory: string;
  unitPrice: number;
  quantity: number;
  shippingFee: number;
  totalAmount: number;
  sellerId: string;
  sellerName: string;
  sellerEmail?: string;
  buyerId: string;
  buyerName: string;
  buyerEmail: string;
  shippingAddress: ShippingAddress;
  customNotes?: string;
  paymentMethod: PaymentMethod;
  status: OrderStatus;
  sellerNote?: string;
  deliveryMethod?: string;
  trackingNumber?: string;
  createdAt: number;
  updatedAt?: number;
}

export type NotificationType =
  | 'new_buy_request'
  | 'sale_accepted'
  | 'sale_declined'
  | 'order_shipped'
  | 'order_delivered'
  | 'order_cancelled';

export interface AppNotification {
  id: string;
  userId: string; // Recipient user's UID (seller or buyer)
  userEmail?: string; // Recipient user's email for reliable cross-session dispatch
  orderId?: string;
  productId?: string;
  productName?: string;
  productImage?: string;
  type: NotificationType;
  title: string;
  message: string;
  buyerName?: string;
  buyerPhone?: string;
  buyerEmail?: string;
  amount?: number;
  read: boolean;
  createdAt: number;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  bio?: string;
  location?: string;
  isArtisan?: boolean;
}
