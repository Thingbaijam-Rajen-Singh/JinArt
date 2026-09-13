import React, { useState, useEffect } from 'react';
import { Product, AppNotification, Order } from './types';
import {
  ensureInitialProductsSeeded,
  subscribeToProducts,
  deleteProduct,
  subscribeToNotifications,
  subscribeToSellerOrders,
  createDemoBuyRequestForSeller
} from './services/firestoreService';
import { DEFAULT_FALLBACK_PRODUCTS } from './data/initialProducts';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { ArtCollectionsSection } from './components/ArtCollectionsSection';
import { CtaFooterSection } from './components/CtaFooterSection';
import { ProductDetailModal } from './components/ProductDetailModal';
import { OrderModal } from './components/OrderModal';
import { ProductFormModal } from './components/ProductFormModal';
import { AuthModal } from './components/AuthModal';
import { MyOrdersModal } from './components/MyOrdersModal';
import { MyListingsModal } from './components/MyListingsModal';
import { NotificationCenterModal } from './components/NotificationCenterModal';
import { SellerDashboardModal } from './components/SellerDashboardModal';
import { DeleteConfirmationModal } from './components/DeleteConfirmationModal';
import { SavedArtworksModal } from './components/SavedArtworksModal';
import { MobileBottomNav } from './components/MobileBottomNav';
import { soundNotifier } from './utils/audioUtils';
import { CheckCircle2, AlertCircle, Bell, ShoppingBag, ArrowRight, Heart } from 'lucide-react';

