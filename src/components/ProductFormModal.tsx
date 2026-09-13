import React, { useState, useEffect, useRef } from 'react';
import { Product, ProductCategory, CATEGORIES } from '../types';
import { createProduct, updateProduct } from '../services/firestoreService';
import { useAuth } from '../context/AuthContext';
import { compressAndEncodeImage, ProcessedImageResult } from '../utils/imageUtils';
import { X, Image as ImageIcon, Sparkles, Check, AlertCircle, UploadCloud, Link as LinkIcon, RefreshCw } from 'lucide-react';

interface ProductFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  productToEdit?: Product | null;
  onSaved: (productId: string) => void;
}

// Curated high quality preset images for quick selection during testing
const PRESET_ART_IMAGES = [
  { label: 'Floral Oil', url: 'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&w=1200&q=80', cat: 'Paintings' },
  { label: 'Terracotta Urn', url: 'https://images.unsplash.com/photo-1485955900006-10f4d324d411?auto=format&fit=crop&w=1200&q=80', cat: 'Flower Pots' },
  { label: 'Wood-fired Pot', url: 'https://images.unsplash.com/photo-1610701596007-11502861dcfa?auto=format&fit=crop&w=1200&q=80', cat: 'Clay Pots' },
  { label: 'Loomed Tapestry', url: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80', cat: 'Home Decor' },
  { label: 'Hammered Brass', url: 'https://images.unsplash.com/photo-1590736704728-f4730bb30770?auto=format&fit=crop&w=1200&q=80', cat: 'Crafts' },
  { label: 'Sun Cyanotype', url: 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=1200&q=80', cat: 'Other Handmade Items' },
];

export const ProductFormModal: React.FC<ProductFormModalProps> = ({
  isOpen,
  onClose,
  productToEdit,
  onSaved,
}) => {
  const { user, userProfile } = useAuth();

  const [name, setName] = useState('');
  const [category, setCategory] = useState<ProductCategory>('Paintings');
  const [price, setPrice] = useState<string>('1499');
  const [location, setLocation] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [description, setDescription] = useState('');
  const [dimensions, setDimensions] = useState('');
  const [materials, setMaterials] = useState('');
  const [archivalYear, setArchivalYear] = useState('');

  // Image mode: 'upload' (default) vs 'url'
  const [imageInputMode, setImageInputMode] = useState<'upload' | 'url'>('upload');
  const [uploadedFileName, setUploadedFileName] = useState<string>('');
  const [uploadStats, setUploadStats] = useState<{ origKB: number; compKB: number } | null>(null);
  const [isProcessingImage, setIsProcessingImage] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (productToEdit) {
      setName(productToEdit.name);
      setCategory(productToEdit.category);
      setPrice(productToEdit.price.toString());
      setLocation(productToEdit.location);
      setImageUrl(productToEdit.image);
      setDescription(productToEdit.description);
      setDimensions(productToEdit.dimensions || '');
      setMaterials(productToEdit.materials || '');
      setArchivalYear(productToEdit.archivalYear ? productToEdit.archivalYear.toString() : '');
    } else {
      // Default initial values for new artwork creation (ready for file upload)
      setName('');
      setCategory('Paintings');
      setPrice('1499');
      setLocation(userProfile?.location || 'New Delhi, India');
      setImageUrl('');
      setUploadedFileName('');
      setUploadStats(null);
      setImageInputMode('upload');
      setDescription('');
      setDimensions('18 × 24 inches');
      setMaterials('Original artisan handcrafted');
      setArchivalYear('2024');
    }
  }, [productToEdit, isOpen, userProfile]);

  if (!isOpen) return null;

  const handleFileSelected = async (file: File) => {
    if (!file) return;
    setError('');
    setIsProcessingImage(true);

    try {
      const result: ProcessedImageResult = await compressAndEncodeImage(file, 1200, 1200, 0.85);
      setImageUrl(result.dataUrl);
      setUploadedFileName(file.name);
      setUploadStats({
        origKB: result.originalSizeKB,
        compKB: result.compressedSizeKB,
      });
    } catch (err: any) {
      console.error('Image processing failed:', err);
      setError(err.message || 'Could not process the selected image file.');
    } finally {
      setIsProcessingImage(false);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelected(e.dataTransfer.files[0]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!name.trim()) {
      setError('Please provide a name for the artwork/product.');
      return;
    }
    const numericPrice = parseFloat(price);
    if (isNaN(numericPrice) || numericPrice <= 0) {
      setError('Please enter a valid positive price.');
      return;
    }
    if (!imageUrl.trim()) {
      setError('Please provide or select an image for your piece.');
      return;
    }
    if (!description.trim()) {
      setError('Please describe your handmade creation.');
      return;
    }

    setIsSubmitting(true);

    try {
      const currentUserId = user ? user.uid : (productToEdit?.sellerId || 'artisan_studio');
      const currentUserName = userProfile?.displayName || user?.displayName || productToEdit?.sellerName || 'Independent Artisan';
      const currentUserEmail = user?.email ? user.email.trim().toLowerCase() : (productToEdit?.sellerEmail?.trim().toLowerCase() || undefined);
      const currentUserAvatar = user?.photoURL || productToEdit?.sellerAvatar || undefined;

      const payload = {
        name: name.trim(),
        category,
        price: numericPrice,
        location: location.trim() || 'Artist Studio',
        image: imageUrl.trim(),
        description: description.trim(),
        dimensions: dimensions.trim() || undefined,
        materials: materials.trim() || undefined,
        archivalYear: archivalYear ? parseInt(archivalYear, 10) : undefined,
        sellerId: currentUserId,
        sellerName: currentUserName,
        sellerEmail: currentUserEmail,
        sellerAvatar: currentUserAvatar,
        inStock: true,
      };

      if (productToEdit) {
        await updateProduct(productToEdit.id, payload);
        onSaved(productToEdit.id);
      } else {
        const newId = await createProduct(payload);
        onSaved(newId);
      }
      onClose();
    } catch (err: any) {
      console.error('Error saving product to Firestore:', err);
      let errorMsg = 'Failed to save product in database.';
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
      setError(errorMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-200">
      <div 
        className="relative bg-[#f4f2ee] text-[#111111] max-w-2xl w-full max-h-[92vh] overflow-y-auto border border-[#111111] shadow-2xl p-6 sm:p-8"
        onClick={(e) => e.stopPropagation()}
        id="product-form-modal"
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 w-8 h-8 bg-[#111111] text-[#f4f2ee] hover:bg-[#2a2a2a] flex items-center justify-center transition-colors cursor-pointer"
          aria-label="Close modal"
          id="btn-close-product-form"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header */}
        <div className="border-b border-[#111111]/15 pb-4 mb-6">
          <span className="text-[11px] uppercase tracking-widest text-[#111111]/60 font-semibold block">
            Artisan Studio Listing
          </span>
          <h2 className="font-serif-display text-2xl sm:text-3xl font-bold text-[#111111]">
            {productToEdit ? 'Edit Artwork Listing' : 'List New Handmade Creation'}
          </h2>
          <p className="text-xs text-[#111111]/70 mt-1">
            All updates sync in real time across the marketplace database.
          </p>
        </div>

        {error && (
          <div className="p-3 bg-red-100 border border-red-300 text-red-800 text-xs mb-4 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          
          {/* Product Name */}
          <div>
            <label className="block text-[11px] uppercase tracking-wider text-[#111111] font-semibold mb-1">
              Artwork / Product Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Botanical Floral Study No. 7 or Handcrafted Ceramic Vessel"
              className="w-full px-3 py-2 bg-white border border-[#111111]/25 text-xs focus:outline-none focus:border-[#111111]"
              id="input-product-name"
            />
          </div>

          {/* Category & Price */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] uppercase tracking-wider text-[#111111] font-semibold mb-1">
                Category *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ProductCategory)}
                className="w-full px-3 py-2 bg-white border border-[#111111]/25 text-xs focus:outline-none focus:border-[#111111] cursor-pointer"
                id="select-product-category"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-wider text-[#111111] font-semibold mb-1">
                Price (₹ INR) *
              </label>
              <input
                type="number"
                required
                min="1"
                step="1"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="1499"
                className="w-full px-3 py-2 bg-white border border-[#111111]/25 text-xs focus:outline-none focus:border-[#111111]"
                id="input-product-price"
              />
            </div>
          </div>

          {/* Location & Archival Year */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] uppercase tracking-wider text-[#111111] font-semibold mb-1">
                Studio Location (City, Country) *
              </label>
              <input
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Jaipur, Rajasthan or New Delhi, India"
                className="w-full px-3 py-2 bg-white border border-[#111111]/25 text-xs focus:outline-none focus:border-[#111111]"
                id="input-product-location"
              />
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-wider text-[#111111] font-semibold mb-1">
                Creation Year (Optional)
              </label>
              <input
                type="number"
                value={archivalYear}
                onChange={(e) => setArchivalYear(e.target.value)}
                placeholder="2024"
                className="w-full px-3 py-2 bg-white border border-[#111111]/25 text-xs focus:outline-none focus:border-[#111111]"
              />
            </div>
          </div>

          {/* Image Upload / URL Selection Section */}
          <div className="p-3.5 bg-white border border-[#111111]/20 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-[11px] uppercase tracking-wider text-[#111111] font-semibold flex items-center gap-1.5">
                <ImageIcon className="w-3.5 h-3.5" />
                <span>Artwork Image *</span>
              </label>

              {/* Mode Toggle: File Upload vs Direct URL */}
              <div className="flex items-center gap-1 text-[11px] font-medium bg-[#f4f2ee] p-0.5 border border-[#111111]/20">
                <button
                  type="button"
                  onClick={() => setImageInputMode('upload')}
                  className={`px-2.5 py-1 flex items-center gap-1 transition-colors cursor-pointer ${
                    imageInputMode === 'upload'
                      ? 'bg-[#111111] text-[#f4f2ee] font-semibold shadow-sm'
                      : 'text-[#111111]/70 hover:text-[#111111]'
                  }`}
                  id="tab-mode-upload"
                >
                  <UploadCloud className="w-3 h-3" />
                  <span>Upload Image File</span>
                </button>
                <button
                  type="button"
                  onClick={() => setImageInputMode('url')}
                  className={`px-2.5 py-1 flex items-center gap-1 transition-colors cursor-pointer ${
                    imageInputMode === 'url'
                      ? 'bg-[#111111] text-[#f4f2ee] font-semibold shadow-sm'
                      : 'text-[#111111]/70 hover:text-[#111111]'
                  }`}
                  id="tab-mode-url"
                >
                  <LinkIcon className="w-3 h-3" />
                  <span>Image URL</span>
                </button>
              </div>
            </div>

            {/* Hidden native file input */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png, image/jpeg, image/jpg, image/webp, image/gif"
              className="hidden"
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) {
                  handleFileSelected(e.target.files[0]);
                }
              }}
              id="file-input-artwork"
            />

            {/* MODE 1: FILE UPLOAD (DRAG & DROP OR BROWSE) */}
            {imageInputMode === 'upload' && (
              <div>
                <div
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed p-6 text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-2 ${
                    isDragOver
                      ? 'border-[#111111] bg-amber-50/70 scale-[0.99]'
                      : 'border-[#111111]/30 hover:border-[#111111] hover:bg-[#111111]/[0.02]'
                  }`}
                  id="dropzone-artwork-image"
                >
                  <div className="w-10 h-10 rounded-full bg-[#111111]/5 flex items-center justify-center text-[#111111]">
                    <UploadCloud className="w-5 h-5" />
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-[#111111]">
                      Click to upload image or drag and drop
                    </p>
                    <p className="text-[10px] text-[#111111]/60 mt-0.5">
                      Supports JPG, PNG, WEBP, GIF (auto-optimized for instant loading)
                    </p>
                  </div>

                  <button
                    type="button"
                    className="mt-1 px-3 py-1.5 bg-[#111111] text-[#f4f2ee] text-[11px] font-semibold uppercase tracking-wider hover:bg-[#2a2a2a] transition-colors pointer-events-none"
                  >
                    Select Image from Device
                  </button>
                </div>

                {isProcessingImage && (
                  <div className="mt-2 text-xs flex items-center gap-2 text-amber-900 bg-amber-50 p-2 border border-amber-200 animate-pulse">
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Compressing & optimizing image for Firestore database...</span>
                  </div>
                )}
              </div>
            )}

            {/* MODE 2: DIRECT IMAGE URL */}
            {imageInputMode === 'url' && (
              <div className="space-y-2">
                <input
                  type="url"
                  value={imageUrl}
                  onChange={(e) => {
                    setImageUrl(e.target.value);
                    setUploadedFileName('');
                    setUploadStats(null);
                  }}
                  placeholder="https://images.unsplash.com/... or any image link"
                  className="w-full px-3 py-2 bg-white border border-[#111111]/25 text-xs focus:outline-none focus:border-[#111111]"
                  id="input-product-image"
                />

                {/* Quick preset selector chips */}
                <div className="space-y-1 pt-1">
                  <span className="text-[10px] uppercase tracking-wider text-[#111111]/60 font-medium block">
                    Or pick a curated preset:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {PRESET_ART_IMAGES.map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => {
                          setImageUrl(preset.url);
                          setCategory(preset.cat as ProductCategory);
                          setUploadedFileName('');
                          setUploadStats(null);
                        }}
                        className={`px-2 py-0.5 text-[10px] border transition-all cursor-pointer ${
                          imageUrl === preset.url
                            ? 'border-[#111111] bg-[#111111] text-[#f4f2ee] font-semibold'
                            : 'border-[#111111]/20 bg-[#fcfbf9] hover:border-[#111111]'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Image Preview & Upload Status */}
            {imageUrl && (
              <div className="pt-2 border-t border-[#111111]/10 flex items-center gap-3">
                <div className="relative w-20 h-20 bg-black border border-[#111111]/30 overflow-hidden flex-shrink-0">
                  <img
                    src={imageUrl}
                    alt="Preview"
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      (e.target as any).src = 'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&w=600&q=80';
                    }}
                  />
                  <span className="absolute bottom-0 right-0 bg-black/80 text-[8px] text-white px-1 font-mono">
                    Preview
                  </span>
                </div>

                <div className="text-xs space-y-0.5 flex-1 min-w-0">
                  <div className="flex items-center gap-1 text-emerald-800 font-semibold">
                    <Check className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                    <span className="truncate">
                      {uploadedFileName ? `Uploaded: ${uploadedFileName}` : 'Image ready for listing'}
                    </span>
                  </div>

                  {uploadStats && (
                    <p className="text-[10px] text-[#111111]/60 font-mono">
                      Compressed from {uploadStats.origKB} KB → {uploadStats.compKB} KB for lightning-fast loading
                    </p>
                  )}

                  <p className="text-[10px] text-[#111111]/50 truncate">
                    {imageUrl.startsWith('data:') ? 'Local file encoded & ready to sync' : imageUrl}
                  </p>

                  <button
                    type="button"
                    onClick={() => {
                      setImageUrl('');
                      setUploadedFileName('');
                      setUploadStats(null);
                    }}
                    className="text-[10px] text-red-600 hover:underline cursor-pointer pt-0.5 block"
                  >
                    Remove / Choose another image
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Description */}
          <div>
            <label className="block text-[11px] uppercase tracking-wider text-[#111111] font-semibold mb-1">
              Craft Story & Description *
            </label>
            <textarea
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Detail your artistic process, firing techniques, pigments, and conceptual inspiration..."
              className="w-full px-3 py-2 bg-white border border-[#111111]/25 text-xs focus:outline-none focus:border-[#111111]"
              id="input-product-description"
            />
          </div>

          {/* Materials & Dimensions */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] uppercase tracking-wider text-[#111111] font-semibold mb-1">
                Materials & Medium
              </label>
              <input
                type="text"
                value={materials}
                onChange={(e) => setMaterials(e.target.value)}
                placeholder="e.g. Oil on Belgian linen, Terracotta clay"
                className="w-full px-3 py-2 bg-white border border-[#111111]/25 text-xs focus:outline-none focus:border-[#111111]"
              />
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-wider text-[#111111] font-semibold mb-1">
                Dimensions
              </label>
              <input
                type="text"
                value={dimensions}
                onChange={(e) => setDimensions(e.target.value)}
                placeholder="e.g. 24 × 36 inches or 10-inch diameter"
                className="w-full px-3 py-2 bg-white border border-[#111111]/25 text-xs focus:outline-none focus:border-[#111111]"
              />
            </div>
          </div>

          {/* Action Buttons */}
          <div className="pt-4 border-t border-[#111111]/15 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-xs font-semibold uppercase tracking-wider border border-[#111111] hover:bg-black/5 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2.5 bg-[#111111] text-[#f4f2ee] text-xs font-bold uppercase tracking-wider hover:bg-[#2a2a2a] disabled:opacity-50 transition-colors flex items-center gap-2 cursor-pointer shadow-md"
              id="btn-save-product-submit"
            >
              {isSubmitting ? (
                <span>Publishing to Firestore...</span>
              ) : (
                <span>{productToEdit ? 'Save Changes' : 'Publish Listing'}</span>
              )}
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
