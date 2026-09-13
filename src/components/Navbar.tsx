import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { ShoppingBag, PlusCircle, LogIn, LogOut, Menu, X, User as UserIcon, Package, Palette, Bell, Heart } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

interface NavbarProps {
  onOpenAuth: () => void;
  onOpenAddProduct: () => void;
  onOpenMyOrders: () => void;
  onOpenMyListings: () => void;
  onOpenNotifications: () => void;
  onOpenSellerDashboard: () => void;
  unreadNotificationsCount: number;
  pendingSalesCount: number;
  onSelectCategory?: (category: string) => void;
  onOpenSaved: () => void;
  savedCount: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenAuth,
  onOpenAddProduct,
  onOpenMyOrders,
  onOpenMyListings,
  onOpenNotifications,
  onOpenSellerDashboard,
  unreadNotificationsCount,
  pendingSalesCount,
  onOpenSaved,
  savedCount,
  onSelectCategory,
}) => {
  const { user, userProfile, signOutUser } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);

  const scrollToSection = (id: string) => {
    setMobileMenuOpen(false);
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-[#f4f2ee]/95 backdrop-blur-md border-b border-[#111111]/10">
      <div className="max-w-7xl mx-auto px-3.5 sm:px-6 md:px-8 h-16 sm:h-20 flex items-center justify-between">
        
        {/* Brand Logo */}
        <BrandLogo 
          variant="light" 
          size="md" 
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} 
        />

        {/* Center Nav Links - Desktop only */}
        <nav className="hidden md:flex items-center gap-8 text-[13px] font-medium tracking-widest uppercase text-[#111111]/80">
          <button 
            onClick={() => scrollToSection('hero-section')} 
            className="hover:text-[#111111] transition-colors py-1 cursor-pointer"
            id="nav-about"
          >
            About
          </button>
          <button 
            onClick={() => scrollToSection('art-collections')} 
            className="hover:text-[#111111] transition-colors py-1 cursor-pointer"
            id="nav-collection"
          >
            Collection
          </button>
        </nav>

        {/* Right Actions Cluster */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 md:gap-3">
          
          {/* Saved Artworks / Wishlist Heart Icon (Desktop view; mobile accessible via bottom dock & drawer) */}
          <button
            onClick={onOpenSaved}
            className="hidden md:inline-flex p-2.5 text-[#111111] hover:bg-[#111111]/5 transition-colors cursor-pointer border border-[#111111]/15"
            title="Saved Artworks"
            aria-label="Saved Artworks"
            id="btn-saved-artworks-nav"
          >
            <Heart className={`w-4 h-4 transition-colors ${savedCount > 0 ? 'fill-red-500 text-red-500' : 'text-[#111111]'}`} />
          </button>

          {/* My Orders / Purchases Tracking Button (Desktop view; mobile in bottom dock & drawer) */}
          <button
            onClick={onOpenMyOrders}
            className="hidden md:inline-flex p-2.5 text-[#111111] hover:bg-[#111111]/5 transition-colors cursor-pointer border border-[#111111]/15 relative"
            title="My Orders & Tracking"
            aria-label="My Orders"
            id="btn-my-orders-nav"
          >
            <Package className="w-4 h-4 text-[#111111]" />
          </button>

          {/* Notification Bell Icon - visible on mobile & desktop */}
          <button
            onClick={user ? onOpenNotifications : onOpenAuth}
            className="relative p-2 sm:p-2.5 text-[#111111] hover:bg-[#111111]/5 transition-colors cursor-pointer border border-[#111111]/15"
            title="Notifications & Alerts"
            aria-label="Notifications"
            id="btn-notifications-bell"
          >
            <Bell className="w-4 h-4" />
            {unreadNotificationsCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 bg-amber-500 text-black text-[10px] font-bold w-4 h-4 sm:w-5 sm:h-5 rounded-full flex items-center justify-center border border-[#111111]">
                {unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}
              </span>
            )}
          </button>

          {/* Seller & Sales Hub button */}
          {/* Desktop version */}
          <button
            onClick={user ? onOpenSellerDashboard : onOpenAuth}
            className="hidden md:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold uppercase tracking-wider border border-[#111111] text-[#111111] hover:bg-[#111111] hover:text-[#f4f2ee] transition-colors cursor-pointer"
            id="btn-seller-hub-nav"
            title="Manage incoming buy requests and deliver artworks"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Seller Hub</span>
            {pendingSalesCount > 0 && (
              <span className="bg-amber-500 text-black text-[10px] px-1.5 py-0.2 rounded-full font-bold ml-1 animate-pulse">
                {pendingSalesCount}
              </span>
            )}
          </button>

          {/* Mobile version of Seller Hub: Highlighted Alert pill when pending orders exist */}
          {pendingSalesCount > 0 && (
            <button
              onClick={user ? onOpenSellerDashboard : onOpenAuth}
              className="md:hidden inline-flex items-center gap-1 px-2.5 py-1.5 bg-amber-400 text-black text-[11px] font-bold uppercase tracking-wider border border-[#111111] shadow-sm animate-pulse cursor-pointer"
              id="btn-seller-hub-mobile-pill"
              title="Active Sales Inquiries"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Sales ({pendingSalesCount})</span>
            </button>
          )}

          {/* Sell / Add Product button (Desktop only; phone has center dock button) */}
          <button
            onClick={user ? onOpenAddProduct : onOpenAuth}
            className="hidden sm:inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 text-xs font-semibold uppercase tracking-wider bg-[#111111] text-[#f4f2ee] hover:bg-[#2a2a2a] transition-colors rounded-none cursor-pointer"
            id="btn-sell-artwork-header"
            title="List a new handmade piece for sale"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Sell Artwork</span>
            <span className="md:hidden">Sell</span>
          </button>

          {/* User authenticated controls */}
          {user ? (
            <div className="relative">
              <button
                onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                className="flex items-center gap-1.5 p-1 border border-[#111111]/20 hover:border-[#111111] transition-colors cursor-pointer"
                id="user-profile-menu-button"
                aria-label="User profile menu"
              >
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'User'}
                    className="w-7 h-7 sm:w-8 sm:h-8 object-cover rounded-full"
                  />
                ) : (
                  <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#111111] text-[#f4f2ee] flex items-center justify-center text-xs font-bold font-serif-display">
                    {(user.displayName || user.email || 'A').charAt(0).toUpperCase()}
                  </div>
                )}
                <span className="hidden lg:inline text-xs font-medium max-w-[100px] truncate text-[#111111]">
                  {user.displayName || user.email?.split('@')[0]}
                </span>
              </button>

              {/* User Dropdown for desktop */}
              {userDropdownOpen && (
                <div 
                  className="absolute right-0 mt-2 w-64 bg-[#fcfbf9] border border-[#111111] shadow-xl p-2 z-50 animate-in fade-in slide-in-from-top-2"
                  id="user-dropdown-menu"
                >
                  <div className="px-3 py-2 border-b border-[#111111]/10 mb-1">
                    <p className="text-xs font-bold text-[#111111] truncate">{user.displayName || 'Artisan User'}</p>
                    <p className="text-[11px] text-[#111111]/60 truncate">{user.email}</p>
                  </div>

                  <button
                    onClick={() => { setUserDropdownOpen(false); onOpenSellerDashboard(); }}
                    className="w-full text-left px-3 py-2 text-xs font-medium text-[#111111] hover:bg-[#111111] hover:text-[#f4f2ee] transition-colors flex items-center justify-between cursor-pointer group"
                    id="menu-seller-hub"
                  >
                    <div className="flex items-center gap-2.5">
                      <ShoppingBag className="w-3.5 h-3.5 text-amber-600 group-hover:text-amber-300" />
                      <span>Seller Hub & Sales</span>
                    </div>
                    {pendingSalesCount > 0 && (
                      <span className="bg-amber-500 text-black text-[10px] font-bold px-1.5 py-0.2 rounded-full">
                        {pendingSalesCount} new
                      </span>
                    )}
                  </button>

                  <button
                    onClick={() => { setUserDropdownOpen(false); onOpenNotifications(); }}
                    className="w-full text-left px-3 py-2 text-xs font-medium text-[#111111] hover:bg-[#111111] hover:text-[#f4f2ee] transition-colors flex items-center justify-between cursor-pointer"
                    id="menu-notifications"
                  >
                    <div className="flex items-center gap-2.5">
                      <Bell className="w-3.5 h-3.5" />
                      <span>Notifications Ledger</span>
                    </div>
                    {unreadNotificationsCount > 0 && (
                      <span className="bg-amber-500 text-black text-[10px] font-bold px-1.5 py-0.2 rounded-full">
                        {unreadNotificationsCount}
                      </span>
                    )}
                  </button>

                  <button
                    onClick={() => { setUserDropdownOpen(false); onOpenSaved(); }}
                    className="w-full text-left px-3 py-2 text-xs font-medium text-[#111111] hover:bg-[#111111] hover:text-[#f4f2ee] transition-colors flex items-center justify-between cursor-pointer group"
                    id="menu-saved-artworks"
                  >
                    <div className="flex items-center gap-2.5">
                      <Heart className="w-3.5 h-3.5 text-red-500" />
                      <span>Saved Artworks</span>
                    </div>
                  </button>
                  
                  <button
                    onClick={() => { setUserDropdownOpen(false); onOpenMyListings(); }}
                    className="w-full text-left px-3 py-2 text-xs font-medium text-[#111111] hover:bg-[#111111] hover:text-[#f4f2ee] transition-colors flex items-center gap-2.5 cursor-pointer"
                    id="menu-my-listings"
                  >
                    <Palette className="w-3.5 h-3.5" />
                    <span>My Studio Artworks</span>
                  </button>

                  <button
                    onClick={() => { setUserDropdownOpen(false); onOpenMyOrders(); }}
                    className="w-full text-left px-3 py-2 text-xs font-medium text-[#111111] hover:bg-[#111111] hover:text-[#f4f2ee] transition-colors flex items-center gap-2.5 cursor-pointer"
                    id="menu-my-orders"
                  >
                    <Package className="w-3.5 h-3.5" />
                    <span>My Acquired Orders</span>
                  </button>

                  <button
                    onClick={() => { setUserDropdownOpen(false); onOpenAddProduct(); }}
                    className="w-full text-left px-3 py-2 text-xs font-medium text-[#111111] hover:bg-[#111111] hover:text-[#f4f2ee] transition-colors flex items-center gap-2.5 sm:hidden cursor-pointer"
                  >
                    <PlusCircle className="w-3.5 h-3.5" />
                    <span>+ Sell Artwork</span>
                  </button>

                  <div className="border-t border-[#111111]/10 mt-1 pt-1">
                    <button
                      onClick={async () => {
                        setUserDropdownOpen(false);
                        await signOutUser();
                      }}
                      className="w-full text-left px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 transition-colors flex items-center gap-2.5 cursor-pointer"
                      id="menu-signout"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <button
              onClick={onOpenAuth}
              className="inline-flex items-center gap-1 sm:gap-2 px-2.5 sm:px-3.5 py-1.5 sm:py-2 text-[11px] sm:text-xs font-semibold uppercase tracking-wider border border-[#111111] text-[#111111] hover:bg-[#111111] hover:text-[#f4f2ee] transition-colors cursor-pointer"
              id="btn-signin-header"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span className="hidden xs:inline">Sign In</span>
            </button>
          )}

          {/* Minimal 2-bar architectural menu button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 text-[#111111] hover:opacity-75 cursor-pointer flex items-center justify-center"
            aria-label="Toggle navigation menu"
            id="mobile-menu-toggle"
          >
            {mobileMenuOpen ? (
              <X className="w-5 h-5 sm:w-6 sm:h-6" />
            ) : (
              <div className="w-5 sm:w-6 flex flex-col gap-1.5 items-end">
                <span className="w-5 sm:w-6 h-0.5 bg-[#111111] block"></span>
                <span className="w-3.5 sm:w-4 h-0.5 bg-[#111111] block"></span>
              </div>
            )}
          </button>
        </div>
      </div>

      {/* Luxury Atelier Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-[#fcfbf9] border-b border-[#111111] px-5 py-6 space-y-5 shadow-2xl animate-in fade-in slide-in-from-top-3 max-h-[85vh] overflow-y-auto">
          
          {/* User Profile / Status Bar */}
          {user ? (
            <div className="p-3.5 bg-[#ebe7df] border border-[#111111]/20 flex items-center justify-between">
              <div className="flex items-center gap-3">
                {user.photoURL ? (
                  <img src={user.photoURL} alt="Avatar" className="w-10 h-10 rounded-full object-cover border border-[#111111]/20" />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-[#111111] text-[#f4f2ee] flex items-center justify-center text-sm font-bold font-serif-display">
                    {(user.displayName || user.email || 'A').charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#111111] truncate">{user.displayName || 'Artisan Collector'}</p>
                  <p className="text-[10px] text-[#111111]/60 truncate">{user.email}</p>
                  <span className="inline-block mt-0.5 text-[9px] uppercase tracking-widest font-semibold px-1.5 py-0.5 bg-[#111111] text-[#f4f2ee]">
                    {userProfile?.isArtisan ? 'Verified Artisan' : 'Art Collector'}
                  </span>
                </div>
              </div>
              <button
                onClick={async () => {
                  setMobileMenuOpen(false);
                  await signOutUser();
                }}
                className="text-[11px] text-red-600 font-semibold uppercase tracking-wider hover:underline"
              >
                Sign Out
              </button>
            </div>
          ) : (
            <div className="p-3.5 bg-[#ebe7df] border border-[#111111]/20 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-[#111111]">Welcome to JinArt</p>
                <p className="text-[11px] text-[#111111]/70">Explore or sell authentic handmade art</p>
              </div>
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenAuth();
                }}
                className="px-3 py-1.5 bg-[#111111] text-[#f4f2ee] text-xs font-bold uppercase tracking-wider cursor-pointer"
              >
                Sign In
              </button>
            </div>
          )}

          {/* Artisan Studio Section */}
          <div className="space-y-2">
            <p className="text-[10px] uppercase tracking-widest font-bold text-[#111111]/60">
              Artisan Studio & Sales
            </p>
            <div className="grid grid-cols-1 gap-2">
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  user ? onOpenSellerDashboard() : onOpenAuth();
                }}
                className="w-full py-3 px-3.5 text-left text-xs font-bold uppercase tracking-wider bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-950 flex items-center justify-between transition-colors"
                id="mobile-drawer-seller-hub"
              >
                <span className="flex items-center gap-2.5">
                  <ShoppingBag className="w-4 h-4 text-amber-700" />
                  <span>Seller Hub & Incoming Orders</span>
                </span>
                {pendingSalesCount > 0 && (
                  <span className="bg-amber-500 text-black text-[10px] font-bold px-2 py-0.5 rounded-full animate-pulse">
                    {pendingSalesCount} active
                  </span>
                )}
              </button>

              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  user ? onOpenAddProduct() : onOpenAuth();
                }}
                className="w-full py-3 px-3.5 text-left text-xs font-bold uppercase tracking-wider bg-[#111111] text-[#f4f2ee] flex items-center justify-between hover:bg-[#2a2a2a] transition-colors"
                id="mobile-drawer-add-artwork"
              >
                <span className="flex items-center gap-2.5">
                  <PlusCircle className="w-4 h-4 text-amber-400" />
                  <span>+ List New Artwork for Sale</span>
                </span>
              </button>

              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  user ? onOpenMyListings() : onOpenAuth();
                }}
                className="w-full py-2.5 px-3.5 text-left text-xs font-semibold uppercase tracking-wider border border-[#111111]/20 bg-white text-[#111111] flex items-center gap-2.5 hover:bg-[#ebe7df] transition-colors"
                id="mobile-drawer-my-listings"
              >
                <Palette className="w-4 h-4 text-[#111111]" />
                <span>My Studio Listings & Catalog</span>
              </button>
            </div>
          </div>

          {/* Collector Suite Section */}
          <div className="space-y-2">
            <p className="text-[10px] uppercase tracking-widest font-bold text-[#111111]/60">
              Collector Services
            </p>
            <div className="grid grid-cols-1 gap-2">
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  user ? onOpenMyOrders() : onOpenAuth();
                }}
                className="w-full py-2.5 px-3.5 text-left text-xs font-semibold uppercase tracking-wider border border-[#111111]/20 bg-white text-[#111111] flex items-center justify-between hover:bg-[#ebe7df] transition-colors"
                id="mobile-drawer-my-orders"
              >
                <span className="flex items-center gap-2.5">
                  <Package className="w-4 h-4 text-[#111111]" />
                  <span>My Orders & Delivery Tracker</span>
                </span>
              </button>

              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenSaved();
                }}
                className="w-full py-2.5 px-3.5 text-left text-xs font-semibold uppercase tracking-wider border border-[#111111]/20 bg-white text-[#111111] flex items-center justify-between hover:bg-[#ebe7df] transition-colors"
                id="mobile-drawer-saved"
              >
                <span className="flex items-center gap-2.5">
                  <Heart className={`w-4 h-4 ${savedCount > 0 ? 'fill-red-500 text-red-500' : 'text-[#111111]'}`} />
                  <span>Saved Wishlist Artworks</span>
                </span>
                {savedCount > 0 && (
                  <span className="text-xs font-bold text-[#111111]">
                    ({savedCount})
                  </span>
                )}
              </button>

              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  user ? onOpenNotifications() : onOpenAuth();
                }}
                className="w-full py-2.5 px-3.5 text-left text-xs font-semibold uppercase tracking-wider border border-[#111111]/20 bg-white text-[#111111] flex items-center justify-between hover:bg-[#ebe7df] transition-colors"
                id="mobile-drawer-notifications"
              >
                <span className="flex items-center gap-2.5">
                  <Bell className="w-4 h-4 text-[#111111]" />
                  <span>Notifications & Activity Ledger</span>
                </span>
                {unreadNotificationsCount > 0 && (
                  <span className="bg-amber-500 text-black text-[10px] font-bold px-1.5 py-0.2 rounded-full">
                    {unreadNotificationsCount} unread
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Quick Browse Categories */}
          <div className="space-y-2 pt-2 border-t border-[#111111]/10">
            <p className="text-[10px] uppercase tracking-widest font-bold text-[#111111]/60">
              Browse Art Categories
            </p>
            <div className="flex flex-wrap gap-1.5">
              {['All', 'Paintings', 'Sculptures', 'Ceramics', 'Jewelry', 'Textiles', 'Woodcraft'].map((cat) => (
                <button
                  key={cat}
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onSelectCategory?.(cat);
                  }}
                  className="px-2.5 py-1.5 text-[11px] font-medium uppercase tracking-wider border border-[#111111]/15 bg-white text-[#111111] hover:border-[#111111]"
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Navigation links */}
          <div className="flex items-center justify-between pt-3 border-t border-[#111111]/10 text-xs font-semibold tracking-wider uppercase text-[#111111]/70">
            <button
              onClick={() => scrollToSection('hero-section')}
              className="hover:text-[#111111]"
            >
              About The Atelier
            </button>
            <button
              onClick={() => scrollToSection('art-collections')}
              className="hover:text-[#111111]"
            >
              Curated Catalog
            </button>
          </div>

        </div>
      )}
    </header>
  );
};
