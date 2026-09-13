import React from 'react';

interface BrandLogoProps {
  variant?: 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
  className?: string;
  onClick?: (e: React.MouseEvent) => void;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  variant = 'light',
  size = 'md',
  showTagline = true,
  className = '',
  onClick,
}) => {
  const isDark = variant === 'dark';
  const textColor = isDark ? 'text-[#f4f2ee]' : 'text-[#111111]';
  const subtextColor = isDark ? 'text-[#f4f2ee]/60' : 'text-[#111111]/60';
  const emblemBg = isDark ? 'bg-white/10 border-white/20' : 'bg-[#111111] border-[#111111]';
  const emblemText = isDark ? 'text-amber-300' : 'text-[#f4f2ee]';

  // Sizing configurations
  const dimensions = {
    sm: {
      seal: 'w-7 h-7',
      sealText: 'text-xs',
      title: 'text-xl tracking-[0.12em]',
      tagline: 'text-[7.5px] tracking-[0.26em]',
      gap: 'gap-2.5',
    },
    md: {
      seal: 'w-8 h-8 sm:w-10 sm:h-10',
      sealText: 'text-xs sm:text-base',
      title: 'text-xl sm:text-[26px] tracking-[0.12em] sm:tracking-[0.14em]',
      tagline: 'text-[7px] sm:text-[9.5px] tracking-[0.22em] sm:tracking-[0.3em]',
      gap: 'gap-2 sm:gap-3',
    },
    lg: {
      seal: 'w-12 h-12 sm:w-14 sm:h-14',
      sealText: 'text-lg sm:text-xl',
      title: 'text-3xl sm:text-4xl tracking-[0.16em]',
      tagline: 'text-[10px] sm:text-[11px] tracking-[0.34em]',
      gap: 'gap-3.5',
    },
  }[size];

  return (
    <div
      onClick={onClick}
      className={`group inline-flex items-center ${dimensions.gap} select-none cursor-pointer transition-opacity hover:opacity-90 ${className}`}
      id="jinart-brand-logo"
    >
      {/* Artisan Hallmark Seal / Monogram Emblem */}
      <div className="relative flex-shrink-0">
        <div
          className={`${dimensions.seal} ${emblemBg} border rounded-sm flex items-center justify-center relative overflow-hidden transition-transform duration-300 group-hover:scale-105 shadow-sm`}
        >
          {/* Subtle inner geometric frame representing master guild hallmark */}
          <div className="absolute inset-[2px] border border-white/25 pointer-events-none rounded-[1px]" />
          
          {/* Stylized Artisan 'J' Monogram */}
          <span
            className={`font-serif-display font-bold ${dimensions.sealText} ${emblemText} leading-none select-none italic transform -translate-x-[0.5px]`}
          >
            J
          </span>

          {/* Micro hallmark corner dot */}
          <span className="absolute top-1 right-1 w-1 h-1 rounded-full bg-amber-400 opacity-80" />
        </div>
      </div>

      {/* Wordmark and Atelier Subtitle */}
      <div className="flex flex-col justify-center leading-none">
        <div className="flex items-baseline gap-0.5">
          <span className={`font-serif-display font-semibold ${dimensions.title} ${textColor} leading-none`}>
            JIN
          </span>
          <span className={`font-serif-display font-light italic ${dimensions.title} ${textColor} leading-none`}>
            ART
          </span>
        </div>

        {showTagline && (
          <span
            className={`uppercase font-sans font-semibold ${dimensions.tagline} ${subtextColor} mt-1 block select-none`}
          >
            Explore Your Art
          </span>
        )}
      </div>
    </div>
  );
};
