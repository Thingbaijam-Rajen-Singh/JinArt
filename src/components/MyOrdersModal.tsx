import React, { useEffect, useState, useMemo } from 'react';
import { Order } from '../types';
import { subscribeToBuyerOrders, cancelOrder, deleteOrder, getOrdersByEmail } from '../services/firestoreService';
import { useAuth } from '../context/AuthContext';
import {
  X,
  Package,
  Clock,
  CheckCircle,
  Truck,
  MapPin,
  AlertCircle,
  ShoppingBag,
  Info,
  Trash2,
  XCircle,
  AlertTriangle,
  Search,
  RefreshCw,
  ExternalLink
} from 'lucide-react';

interface MyOrdersModalProps {
  isOpen: boolean;
  onClose: () => void;
  onExploreClick: () => void;
}

const COMMON_CANCEL_REASONS = [
  'Ordered by mistake / duplicate request',
  'Need to change shipping address or details',
  'Delivery timeframe does not suit',
  'Decided to purchase a different artwork',
  'Other reason',
];

export const MyOrdersModal: React.FC<MyOrdersModalProps> = ({
  isOpen,
  onClose,
  onExploreClick,
}) => {
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchEmail, setSearchEmail] = useState('');
  const [isSearchingEmail, setIsSearchingEmail] = useState(false);

  // Cancellation modal state
  const [orderToCancel, setOrderToCancel] = useState<Order | null>(null);
  const [selectedReasonOption, setSelectedReasonOption] = useState(COMMON_CANCEL_REASONS[0]);
  const [customReasonText, setCustomReasonText] = useState('');
  const [isCancelling, setIsCancelling] = useState(false);

  // Deletion modal state
  const [orderToDelete, setOrderToDelete] = useState<Order | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Feedback message
  const [feedback, setFeedback] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  // Read saved local orders from device
  const getLocalOrderIds = (): string[] => {
    try {
      return JSON.parse(localStorage.getItem('jinart_placed_orders') || '[]');
    } catch {
      return [];
    }
  };

  const getSavedEmail = (): string => {
    return localStorage.getItem('jinart_last_buyer_email') || '';
  };

  useEffect(() => {
    if (!isOpen) return;

    setLoading(true);
    const localIds = getLocalOrderIds();
    const activeEmail = user?.email || searchEmail.trim() || getSavedEmail();
    const userTarget = user
      ? { uid: user.uid, email: user.email || activeEmail }
      : activeEmail
      ? { uid: '', email: activeEmail }
      : null;

    const unsubscribe = subscribeToBuyerOrders(
      userTarget,
      (data) => {
        setOrders(data);
        setLoading(false);
      },
      localIds
    );

    return () => unsubscribe();
  }, [isOpen, user, searchEmail]);

  const handleManualEmailLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchEmail.trim()) return;
    setIsSearchingEmail(true);
    try {
      const emailOrders = await getOrdersByEmail(searchEmail.trim());
      if (emailOrders.length > 0) {
        setOrders((prev) => {
          const map = new Map<string, Order>();
          emailOrders.forEach((o) => map.set(o.id, o));
          prev.forEach((o) => map.set(o.id, o));
          return Array.from(map.values()).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        });
        showFeedback(`Found ${emailOrders.length} order(s) for ${searchEmail.trim()}.`);
      } else {
        showFeedback(`No orders found associated with ${searchEmail.trim()}.`, 'error');
      }
    } catch (err: any) {
      showFeedback('Error looking up orders: ' + (err.message || 'Unknown error'), 'error');
    } finally {
      setIsSearchingEmail(false);
    }
  };

  const showFeedback = (message: string, type: 'success' | 'error' = 'success') => {
    setFeedback({ message, type });
    setTimeout(() => setFeedback(null), 4000);
  };

  const handleOpenCancelModal = (order: Order) => {
    setOrderToCancel(order);
    setSelectedReasonOption(COMMON_CANCEL_REASONS[0]);
    setCustomReasonText('');
  };

  const handleConfirmCancel = async () => {
    if (!orderToCancel) return;

    const finalReason =
      selectedReasonOption === 'Other reason'
        ? (customReasonText.trim() || 'Cancelled by buyer')
        : selectedReasonOption;

    setIsCancelling(true);
    try {
      await cancelOrder(orderToCancel.id, finalReason, 'buyer');
      showFeedback(`Order #${orderToCancel.id.slice(0, 8)} has been cancelled.`);
      setOrderToCancel(null);
    } catch (err: any) {
      console.error('Failed to cancel order:', err);
      showFeedback(err.message || 'Could not cancel order. Please try again.', 'error');
    } finally {
      setIsCancelling(false);
    }
  };

  const handleOpenDeleteModal = (order: Order) => {
    setOrderToDelete(order);
  };

  const handleConfirmDelete = async () => {
    if (!orderToDelete) return;

    const targetId = orderToDelete.id;
    setIsDeleting(true);
    try {
      // Optimistically remove from state
      setOrders((prev) => prev.filter((o) => o.id !== targetId));

      // Remove from device local storage cache
      try {
        const localList: string[] = JSON.parse(localStorage.getItem('jinart_placed_orders') || '[]');
        if (localList.includes(targetId)) {
          localStorage.setItem(
            'jinart_placed_orders',
            JSON.stringify(localList.filter((id) => id !== targetId))
          );
        }
      } catch {
        // ignore storage errors
      }

      await deleteOrder(targetId);
      showFeedback(`Order #${targetId.slice(0, 8)} permanently deleted from ledger.`);
      setOrderToDelete(null);
    } catch (err: any) {
      console.error('Failed to delete order:', err);
      showFeedback(err.message || 'Could not delete order. Please try again.', 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-200">
      <div 
        className="relative bg-[#f4f2ee] text-[#111111] max-w-3xl w-full max-h-[92vh] overflow-y-auto border border-[#111111] shadow-2xl p-6 sm:p-8"
        onClick={(e) => e.stopPropagation()}
        id="my-orders-modal"
      >
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 w-8 h-8 bg-[#111111] text-[#f4f2ee] hover:bg-[#2a2a2a] flex items-center justify-center transition-colors cursor-pointer"
          aria-label="Close modal"
          id="btn-close-my-orders"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header */}
        <div className="border-b border-[#111111]/15 pb-4 mb-6">
          <span className="text-[11px] uppercase tracking-widest text-[#111111]/60 font-semibold block">
            Collector Ledger
          </span>
          <h2 className="font-serif-display text-2xl sm:text-3xl font-bold text-[#111111]">
            My Acquired Artworks & Orders
          </h2>
          <p className="text-xs text-[#111111]/70 mt-1">
            Real-time status of orders and delivery. You can cancel active requests or remove order records at any time.
          </p>

          {/* Tracking context & email lookup bar */}
          <div className="mt-4 pt-3 border-t border-[#111111]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 text-[#111111]/70">
              <span className="font-semibold text-[#111111]">Tracking:</span>
              <span>{user?.email || getSavedEmail() || 'Guest / Local Device'}</span>
              {orders.length > 0 && (
                <span className="bg-[#111111] text-[#f4f2ee] px-2 py-0.5 text-[10px] font-bold">
                  {orders.length} Order{orders.length > 1 ? 's' : ''}
                </span>
              )}
            </div>

            <form onSubmit={handleManualEmailLookup} className="flex items-center gap-1.5 w-full sm:w-auto">
              <input
                type="email"
                placeholder="Find orders by email..."
                value={searchEmail}
                onChange={(e) => setSearchEmail(e.target.value)}
                className="px-2.5 py-1.5 text-xs bg-white border border-[#111111]/20 focus:outline-none focus:border-[#111111] w-full sm:w-56"
              />
              <button
                type="submit"
                disabled={isSearchingEmail || !searchEmail.trim()}
                className="px-3 py-1.5 bg-[#111111] text-[#f4f2ee] text-xs font-bold uppercase tracking-wider hover:bg-[#2a2a2a] disabled:opacity-50 cursor-pointer flex items-center gap-1 shrink-0"
              >
                <Search className="w-3.5 h-3.5" />
                <span>{isSearchingEmail ? 'Finding...' : 'Track'}</span>
              </button>
            </form>
          </div>

          {/* Feedback banner */}
          {feedback && (
            <div
              className={`mt-3 px-3.5 py-2 text-xs font-semibold flex items-center justify-between border ${
                feedback.type === 'success'
                  ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                  : 'bg-red-100 text-red-900 border-red-300'
              }`}
            >
              <span>{feedback.message}</span>
              <button
                onClick={() => setFeedback(null)}
                className="text-[10px] uppercase underline cursor-pointer ml-2"
              >
                Dismiss
              </button>
            </div>
          )}
        </div>

        {loading ? (
          <div className="py-16 text-center text-xs uppercase tracking-widest text-[#111111]/60 flex flex-col items-center gap-2">
            <RefreshCw className="w-5 h-5 animate-spin text-[#111111]" />
            <span>Synchronizing order records...</span>
          </div>
        ) : orders.length === 0 ? (
          <div className="py-12 text-center space-y-4">
            <Package className="w-12 h-12 text-[#111111]/30 mx-auto" />
            <h3 className="font-serif-display text-xl text-[#111111]">No orders found for this view</h3>
            <p className="text-xs text-[#111111]/60 max-w-md mx-auto leading-relaxed">
              If you placed an order using a different email address during checkout, enter your email above to pull up your records immediately.
            </p>
            <div className="pt-2 flex flex-wrap justify-center gap-3">
              <button
                onClick={() => {
                  onClose();
                  onExploreClick();
                }}
                className="px-6 py-2.5 bg-[#111111] text-[#f4f2ee] text-xs font-bold uppercase tracking-wider hover:bg-[#2a2a2a] transition-colors cursor-pointer"
              >
                Browse Catalog
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => {
              const isPending = order.status === 'Pending';
              const isAccepted = order.status === 'Accepted';
              const isInTransit = order.status === 'In Transit';
              const isDelivered = order.status === 'Delivered';
              const isDeclined = order.status === 'Declined';
              const isCancelled = order.status === 'Cancelled';

              const canCancel = !isCancelled && !isDelivered;

              return (
                <div
                  key={order.id}
                  className={`border p-4 sm:p-5 flex flex-col gap-3 transition-colors ${
                    isCancelled
                      ? 'bg-stone-100/90 border-stone-300 opacity-90'
                      : isPending
                      ? 'bg-amber-50/70 border-amber-300'
                      : isInTransit
                      ? 'bg-blue-50/50 border-blue-200'
                      : isDeclined
                      ? 'bg-red-50/60 border-red-200'
                      : isDelivered
                      ? 'bg-emerald-50/50 border-emerald-300'
                      : 'bg-[#ebe7df] border-[#111111]/15'
                  }`}
                  id={`order-record-${order.id}`}
                >
                  <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center">
                    <div className="flex items-center gap-4 min-w-0">
                      <img
                        src={order.productImage}
                        alt={order.productName}
                        className="w-16 h-20 object-cover bg-black border border-[#111111]/10 flex-shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] uppercase tracking-wider bg-[#111111] text-white px-2 py-0.5">
                            {order.productCategory}
                          </span>
                          <span className="text-xs font-mono text-[#111111]/60">
                            #{order.id.slice(0, 8)}
                          </span>
                        </div>

                        <h4 className="font-serif-display text-base sm:text-lg font-bold text-[#111111] mt-1">
                          {order.productName}
                        </h4>

                        <p className="text-xs text-[#111111]/70">
                          Artisan: <strong>{order.sellerName}</strong> • Qty: {order.quantity}
                        </p>

                        <div className="flex items-center gap-1.5 text-[11px] text-[#111111]/60 mt-1">
                          <MapPin className="w-3 h-3" />
                          <span>Delivery to: {order.shippingAddress.city}, {order.shippingAddress.country}</span>
                        </div>
                      </div>
                    </div>

                    <div className="sm:text-right border-t sm:border-t-0 border-[#111111]/10 pt-3 sm:pt-0 w-full sm:w-auto">
                      <div className="flex sm:flex-col justify-between items-center sm:items-end gap-1">
                        <span className="font-serif-display text-xl font-bold text-[#111111]">
                          ₹{order.totalAmount.toLocaleString('en-IN')}
                        </span>
                        
                        {/* Dynamic Status Badge */}
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider border ${
                            isCancelled
                              ? 'bg-rose-100 text-rose-900 border-rose-300'
                              : isPending
                              ? 'bg-amber-100 text-amber-900 border-amber-300'
                              : isAccepted
                              ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                              : isInTransit
                              ? 'bg-blue-100 text-blue-900 border-blue-300'
                              : isDelivered
                              ? 'bg-emerald-200 text-emerald-950 border-emerald-400'
                              : 'bg-red-100 text-red-900 border-red-300'
                          }`}
                        >
                          {isCancelled && <XCircle className="w-3 h-3 text-rose-700" />}
                          {isPending && <Clock className="w-3 h-3 text-amber-700" />}
                          {isAccepted && <CheckCircle className="w-3 h-3 text-emerald-700" />}
                          {isInTransit && <Truck className="w-3 h-3 text-blue-700" />}
                          {isDelivered && <CheckCircle className="w-3 h-3 text-emerald-800" />}
                          {isDeclined && <AlertCircle className="w-3 h-3 text-red-700" />}
                          {isCancelled
                            ? 'Cancelled'
                            : isPending
                            ? 'Awaiting Seller Acceptance'
                            : isAccepted
                            ? 'Accepted • Preparing Delivery'
                            : isInTransit
                            ? 'Out for Delivery / In Transit'
                            : isDelivered
                            ? 'Delivered & Received'
                            : 'Declined by Artisan'}
                        </span>
                      </div>

                      <p className="text-[10px] text-[#111111]/50 mt-1">
                        Requested on {new Date(order.createdAt).toLocaleDateString()}
                      </p>
                      <p className="text-[10px] text-[#111111]/60 font-medium">
                        Payment: {order.paymentMethod}
                      </p>
                    </div>
                  </div>

                  {/* Delivery / Seller Note Row */}
                  {(order.deliveryMethod || order.sellerNote) && (
                    <div className="mt-1 pt-2 border-t border-[#111111]/10 text-xs flex flex-wrap items-center justify-between gap-2 text-[#111111]/80">
                      {order.deliveryMethod && (
                        <div className="flex items-center gap-1 text-blue-900 font-medium">
                          <Truck className="w-3.5 h-3.5" />
                          <span>Delivery via <strong>{order.deliveryMethod}</strong>{order.trackingNumber ? ` (Ref: ${order.trackingNumber})` : ''}</span>
                        </div>
                      )}
                      {order.sellerNote && (
                        <div className={`flex items-center gap-1 text-[11px] italic ${isCancelled ? 'text-rose-900 font-medium' : 'text-[#111111]/70'}`}>
                          <Info className="w-3 h-3" />
                          <span>Note: &ldquo;{order.sellerNote}&rdquo;</span>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Order Actions: Cancel and Delete Order options */}
                  <div className="mt-1 pt-2.5 border-t border-[#111111]/10 flex flex-wrap items-center justify-between gap-2">
                    <div className="text-[11px] text-[#111111]/60">
                      {isCancelled && (
                        <span className="text-rose-800 font-medium">
                          This order was cancelled. You can keep or delete this record.
                        </span>
                      )}
                      {isPending && (
                        <span>Awaiting artisan confirmation. You may cancel if you change your mind.</span>
                      )}
                      {isAccepted && (
                        <span>Artisan accepted. If you must cancel, inform the maker promptly.</span>
                      )}
                      {isDelivered && (
                        <span className="text-emerald-800">Delivered successfully.</span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {/* Cancel Order Button */}
                      {canCancel && (
                        <button
                          onClick={() => handleOpenCancelModal(order)}
                          className="px-3 py-1.5 border border-rose-600 text-rose-700 bg-rose-50/50 hover:bg-rose-100 text-xs font-semibold uppercase tracking-wider transition-colors flex items-center gap-1.5 cursor-pointer"
                          id={`btn-cancel-order-${order.id}`}
                          title="Cancel this order request"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Cancel Order</span>
                        </button>
                      )}

                      {/* Delete Order Record Button */}
                      <button
                        onClick={() => handleOpenDeleteModal(order)}
                        className="px-3 py-1.5 border border-[#111111]/25 hover:border-red-600 text-[#111111]/70 hover:text-red-700 hover:bg-red-50 text-xs font-semibold uppercase tracking-wider transition-colors flex items-center gap-1.5 cursor-pointer"
                        id={`btn-delete-order-${order.id}`}
                        title="Permanently remove order record"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete Record</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* CANCELLATION MODAL DIALOG */}
        {orderToCancel && (
          <div className="fixed inset-0 z-60 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
            <div 
              className="bg-[#f4f2ee] text-[#111111] max-w-md w-full border border-[#111111] p-6 shadow-2xl space-y-4 animate-in zoom-in-95 duration-150"
              id="cancel-order-dialog"
            >
              <div className="flex items-start justify-between border-b border-[#111111]/15 pb-3">
                <div className="flex items-center gap-2 text-rose-700 font-bold">
                  <AlertTriangle className="w-5 h-5" />
                  <h3 className="font-serif-display text-lg text-[#111111]">Cancel Purchase Request</h3>
                </div>
                <button
                  onClick={() => setOrderToCancel(null)}
                  disabled={isCancelling}
                  className="text-[#111111]/60 hover:text-[#111111] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3 text-xs">
                <div className="p-3 bg-[#ebe7df] border border-[#111111]/10 flex items-center gap-3">
                  <img
                    src={orderToCancel.productImage}
                    alt={orderToCancel.productName}
                    className="w-12 h-14 object-cover border border-[#111111]/10 flex-shrink-0"
                  />
                  <div>
                    <h5 className="font-serif-display font-bold text-sm text-[#111111]">
                      {orderToCancel.productName}
                    </h5>
                    <p className="text-[#111111]/70">
                      Maker: {orderToCancel.sellerName} • Total: ₹{orderToCancel.totalAmount.toLocaleString('en-IN')}
                    </p>
                    <span className="font-mono text-[10px] text-[#111111]/50">
                      Ref: #{orderToCancel.id.slice(0, 8)}
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block font-semibold uppercase tracking-wider text-[10px] text-[#111111]/80 mb-1.5">
                    Reason for cancellation
                  </label>
                  <select
                    value={selectedReasonOption}
                    onChange={(e) => setSelectedReasonOption(e.target.value)}
                    className="w-full p-2.5 bg-white border border-[#111111] text-xs focus:outline-none focus:ring-1 focus:ring-black cursor-pointer"
                    id="cancel-reason-select"
                  >
                    {COMMON_CANCEL_REASONS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>

                {selectedReasonOption === 'Other reason' && (
                  <div>
                    <label className="block font-semibold uppercase tracking-wider text-[10px] text-[#111111]/80 mb-1">
                      Specify reason (optional note to artisan)
                    </label>
                    <textarea
                      value={customReasonText}
                      onChange={(e) => setCustomReasonText(e.target.value)}
                      placeholder="Please share details why you are cancelling..."
                      rows={2}
                      className="w-full p-2.5 bg-white border border-[#111111] text-xs focus:outline-none focus:ring-1 focus:ring-black"
                      id="cancel-custom-reason-input"
                    />
                  </div>
                )}

                <p className="text-[11px] text-[#111111]/70 bg-amber-50 p-2.5 border border-amber-200 leading-relaxed">
                  Artisan <strong>{orderToCancel.sellerName}</strong> will receive an instant notification that this purchase request was cancelled.
                </p>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#111111]/15">
                <button
                  onClick={() => setOrderToCancel(null)}
                  disabled={isCancelling}
                  className="px-4 py-2 border border-[#111111] text-xs font-semibold uppercase tracking-wider hover:bg-[#111111]/5 cursor-pointer disabled:opacity-50"
                  id="btn-dismiss-cancel-dialog"
                >
                  Keep Order
                </button>
                <button
                  onClick={handleConfirmCancel}
                  disabled={isCancelling}
                  className="px-4 py-2 bg-rose-800 text-white text-xs font-bold uppercase tracking-wider hover:bg-rose-900 transition-colors cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                  id="btn-confirm-cancel-order"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  <span>{isCancelling ? 'Cancelling...' : 'Confirm Cancellation'}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* DELETION CONFIRMATION DIALOG */}
        {orderToDelete && (
          <div className="fixed inset-0 z-60 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
            <div 
              className="bg-[#f4f2ee] text-[#111111] max-w-md w-full border border-[#111111] p-6 shadow-2xl space-y-4 animate-in zoom-in-95 duration-150"
              id="delete-order-dialog"
            >
              <div className="flex items-start justify-between border-b border-[#111111]/15 pb-3">
                <div className="flex items-center gap-2 text-red-700 font-bold">
                  <Trash2 className="w-5 h-5" />
                  <h3 className="font-serif-display text-lg text-[#111111]">Delete Order Record</h3>
                </div>
                <button
                  onClick={() => setOrderToDelete(null)}
                  disabled={isDeleting}
                  className="text-[#111111]/60 hover:text-[#111111] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3 text-xs">
                <p className="text-[#111111]/80 leading-relaxed">
                  Are you sure you want to permanently delete the order record for{' '}
                  <strong className="text-[#111111]">&ldquo;{orderToDelete.productName}&rdquo;</strong> (Ref #{orderToDelete.id.slice(0, 8)}) from your purchase ledger?
                </p>

                <div className="p-3 bg-red-50 text-red-900 border border-red-200 text-[11px] leading-relaxed">
                  <strong>Permanent Action:</strong> This record will be erased from the database and will no longer appear in your orders list.
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#111111]/15">
                <button
                  onClick={() => setOrderToDelete(null)}
                  disabled={isDeleting}
                  className="px-4 py-2 border border-[#111111] text-xs font-semibold uppercase tracking-wider hover:bg-[#111111]/5 cursor-pointer disabled:opacity-50"
                  id="btn-dismiss-delete-dialog"
                >
                  Cancel
                </button>
                <button
                  onClick={handleConfirmDelete}
                  disabled={isDeleting}
                  className="px-4 py-2 bg-red-700 text-white text-xs font-bold uppercase tracking-wider hover:bg-red-800 transition-colors cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                  id="btn-confirm-delete-order"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{isDeleting ? 'Deleting...' : 'Delete Order Record'}</span>
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
