import React, { useState, useMemo } from 'react';
import { Product, CATEGORIES } from '../types';
import { Search, ArrowUpRight, Plus, Heart, Edit2, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface ArtCollectionsSectionProps {
  products: Product[];
  selectedCategory: string;
  onSelectCategory: (cat: string) => void;
  onSelectProduct: (product: Product) => void;
  onOrderProduct: (product: Product) => void;
  onEditProduct: (product: Product) => void;
  onDeleteProduct: (product: Product) => void;
  onAddProductClick: () => void;
  loading?: boolean;
  onReloadCatalog?: () => void;
  savedProductIds?: string[];
  onToggleSave?: (productId: string) => void;
}

export const ArtCollectionsSection: React.FC<ArtCollectionsSectionProps> = ({
  products,
  selectedCategory,
  onSelectCategory,
  onSelectProduct,
  onOrderProduct,
  onEditProduct,
  onDeleteProduct,
  onAddProductClick,
  loading,
  onReloadCatalog,
  savedProductIds = [],
  onToggleSave,
}) => {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [priceFilter, setPriceFilter] = useState<'all' | 'under1000' | '1000to2000' | 'above2000'>('all');
  const [sortBy, setSortBy] = useState<'latest' | 'priceAsc' | 'priceDesc'>('latest');

  const handleToggleFavorite = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (onToggleSave) {
      onToggleSave(id);
    }
  };

  const filteredProducts = useMemo(() => {
    return products
      .filter((item) => {
        // Saved / Wishlist filter
        if (selectedCategory === 'Saved') {
          return savedProductIds.includes(item.id);
        }
        // Category filter
        if (selectedCategory !== 'All' && item.category !== selectedCategory) {
          return false;
        }
        // Search query
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchName = item.name.toLowerCase().includes(q);
          const matchLocation = item.location.toLowerCase().includes(q);
          const matchSeller = item.sellerName.toLowerCase().includes(q);
          const matchDesc = item.description.toLowerCase().includes(q);
          if (!matchName && !matchLocation && !matchSeller && !matchDesc) {
            return false;
          }
        }
        // Price filter in Rupees
        if (priceFilter === 'under1000' && item.price >= 1000) return false;
        if (priceFilter === '1000to2000' && (item.price < 1000 || item.price > 2000)) return false;
        if (priceFilter === 'above2000' && item.price <= 2000) return false;

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'priceAsc') return a.price - b.price;
        if (sortBy === 'priceDesc') return b.price - a.price;
        return (b.createdAt || 0) - (a.createdAt || 0);
      });
  }, [products, selectedCategory, searchQuery, priceFilter, sortBy, savedProductIds]);

  return (
    <section id="art-collections" className="bg-[#0b0b0b] text-[#f4f2ee] py-20 overflow-hidden">
      <div className="max-w-7xl mx-auto px-6 sm:px-8">
        
        {/* Header Block: Title on Left, Count on Right */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 pb-12 border-b border-white/15">
          <div>
            <h2 className="font-serif-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white mb-4">
              {selectedCategory === 'Saved' ? 'Saved Artworks' : 'Art Collections'}
            </h2>
            <p className="text-white/70 text-sm sm:text-base leading-relaxed max-w-2xl font-light">
              {selectedCategory === 'Saved'
                ? 'Your personal curated collection of favorite handmade pieces. Review specifications or place a direct purchase request anytime.'
                : 'Explore one-of-a-kind handmade creations curated directly from independent makers. Each piece is crafted by hand with enduring natural materials and timeless techniques.'}
            </p>
          </div>

          <div className="flex items-center gap-4 text-xs tracking-wider text-white/60 uppercase">
            <span className="px-3 py-1.5 border border-white/20 bg-white/5 font-mono">
              {filteredProducts.length} {filteredProducts.length === 1 ? 'Artwork' : 'Artworks'} {selectedCategory === 'Saved' ? 'Saved' : 'Available'}
            </span>
          </div>
        </div>

        {/* Filter Controls: Category Bar, Search, and Price/Sort */}
        <div className="py-8 space-y-6">
          
          {/* Category Tabs */}
          <div className="flex items-center gap-2 sm:gap-3 overflow-x-auto pb-2 no-scrollbar">
            <button
              onClick={() => onSelectCategory('All')}
              className={`px-4 py-2 text-xs uppercase tracking-widest whitespace-nowrap transition-all cursor-pointer ${
                selectedCategory === 'All'
                  ? 'bg-white text-black font-bold'
                  : 'bg-transparent text-white/70 border border-white/20 hover:border-white hover:text-white'
              }`}
              id="cat-all"
            >
              All Works ({products.length})
            </button>

            {/* Dedicated Saved / Favorites Tab */}
            <button
              onClick={() => onSelectCategory('Saved')}
              className={`px-4 py-2 text-xs uppercase tracking-widest whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5 ${
                selectedCategory === 'Saved'
                  ? 'bg-white text-black font-bold'
                  : 'bg-transparent text-white/70 border border-white/20 hover:border-white hover:text-white'
              }`}
              id="cat-saved"
              title="View all saved / favorited artworks"
            >
              <Heart className={`w-3.5 h-3.5 ${selectedCategory === 'Saved' ? 'fill-black text-black' : 'text-white/70'}`} />
              <span>Saved ({savedProductIds.length})</span>
            </button>

            {CATEGORIES.map((cat) => {
              const count = products.filter(p => p.category === cat).length;
              return (
                <button
                  key={cat}
                  onClick={() => onSelectCategory(cat)}
                  className={`px-4 py-2 text-xs uppercase tracking-widest whitespace-nowrap transition-all cursor-pointer ${
                    selectedCategory === cat
                      ? 'bg-white text-black font-bold'
                      : 'bg-transparent text-white/70 border border-white/20 hover:border-white hover:text-white'
                  }`}
                  id={`cat-${cat.toLowerCase().replace(/\s+/g, '-')}`}
                >
                  {cat} ({count})
                </button>
              );
            })}
          </div>

          {/* Search and Secondary Filter Row */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 pt-2">
            
            {/* Search Input */}
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search art by title, maker, medium, or city..."
                className="w-full pl-10 pr-4 py-2 bg-white/5 border border-white/15 text-white placeholder-white/40 text-xs focus:outline-none focus:border-white"
                id="collection-search-input"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white text-xs"
                >
                  Clear
                </button>
              )}
            </div>

            {/* Price & Sort Selectors */}
            <div className="flex items-center gap-3">
              <select
                value={priceFilter}
                onChange={(e) => setPriceFilter(e.target.value as any)}
                className="bg-[#181818] border border-white/20 text-white text-xs px-3 py-2 focus:outline-none cursor-pointer"
                id="filter-price-select"
              >
                <option value="all">Price: All Ranges</option>
                <option value="under1000">Under ₹1,000</option>
                <option value="1000to2000">₹1,000 – ₹2,000</option>
                <option value="above2000">Above ₹2,000</option>
              </select>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="bg-[#181818] border border-white/20 text-white text-xs px-3 py-2 focus:outline-none cursor-pointer"
                id="sort-select"
              >
                <option value="latest">Sort: Newest First</option>
                <option value="priceAsc">Price: Low to High</option>
                <option value="priceDesc">Price: High to Low</option>
              </select>

              <button
                onClick={onAddProductClick}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-white text-black text-xs uppercase font-bold tracking-wider hover:bg-white/90 transition-colors cursor-pointer"
                id="btn-add-product-inline"
              >
                <Plus className="w-3.5 h-3.5" />
                <span className="hidden md:inline">List Art</span>
              </button>
            </div>

          </div>
        </div>

        {/* Product Cards Container: Horizontal scrolling showcase matching reference image style */}
        {loading && products.length === 0 ? (
          <div className="py-24 text-center border border-white/10 my-6 bg-white/[0.02]">
            <div className="w-8 h-8 border-2 border-amber-400 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="font-serif-display text-2xl text-white mb-2">Loading Curated Artworks...</p>
            <p className="text-white/60 text-sm max-w-md mx-auto">
              Connecting to master artisans and fetching handmade creations.
            </p>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="py-20 text-center border border-white/10 my-6 bg-white/[0.02]">
            <p className="font-serif-display text-2xl text-white mb-2">
              {selectedCategory === 'Saved' ? 'No saved artworks yet' : 'No artworks found'}
            </p>
            <p className="text-white/60 text-sm max-w-md mx-auto mb-6">
              {selectedCategory === 'Saved'
                ? 'Tap the heart icon on any artwork card across the collection to save your favorite handmade pieces right here for easy viewing and ordering.'
                : products.length === 0
                ? 'The art catalog is currently being prepared. Click below to load the curated artisan collection.'
                : 'No handmade items match your current filter parameters. Try clearing the search or list a new piece in this category.'}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                onClick={() => {
                  setSearchQuery('');
                  setPriceFilter('all');
                  onSelectCategory('All');
                }}
                className="px-5 py-2.5 border border-white text-white text-xs uppercase tracking-widest hover:bg-white hover:text-black transition-colors cursor-pointer"
                id="btn-reset-filters"
              >
                {selectedCategory === 'Saved' ? 'Browse All Artworks' : 'Reset Filters'}
              </button>
              {products.length === 0 && onReloadCatalog && (
                <button
                  onClick={onReloadCatalog}
                  className="px-5 py-2.5 bg-amber-400 text-black text-xs uppercase font-bold tracking-widest hover:bg-amber-300 transition-colors cursor-pointer"
                  id="btn-reload-catalog"
                >
                  Reload Catalog
                </button>
              )}
            </div>
          </div>
        ) : (
          <div
            className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 sm:gap-8 pt-4 pb-12"
          >
            {filteredProducts.map((product) => {
              const isOwner = Boolean(
                user &&
                  (user.uid === product.sellerId ||
                    (user.email && product.sellerEmail && user.email.toLowerCase() === product.sellerEmail.toLowerCase()))
              );
              const isFav = savedProductIds.includes(product.id);

              return (
                <div
                  key={product.id}
                  className="group flex flex-col justify-between overflow-hidden"
                  id={`product-card-${product.id}`}
                >
                  {/* Artwork Image Container - Tall Portrait Aspect Ratio */}
                  <div
                    onClick={() => onSelectProduct(product)}
                    className="relative w-full aspect-[3/4] overflow-hidden bg-[#161616] cursor-pointer"
                  >
                    <img
                      src={product.image}
                      alt={product.name}
                      className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700 ease-out"
                      loading="lazy"
                    />
                    
                    {/* Dark gradient overlay on hover */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-5">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onOrderProduct(product);
                          }}
                          className="flex-1 py-2.5 bg-white text-black text-xs font-bold uppercase tracking-wider text-center hover:bg-[#f4f2ee] transition-colors"
                          id={`btn-order-direct-${product.id}`}
                        >
                          Order Piece
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectProduct(product);
                          }}
                          className="p-2.5 border border-white text-white hover:bg-white hover:text-black transition-colors"
                          title="View Full Details"
                        >
                          <ArrowUpRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Top Badges */}
                    <div className="absolute top-3 left-3 flex items-center gap-2">
                      <span className="bg-black/80 text-white/90 text-[10px] font-medium tracking-widest uppercase px-2.5 py-1 border border-white/10">
                        {product.category}
                      </span>
                    </div>

                    {/* Clean Favorite / Save Button */}
                    <button
                      type="button"
                      onClick={(e) => handleToggleFavorite(product.id, e)}
                      className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/70 hover:bg-black border border-white/20 flex items-center justify-center cursor-pointer transition-colors"
                      aria-label={isFav ? 'Remove from saved' : 'Save artwork'}
                      title={isFav ? 'Remove from saved' : 'Save artwork'}
                    >
                      <Heart
                        className={`w-4 h-4 transition-colors ${
                          isFav ? 'fill-red-500 text-red-500' : 'text-white/80 hover:text-white'
                        }`}
                      />
                    </button>

                    {/* Seller Edit/Delete Action Toolbar */}
                    {isOwner && (
                      <div className="absolute bottom-3 left-3 right-3 flex items-center gap-2 bg-black/90 p-1.5 border border-amber-400/40 text-xs">
                        <span className="text-[10px] font-bold text-amber-400 uppercase tracking-widest px-1">Your Listing</span>
                        <div className="ml-auto flex items-center gap-1.5">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onEditProduct(product);
                            }}
                            className="p-1 hover:text-amber-300 text-white transition-colors"
                            title="Edit Listing"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteProduct(product);
                            }}
                            className="p-1 hover:text-red-400 text-white transition-colors"
                            title="Delete Listing"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Caption underneath matching reference image typography */}
                  <div className="mt-4 pt-3 border-t border-white/15 flex items-start justify-between gap-3 min-w-0">
                    <div className="flex-1 min-w-0 pr-2">
                      <p 
                        onClick={() => onSelectProduct(product)}
                        className="font-serif-display text-base sm:text-lg text-white font-medium hover:underline cursor-pointer truncate"
                        title={product.name}
                      >
                        {product.name}
                      </p>
                      <p 
                        className="text-xs text-white/50 tracking-wider truncate mt-0.5"
                        title={`By ${product.sellerName} • ${product.location}`}
                      >
                        By {product.sellerName} • {product.location}
                      </p>
                    </div>

                    <div className="text-right flex-shrink-0 pl-1">
                      <p className="font-serif-display text-base sm:text-lg text-white font-semibold whitespace-nowrap">
                        ₹{product.price.toLocaleString('en-IN')}
                      </p>
                      {product.originalPrice && (
                        <p className="text-xs text-white/40 line-through whitespace-nowrap">
                          ₹{product.originalPrice.toLocaleString('en-IN')}
                        </p>
                      )}
                    </div>
                  </div>

                </div>
              );
            })}
          </div>
        )}

      </div>
    </section>
  );
};
