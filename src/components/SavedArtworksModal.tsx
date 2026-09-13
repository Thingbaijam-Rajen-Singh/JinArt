import React from 'react';
import { Product } from '../types';
import { X, Heart, ArrowRight, Trash2, ShoppingBag, MapPin, Sparkles } from 'lucide-react';

interface SavedArtworksModalProps {
  isOpen: boolean;
  onClose: () => void;
  savedProducts: Product[];
  onToggleSave: (productId: string) => void;
  onClearAllSaved: () => void;
  onSelectProduct: (product: Product) => void;
  onOrderProduct: (product: Product) => void;
  onExploreCollection: () => void;
}

export const SavedArtworksModal: React.FC<SavedArtworksModalProps> = ({
  isOpen,
  onClose,
  savedProducts,
  onToggleSave,
  onClearAllSaved,
  onSelectProduct,
  onOrderProduct,
  onExploreCollection,
}) => {
  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/75 backdrop-blur-xs animate-in fade-in"
      id="saved-artworks-modal"
    >
      <div 
        className="bg-[#fcfbf9] text-[#111111] w-full max-w-3xl max-h-[90vh] flex flex-col border border-[#111111] shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-[#111111]/15 flex items-center justify-between bg-white">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-[#111111]/5 flex items-center justify-center border border-[#111111]/15">
              <Heart className="w-4 h-4 text-[#111111]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-serif-display text-xl sm:text-2xl font-bold tracking-tight text-[#111111]">
                  Saved Artworks
                </h2>
                <span className="px-2 py-0.5 text-[11px] font-semibold bg-[#111111] text-[#f4f2ee]">
                  {savedProducts.length}
                </span>
              </div>
              <p className="text-xs text-[#111111]/60">
                Your saved collection of curated handmade pieces
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {savedProducts.length > 0 && (
              <button
                onClick={onClearAllSaved}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs text-[#111111]/80 hover:text-[#111111] hover:bg-[#111111]/5 border border-[#111111]/20 transition-colors cursor-pointer"
                title="Clear all saved pieces"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear All</span>
              </button>
            )}
            <button
              onClick={onClose}
              className="p-2 text-[#111111]/70 hover:text-[#111111] hover:bg-[#111111]/10 transition-colors cursor-pointer"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 divide-y divide-[#111111]/10">
          {savedProducts.length === 0 ? (
            <div className="py-16 text-center space-y-4 max-w-md mx-auto">
              <div className="w-16 h-16 rounded-full bg-[#111111]/5 flex items-center justify-center mx-auto border border-[#111111]/10">
                <Heart className="w-8 h-8 text-[#111111]/30" />
              </div>
              <h3 className="font-serif-display text-xl font-bold text-[#111111]">
                No Saved Artworks Yet
              </h3>
              <p className="text-xs text-[#111111]/70 leading-relaxed font-light">
                Whenever you see a handmade creation you love, tap the heart button on the top-right of any artwork card to save it here for quick access.
              </p>
              <button
                onClick={() => {
                  onClose();
                  onExploreCollection();
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#111111] text-[#f4f2ee] text-xs font-semibold uppercase tracking-wider hover:bg-[#2a2a2a] transition-colors cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span>Explore Art Collection</span>
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {savedProducts.map((product) => (
                <div 
                  key={product.id}
                  className="pt-4 first:pt-0 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 group"
                >
                  <div 
                    className="flex items-center gap-4 cursor-pointer flex-1"
                    onClick={() => {
                      onClose();
                      onSelectProduct(product);
                    }}
                  >
                    <div className="relative w-20 h-20 sm:w-24 sm:h-24 bg-[#111111]/5 border border-[#111111]/20 flex-shrink-0 overflow-hidden">
                      <img 
                        src={product.image} 
                        alt={product.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        referrerPolicy="no-referrer"
                      />
                      <span className="absolute bottom-1 left-1 px-1.5 py-0.5 text-[9px] font-bold bg-[#111111]/80 text-[#f4f2ee] uppercase">
                        {product.category}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <h4 className="font-serif-display text-base font-bold text-[#111111] group-hover:underline">
                        {product.name}
                      </h4>
                      <p className="text-xs text-[#111111]/70 flex items-center gap-1">
                        <span>by {product.sellerName}</span>
                        {product.location && (
                          <>
                            <span className="text-[#111111]/30">•</span>
                            <span className="flex items-center gap-0.5 text-[11px] text-[#111111]/60">
                              <MapPin className="w-3 h-3 text-[#111111]/50" />
                              {product.location}
                            </span>
                          </>
                        )}
                      </p>
                      <div className="flex items-center gap-2 pt-1">
                        <span className="font-bold text-sm text-[#111111]">
                          ₹{product.price.toLocaleString('en-IN')}
                        </span>
                        {product.originalPrice && product.originalPrice > product.price && (
                          <span className="text-xs text-[#111111]/50 line-through">
                            ₹{product.originalPrice.toLocaleString('en-IN')}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-center w-full sm:w-auto justify-end">
                    <button
                      onClick={() => onToggleSave(product.id)}
                      className="p-2 text-red-600 hover:text-red-700 hover:bg-black/5 border border-[#111111]/20 transition-colors cursor-pointer"
                      title="Remove from saved"
                      aria-label="Remove from saved"
                    >
                      <Heart className="w-4 h-4 fill-red-500 text-red-500" />
                    </button>

                    <button
                      onClick={() => {
                        onClose();
                        onSelectProduct(product);
                      }}
                      className="px-3 py-2 text-xs font-semibold border border-[#111111] text-[#111111] hover:bg-[#111111] hover:text-[#f4f2ee] transition-colors cursor-pointer"
                    >
                      View
                    </button>

                    <button
                      onClick={() => {
                        onClose();
                        onOrderProduct(product);
                      }}
                      className="px-4 py-2 bg-[#111111] text-[#f4f2ee] text-xs font-semibold uppercase tracking-wider hover:bg-[#2a2a2a] transition-colors flex items-center gap-1.5 cursor-pointer"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      <span>Order</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        {savedProducts.length > 0 && (
          <div className="p-4 sm:p-5 border-t border-[#111111]/15 bg-white flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            <span className="text-[#111111]/70">
              Showing {savedProducts.length} saved {savedProducts.length === 1 ? 'creation' : 'creations'}
            </span>
            <div className="flex items-center gap-3">
              <button
                onClick={() => {
                  onClose();
                  onExploreCollection();
                }}
                className="text-[#111111] font-semibold hover:underline flex items-center gap-1 cursor-pointer"
              >
                <span>Browse More Art</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