const MarketplaceApp: React.FC = () => {
  const { user } = useAuth();

  // Initialize with curated fallback so listings appear instantly with zero empty delay
  const [products, setProducts] = useState<Product[]>(DEFAULT_FALLBACK_PRODUCTS);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  // Saved / Favorited Artworks state persisted in localStorage
  const [savedProductIds, setSavedProductIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('jinart_saved_products');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [isSavedModalOpen, setIsSavedModalOpen] = useState(false);

  // Real-time notifications and seller orders state
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [sellerOrders, setSellerOrders] = useState<Order[]>([]);

  // Modals state
  const [selectedProductForDetail, setSelectedProductForDetail] = useState<Product | null>(null);
  const [productToOrder, setProductToOrder] = useState<Product | null>(null);
  const [productToEdit, setProductToEdit] = useState<Product | null>(null);
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isAddProductOpen, setIsAddProductOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isOrdersOpen, setIsOrdersOpen] = useState(false);
  const [isListingsOpen, setIsListingsOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isSellerDashboardOpen, setIsSellerDashboardOpen] = useState(false);
  const [sellerDashboardInitialOrderId, setSellerDashboardInitialOrderId] = useState<string | undefined>(undefined);

  // Toast notification state
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'error' | 'alert'; action?: () => void; actionLabel?: string } | null>(null);

  const showToast = (
    text: string,
    type: 'success' | 'error' | 'alert' = 'success',
    action?: () => void,
    actionLabel?: string
  ) => {
    setToastMessage({ text, type, action, actionLabel });
    setTimeout(() => {
      setToastMessage(null);
    }, 6000);
  };

  // Subscribe to real-time products updates & ensure initial catalog in Firestore
  useEffect(() => {
    // 1. Immediately subscribe to real-time products
    const unsubscribe = subscribeToProducts((data) => {
      if (data && data.length > 0) {
        setProducts(data);
      } else {
        // If Firestore is still empty, keep fallback products until populated
        setProducts((current) => (current.length > 0 ? current : DEFAULT_FALLBACK_PRODUCTS));
      }
      setLoading(false);
    });

    // 2. Ensure initial seed if database is empty
    ensureInitialProductsSeeded().catch((err) => {
      console.warn('Initial seeding attempt:', err);
    });

    return () => {
      unsubscribe();
    };
  }, []);

  // Persist saved artworks to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('jinart_saved_products', JSON.stringify(savedProductIds));
    } catch (e) {
      console.error('Failed to persist saved products:', e);
    }
  }, [savedProductIds]);

  const handleToggleSave = (productId: string) => {
    const isCurrentlySaved = savedProductIds.includes(productId);
    if (isCurrentlySaved) {
      setSavedProductIds(prev => prev.filter(id => id !== productId));
    } else {
      setSavedProductIds(prev => [...prev, productId]);
    }
  };

  const handleClearAllSaved = () => {
    setSavedProductIds([]);
  };

  const handleReloadCatalog = async () => {
    setLoading(true);
    await ensureInitialProductsSeeded();
    showToast('Artworks catalog refreshed.', 'success');
  };

  // Subscribe to notifications & seller sales for authenticated user (real-time, dual UID/Email matching)
  useEffect(() => {
    if (!user) {
      setNotifications([]);
      setSellerOrders([]);
      return;
    }

    const userTarget = { uid: user.uid, email: user.email };
    let initialNotifsLoaded = false;
    let initialOrdersLoaded = false;

    const unsubNotifs = subscribeToNotifications(userTarget, (data) => {
      // If a new unread notification arrives after initial page load, chime & show prominent toast
      if (initialNotifsLoaded && data.length > 0) {
        const latest = data[0];
        if (latest && !latest.read) {
          soundNotifier.playNewOrderChime();
          showToast(
            `🔔 ${latest.title}: ${latest.message}`,
            'alert',
            () => {
              if (latest.type === 'new_buy_request') {
                setIsSellerDashboardOpen(true);
              } else {
                setIsOrdersOpen(true);
              }
            },
            latest.type === 'new_buy_request' ? 'Open Seller Hub' : 'View Orders'
          );
        }
      }
      initialNotifsLoaded = true;
      setNotifications(data);
    });

    const unsubSellerOrders = subscribeToSellerOrders(userTarget, (orders) => {
      if (initialOrdersLoaded && orders.length > 0) {
        // If an order arrived, play chime if we haven't already
        const pending = orders.filter(o => o.status === 'Pending');
        if (pending.length > 0) {
          soundNotifier.playNewOrderChime();
        }
      }
      initialOrdersLoaded = true;
      setSellerOrders(orders);
    });

    return () => {
      unsubNotifs();
      unsubSellerOrders();
    };
  }, [user?.uid, user?.email]);

  const handleOpenAddProduct = () => {
    if (!user) {
      showToast('Please sign in or use a demo account to list artwork.', 'error');
      setIsAuthOpen(true);
      return;
    }
    setProductToEdit(null);
    setIsAddProductOpen(true);
  };

  const handleOpenEditProduct = (prod: Product) => {
    setProductToEdit(prod);
    setIsAddProductOpen(true);
  };

  const handleDeleteProduct = (prod: Product) => {
    setProductToDelete(prod);
  };

  const handleConfirmDelete = async (prod: Product) => {
    setIsDeleting(true);
    try {
      // Optimistically remove from state so the item disappears immediately from all views
      setProducts((prev) => prev.filter((p) => p.id !== prod.id));
      await deleteProduct(prod.id);
      showToast(`Artwork "${prod.name}" has been removed from catalog.`, 'success');
      setProductToDelete(null);
      if (selectedProductForDetail?.id === prod.id) {
        setSelectedProductForDetail(null);
      }
    } catch (err: any) {
      console.error('Delete error:', err);
      let errorMsg = 'Failed to delete listing.';
      try {
        if (err.message && err.message.startsWith('{')) {
          const parsed = JSON.parse(err.message);
          errorMsg = parsed.error || errorMsg;
        } else if (err.message) {
          errorMsg = err.message;
        }
      } catch {
        errorMsg = err.message || errorMsg;
      }
      showToast(errorMsg, 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  const scrollToCollections = () => {
    const element = document.getElementById('art-collections');
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleSimulateIncomingOrder = async () => {
    if (!user) {
      setIsAuthOpen(true);
      return;
    }
    const myArt = products.find(
      (p) =>
        p.sellerId === user.uid ||
        (Boolean(user.email) && Boolean(p.sellerEmail) && p.sellerEmail.toLowerCase() === user.email.toLowerCase())
    ) || products[0];
    if (!myArt) return;

    try {
      await createDemoBuyRequestForSeller({ uid: user.uid, email: user.email }, myArt);
      showToast(`Test buy request placed for "${myArt.name}"! Received in Seller Hub.`, 'success');
    } catch (err) {
      console.error('Simulation error:', err);
    }
  };

  const unreadCount = notifications.filter((n) => !n.read).length;
  const pendingSalesCount = sellerOrders.filter((o) => o.status === 'Pending').length;

  return (
    <div className="min-h-screen bg-[#f4f2ee] text-[#111111] flex flex-col font-sans selection:bg-black selection:text-white pb-20 md:pb-0">
      
      {/* Toast Notification */}
      {toastMessage && (
        <div 
          className={`fixed top-24 right-4 sm:right-6 z-50 max-w-md px-4 py-3.5 border shadow-2xl flex flex-col gap-2 text-xs font-semibold animate-in fade-in slide-in-from-top-4 ${
            toastMessage.type === 'success'
              ? 'bg-[#111111] text-[#f4f2ee] border-white/20'
              : toastMessage.type === 'alert'
              ? 'bg-amber-950 text-amber-50 border-amber-400'
              : 'bg-red-900 text-white border-red-500'
          }`}
          id="toast-notification"
        >
          <div className="flex items-start gap-2.5">
            {toastMessage.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
            ) : toastMessage.type === 'alert' ? (
              <Bell className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
            )}
            <span className="leading-snug">{toastMessage.text}</span>
          </div>

          {toastMessage.action && (
            <button
              onClick={() => {
                toastMessage.action?.();
                setToastMessage(null);
              }}
              className="self-end px-3 py-1 bg-amber-400 text-black text-[11px] font-bold uppercase tracking-wider hover:bg-amber-300 transition-colors flex items-center gap-1 cursor-pointer"
            >
              <span>{toastMessage.actionLabel || 'View'}</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          )}
        </div>
      )}

      {/* Navigation Bar */}
      <Navbar
        onOpenAuth={() => setIsAuthOpen(true)}
        onOpenAddProduct={handleOpenAddProduct}
        onOpenMyOrders={() => {
          if (!user) {
            setIsAuthOpen(true);
          } else {
            setIsOrdersOpen(true);
          }
        }}
        onOpenMyListings={() => {
          if (!user) {
            setIsAuthOpen(true);
          } else {
            setIsListingsOpen(true);
          }
        }}
        onOpenNotifications={() => {
          if (!user) {
            setIsAuthOpen(true);
          } else {
            setIsNotificationsOpen(true);
          }
        }}
        onOpenSellerDashboard={() => {
          if (!user) {
            setIsAuthOpen(true);
          } else {
            setSellerDashboardInitialOrderId(undefined);
            setIsSellerDashboardOpen(true);
          }
        }}
        unreadNotificationsCount={unreadCount}
        pendingSalesCount={pendingSalesCount}
        onOpenSaved={() => setIsSavedModalOpen(true)}
        savedCount={savedProductIds.length}
        onSelectCategory={(cat) => {
          setSelectedCategory(cat);
          scrollToCollections();
        }}
      />

      {/* Main Sections */}
      <main className="flex-1">
        
        {/* 1. Hero Section matching reference */}
        <HeroSection
          onExploreClick={scrollToCollections}
          onSellClick={handleOpenAddProduct}
        />

        {/* 2. Art Collections Section (Core Marketplace) matching reference dark section */}
        <ArtCollectionsSection
          products={products}
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
          onSelectProduct={(p) => setSelectedProductForDetail(p)}
          onOrderProduct={(p) => setProductToOrder(p)}
          onEditProduct={handleOpenEditProduct}
          onDeleteProduct={handleDeleteProduct}
          onAddProductClick={handleOpenAddProduct}
          loading={loading}
          onReloadCatalog={handleReloadCatalog}
          savedProductIds={savedProductIds}
          onToggleSave={handleToggleSave}
        />

        {/* 3. "Let's Have a Talk" CTA Footer Section */}
        <CtaFooterSection
          onSellClick={handleOpenAddProduct}
          onExploreClick={scrollToCollections}
        />

      </main>

      {/* Modals */}
      <ProductDetailModal
        product={selectedProductForDetail}
        onClose={() => setSelectedProductForDetail(null)}
        onOrder={(p) => {
          setSelectedProductForDetail(null);
          setProductToOrder(p);
        }}
        onEdit={(p) => {
          setSelectedProductForDetail(null);
          handleOpenEditProduct(p);
        }}
        onDelete={(p) => {
          setSelectedProductForDetail(null);
          handleDeleteProduct(p);
        }}
        isSaved={selectedProductForDetail ? savedProductIds.includes(selectedProductForDetail.id) : false}
        onToggleSave={handleToggleSave}
      />

      {/* Saved Artworks / Wishlist Modal */}
      <SavedArtworksModal
        isOpen={isSavedModalOpen}
        onClose={() => setIsSavedModalOpen(false)}
        savedProducts={products.filter((p) => savedProductIds.includes(p.id))}
        onToggleSave={handleToggleSave}
        onClearAllSaved={handleClearAllSaved}
        onSelectProduct={(p) => {
          setIsSavedModalOpen(false);
          setSelectedProductForDetail(p);
        }}
        onOrderProduct={(p) => {
          setIsSavedModalOpen(false);
          setProductToOrder(p);
        }}
        onExploreCollection={() => {
          setIsSavedModalOpen(false);
          scrollToCollections();
        }}
      />

      <OrderModal
        product={productToOrder}
        onClose={() => setProductToOrder(null)}
        onOrderSuccess={(orderId) => {
          showToast(
            `Buy request dispatched to maker! The artisan received an instant alert in their dashboard.`,
            'success'
          );
        }}
        onOpenMyOrders={() => {
          setIsOrdersOpen(true);
        }}
      />

      <ProductFormModal
        isOpen={isAddProductOpen}
        onClose={() => {
          setIsAddProductOpen(false);
          setProductToEdit(null);
        }}
        productToEdit={productToEdit}
        onSaved={(id) => {
          showToast(productToEdit ? 'Artwork updated successfully.' : 'New artwork published to marketplace.');
          setIsAddProductOpen(false);
          setProductToEdit(null);
        }}
      />

      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onSuccess={(msg) => showToast(msg, 'success')}
      />

      <MyOrdersModal
        isOpen={isOrdersOpen}
        onClose={() => setIsOrdersOpen(false)}
        onExploreClick={scrollToCollections}
      />

      <MyListingsModal
        isOpen={isListingsOpen}
        onClose={() => setIsListingsOpen(false)}
        products={products}
        onAddNew={handleOpenAddProduct}
        onEditProduct={handleOpenEditProduct}
        onDeleteProduct={handleDeleteProduct}
        onSelectProduct={(p) => setSelectedProductForDetail(p)}
      />

      {/* Notification Center Modal */}
      <NotificationCenterModal
        isOpen={isNotificationsOpen}
        onClose={() => setIsNotificationsOpen(false)}
        notifications={notifications}
        onOpenSellerHub={(orderId) => {
          setSellerDashboardInitialOrderId(orderId);
          setIsSellerDashboardOpen(true);
        }}
        onOpenMyOrders={() => {
          setIsOrdersOpen(true);
        }}
        onSimulateBuyRequest={handleSimulateIncomingOrder}
      />

      {/* Seller Dashboard & Sales Hub Modal (OLX-style P2P Selling & Delivery) */}
      <SellerDashboardModal
        isOpen={isSellerDashboardOpen}
        onClose={() => setIsSellerDashboardOpen(false)}
        products={products}
        onAddNewProduct={handleOpenAddProduct}
        onEditProduct={handleOpenEditProduct}
        onDeleteProduct={handleDeleteProduct}
        onSelectProduct={(p) => setSelectedProductForDetail(p)}
        initialOrderId={sellerDashboardInitialOrderId}
        orders={sellerOrders}
      />

      {/* Delete Confirmation Modal (In-app dialog replacing blocked window.confirm) */}
      <DeleteConfirmationModal
        isOpen={Boolean(productToDelete)}
        product={productToDelete}
        onClose={() => {
          if (!isDeleting) setProductToDelete(null);
        }}
        onConfirm={handleConfirmDelete}
        isDeleting={isDeleting}
      />

      {/* Mobile Luxury Bottom Navigation Dock (Phone only) */}
      <MobileBottomNav
        onExplore={scrollToCollections}
        onOpenSaved={() => setIsSavedModalOpen(true)}
        onOpenAddProduct={handleOpenAddProduct}
        onOpenMyOrders={() => {
          if (!user) {
            setIsAuthOpen(true);
          } else {
            setIsOrdersOpen(true);
          }
        }}
        onOpenSellerDashboard={() => {
          if (!user) {
            setIsAuthOpen(true);
          } else {
            setSellerDashboardInitialOrderId(undefined);
            setIsSellerDashboardOpen(true);
          }
        }}
        savedCount={savedProductIds.length}
        pendingSalesCount={pendingSalesCount}
      />

    </div>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <MarketplaceApp />
    </AuthProvider>
  );
}
