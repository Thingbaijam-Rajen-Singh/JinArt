import React from 'react';
import { Product } from '../types';
import { Trash2, X, AlertTriangle } from 'lucide-react';

interface DeleteConfirmationModalProps {
  isOpen: boolean;
  product: Product | null;
  onClose: () => void;
  onConfirm: (product: Product) => Promise<void> | void;
  isDeleting?: boolean;
}

export const DeleteConfirmationModal: React.FC<DeleteConfirmationModalProps> = ({
  isOpen,
  product,
  onClose,
  onConfirm,
  isDeleting = false,
}) => {
  if (!isOpen || !product) return null;

  return (
    <div 
      className="fixed inset-0 z-[120] bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="bg-[#fcfbf9] text-[#111111] max-w-md w-full border-2 border-red-600 shadow-2xl p-6 relative animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
        id="delete-confirmation-dialog"
      >
        {/* Close Icon */}
        <button
          onClick={onClose}
          disabled={isDeleting}
          className="absolute top-4 right-4 text-[#111111]/50 hover:text-[#111111] transition-colors p-1"
          aria-label="Cancel"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Warning Icon & Heading */}
        <div className="flex items-start gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-red-100 border border-red-300 flex items-center justify-center text-red-600 flex-shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] uppercase tracking-widest text-red-700 font-bold block mb-0.5">
              Confirm Permanent Removal
            </span>
            <h3 className="font-serif-display text-xl font-bold text-[#111111]">
              Delete this artwork listing?
            </h3>
          </div>
        </div>

        {/* Product Preview Snippet */}
        <div className="bg-[#f4f2ee] border border-[#111111]/15 p-3 flex items-center gap-3 mb-4">
          <img
            src={product.image}
            alt={product.name}
            className="w-12 h-14 object-cover border border-[#111111]/10 bg-black flex-shrink-0"
          />
          <div className="min-w-0 flex-1">
            <h4 className="font-serif-display text-sm font-bold text-[#111111] truncate">
              {product.name}
            </h4>
            <p className="text-xs text-[#111111]/75 font-mono">
              ₹{product.price.toLocaleString('en-IN')}
            </p>
            <p className="text-[10px] text-[#111111]/60 uppercase tracking-wider">
              {product.category}
            </p>
          </div>
        </div>

        <p className="text-xs text-[#111111]/75 mb-6 leading-relaxed">
          This action cannot be undone. The artwork will be immediately removed from the live marketplace catalog and your studio inventory.
        </p>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#111111]/10">
          <button
            type="button"
            disabled={isDeleting}
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold uppercase tracking-wider border border-[#111111]/30 hover:bg-[#111111]/5 transition-colors cursor-pointer"
            id="btn-cancel-delete"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isDeleting}
            onClick={() => onConfirm(product)}
            className="px-4 py-2 text-xs font-bold uppercase tracking-wider bg-red-600 text-white hover:bg-red-700 transition-colors flex items-center gap-2 cursor-pointer shadow-sm disabled:opacity-50"
            id="btn-confirm-delete"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{isDeleting ? 'Deleting...' : 'Yes, Delete Listing'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
