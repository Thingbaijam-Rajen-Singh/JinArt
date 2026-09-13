import React, { useEffect } from 'react';
import { AppNotification } from '../types';
import {
  X,
  Bell,
  CheckCircle2,
  Package,
  ShoppingBag,
  ArrowRight,
  Trash2,
  Sparkles,
  Phone,
  Mail,
  Clock,
  ExternalLink
} from 'lucide-react';
import {
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification
} from '../services/firestoreService';

interface NotificationCenterModalProps {
  isOpen: boolean;
  onClose: () => void;
  notifications: AppNotification[];
  onOpenSellerHub: (orderId?: string) => void;
  onOpenMyOrders: () => void;
  onSimulateBuyRequest?: () => void;
}

export const NotificationCenterModal: React.FC<NotificationCenterModalProps> = ({
  isOpen,
  onClose,
  notifications,
  onOpenSellerHub,
  onOpenMyOrders,
  onSimulateBuyRequest,
}) => {
  if (!isOpen) return null;

  // When the user opens the notification modal, automatically mark all unread notifications as read
  useEffect(() => {
    const unread = notifications.filter((n) => !n.read);
    if (unread.length > 0) {
      markAllNotificationsAsRead(notifications).catch((err) => {
        console.error('Error auto-marking notifications as read:', err);
      });
    }
  }, [isOpen]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleMarkAllRead = async () => {
    try {
      await markAllNotificationsAsRead(notifications);
    } catch (err) {
      console.error('Error marking all as read:', err);
    }
  };

  const handleNotificationClick = async (notif: AppNotification) => {
    if (!notif.read) {
      await markNotificationAsRead(notif.id);
    }

    onClose();
    if (notif.type === 'new_buy_request' || notif.title.includes('Cancelled by Buyer')) {
      onOpenSellerHub(notif.orderId);
    } else {
      onOpenMyOrders();
    }
  };

  const handleDelete = async (e: React.MouseEvent, notifId: string) => {
    e.stopPropagation();
    try {
      await deleteNotification(notifId);
    } catch (err) {
      console.error('Error deleting notification:', err);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-200">
      <div
        className="relative bg-[#f4f2ee] text-[#111111] max-w-2xl w-full max-h-[92vh] overflow-y-auto border border-[#111111] shadow-2xl p-6 sm:p-8"
        onClick={(e) => e.stopPropagation()}
        id="notification-center-modal"
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 w-8 h-8 bg-[#111111] text-[#f4f2ee] hover:bg-[#2a2a2a] flex items-center justify-center transition-colors cursor-pointer"
          aria-label="Close modal"
          id="btn-close-notifications"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header */}
        <div className="border-b border-[#111111]/15 pb-4 mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-amber-500" />
              <span className="text-[11px] uppercase tracking-widest text-[#111111]/60 font-semibold block">
                Activity & Alerts
              </span>
            </div>
            <h2 className="font-serif-display text-2xl sm:text-3xl font-bold text-[#111111] mt-0.5">
              Notifications Ledger
            </h2>
            <p className="text-xs text-[#111111]/70 mt-0.5">
              Live alerts for incoming buyer requests, order decisions, and delivery status.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {unreadCount > 0 && (
              <button
                onClick={handleMarkAllRead}
                className="text-[11px] font-semibold uppercase tracking-wider text-[#111111] hover:underline cursor-pointer px-2.5 py-1 bg-[#111111]/5 border border-[#111111]/20"
                id="btn-mark-all-read"
              >
                Mark all as read ({unreadCount})
              </button>
            )}
          </div>
        </div>

        {/* Notification List */}
        {notifications.length === 0 ? (
          <div className="py-16 text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-[#111111]/5 border border-[#111111]/15 flex items-center justify-center mx-auto text-[#111111]/40">
              <Bell className="w-6 h-6" />
            </div>
            <h3 className="font-serif-display text-xl text-[#111111]">No notifications yet</h3>
            <p className="text-xs text-[#111111]/60 max-w-sm mx-auto">
              When someone places a buy request for your artwork, or when an artisan updates your order delivery, you'll be notified here immediately.
            </p>

            {onSimulateBuyRequest && (
              <div className="pt-2">
                <button
                  onClick={() => {
                    onSimulateBuyRequest();
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#111111] text-[#f4f2ee] text-xs font-bold uppercase tracking-wider hover:bg-[#2a2a2a] transition-colors cursor-pointer"
                  id="btn-simulate-buy-request"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  <span>Simulate Incoming Buy Request</span>
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {notifications.map((notif) => {
              const isBuyRequest = notif.type === 'new_buy_request';
              return (
                <div
                  key={notif.id}
                  onClick={() => handleNotificationClick(notif)}
                  className={`p-4 border transition-all cursor-pointer relative group ${
                    notif.read
                      ? 'bg-[#ebe7df] border-[#111111]/10 opacity-80 hover:opacity-100'
                      : 'bg-amber-50/70 border-amber-300 shadow-sm'
                  }`}
                  id={`notification-item-${notif.id}`}
                >
                  <div className="flex items-start gap-3.5">
                    {/* Visual Icon / Thumbnail */}
                    {notif.productImage ? (
                      <img
                        src={notif.productImage}
                        alt={notif.productName || 'Artwork'}
                        className="w-12 h-14 object-cover border border-[#111111]/15 flex-shrink-0 bg-black"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-sm bg-[#111111] text-white flex items-center justify-center flex-shrink-0">
                        {isBuyRequest ? <ShoppingBag className="w-5 h-5 text-amber-300" /> : <Package className="w-5 h-5" />}
                      </div>
                    )}

                    <div className="flex-1 min-w-0 pr-6">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        {!notif.read && (
                          <span className="w-2 h-2 rounded-full bg-amber-500 flex-shrink-0" />
                        )}
                        <span
                          className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 ${
                            isBuyRequest
                              ? 'bg-amber-500 text-black font-semibold'
                              : notif.type === 'order_cancelled'
                              ? 'bg-rose-800 text-white'
                              : notif.type === 'sale_accepted'
                              ? 'bg-emerald-700 text-white'
                              : notif.type === 'order_shipped'
                              ? 'bg-blue-700 text-white'
                              : 'bg-[#111111] text-white'
                          }`}
                        >
                          {isBuyRequest
                            ? 'Buyer Request'
                            : notif.type === 'order_cancelled'
                            ? 'Cancelled'
                            : 'Order Update'}
                        </span>

                        <span className="text-[10px] text-[#111111]/50 flex items-center gap-1">
                          <Clock className="w-2.5 h-2.5" />
                          {new Date(notif.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • {new Date(notif.createdAt).toLocaleDateString()}
                        </span>
                      </div>

                      <h4 className="font-serif-display text-base font-bold text-[#111111] leading-snug">
                        {notif.title}
                      </h4>

                      <p className="text-xs text-[#111111]/75 mt-1 leading-relaxed">
                        {notif.message}
                      </p>

                      {isBuyRequest && notif.buyerName && (
                        <div className="mt-2.5 pt-2 border-t border-[#111111]/10 flex flex-wrap items-center gap-3 text-[11px] text-[#111111]/70">
                          <span>Buyer: <strong>{notif.buyerName}</strong></span>
                          {notif.buyerPhone && (
                            <span className="flex items-center gap-1 font-mono">
                              <Phone className="w-3 h-3 text-[#111111]/50" />
                              {notif.buyerPhone}
                            </span>
                          )}
                          {notif.amount && (
                            <span className="font-bold text-[#111111]">
                              ₹{notif.amount.toLocaleString('en-IN')}
                            </span>
                          )}
                        </div>
                      )}

                      <div className="mt-3 flex items-center gap-2">
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[#111111] group-hover:underline">
                          {isBuyRequest ? 'Open in Seller Hub to Decide & Deliver' : 'View Order Details'}
                          <ArrowRight className="w-3 h-3" />
                        </span>
                      </div>
                    </div>

                    {/* Delete notification button */}
                    <button
                      onClick={(e) => handleDelete(e, notif.id)}
                      className="absolute top-3 right-3 p-1.5 text-[#111111]/40 hover:text-red-600 hover:bg-black/5 rounded transition-colors"
                      title="Dismiss notification"
                      aria-label="Dismiss notification"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Footer info note */}
        <div className="mt-8 pt-4 border-t border-[#111111]/15 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-[#111111]/60">
          <p>
            Artisans manage requests directly and coordinate dispatch or personal handover with you.
          </p>
          {onSimulateBuyRequest && (
            <button
              onClick={onSimulateBuyRequest}
              className="text-[10px] uppercase font-bold tracking-wider text-[#111111] hover:underline flex-shrink-0 cursor-pointer"
            >
              + Send Test Request
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
