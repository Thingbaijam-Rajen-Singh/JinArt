import React from 'react';
import { ArrowUpRight, Sparkles } from 'lucide-react';

interface HeroSectionProps {
  onExploreClick: () => void;
  onSellClick: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  onExploreClick,
  onSellClick,
}) => {
  return (
    <section id="hero-section" className="bg-[#f4f2ee] pt-12 pb-16 overflow-hidden">
      <div className="max-w-7xl mx-auto px-6 sm:px-8">
        
        {/* Top Headline & Description Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end mb-12">
          
          {/* Left Title: "Sell & Buy Handworks" */}
          <div className="lg:col-span-8">
            <h1 className="font-serif-display text-5xl sm:text-7xl lg:text-8xl tracking-tight text-[#111111] leading-[0.95]">
              Sell & Buy<br />
              <span className="italic font-normal">Handworks.</span>
            </h1>
          </div>

          {/* Right Copy & Dual Actions */}
          <div className="lg:col-span-4 lg:pl-6 pb-2">
            <p className="text-[#111111]/75 text-sm sm:text-base leading-relaxed max-w-md">
              Discover authentic handmade artwork, pottery, crafts, and custom creations directly from master artisans around the world.
            </p>
            
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                onClick={onExploreClick}
                className="group inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider bg-[#111111] text-[#f4f2ee] px-5 py-3 hover:bg-[#252525] transition-all cursor-pointer shadow-sm"
                id="hero-explore-link"
              >
                <span>Browse Collection</span>
                <ArrowUpRight className="w-4 h-4 transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
              </button>

              <button
                onClick={onSellClick}
                className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider border border-[#111111]/30 text-[#111111] px-4 py-3 hover:border-[#111111] hover:bg-[#111111]/5 transition-colors cursor-pointer"
                id="hero-sell-link"
              >
                <span>Sell Handwork</span>
              </button>
            </div>
          </div>
        </div>

        {/* Large Visual Banner - Dutch Floral Still-Life Oil Painting */}
        <div className="relative w-full aspect-[21/9] sm:aspect-[2.4/1] max-h-[580px] overflow-hidden bg-[#161616] border border-[#111111]/15">
          <img
            src="https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&w=2000&q=85"
            alt="Handmade Dutch Floral Still-Life Oil Artwork"
            className="w-full h-full object-cover object-center transform hover:scale-105 transition-transform duration-1000 ease-out"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/15 pointer-events-none" />
          
          <div className="absolute top-4 left-4 sm:top-6 sm:left-6 bg-black/75 backdrop-blur-md px-3.5 py-1.5 border border-white/20 text-white flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
            <span className="text-[10px] tracking-[0.2em] uppercase font-semibold">
              Verified Artisan Provenance
            </span>
          </div>

          <div className="absolute bottom-4 right-4 sm:bottom-6 sm:right-6 bg-[#0e0e0e]/90 backdrop-blur-md px-4 py-2.5 border border-white/20 text-white flex items-center gap-2.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
            <div className="text-left">
              <span className="text-[10px] tracking-[0.2em] uppercase text-white/50 block font-sans font-medium">
                JinArt Curated Salon
              </span>
              <span className="text-xs sm:text-[13px] font-serif-display font-medium text-white tracking-wide">
                Midnight Flora No. 4 (Oil on Linen)
              </span>
            </div>
          </div>
        </div>

      </div>
    </section>
  );
};
