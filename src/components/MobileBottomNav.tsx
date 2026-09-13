import React from 'react';
import { Compass, Heart, Plus, Package, ShoppingBag } from 'lucide-react';

interface MobileBottomNavProps {
  onExplore: () => void;
  onOpenSaved: () => void;
  onOpenAddProduct: () => void;
  onOpenMyOrders: () => void;
  onOpenSellerDashboard: () => void;
  savedCount: number;
  pendingSalesCount: number;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  onExplore,
  onOpenSaved,
  onOpenAddProduct,
  onOpenMyOrders,
  onOpenSellerDashboard,
  savedCount,
  pendingSalesCount,
}) => {
  return (
    <nav
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#f4f2ee]/95 backdrop-blur-md border-t border-[#111111]/15 px-3 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-4px_20px_rgba(0,0,0,0.06)]"
      id="mobile-bottom-navigation"
      aria-label="Mobile Navigation Dock"
    >
      <div className="max-w-md mx-auto grid grid-cols-5 items-center justify-items-center">
        
        {/* 1. Explore / Gallery */}
        <button
          onClick={onExplore}
          className="flex flex-col items-center justify-center py-1 px-2 text-[#111111]/70 hover:text-[#111111] active:scale-95 transition-all cursor-pointer"
          id="mobile-nav-explore"
          aria-label="Explore Art Collections"
        >
          <Compass className="w-5 h-5" />
          <span className="text-[9px] uppercase tracking-wider font-semibold mt-1">Explore</span>
        </button>

        {/* 2. Saved Wishlist */}
        <button
          onClick={onOpenSaved}
          className="relative flex flex-col items-center justify-center py-1 px-2 text-[#111111]/70 hover:text-[#111111] active:scale-95 transition-all cursor-pointer"
          id="mobile-nav-saved"
          aria-label="Saved Artworks"
        >
          <div className="relative">
            <Heart className={`w-5 h-5 ${savedCount > 0 ? 'fill-red-500 text-red-500' : 'text-[#111111]'}`} />
            {savedCount > 0 && (
              <span className="absolute -top-1.5 -right-2.5 bg-red-600 text-white text-[9px] font-bold w-4 h-4 rounded-full flex items-center justify-center border border-[#f4f2ee]">
                {savedCount > 9 ? '9+' : savedCount}
              </span>
            )}
          </div>
          <span className="text-[9px] uppercase tracking-wider font-semibold mt-1">Saved</span>
        </button>

        {/* 3. Center CTA: Sell Artwork */}
        <button
          onClick={onOpenAddProduct}
          className="flex flex-col items-center justify-center -translate-y-3 cursor-pointer group active:scale-95 transition-transform"
          id="mobile-nav-sell"
          aria-label="Sell Artwork"
        >
          <div className="w-11 h-11 bg-[#111111] text-[#f4f2ee] flex items-center justify-center border border-[#111111] shadow-lg group-hover:bg-[#2a2a2a] transition-colors">
            <Plus className="w-5 h-5 stroke-[2.5]" />
          </div>
          <span className="text-[9px] uppercase tracking-widest font-bold text-[#111111] mt-0.5">Sell</span>
        </button>

        {/* 4. My Orders */}
        <button
          onClick={onOpenMyOrders}
          className="flex flex-col items-center justify-center py-1 px-2 text-[#111111]/70 hover:text-[#111111] active:scale-95 transition-all cursor-pointer"
          id="mobile-nav-orders"
          aria-label="My Orders"
        >
          <Package className="w-5 h-5" />
          <span className="text-[9px] uppercase tracking-wider font-semibold mt-1">Orders</span>
        </button>

        {/* 5. Seller Hub */}
        <button
          onClick={onOpenSellerDashboard}
          className="relative flex flex-col items-center justify-center py-1 px-2 text-[#111111]/70 hover:text-[#111111] active:scale-95 transition-all cursor-pointer"
          id="mobile-nav-seller"
          aria-label="Seller Studio Hub"
        >
          <div className="relative">
            <ShoppingBag className={`w-5 h-5 ${pendingSalesCount > 0 ? 'text-amber-600' : 'text-[#111111]'}`} />
            {pendingSalesCount > 0 && (
              <span className="absolute -top-1.5 -right-2.5 bg-amber-500 text-black text-[9px] font-bold w-4 h-4 rounded-full flex items-center justify-center border border-[#111111] animate-pulse">
                {pendingSalesCount > 9 ? '9+' : pendingSalesCount}
              </span>
            )}
          </div>
          <span className="text-[9px] uppercase tracking-wider font-semibold mt-1">
            {pendingSalesCount > 0 ? 'Hub •' : 'Hub'}
          </span>
        </button>

      </div>
    </nav>
  );
};
