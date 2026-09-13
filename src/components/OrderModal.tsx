import React, { useState } from 'react';
import { Product, PaymentMethod, ShippingAddress } from '../types';
import { createOrder, cancelOrder, deleteOrder } from '../services/firestoreService';
import { useAuth } from '../context/AuthContext';
import {
  X,
  CheckCircle2,
  Package,
  ShieldCheck,
  ArrowRight,
  CreditCard,
  Banknote,
  Building2,
  Smartphone,
  XCircle,
  Trash2
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface OrderModalProps {
  product: Product | null;
  onClose: () => void;
  onOrderSuccess: (orderId: string) => void;
  onOpenMyOrders?: () => void;
}

export const OrderModal: React.FC<OrderModalProps> = ({
  product,
  onClose,
  onOrderSuccess,
  onOpenMyOrders,
}) => {
  const { user, userProfile } = useAuth();

  const [quantity, setQuantity] = useState(1);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [customNotes, setCustomNotes] = useState('');

  // Shipping form state with Indian default detailings
  const [fullName, setFullName] = useState(userProfile?.displayName || user?.displayName || '');
  const [email, setEmail] = useState(user?.email || localStorage.getItem('jinart_last_buyer_email') || '');
  const [phone, setPhone] = useState('+91 98765 43210');
  const [addressLine1, setAddressLine1] = useState('Flat 402, Lotus Enclave, MG Road');
  const [city, setCity] = useState('New Delhi');
  const [stateProvince, setStateProvince] = useState('Delhi');
  const [postalCode, setPostalCode] = useState('110001');
  const [country, setCountry] = useState('India');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successOrderId, setSuccessOrderId] = useState<string | null>(null);
  const [isOrderCancelled, setIsOrderCancelled] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [isOrderDeleted, setIsOrderDeleted] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  if (!product) return null;

  const unitPrice = product.price;
  const shippingFee = 150; // Fragile custom wooden crate packaging in ₹
  const totalAmount = unitPrice * quantity + shippingFee;

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!fullName.trim() || !email.trim() || !addressLine1.trim() || !city.trim() || !postalCode.trim()) {
      setErrorMessage('Please fill in all required shipping fields.');
      return;
    }

    setIsSubmitting(true);

    try {
      const shippingAddress: ShippingAddress = {
        fullName,
        email,
        phone,
        addressLine1,
        city,
        stateProvince,
        postalCode,
        country
      };

      const buyerId = user ? user.uid : `guest_${Date.now()}`;
      const buyerName = fullName;
      const buyerEmail = email.trim().toLowerCase();

      const newOrderId = await createOrder({
        productId: product.id,
        productName: product.name,
        productImage: product.image,
        productCategory: product.category,
        unitPrice,
        quantity,
        shippingFee,
        totalAmount,
        sellerId: product.sellerId || 'system_artisan',
        sellerName: product.sellerName,
        sellerEmail: product.sellerEmail || undefined,
        buyerId,
        buyerName,
        buyerEmail,
        shippingAddress,
        customNotes,
        paymentMethod,
      });

      // Save order to device storage so it can be tracked anytime (even if guest or switched account)
      try {
        const existing = JSON.parse(localStorage.getItem('jinart_placed_orders') || '[]');
        const updated = Array.from(new Set([newOrderId, ...existing]));
        localStorage.setItem('jinart_placed_orders', JSON.stringify(updated));
        localStorage.setItem('jinart_last_buyer_email', buyerEmail);
      } catch (storageErr) {
        console.warn('Could not save to localStorage:', storageErr);
      }

      // Confetti celebratory burst
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 }
      });

      setSuccessOrderId(newOrderId);
      onOrderSuccess(newOrderId);
    } catch (err: any) {
      console.error('Order creation error:', err);
      setErrorMessage(err.message || 'Failed to place order. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancelThisOrder = async () => {
    if (!successOrderId) return;
    setIsCancelling(true);
    try {
      await cancelOrder(successOrderId, 'Cancelled by buyer immediately after checkout', 'buyer');
      setIsOrderCancelled(true);
    } catch (err: any) {
      console.error('Failed to cancel order:', err);
      setErrorMessage('Could not cancel order: ' + (err.message || 'Unknown error'));
    } finally {
      setIsCancelling(false);
    }
  };

  const handleDeleteThisOrder = async () => {
    if (!successOrderId) return;
    setIsDeleting(true);
    try {
      await deleteOrder(successOrderId);
      setIsOrderDeleted(true);
    } catch (err: any) {
      console.error('Failed to delete order:', err);
      setErrorMessage('Could not delete order: ' + (err.message || 'Unknown error'));
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-200">
      <div 
        className="relative bg-[#f4f2ee] text-[#111111] max-w-2xl w-full max-h-[92vh] overflow-y-auto border border-[#111111] shadow-2xl p-6 sm:p-8"
        onClick={(e) => e.stopPropagation()}
        id="order-modal-card"
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 w-8 h-8 bg-[#111111] text-[#f4f2ee] hover:bg-[#2a2a2a] flex items-center justify-center transition-colors cursor-pointer"
          aria-label="Close modal"
          id="btn-close-order-modal"
        >
          <X className="w-4 h-4" />
        </button>

        {successOrderId ? (
          /* Order Confirmed / Cancelled State */
          isOrderDeleted ? (
            <div className="py-8 text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-stone-200 text-stone-700 mx-auto flex items-center justify-center">
                <Trash2 className="w-8 h-8" />
              </div>
              <h3 className="font-serif-display text-2xl text-[#111111] font-bold">
                Order Record Removed
              </h3>
              <p className="text-xs text-[#111111]/70 max-w-sm mx-auto">
                The order record has been permanently deleted from the database.
              </p>
              <div className="pt-2">
                <button
                  onClick={onClose}
                  className="px-6 py-2.5 bg-[#111111] text-[#f4f2ee] text-xs font-bold uppercase tracking-wider hover:bg-[#2a2a2a] transition-colors cursor-pointer"
                >
                  Return to Marketplace
                </button>
              </div>
            </div>
          ) : isOrderCancelled ? (
            <div className="py-8 text-center space-y-6">
              <div className="w-16 h-16 rounded-full bg-rose-100 text-rose-800 mx-auto flex items-center justify-center">
                <XCircle className="w-10 h-10" />
              </div>

              <div>
                <span className="text-xs uppercase tracking-widest text-rose-800 font-semibold block mb-1">
                  Order Cancelled
                </span>
                <h3 className="font-serif-display text-2xl sm:text-3xl text-[#111111] font-bold">
                  Purchase request retracted.
                </h3>
                <p className="text-xs text-[#111111]/60 mt-1 font-mono">
                  Request Reference: #{successOrderId}
                </p>
              </div>

              <div className="bg-[#ebe7df] p-4 text-left border border-[#111111]/10 space-y-2 text-xs max-w-lg mx-auto">
                <p className="text-[#111111]/80">
                  Artisan <strong>{product.sellerName}</strong> has been notified of your cancellation. You can safely remove this record or return to the marketplace.
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  onClick={onClose}
                  className="px-6 py-3 bg-[#111111] text-[#f4f2ee] text-xs font-bold uppercase tracking-wider hover:bg-[#2a2a2a] transition-colors cursor-pointer"
                >
                  Return to Marketplace
                </button>
                <button
                  onClick={handleDeleteThisOrder}
                  disabled={isDeleting}
                  className="px-4 py-3 border border-red-600 text-red-700 hover:bg-red-50 text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                  id="btn-delete-cancelled-order"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{isDeleting ? 'Deleting...' : 'Delete Order Record'}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="py-8 text-center space-y-6">
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-800 mx-auto flex items-center justify-center">
                <CheckCircle2 className="w-10 h-10" />
              </div>

              <div>
                <span className="text-xs uppercase tracking-widest text-emerald-800 font-semibold block mb-1">
                  Buy Request Sent Directly to Maker
                </span>
                <h3 className="font-serif-display text-3xl sm:text-4xl text-[#111111] font-bold">
                  Your purchase request is on its way.
                </h3>
                <p className="text-xs text-[#111111]/60 mt-2 font-mono">
                  Request Reference: #{successOrderId}
                </p>
              </div>

              <div className="bg-[#ebe7df] p-4 text-left border border-[#111111]/10 space-y-2 text-xs">
                <div className="flex items-center justify-between font-bold border-b border-[#111111]/10 pb-2">
                  <span>{product.name} (Qty: {quantity})</span>
                  <span>₹{totalAmount.toLocaleString('en-IN')}</span>
                </div>
                <p className="text-[#111111]/75">
                  Recipient: <strong className="text-[#111111]">{fullName}</strong> ({email})
                </p>
                <p className="text-[#111111]/75">
                  Delivery Address: {addressLine1}, {city}, {postalCode}, {country}
                </p>
                <p className="text-[#111111]/75">
                  Payment Option: <strong className="text-[#111111]">{paymentMethod}</strong> (Status: Awaiting Seller Confirmation)
                </p>
                <p className="text-[11px] text-[#111111]/75 pt-2 border-t border-[#111111]/10 bg-amber-50/60 p-2.5 border border-amber-200">
                  🔔 <strong>Instant Notification Sent:</strong> Artisan <strong>{product.sellerName}</strong> has received this request in their Seller Dashboard. They will accept the deal and coordinate personal delivery or courier handover directly with you.
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                {onOpenMyOrders && (
                  <button
                    onClick={() => {
                      onClose();
                      onOpenMyOrders();
                    }}
                    className="px-6 py-3 bg-amber-400 text-black text-xs font-bold uppercase tracking-wider hover:bg-amber-300 transition-all cursor-pointer flex items-center gap-2 shadow-md"
                    id="btn-track-my-orders-success"
                  >
                    <Package className="w-4 h-4" />
                    <span>Track in My Orders</span>
                  </button>
                )}
                <button
                  onClick={onClose}
                  className="px-6 py-3 bg-[#111111] text-[#f4f2ee] text-xs font-bold uppercase tracking-wider hover:bg-[#2a2a2a] transition-colors cursor-pointer"
                  id="btn-close-order-success"
                >
                  Return to Marketplace
                </button>
                <button
                  onClick={handleCancelThisOrder}
                  disabled={isCancelling}
                  className="px-4 py-3 border border-rose-600 text-rose-700 bg-rose-50/50 hover:bg-rose-100 text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                  id="btn-cancel-recent-order"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  <span>{isCancelling ? 'Cancelling...' : 'Cancel This Order'}</span>
                </button>
              </div>
            </div>
          )
        ) : (
          /* Order Checkout Form */
          <div>
            <div className="border-b border-[#111111]/15 pb-4 mb-6">
              <span className="text-[11px] uppercase tracking-widest text-[#111111]/60 font-semibold block">
                Acquisition Checkout
              </span>
              <h2 className="font-serif-display text-2xl sm:text-3xl font-bold text-[#111111]">
                Place Order for Artwork
              </h2>
            </div>

            {/* Product Summary Mini Card */}
            <div className="flex items-center gap-4 bg-[#ebe7df] p-3 border border-[#111111]/10 mb-6">
              <img
                src={product.image}
                alt={product.name}
                className="w-16 h-20 object-cover bg-black"
              />
              <div className="flex-1 min-w-0">
                <p className="font-serif-display text-base font-bold text-[#111111] truncate">
                  {product.name}
                </p>
                <p className="text-xs text-[#111111]/60">
                  By {product.sellerName} • {product.location}
                </p>
                <p className="text-xs font-bold text-[#111111] mt-1">
                  ₹{product.price.toLocaleString('en-IN')} each
                </p>
              </div>
              <div className="flex items-center gap-2">
                <label className="text-xs text-[#111111]/70">Qty:</label>
                <select
                  value={quantity}
                  onChange={(e) => setQuantity(Number(e.target.value))}
                  className="bg-white border border-[#111111]/30 text-xs px-2 py-1"
                >
                  <option value={1}>1</option>
                  <option value={2}>2</option>
                  <option value={3}>3</option>
                </select>
              </div>
            </div>

            {errorMessage && (
              <div className="p-3 bg-red-100 border border-red-300 text-red-800 text-xs mb-4">
                {errorMessage}
              </div>
            )}

            <form onSubmit={handleSubmitOrder} className="space-y-5">
              
              {/* Shipping Address Section */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#111111] border-b border-[#111111]/10 pb-1">
                  Shipping & Delivery Destination
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider text-[#111111]/70 mb-1">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Aarav Sharma"
                      className="w-full px-3 py-2 bg-white border border-[#111111]/20 text-xs focus:outline-none focus:border-[#111111]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider text-[#111111]/70 mb-1">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="aarav.sharma@example.com"
                      className="w-full px-3 py-2 bg-white border border-[#111111]/20 text-xs focus:outline-none focus:border-[#111111]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider text-[#111111]/70 mb-1">
                      Phone Number *
                    </label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="w-full px-3 py-2 bg-white border border-[#111111]/20 text-xs focus:outline-none focus:border-[#111111]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider text-[#111111]/70 mb-1">
                      Country *
                    </label>
                    <input
                      type="text"
                      required
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      placeholder="India"
                      className="w-full px-3 py-2 bg-white border border-[#111111]/20 text-xs focus:outline-none focus:border-[#111111]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#111111]/70 mb-1">
                    Street Address *
                  </label>
                  <input
                    type="text"
                    required
                    value={addressLine1}
                    onChange={(e) => setAddressLine1(e.target.value)}
                    placeholder="Flat/House No., Building, Street or Locality"
                    className="w-full px-3 py-2 bg-white border border-[#111111]/20 text-xs focus:outline-none focus:border-[#111111]"
                  />
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider text-[#111111]/70 mb-1">
                      City *
                    </label>
                    <input
                      type="text"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="e.g. New Delhi"
                      className="w-full px-3 py-2 bg-white border border-[#111111]/20 text-xs focus:outline-none focus:border-[#111111]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider text-[#111111]/70 mb-1">
                      State / UT *
                    </label>
                    <input
                      type="text"
                      value={stateProvince}
                      onChange={(e) => setStateProvince(e.target.value)}
                      placeholder="e.g. Delhi"
                      className="w-full px-3 py-2 bg-white border border-[#111111]/20 text-xs focus:outline-none focus:border-[#111111]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider text-[#111111]/70 mb-1">
                      PIN Code *
                    </label>
                    <input
                      type="text"
                      required
                      value={postalCode}
                      onChange={(e) => setPostalCode(e.target.value)}
                      placeholder="e.g. 110001"
                      className="w-full px-3 py-2 bg-white border border-[#111111]/20 text-xs focus:outline-none focus:border-[#111111]"
                    />
                  </div>
                </div>
              </div>

              {/* Special Instructions */}
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-[#111111]/70 mb-1">
                  Artisan Notes / Custom Inscription Request (Optional)
                </label>
                <textarea
                  rows={2}
                  value={customNotes}
                  onChange={(e) => setCustomNotes(e.target.value)}
                  placeholder="e.g. Please handle with care, include artisan gift card or call before delivery..."
                  className="w-full px-3 py-2 bg-white border border-[#111111]/20 text-xs focus:outline-none focus:border-[#111111]"
                />
              </div>

              {/* Payment Method Selector */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#111111] mb-2">
                  Payment Method
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('UPI')}
                    className={`p-2.5 border text-left flex flex-col items-start gap-1 cursor-pointer transition-all ${
                      paymentMethod === 'UPI'
                        ? 'border-[#111111] bg-[#111111] text-[#f4f2ee]'
                        : 'border-[#111111]/20 bg-white hover:border-[#111111]'
                    }`}
                  >
                    <Smartphone className="w-4 h-4" />
                    <span className="text-[11px] font-bold">UPI / GPay</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod('Cash on Delivery')}
                    className={`p-2.5 border text-left flex flex-col items-start gap-1 cursor-pointer transition-all ${
                      paymentMethod === 'Cash on Delivery'
                        ? 'border-[#111111] bg-[#111111] text-[#f4f2ee]'
                        : 'border-[#111111]/20 bg-white hover:border-[#111111]'
                    }`}
                  >
                    <Banknote className="w-4 h-4" />
                    <span className="text-[11px] font-bold">Pay on Delivery</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod('Card')}
                    className={`p-2.5 border text-left flex flex-col items-start gap-1 cursor-pointer transition-all ${
                      paymentMethod === 'Card'
                        ? 'border-[#111111] bg-[#111111] text-[#f4f2ee]'
                        : 'border-[#111111]/20 bg-white hover:border-[#111111]'
                    }`}
                  >
                    <CreditCard className="w-4 h-4" />
                    <span className="text-[11px] font-bold">Cards / Bank</span>
                  </button>
                </div>
              </div>

              {/* Price Breakdown */}
              <div className="border-t border-[#111111]/15 pt-4 space-y-1.5 text-xs text-[#111111]/75">
                <div className="flex justify-between">
                  <span>Artwork Subtotal ({quantity}x)</span>
                  <span className="font-medium text-[#111111]">₹{(unitPrice * quantity).toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between">
                  <span>Insured Crate Shipping</span>
                  <span className="font-medium text-[#111111]">₹{shippingFee.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between text-base font-bold text-[#111111] pt-2 border-t border-[#111111]/10">
                  <span>Total Due</span>
                  <span className="font-serif-display">₹{totalAmount.toLocaleString('en-IN')}</span>
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3.5 bg-[#111111] text-[#f4f2ee] text-xs font-bold uppercase tracking-widest hover:bg-[#2a2a2a] disabled:opacity-50 transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-md"
                id="btn-submit-order"
              >
                {isSubmitting ? (
                  <span>Securing Order in Database...</span>
                ) : (
                  <>
                    <span>Confirm & Place Order (₹{totalAmount.toLocaleString('en-IN')})</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

            </form>
          </div>
        )}

      </div>
    </div>
  );
};
