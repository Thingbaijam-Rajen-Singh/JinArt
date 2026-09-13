import React from 'react';
import { Product } from '../types';
import { X, MapPin, Sparkles, ShieldCheck, Truck, Clock, Heart, Edit2, Trash2, ArrowUpRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface ProductDetailModalProps {
  product: Product | null;
  onClose: () => void;
  onOrder: (product: Product) => void;
  onEdit: (product: Product) => void;
  onDelete: (product: Product) => void;
  isSaved?: boolean;
  onToggleSave?: (productId: string) => void;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  onClose,
  onOrder,
  onEdit,
  onDelete,
  isSaved = false,
  onToggleSave,
}) => {
  const { user } = useAuth();

  if (!product) return null;

  const isOwner =
    user &&
    (user.uid === product.sellerId ||
      (Boolean(user.email) &&
        Boolean(product.sellerEmail) &&
        user.email.toLowerCase() === product.sellerEmail.toLowerCase()));

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-200">
      <div 
        className="relative bg-[#f4f2ee] text-[#111111] max-w-4xl w-full max-h-[92vh] overflow-y-auto border border-[#111111] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        id="product-detail-modal"
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 w-10 h-10 bg-[#111111] text-[#f4f2ee] hover:bg-[#2a2a2a] flex items-center justify-center transition-colors cursor-pointer"
          aria-label="Close modal"
          id="btn-close-product-detail"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-0">
          
          {/* Left: Product Image Showcase */}
          <div className="md:col-span-6 bg-[#0e0e0e] relative min-h-[380px] sm:min-h-[500px]">
            <img
              src={product.image}
              alt={product.name}
              className="w-full h-full object-cover object-center"
            />
            <div className="absolute top-4 left-4 bg-black/75 backdrop-blur-sm text-white px-3 py-1 text-xs font-semibold uppercase tracking-wider border border-white/20">
              {product.category}
            </div>
            {product.archivalYear && (
              <div className="absolute bottom-4 left-4 bg-black/85 text-white px-3 py-1.5 text-xs font-serif-display border border-white/20">
                Archival Year {product.archivalYear}
              </div>
            )}
          </div>

          {/* Right: Product Details & Order CTA */}
          <div className="md:col-span-6 p-6 sm:p-8 flex flex-col justify-between space-y-6">
            <div>
              {/* Provenance & Location */}
              <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-[#111111]/60 mb-2">
                <MapPin className="w-3.5 h-3.5" />
                <span>{product.location}</span>
                <span>•</span>
                <span className="font-semibold text-[#111111]">{product.sellerName}</span>
              </div>

              {/* Title */}
              <h2 className="font-serif-display text-3xl sm:text-4xl text-[#111111] font-bold leading-tight mb-4">
                {product.name}
              </h2>

              {/* Price */}
              <div className="flex items-baseline gap-3 pb-6 border-b border-[#111111]/15">
                <span className="font-serif-display text-3xl font-bold text-[#111111]">
                  ₹{product.price.toLocaleString('en-IN')}
                </span>
                {product.originalPrice && (
                  <span className="text-sm text-[#111111]/40 line-through">
                    ₹{product.originalPrice.toLocaleString('en-IN')}
                  </span>
                )}
                <span className="ml-auto text-xs font-semibold text-emerald-800 bg-emerald-100 px-2.5 py-0.5 uppercase tracking-wider">
                  Authentic Handmade
                </span>
              </div>

              {/* Description */}
              <div className="py-4 space-y-3">
                <p className="text-sm text-[#111111]/80 leading-relaxed font-light">
                  {product.description}
                </p>

                {/* Specs Grid */}
                <div className="grid grid-cols-2 gap-3 pt-4 border-t border-[#111111]/10 text-xs">
                  {product.materials && (
                    <div>
                      <span className="block text-[#111111]/50 uppercase tracking-wider text-[10px]">Materials</span>
                      <span className="font-medium text-[#111111]">{product.materials}</span>
                    </div>
                  )}
                  {product.dimensions && (
                    <div>
                      <span className="block text-[#111111]/50 uppercase tracking-wider text-[10px]">Dimensions</span>
                      <span className="font-medium text-[#111111]">{product.dimensions}</span>
                    </div>
                  )}
                  <div>
                    <span className="block text-[#111111]/50 uppercase tracking-wider text-[10px]">Artisan Studio</span>
                    <span className="font-medium text-[#111111]">{product.sellerName}</span>
                  </div>
                  <div>
                    <span className="block text-[#111111]/50 uppercase tracking-wider text-[10px]">Availability</span>
                    <span className="font-medium text-emerald-700">In Stock (1-of-1)</span>
                  </div>
                </div>
              </div>

              {/* Trust Badges */}
              <div className="bg-[#ebe7df] p-3 space-y-1.5 text-xs text-[#111111]/75">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#111111]" />
                  <span>Direct Creator Escrow Guarantee</span>
                </div>
                <div className="flex items-center gap-2">
                  <Truck className="w-4 h-4 text-[#111111]" />
                  <span>Custom wooden crate packaging for fragile delivery</span>
                </div>
              </div>
            </div>

            {/* Actions: Order button & Seller Controls */}
            <div className="space-y-3 pt-4 border-t border-[#111111]/15">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    onClose();
                    onOrder(product);
                  }}
                  className="flex-1 py-3.5 bg-[#111111] text-[#f4f2ee] text-xs font-bold uppercase tracking-widest hover:bg-[#2a2a2a] transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-md"
                  id="btn-order-now-modal"
                >
                  <span>Request to Buy / Place Order</span>
                  <ArrowUpRight className="w-4 h-4" />
                </button>

                {onToggleSave && (
                  <button
                    type="button"
                    onClick={() => onToggleSave(product.id)}
                    className={`p-3.5 border transition-colors cursor-pointer flex items-center justify-center ${
                      isSaved
                        ? 'bg-[#111111] border-[#111111] text-white'
                        : 'bg-white border-[#111111]/30 text-[#111111] hover:border-[#111111]'
                    }`}
                    title={isSaved ? 'Saved in Collection (Click to remove)' : 'Save Artwork'}
                    aria-label={isSaved ? 'Remove from saved' : 'Save artwork'}
                    id="btn-save-product-modal"
                  >
                    <Heart className={`w-5 h-5 ${isSaved ? 'fill-red-500 text-red-500' : 'text-[#111111]'}`} />
                  </button>
                )}
              </div>
              <p className="text-[11px] text-[#111111]/60 text-center">
                Instant notification sent to maker {product.sellerName} to confirm & coordinate direct handover.
              </p>

              {/* Seller Edit/Delete */}
              {isOwner && (
                <div className="flex items-center gap-2 pt-1">
                  <button
                    onClick={() => {
                      onClose();
                      onEdit(product);
                    }}
                    className="flex-1 py-2 text-xs font-medium uppercase tracking-wider border border-[#111111] hover:bg-[#111111] hover:text-[#f4f2ee] transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    <span>Edit Listing</span>
                  </button>
                  <button
                    onClick={() => {
                      onClose();
                      onDelete(product);
                    }}
                    className="py-2 px-4 text-xs font-medium uppercase tracking-wider border border-red-600 text-red-600 hover:bg-red-600 hover:text-white transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              )}
            </div>

          </div>

        </div>
      </div>
    </div>
  );
};
