import React from 'react';
import { Product } from '../types';
import { useAuth } from '../context/AuthContext';
import { X, Plus, Edit2, Trash2, Palette, ExternalLink, MapPin } from 'lucide-react';

interface MyListingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  products: Product[];
  onAddNew: () => void;
  onEditProduct: (product: Product) => void;
  onDeleteProduct: (product: Product) => void;
  onSelectProduct: (product: Product) => void;
}

export const MyListingsModal: React.FC<MyListingsModalProps> = ({
  isOpen,
  onClose,
  products,
  onAddNew,
  onEditProduct,
  onDeleteProduct,
  onSelectProduct,
}) => {
  const { user, userProfile } = useAuth();

  if (!isOpen) return null;

  const myListings = user
    ? products.filter(
        (p) =>
          p.sellerId === user.uid ||
          (Boolean(user.email) && Boolean(p.sellerEmail) && p.sellerEmail.toLowerCase() === user.email.toLowerCase())
      )
    : [];

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-200">
      <div 
        className="relative bg-[#f4f2ee] text-[#111111] max-w-4xl w-full max-h-[92vh] overflow-y-auto border border-[#111111] shadow-2xl p-6 sm:p-8"
        onClick={(e) => e.stopPropagation()}
        id="my-listings-modal"
      >
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 w-8 h-8 bg-[#111111] text-[#f4f2ee] hover:bg-[#2a2a2a] flex items-center justify-center transition-colors cursor-pointer"
          aria-label="Close modal"
          id="btn-close-my-listings"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header */}
        <div className="border-b border-[#111111]/15 pb-4 mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <span className="text-[11px] uppercase tracking-widest text-[#111111]/60 font-semibold block">
              Maker Dashboard
            </span>
            <h2 className="font-serif-display text-2xl sm:text-3xl font-bold text-[#111111]">
              My Studio Listings
            </h2>
            <p className="text-xs text-[#111111]/70 mt-1">
              Active artworks listed under <strong>{userProfile?.displayName || user?.displayName || 'Your Studio'}</strong>.
            </p>
          </div>

          <button
            onClick={() => {
              onClose();
              onAddNew();
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#111111] text-[#f4f2ee] text-xs font-bold uppercase tracking-wider hover:bg-[#2a2a2a] transition-colors cursor-pointer shadow-sm"
            id="btn-add-new-from-listings"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>+ List New Creation</span>
          </button>
        </div>

        {myListings.length === 0 ? (
          <div className="py-16 text-center space-y-4">
            <Palette className="w-12 h-12 text-[#111111]/30 mx-auto" />
            <h3 className="font-serif-display text-xl text-[#111111]">No creations listed yet</h3>
            <p className="text-xs text-[#111111]/60 max-w-sm mx-auto">
              Share your handmade paintings, clay vessels, pottery, or artisanal crafts with global collectors.
            </p>
            <button
              onClick={() => {
                onClose();
                onAddNew();
              }}
              className="px-6 py-2.5 bg-[#111111] text-[#f4f2ee] text-xs font-bold uppercase tracking-wider hover:bg-[#2a2a2a] transition-colors"
            >
              List Your First Piece
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {myListings.map((product) => (
              <div
                key={product.id}
                className="bg-[#ebe7df] border border-[#111111]/15 p-4 flex gap-4 items-start justify-between"
                id={`my-listing-card-${product.id}`}
              >
                <img
                  src={product.image}
                  alt={product.name}
                  className="w-20 h-24 object-cover bg-black border border-[#111111]/10 flex-shrink-0 cursor-pointer"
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

                  <p className="text-[11px] text-[#111111]/60 truncate mt-1 flex items-center gap-1">
                    <MapPin className="w-3 h-3" />
                    <span>{product.location}</span>
                  </p>

                  {/* Actions Toolbar */}
                  <div className="flex items-center gap-2 mt-3 pt-2 border-t border-[#111111]/10">
                    <button
                      onClick={() => {
                        onClose();
                        onEditProduct(product);
                      }}
                      className="px-2.5 py-1 text-[11px] uppercase tracking-wider font-semibold border border-[#111111] hover:bg-[#111111] hover:text-[#f4f2ee] transition-colors flex items-center gap-1 cursor-pointer"
                      title="Edit Product"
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
                      title="Delete Product"
                      id={`btn-delete-listing-${product.id}`}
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
    </div>
  );
};
