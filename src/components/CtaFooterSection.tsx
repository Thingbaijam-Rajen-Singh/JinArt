import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

interface CtaFooterSectionProps {
  onSellClick: () => void;
  onExploreClick: () => void;
}

export const CtaFooterSection: React.FC<CtaFooterSectionProps> = ({
  onSellClick,
  onExploreClick,
}) => {
  return (
    <footer className="bg-[#0b0b0b] text-[#f4f2ee] pt-24 pb-12 overflow-hidden border-t border-white/10">
      <div className="max-w-7xl mx-auto px-6 sm:px-8">
        
        {/* Main CTA block */}
        <div className="text-center max-w-4xl mx-auto pb-20">
          <div className="mb-6 flex justify-center">
            <BrandLogo 
              variant="dark" 
              size="lg" 
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} 
            />
          </div>

          <p className="text-xs uppercase tracking-widest text-white/50 mb-6 font-medium">
            Have a custom piece or project in mind?
          </p>

          <h2 className="font-serif-display text-5xl sm:text-7xl lg:text-8xl text-white font-normal tracking-tight mb-12">
            Let's <span className="italic">Have a Talk</span>
          </h2>

          {/* Centered Large Circular Arrow Button */}
          <div className="flex flex-col items-center justify-center gap-4">
            <button
              onClick={onSellClick}
              className="group w-20 h-20 sm:w-24 sm:h-24 rounded-full border border-white/40 flex items-center justify-center text-white hover:bg-white hover:text-black transition-all duration-300 cursor-pointer shadow-2xl"
              aria-label="Connect with JinArt"
              id="cta-circle-button"
            >
              <ArrowUpRight className="w-8 h-8 sm:w-10 sm:h-10 transform group-hover:scale-110 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
            </button>
            <span className="text-xs uppercase tracking-widest text-white/60 mt-2 font-medium">
              Start Selling or Inquire with Makers
            </span>
          </div>
        </div>

        {/* Bottom Credits & Legal Links matching reference */}
        <div className="border-t border-white/15 pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/50">
          <p>
            Copyright © 2026 JinArt. All Rights Reserved.
          </p>

          <div className="flex items-center gap-8">
            <button 
              onClick={() => alert('JinArt Terms of Use: Authentic handmade items, direct artist compensation, guaranteed safe transit.')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Terms of Use
            </button>
            <button 
              onClick={() => alert('JinArt Privacy Policy: Your data and orders are stored securely in encrypted Firestore.')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Privacy Policy
            </button>
            <a 
              href="#hero-section" 
              className="hover:text-white transition-colors hidden md:inline"
            >
              Back to Top ↑
            </a>
          </div>
        </div>

      </div>
    </footer>
  );
};
