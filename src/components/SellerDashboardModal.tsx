import React, { useState, useEffect } from 'react';
import { Product, Order, OrderStatus } from '../types';
import { useAuth } from '../context/AuthContext';
import {
  subscribeToSellerOrders,
  updateOrderStatus,
  createDemoBuyRequestForSeller,
  deleteOrder,
  cancelOrder
} from '../services/firestoreService';
import {
  X,
  Palette,
  ShoppingBag,
  Clock,
  CheckCircle,
  Truck,
  MapPin,
  Phone,
  Mail,
  AlertCircle,
  Copy,
  Check,
  Send,
  Plus,
  Edit2,
  Trash2,
  Sparkles,
  ArrowUpRight,
  ShieldCheck,
  PackageCheck,
  MessageSquare,
  XCircle
} from 'lucide-react';

interface SellerDashboardModalProps {
  isOpen: boolean;
  onClose: () => void;
  products: Product[];
  onAddNewProduct: () => void;
  onEditProduct: (product: Product) => void;
  onDeleteProduct: (product: Product) => void;
  onSelectProduct: (product: Product) => void;
  initialOrderId?: string;
  orders?: Order[];
}

export const SellerDashboardModal: React.FC<SellerDashboardModalProps> = ({
  isOpen,
  onClose,
  products,
  onAddNewProduct,
  onEditProduct,
  onDeleteProduct,
  onSelectProduct,
  initialOrderId,
  orders: propOrders,
}) => {
  const { user, userProfile } = useAuth();

  const [activeTab, setActiveTab] = useState<'requests' | 'listings'>('requests');
  const [sellerOrders, setSellerOrders] = useState<Order[]>(propOrders || []);
  const [loadingOrders, setLoadingOrders] = useState(!propOrders);
  const [orderFilter, setOrderFilter] = useState<'all' | 'pending' | 'active' | 'delivered' | 'cancelled'>('all');

  // Sync propOrders if passed
  useEffect(() => {
    if (propOrders) {
      setSellerOrders(propOrders);
      setLoadingOrders(false);
    }
  }, [propOrders]);

  // Delivery Modal State
  const [transitModalOrder, setTransitModalOrder] = useState<Order | null>(null);
  const [deliveryMethod, setDeliveryMethod] = useState('Personal Hand Delivery');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [dispatchNote, setDispatchNote] = useState('');
  const [isProcessingStatus, setIsProcessingStatus] = useState(false);

  // Decline Modal State
  const [declineModalOrder, setDeclineModalOrder] = useState<Order | null>(null);
  const [declineReason, setDeclineReason] = useState('Artwork currently reserved for offline gallery exhibition.');

  // Delete Order Record Modal State (in-app dialog replacing blocked window.confirm)
  const [orderToDelete, setOrderToDelete] = useState<Order | null>(null);
  const [isDeletingOrder, setIsDeletingOrder] = useState(false);

  // Cancel Order Modal State (in-app dialog replacing blocked window.prompt)
  const [orderToCancel, setOrderToCancel] = useState<Order | null>(null);
  const [cancelReason, setCancelReason] = useState('Artisan is unable to fulfill this order at this time.');
  const [isCancellingOrder, setIsCancellingOrder] = useState(false);

  // In-app feedback alert banner
  const [feedback, setFeedback] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const showFeedback = (message: string, type: 'success' | 'error' = 'success') => {
    setFeedback({ message, type });
    setTimeout(() => setFeedback(null), 4500);
  };

  // Copy feedback state
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Filter listings by current user
  const myListings = user
    ? products.filter(
        (p) =>
          p.sellerId === user.uid ||
          (Boolean(user.email) && Boolean(p.sellerEmail) && p.sellerEmail.toLowerCase() === user.email.toLowerCase())
      )
    : [];

  useEffect(() => {
    if (!isOpen || !user) {
      setLoadingOrders(false);
      return;
    }

    if (!propOrders) {
      setLoadingOrders(true);
      const unsubscribe = subscribeToSellerOrders({ uid: user.uid, email: user.email }, (orders) => {
        setSellerOrders(orders);
        setLoadingOrders(false);
      });
      return () => unsubscribe();
    }
  }, [isOpen, user?.uid, user?.email, propOrders]);

  if (!isOpen) return null;

  const pendingRequestsCount = sellerOrders.filter((o) => o.status === 'Pending').length;
  const activeDeliveriesCount = sellerOrders.filter((o) => o.status === 'Accepted' || o.status === 'In Transit').length;
  const deliveredCount = sellerOrders.filter((o) => o.status === 'Delivered').length;
  const cancelledCount = sellerOrders.filter((o) => o.status === 'Cancelled' || o.status === 'Declined').length;

  const displayedOrders = sellerOrders.filter((o) => {
    if (orderFilter === 'pending') return o.status === 'Pending';
    if (orderFilter === 'active') return o.status === 'Accepted' || o.status === 'In Transit';
    if (orderFilter === 'delivered') return o.status === 'Delivered';
    if (orderFilter === 'cancelled') return o.status === 'Cancelled' || o.status === 'Declined';
    return true;
  });

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2500);
  };

  // 1. Seller Accepts Buy Request
  const handleAcceptOrder = async (order: Order) => {
    setIsProcessingStatus(true);
    try {
      await updateOrderStatus(order.id, 'Accepted', {
        sellerNote: 'Artisan has accepted your purchase and will coordinate delivery.'
      });
    } catch (err) {
      console.error('Error accepting order:', err);
    } finally {
      setIsProcessingStatus(false);
    }
  };

  // 2. Seller Confirms Dispatch / In Transit
  const handleConfirmDispatch = async () => {
    if (!transitModalOrder) return;
    setIsProcessingStatus(true);
    try {
      await updateOrderStatus(transitModalOrder.id, 'In Transit', {
        deliveryMethod,
        trackingNumber: trackingNumber.trim() || undefined,
        sellerNote: dispatchNote.trim() || undefined,
      });
      setTransitModalOrder(null);
      setDeliveryMethod('Personal Hand Delivery');
      setTrackingNumber('');
      setDispatchNote('');
    } catch (err) {
      console.error('Error updating to in transit:', err);
    } finally {
      setIsProcessingStatus(false);
    }
  };

  // 3. Seller Marks Delivered & Completed
  const handleMarkDelivered = async (order: Order) => {
    setIsProcessingStatus(true);
    try {
      await updateOrderStatus(order.id, 'Delivered', {
        sellerNote: 'Artwork confirmed as delivered.'
      });
    } catch (err) {
      console.error('Error marking delivered:', err);
    } finally {
      setIsProcessingStatus(false);
    }
  };

  // 4. Seller Declines Buy Request
  const handleConfirmDecline = async () => {
    if (!declineModalOrder) return;
    setIsProcessingStatus(true);
    try {
      await updateOrderStatus(declineModalOrder.id, 'Declined', {
        sellerNote: declineReason.trim() || 'Request declined by artisan.'
      });
      setDeclineModalOrder(null);
    } catch (err) {
      console.error('Error declining order:', err);
    } finally {
      setIsProcessingStatus(false);
    }
  };

  // 5. Seller Cancels an Order (In-app modal replacing blocked window.prompt)
  const handleOpenCancelModal = (order: Order) => {
    setOrderToCancel(order);
    setCancelReason('Artisan is unable to fulfill this order at this time.');
  };

  const handleConfirmCancelOrder = async () => {
    if (!orderToCancel) return;
    setIsCancellingOrder(true);
    try {
      await cancelOrder(orderToCancel.id, cancelReason.trim() || 'Order cancelled by maker', 'seller');
      showFeedback(`Order #${orderToCancel.id.slice(0, 8)} has been cancelled.`);
      setOrderToCancel(null);
    } catch (err: any) {
      console.error('Error cancelling order:', err);
      showFeedback(err?.message || 'Failed to cancel order.', 'error');
    } finally {
      setIsCancellingOrder(false);
    }
  };

  // 6. Delete Order Record Permanently (In-app modal replacing blocked window.confirm)
  const handleOpenDeleteModal = (order: Order) => {
    setOrderToDelete(order);
  };

  const handleConfirmDelete = async () => {
    if (!orderToDelete) return;
    setIsDeletingOrder(true);
    const targetId = orderToDelete.id;
    const targetProductName = orderToDelete.productName;

    try {
      // 1. Optimistically purge from active view immediately
      setSellerOrders((prev) => prev.filter((o) => o.id !== targetId));

      // 2. Clear from local storage if placed from this device
      try {
        const localList: string[] = JSON.parse(localStorage.getItem('jinart_placed_orders') || '[]');
        if (localList.includes(targetId)) {
          localStorage.setItem('jinart_placed_orders', JSON.stringify(localList.filter((id) => id !== targetId)));
        }
      } catch {
        // ignore storage errors
      }

      // 3. Delete from Firestore permanently
      await deleteOrder(targetId);
      showFeedback(`Order #${targetId.slice(0, 8)} ("${targetProductName}") record permanently deleted.`);
      setOrderToDelete(null);
    } catch (err: any) {
      console.error('Error deleting order record:', err);
      showFeedback(err?.message || 'Failed to delete order record from database.', 'error');
    } finally {
      setIsDeletingOrder(false);
    }
  };

  // 7. Test tool: create demo buy request for this seller's artwork
  const handleSimulateRequest = async () => {
    if (!user) return;
    const targetProduct = myListings[0] || products[0];
    if (!targetProduct) return;

    try {
      await createDemoBuyRequestForSeller({ uid: user.uid, email: user.email }, targetProduct);
    } catch (err) {
      console.error('Error generating demo request:', err);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200">
      <div
        className="relative bg-[#f4f2ee] text-[#111111] max-w-4xl w-full max-h-[92vh] overflow-y-auto border border-[#111111] shadow-2xl p-5 sm:p-8"
        onClick={(e) => e.stopPropagation()}
        id="seller-dashboard-modal"
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 w-8 h-8 bg-[#111111] text-[#f4f2ee] hover:bg-[#2a2a2a] flex items-center justify-center transition-colors cursor-pointer"
          aria-label="Close modal"
          id="btn-close-seller-dashboard"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Dashboard Header */}
        <div className="border-b border-[#111111]/15 pb-5 mb-6">
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span className="text-[11px] uppercase tracking-widest text-[#111111]/70 font-semibold block">
              Studio Orders & Sales
            </span>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
            <h2 className="font-serif-display text-2xl sm:text-3xl font-bold text-[#111111]">
              {userProfile?.displayName || user?.displayName || 'Artisan'}&apos;s Sales Dashboard
            </h2>
          </div>
          <p className="text-xs text-[#111111]/75 mt-1 max-w-2xl">
            Review incoming requests from buyers, accept deals, and coordinate handoff or delivery directly.
          </p>

          {/* Tab Navigation */}
          <div className="flex items-center gap-4 mt-6 border-b border-[#111111]/10">
            <button
              onClick={() => setActiveTab('requests')}
              className={`pb-2.5 text-xs font-bold uppercase tracking-wider transition-colors relative cursor-pointer flex items-center gap-2 ${
                activeTab === 'requests'
                  ? 'text-[#111111] border-b-2 border-[#111111]'
                  : 'text-[#111111]/50 hover:text-[#111111]'
              }`}
              id="tab-buy-requests"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Incoming Buy Requests</span>
              {pendingRequestsCount > 0 && (
                <span className="bg-amber-500 text-black text-[10px] px-2 py-0.2 rounded-full font-bold">
                  {pendingRequestsCount} new
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab('listings')}
              className={`pb-2.5 text-xs font-bold uppercase tracking-wider transition-colors relative cursor-pointer flex items-center gap-2 ${
                activeTab === 'listings'
                  ? 'text-[#111111] border-b-2 border-[#111111]'
                  : 'text-[#111111]/50 hover:text-[#111111]'
              }`}
              id="tab-my-listings"
            >
              <Palette className="w-3.5 h-3.5" />
              <span>My Studio Artworks ({myListings.length})</span>
            </button>
          </div>
        </div>

        {/* In-app feedback alert banner */}
        {feedback && (
          <div
            className={`mb-4 px-4 py-2.5 text-xs flex items-center justify-between border ${
              feedback.type === 'error'
                ? 'bg-red-50 text-red-800 border-red-200'
                : 'bg-emerald-50 text-emerald-800 border-emerald-200'
            }`}
          >
            <div className="flex items-center gap-2">
              {feedback.type === 'error' ? (
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
              ) : (
                <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
              )}
              <span>{feedback.message}</span>
            </div>
            <button onClick={() => setFeedback(null)} className="text-current font-bold ml-2 cursor-pointer">
              ×
            </button>
          </div>
        )}

        {/* TAB 1: BUY REQUESTS & SALES MANAGEMENT */}
        {activeTab === 'requests' && (
          <div>
            {loadingOrders ? (
              <div className="py-16 text-center text-xs uppercase tracking-widest text-[#111111]/60">
                Retrieving incoming buy requests...
              </div>
            ) : sellerOrders.length === 0 ? (
              <div className="py-14 text-center space-y-4">
                <div className="w-14 h-14 rounded-full bg-[#111111]/5 border border-[#111111]/15 flex items-center justify-center mx-auto text-[#111111]/40">
                  <ShoppingBag className="w-7 h-7" />
                </div>
                <h3 className="font-serif-display text-xl text-[#111111]">No buy requests yet</h3>
                <p className="text-xs text-[#111111]/65 max-w-md mx-auto leading-relaxed">
                  As soon as a collector requests to buy an artwork you listed, you will receive an alert right here. You hold complete control to accept the order and arrange hand-delivery or courier dispatch.
                </p>

                <div className="pt-2 flex flex-wrap justify-center gap-3">
                  <button
                    onClick={handleSimulateRequest}
                    className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#111111] text-[#f4f2ee] text-xs font-bold uppercase tracking-wider hover:bg-[#2a2a2a] transition-colors cursor-pointer shadow-sm"
                    id="btn-simulate-seller-request"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                    <span>Simulate Incoming Buyer Request</span>
                  </button>

                  <button
                    onClick={() => {
                      onClose();
                      onAddNewProduct();
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#111111] text-[#111111] text-xs font-bold uppercase tracking-wider hover:bg-[#111111]/5 transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>List Another Creation</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Summary Metrics Bar */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-[#ebe7df] p-3 border border-[#111111]/10 text-xs">
                  <div>
                    <span className="text-[10px] text-[#111111]/60 uppercase tracking-wider block">Total Inquiries</span>
                    <strong className="text-base font-serif-display">{sellerOrders.length}</strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-amber-800 uppercase tracking-wider block font-bold">Action Needed</span>
                    <strong className="text-base font-serif-display text-amber-700">{pendingRequestsCount} Pending</strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-blue-800 uppercase tracking-wider block">In Delivery</span>
                    <strong className="text-base font-serif-display text-blue-700">{activeDeliveriesCount} Active</strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-emerald-800 uppercase tracking-wider block">Completed</span>
                    <strong className="text-base font-serif-display text-emerald-700">
                      {sellerOrders.filter((o) => o.status === 'Delivered').length} Handed Over
                    </strong>
                  </div>
                </div>

                {/* Filter Tabs */}
                <div className="flex flex-wrap items-center gap-1.5 pt-1 border-b border-[#111111]/10 pb-2">
                  <span className="text-[11px] font-semibold text-[#111111]/60 mr-1 uppercase tracking-wider">
                    Filter:
                  </span>
                  <button
                    onClick={() => setOrderFilter('all')}
                    className={`px-3 py-1 text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer ${
                      orderFilter === 'all'
                        ? 'bg-[#111111] text-[#f4f2ee]'
                        : 'bg-white/80 text-[#111111] hover:bg-stone-200'
                    }`}
                  >
                    All ({sellerOrders.length})
                  </button>
                  <button
                    onClick={() => setOrderFilter('pending')}
                    className={`px-3 py-1 text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer flex items-center gap-1.5 ${
                      orderFilter === 'pending'
                        ? 'bg-amber-500 text-black font-bold'
                        : 'bg-amber-50 text-amber-900 border border-amber-300 hover:bg-amber-100'
                    }`}
                  >
                    <span>Pending</span>
                    <span className="bg-black/10 px-1 rounded text-[10px]">{pendingRequestsCount}</span>
                  </button>
                  <button
                    onClick={() => setOrderFilter('active')}
                    className={`px-3 py-1 text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer flex items-center gap-1.5 ${
                      orderFilter === 'active'
                        ? 'bg-blue-700 text-white'
                        : 'bg-blue-50 text-blue-900 border border-blue-200 hover:bg-blue-100'
                    }`}
                  >
                    <span>In Delivery</span>
                    <span className="bg-black/10 px-1 rounded text-[10px]">{activeDeliveriesCount}</span>
                  </button>
                  <button
                    onClick={() => setOrderFilter('delivered')}
                    className={`px-3 py-1 text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer flex items-center gap-1.5 ${
                      orderFilter === 'delivered'
                        ? 'bg-emerald-800 text-white'
                        : 'bg-emerald-50 text-emerald-900 border border-emerald-200 hover:bg-emerald-100'
                    }`}
                  >
                    <span>Delivered</span>
                    <span className="bg-black/10 px-1 rounded text-[10px]">{deliveredCount}</span>
                  </button>
                  <button
                    onClick={() => setOrderFilter('cancelled')}
                    className={`px-3 py-1 text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer flex items-center gap-1.5 ${
                      orderFilter === 'cancelled'
                        ? 'bg-stone-800 text-white'
                        : 'bg-stone-100 text-stone-700 border border-stone-300 hover:bg-stone-200'
                    }`}
                  >
                    <span>Cancelled</span>
                    <span className="bg-black/10 px-1 rounded text-[10px]">{cancelledCount}</span>
                  </button>
                </div>

                {/* Orders List */}
                <div className="space-y-4">
                  {displayedOrders.length === 0 ? (
                    <div className="py-8 text-center bg-stone-100/50 border border-dashed border-stone-300 text-xs text-stone-500">
                      No orders matching the "{orderFilter}" filter.
                    </div>
                  ) : (
                    displayedOrders.map((order) => {
                    const isPending = order.status === 'Pending';
                    const isAccepted = order.status === 'Accepted';
                    const isInTransit = order.status === 'In Transit';
                    const isDelivered = order.status === 'Delivered';
                    const isDeclined = order.status === 'Declined';
                    const isCancelled = order.status === 'Cancelled';

                    const quickMessage = `Hi ${order.buyerName}, I am ${order.sellerName}, artisan of "${order.productName}" on JinArt. I have accepted your buy request. When would be a convenient time for delivery?`;

                    return (
                      <div
                        key={order.id}
                        className={`border p-4 sm:p-5 transition-all ${
                          isCancelled
                            ? 'bg-stone-100/90 border-stone-300 opacity-85'
                            : isPending
                            ? 'bg-amber-50/80 border-amber-300 shadow-sm'
                            : isInTransit
                            ? 'bg-blue-50/50 border-blue-200'
                            : isDelivered
                            ? 'bg-[#ebe7df] border-[#111111]/15 opacity-90'
                            : 'bg-[#ebe7df] border-[#111111]/15'
                        }`}
                        id={`seller-order-card-${order.id}`}
                      >
                        {/* Top Status & Price Row */}
                        <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-[#111111]/10">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span
                              className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 ${
                                isCancelled
                                  ? 'bg-rose-800 text-white'
                                  : isPending
                                  ? 'bg-amber-500 text-black animate-pulse'
                                  : isAccepted
                                  ? 'bg-emerald-700 text-white'
                                  : isInTransit
                                  ? 'bg-blue-700 text-white'
                                  : isDelivered
                                  ? 'bg-emerald-900 text-white'
                                  : 'bg-red-800 text-white'
                              }`}
                            >
                              {isCancelled
                                ? 'Cancelled'
                                : isPending
                                ? '● Awaiting Your Decision'
                                : isAccepted
                                ? 'Accepted • Ready to Deliver'
                                : isInTransit
                                ? 'In Transit / Out for Delivery'
                                : isDelivered
                                ? 'Delivery Completed'
                                : 'Declined'}
                            </span>

                            <span className="text-xs font-mono text-[#111111]/60">
                              Order #{order.id.slice(0, 8)}
                            </span>

                            <span className="text-[11px] text-[#111111]/50">
                              {new Date(order.createdAt).toLocaleDateString()}
                            </span>
                          </div>

                          <div className="text-right">
                            <span className="font-serif-display text-lg sm:text-xl font-bold text-[#111111]">
                              ₹{order.totalAmount.toLocaleString('en-IN')}
                            </span>
                            <span className="block text-[10px] text-[#111111]/60">
                              Payment: {order.paymentMethod}
                            </span>
                          </div>
                        </div>

                        {/* Product & Buyer Content Grid */}
                        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 py-4 items-start">
                          {/* Product Thumbnail & Details */}
                          <div className="md:col-span-5 flex items-start gap-3">
                            <img
                              src={order.productImage}
                              alt={order.productName}
                              className="w-16 h-20 object-cover bg-black border border-[#111111]/15 flex-shrink-0"
                            />
                            <div className="min-w-0">
                              <span className="text-[9px] uppercase tracking-wider bg-[#111111] text-white px-1.5 py-0.5">
                                {order.productCategory}
                              </span>
                              <h4 className="font-serif-display text-base font-bold text-[#111111] leading-snug mt-1 truncate">
                                {order.productName}
                              </h4>
                              <p className="text-xs text-[#111111]/70 mt-0.5">
                                Qty: <strong>{order.quantity}</strong> • Unit Price: ₹{order.unitPrice.toLocaleString('en-IN')}
                              </p>
                              {order.shippingFee > 0 && (
                                <p className="text-[11px] text-[#111111]/60">
                                  Includes ₹{order.shippingFee} packaging/crate
                                </p>
                              )}
                            </div>
                          </div>

                          {/* Buyer Contact & Delivery Destination (OLX style) */}
                          <div className="md:col-span-7 bg-white/70 p-3.5 border border-[#111111]/10 text-xs space-y-2">
                            <div className="flex items-center justify-between border-b border-[#111111]/10 pb-1.5">
                              <span className="font-bold text-[#111111] text-sm">
                                {order.buyerName}
                              </span>
                              <span className="text-[10px] uppercase font-semibold text-emerald-800 bg-emerald-100 px-2 py-0.2">
                                Verified Buyer
                              </span>
                            </div>

                            {/* Direct Contact Links */}
                            <div className="flex flex-wrap items-center gap-3 pt-0.5">
                              {order.shippingAddress.phone && (
                                <a
                                  href={`tel:${order.shippingAddress.phone}`}
                                  className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#111111] text-[#f4f2ee] text-[11px] font-semibold hover:bg-[#2a2a2a] transition-colors"
                                  title="Call Buyer Directly"
                                >
                                  <Phone className="w-3 h-3" />
                                  <span>{order.shippingAddress.phone}</span>
                                </a>
                              )}

                              {order.buyerEmail && (
                                <a
                                  href={`mailto:${order.buyerEmail}?subject=Regarding your buy request for ${encodeURIComponent(order.productName)}`}
                                  className="inline-flex items-center gap-1.5 px-2.5 py-1 border border-[#111111] text-[#111111] text-[11px] font-semibold hover:bg-[#111111]/5 transition-colors"
                                  title="Email Buyer Directly"
                                >
                                  <Mail className="w-3 h-3" />
                                  <span>Email Buyer</span>
                                </a>
                              )}

                              <button
                                onClick={() => handleCopy(quickMessage, `msg-${order.id}`)}
                                className="inline-flex items-center gap-1 text-[11px] text-[#111111]/70 hover:text-[#111111] underline cursor-pointer ml-auto"
                                title="Copy quick chat greeting"
                              >
                                {copiedKey === `msg-${order.id}` ? (
                                  <>
                                    <Check className="w-3 h-3 text-emerald-600" />
                                    <span className="text-emerald-700 font-semibold">Message Copied</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3 h-3" />
                                    <span>Copy Chat Greeting</span>
                                  </>
                                )}
                              </button>
                            </div>

                            {/* Destination Address */}
                            <div className="flex items-start gap-1.5 text-[11px] text-[#111111]/75 pt-1">
                              <MapPin className="w-3.5 h-3.5 flex-shrink-0 text-[#111111]/50 mt-0.5" />
                              <span>
                                {order.shippingAddress.addressLine1}, {order.shippingAddress.city},{' '}
                                {order.shippingAddress.stateProvince} {order.shippingAddress.postalCode},{' '}
                                {order.shippingAddress.country}
                              </span>
                            </div>

                            {/* Custom Note from Buyer */}
                            {order.customNotes && (
                              <div className="bg-[#f4f2ee] p-2 border-l-2 border-amber-500 text-[11px] text-[#111111]/80 italic">
                                &ldquo;{order.customNotes}&rdquo;
                              </div>
                            )}

                            {/* Delivery Tracking / Method info if updated */}
                            {order.deliveryMethod && (
                              <div className="pt-1.5 border-t border-[#111111]/10 text-[11px] text-blue-900 font-medium flex items-center gap-1.5">
                                <Truck className="w-3.5 h-3.5" />
                                <span>
                                  Delivery Mode: <strong>{order.deliveryMethod}</strong>
                                  {order.trackingNumber ? ` (Ref: ${order.trackingNumber})` : ''}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Bottom Seller Action Bar - Totally on the Seller to Decide & Deliver */}
                        <div className="mt-2 pt-3 border-t border-[#111111]/10 flex flex-wrap items-center justify-between gap-3">
                          <div className="text-[11px] text-[#111111]/65">
                            {isCancelled && (
                              <span className="font-semibold text-rose-900">
                                ✕ Buyer cancelled this purchase request. No fulfillment required.
                              </span>
                            )}
                            {isDeclined && (
                              <span className="font-semibold text-red-900">
                                ✕ You declined this purchase request.
                              </span>
                            )}
                            {isPending && (
                              <span className="font-semibold text-amber-900">
                                ⚠️ Buyer placed an offer. You decide whether to accept and deliver.
                              </span>
                            )}
                            {isAccepted && (
                              <span className="text-emerald-800 font-semibold">
                                ✓ You agreed to sell. Please dispatch or deliver to buyer.
                              </span>
                            )}
                            {isInTransit && (
                              <span className="text-blue-800 font-semibold">
                                🚚 Dispatched. Mark delivered once handed over to buyer.
                              </span>
                            )}
                            {isDelivered && (
                              <span className="text-emerald-900 font-semibold">
                                ✓ Handover completed successfully.
                              </span>
                            )}
                          </div>

                          {/* Action Buttons */}
                          <div className="flex items-center gap-2">
                            {isPending && (
                              <>
                                <button
                                  onClick={() => handleAcceptOrder(order)}
                                  disabled={isProcessingStatus}
                                  className="px-4 py-2 bg-[#111111] text-[#f4f2ee] text-xs font-bold uppercase tracking-wider hover:bg-emerald-900 transition-colors flex items-center gap-1.5 cursor-pointer shadow-sm disabled:opacity-50"
                                  id={`btn-accept-${order.id}`}
                                >
                                  <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                                  <span>Accept & Prepare Delivery</span>
                                </button>

                                <button
                                  onClick={() => setDeclineModalOrder(order)}
                                  disabled={isProcessingStatus}
                                  className="px-3 py-2 border border-red-700 text-red-700 text-xs font-semibold uppercase tracking-wider hover:bg-red-50 transition-colors cursor-pointer disabled:opacity-50"
                                  id={`btn-decline-${order.id}`}
                                >
                                  <span>Decline</span>
                                </button>
                              </>
                            )}

                            {isAccepted && (
                              <>
                                <button
                                  onClick={() => setTransitModalOrder(order)}
                                  disabled={isProcessingStatus}
                                  className="px-4 py-2 bg-[#111111] text-[#f4f2ee] text-xs font-bold uppercase tracking-wider hover:bg-[#2a2a2a] transition-colors flex items-center gap-1.5 cursor-pointer shadow-sm disabled:opacity-50"
                                  id={`btn-dispatch-${order.id}`}
                                >
                                  <Truck className="w-3.5 h-3.5 text-blue-400" />
                                  <span>Mark In Transit / Dispatched</span>
                                </button>

                                <button
                                  onClick={() => handleMarkDelivered(order)}
                                  disabled={isProcessingStatus}
                                  className="px-3.5 py-2 border border-[#111111] text-[#111111] text-xs font-semibold uppercase tracking-wider hover:bg-[#111111] hover:text-[#f4f2ee] transition-colors cursor-pointer disabled:opacity-50"
                                  id={`btn-delivered-direct-${order.id}`}
                                >
                                  <span>Mark Handed Over Directly</span>
                                </button>

                                <button
                                  onClick={() => handleOpenCancelModal(order)}
                                  disabled={isProcessingStatus || isCancellingOrder}
                                  className="px-3 py-2 border border-rose-600 text-rose-700 text-xs font-semibold uppercase tracking-wider hover:bg-rose-50 transition-colors cursor-pointer disabled:opacity-50"
                                  id={`btn-seller-cancel-${order.id}`}
                                >
                                  <span>Cancel Order</span>
                                </button>
                              </>
                            )}

                            {isInTransit && (
                              <button
                                onClick={() => handleMarkDelivered(order)}
                                disabled={isProcessingStatus}
                                className="px-4 py-2 bg-emerald-800 text-white text-xs font-bold uppercase tracking-wider hover:bg-emerald-900 transition-colors flex items-center gap-1.5 cursor-pointer shadow-sm disabled:opacity-50"
                                id={`btn-delivered-completed-${order.id}`}
                              >
                                <PackageCheck className="w-4 h-4" />
                                <span>Confirm Delivery Completed</span>
                              </button>
                            )}

                            {/* Delete Order Record for completed, cancelled or declined orders */}
                            {(isCancelled || isDeclined || isDelivered) && (
                              <button
                                onClick={() => handleOpenDeleteModal(order)}
                                disabled={isProcessingStatus || isDeletingOrder}
                                className="px-3 py-2 border border-[#111111]/25 hover:border-red-600 text-[#111111]/70 hover:text-red-700 hover:bg-red-50 text-xs font-semibold uppercase tracking-wider transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                                id={`btn-seller-delete-${order.id}`}
                                title="Delete this order record permanently"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Delete Record</span>
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  }))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: MY STUDIO ARTWORKS */}
        {activeTab === 'listings' && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <p className="text-xs text-[#111111]/70">
                Your live creations published in the JinArt catalog.
              </p>
              <button
                onClick={() => {
                  onClose();
                  onAddNewProduct();
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#111111] text-[#f4f2ee] text-xs font-bold uppercase tracking-wider hover:bg-[#2a2a2a] transition-colors cursor-pointer"
                id="btn-add-artwork-tab"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ List New Creation</span>
              </button>
            </div>

            {myListings.length === 0 ? (
              <div className="py-12 text-center space-y-3 bg-[#ebe7df] border border-[#111111]/15 p-6">
                <Palette className="w-10 h-10 text-[#111111]/40 mx-auto" />
                <h4 className="font-serif-display text-lg text-[#111111]">No creations listed under your account</h4>
                <p className="text-xs text-[#111111]/60 max-w-sm mx-auto">
                  List your handmade painting, sculpture, pottery, or craft to start receiving buy requests from collectors.
                </p>
                <button
                  onClick={() => {
                    onClose();
                    onAddNewProduct();
                  }}
                  className="px-5 py-2.5 bg-[#111111] text-[#f4f2ee] text-xs font-bold uppercase tracking-wider hover:bg-[#2a2a2a] transition-colors"
                >
                  List Your First Piece
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {myListings.map((product) => (
                  <div
                    key={product.id}
                    className="bg-[#ebe7df] border border-[#111111]/15 p-4 flex gap-3.5 items-start justify-between"
                  >
                    <img
                      src={product.image}
                      alt={product.name}
                      className="w-16 h-20 object-cover bg-black border border-[#111111]/10 flex-shrink-0 cursor-pointer"
                      onClick={() => {
                        onClose();
                        onSelectProduct(product);
                      }}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-[9px] uppercase tracking-wider bg-[#111111] text-white px-2 py-0.5">
                          {product.category}
                        </span>
                        <span className="text-[10px] text-emerald-700 font-semibold">
                          Live in Catalog
                        </span>
                      </div>
                      <h4
                        onClick={() => {
                          onClose();
                          onSelectProduct(product);
                        }}
                        className="font-serif-display text-base font-bold text-[#111111] hover:underline cursor-pointer truncate mt-1"
                      >
                        {product.name}
                      </h4>
                      <p className="font-serif-display text-base font-bold text-[#111111] mt-0.5">
                        ₹{product.price.toLocaleString('en-IN')}
                      </p>
                      <p className="text-[11px] text-[#111111]/60 truncate mt-0.5 flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        <span>{product.location}</span>
                      </p>

                      <div className="flex items-center gap-2 mt-3 pt-2 border-t border-[#111111]/10">
                        <button
                          onClick={() => {
                            onClose();
                            onEditProduct(product);
                          }}
                          className="px-2.5 py-1 text-[11px] uppercase tracking-wider font-semibold border border-[#111111] hover:bg-[#111111] hover:text-[#f4f2ee] transition-colors flex items-center gap-1 cursor-pointer"
                        >
                          <Edit2 className="w-3 h-3" />
                          <span>Edit</span>
                        </button>

                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteProduct(product);
                          }}
                          className="px-2.5 py-1 text-[11px] uppercase tracking-wider font-semibold border border-red-600 text-red-600 hover:bg-red-600 hover:text-white transition-colors flex items-center gap-1 cursor-pointer"
                          id={`btn-seller-delete-listing-${product.id}`}
                          title="Delete Product"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Modal: Update Delivery / Dispatch */}
        {transitModalOrder && (
          <div className="fixed inset-0 z-60 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
            <div
              className="bg-[#fcfbf9] text-[#111111] max-w-md w-full border border-[#111111] shadow-2xl p-6 relative animate-in fade-in"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={() => setTransitModalOrder(null)}
                className="absolute top-3 right-3 p-1.5 text-[#111111]/50 hover:text-[#111111]"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="mb-4">
                <span className="text-[10px] uppercase tracking-widest text-[#111111]/60 font-semibold block">
                  Fulfillment Dispatch
                </span>
                <h3 className="font-serif-display text-xl font-bold text-[#111111]">
                  Mark In Transit / Out for Delivery
                </h3>
                <p className="text-xs text-[#111111]/70 mt-1">
                  Recipient: <strong>{transitModalOrder.buyerName}</strong> ({transitModalOrder.shippingAddress.city})
                </p>
              </div>

              <div className="space-y-3.5 text-xs">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#111111] mb-1">
                    Delivery Method
                  </label>
                  <select
                    value={deliveryMethod}
                    onChange={(e) => setDeliveryMethod(e.target.value)}
                    className="w-full bg-[#ebe7df] border border-[#111111] px-3 py-2 text-xs text-[#111111] focus:outline-none"
                  >
                    <option value="Personal Hand Delivery">Personal Hand Delivery (In-person handover)</option>
                    <option value="Studio Courier / Direct Van">Studio Courier / Direct Van</option>
                    <option value="BlueDart / DTDC Express">BlueDart / DTDC Express Courier</option>
                    <option value="India Post Speed Post">India Post Speed Post (Fragile Crating)</option>
                    <option value="Private Art Logistics">Private Art Logistics Carrier</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#111111] mb-1">
                    Tracking ID / Vehicle / Meetup Note (Optional)
                  </label>
                  <input
                    type="text"
                    value={trackingNumber}
                    onChange={(e) => setTrackingNumber(e.target.value)}
                    placeholder="e.g. BD-89214739 or Handing over Friday 4 PM"
                    className="w-full bg-[#ebe7df] border border-[#111111] px-3 py-2 text-xs text-[#111111] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#111111] mb-1">
                    Message to Buyer (Optional)
                  </label>
                  <textarea
                    rows={2}
                    value={dispatchNote}
                    onChange={(e) => setDispatchNote(e.target.value)}
                    placeholder="e.g. Your artwork is packed in custom triple-layer wooden framing."
                    className="w-full bg-[#ebe7df] border border-[#111111] px-3 py-2 text-xs text-[#111111] focus:outline-none resize-none"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#111111]/10">
                  <button
                    onClick={() => setTransitModalOrder(null)}
                    className="px-4 py-2 border border-[#111111] text-xs font-semibold uppercase tracking-wider hover:bg-[#111111]/5"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleConfirmDispatch}
                    disabled={isProcessingStatus}
                    className="px-4 py-2 bg-[#111111] text-[#f4f2ee] text-xs font-bold uppercase tracking-wider hover:bg-[#2a2a2a] disabled:opacity-50"
                  >
                    Confirm Dispatch
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Modal: Decline Request */}
        {declineModalOrder && (
          <div className="fixed inset-0 z-60 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
            <div
              className="bg-[#fcfbf9] text-[#111111] max-w-md w-full border border-red-700 shadow-2xl p-6 relative animate-in fade-in"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={() => setDeclineModalOrder(null)}
                className="absolute top-3 right-3 p-1.5 text-[#111111]/50 hover:text-[#111111]"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="mb-4">
                <span className="text-[10px] uppercase tracking-widest text-red-700 font-semibold block">
                  Decline Buy Request
                </span>
                <h3 className="font-serif-display text-xl font-bold text-[#111111]">
                  Are you sure you want to decline?
                </h3>
                <p className="text-xs text-[#111111]/70 mt-1">
                  Buyer <strong>{declineModalOrder.buyerName}</strong> will be notified that you cannot fulfill this order at this time.
                </p>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#111111] mb-1">
                    Reason for Declining
                  </label>
                  <textarea
                    rows={3}
                    value={declineReason}
                    onChange={(e) => setDeclineReason(e.target.value)}
                    className="w-full bg-[#ebe7df] border border-[#111111] px-3 py-2 text-xs text-[#111111] focus:outline-none resize-none"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#111111]/10">
                  <button
                    onClick={() => setDeclineModalOrder(null)}
                    className="px-4 py-2 border border-[#111111] text-xs font-semibold uppercase tracking-wider hover:bg-[#111111]/5"
                  >
                    Keep Request
                  </button>
                  <button
                    onClick={handleConfirmDecline}
                    disabled={isProcessingStatus}
                    className="px-4 py-2 bg-red-700 text-white text-xs font-bold uppercase tracking-wider hover:bg-red-800 disabled:opacity-50"
                  >
                    Confirm Decline
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Modal: In-App Delete Order Record Confirmation Dialog */}
        {orderToDelete && (
          <div className="fixed inset-0 z-60 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
            <div
              className="bg-[#f4f2ee] text-[#111111] max-w-md w-full border border-red-700 shadow-2xl p-6 relative animate-in zoom-in-95 duration-150 space-y-4"
              onClick={(e) => e.stopPropagation()}
              id="dialog-delete-seller-order"
            >
              <div className="flex items-start justify-between border-b border-[#111111]/15 pb-3">
                <div className="flex items-center gap-2 text-red-700 font-bold">
                  <Trash2 className="w-5 h-5" />
                  <h3 className="font-serif-display text-lg text-[#111111]">Delete Order Record</h3>
                </div>
                <button
                  onClick={() => setOrderToDelete(null)}
                  disabled={isDeletingOrder}
                  className="p-1 text-[#111111]/60 hover:text-[#111111] cursor-pointer"
                  id="btn-close-delete-order-dialog"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3 text-xs">
                <p className="text-[#111111]/80 leading-relaxed">
                  Are you sure you want to permanently delete the record for order{' '}
                  <strong className="text-[#111111]">#{orderToDelete.id.slice(0, 8)}</strong>{' '}
                  (<span className="italic font-semibold">{orderToDelete.productName}</span>) by collector{' '}
                  <strong>{orderToDelete.buyerName}</strong>?
                </p>

                <div className="p-3 bg-red-50 text-red-900 border border-red-200 text-[11px] leading-relaxed">
                  <strong>Permanent Action:</strong> This record will be erased from Firestore and will no longer appear in your studio hub inquiries or sales ledger.
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#111111]/15">
                <button
                  onClick={() => setOrderToDelete(null)}
                  disabled={isDeletingOrder}
                  className="px-4 py-2 border border-[#111111] text-xs font-semibold uppercase tracking-wider hover:bg-[#111111]/5 cursor-pointer disabled:opacity-50"
                  id="btn-dismiss-delete-seller-order"
                >
                  Keep Record
                </button>
                <button
                  onClick={handleConfirmDelete}
                  disabled={isDeletingOrder}
                  className="px-4 py-2 bg-red-700 text-white text-xs font-bold uppercase tracking-wider hover:bg-red-800 transition-colors cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                  id="btn-confirm-seller-delete-order"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{isDeletingOrder ? 'Deleting...' : 'Delete Permanently'}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal: In-App Cancel Order Dialog */}
        {orderToCancel && (
          <div className="fixed inset-0 z-60 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
            <div
              className="bg-[#f4f2ee] text-[#111111] max-w-md w-full border border-rose-700 shadow-2xl p-6 relative animate-in zoom-in-95 duration-150 space-y-4"
              onClick={(e) => e.stopPropagation()}
              id="dialog-cancel-seller-order"
            >
              <div className="flex items-start justify-between border-b border-[#111111]/15 pb-3">
                <div className="flex items-center gap-2 text-rose-700 font-bold">
                  <XCircle className="w-5 h-5" />
                  <h3 className="font-serif-display text-lg text-[#111111]">Cancel Order</h3>
                </div>
                <button
                  onClick={() => setOrderToCancel(null)}
                  disabled={isCancellingOrder}
                  className="p-1 text-[#111111]/60 hover:text-[#111111] cursor-pointer"
                  id="btn-close-cancel-order-dialog"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3 text-xs">
                <p className="text-[#111111]/80 leading-relaxed">
                  Cancel order <strong className="text-[#111111]">#{orderToCancel.id.slice(0, 8)}</strong> for{' '}
                  buyer <strong>{orderToCancel.buyerName}</strong>?
                </p>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#111111] mb-1">
                    Reason for Cancellation
                  </label>
                  <textarea
                    rows={3}
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    placeholder="Explain why you cannot fulfill this order..."
                    className="w-full bg-[#ebe7df] border border-[#111111] px-3 py-2 text-xs text-[#111111] focus:outline-none resize-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#111111]/15">
                <button
                  onClick={() => setOrderToCancel(null)}
                  disabled={isCancellingOrder}
                  className="px-4 py-2 border border-[#111111] text-xs font-semibold uppercase tracking-wider hover:bg-[#111111]/5 cursor-pointer disabled:opacity-50"
                  id="btn-dismiss-cancel-seller-order"
                >
                  Keep Order
                </button>
                <button
                  onClick={handleConfirmCancelOrder}
                  disabled={isCancellingOrder}
                  className="px-4 py-2 bg-rose-700 text-white text-xs font-bold uppercase tracking-wider hover:bg-rose-800 transition-colors cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                  id="btn-confirm-cancel-seller-order"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  <span>{isCancellingOrder ? 'Cancelling...' : 'Confirm Cancellation'}</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
