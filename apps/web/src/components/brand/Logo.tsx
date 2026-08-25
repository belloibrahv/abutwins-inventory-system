import React from 'react';

interface LogoProps {
  className?: string;
  variant?: 'full' | 'compact' | 'light';
  size?: 'sm' | 'md' | 'lg';
}

export const AbuTwinsLogo: React.FC<LogoProps> = ({
  className = '',
  variant = 'full',
  size = 'md',
}) => {
  const heightMap = {
    sm: 'h-8',
    md: 'h-11',
    lg: 'h-16',
  };

  if (variant === 'compact') {
    return (
      <div className={`inline-flex items-center gap-2 ${className}`}>
        <svg viewBox="0 0 100 100" className={`${heightMap[size]} w-auto shrink-0`} fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect width="100" height="100" rx="16" fill="#2B44A8" />
          <circle cx="20" cy="50" r="38" fill="none" stroke="#FFFFFF" strokeWidth="12" opacity="0.95" />
          <circle cx="20" cy="50" r="22" fill="none" stroke="#FFFFFF" strokeWidth="6" opacity="0.4" />
          <rect x="58" y="70" width="34" height="14" rx="3" fill="#78A329" />
          <text x="60" y="44" fontFamily="var(--font-poppins), sans-serif" fontSize="22" fontWeight="800" fill="#FFFFFF">AT</text>
        </svg>
        <span className="font-heading font-extrabold text-brand-blue tracking-tight text-lg">
          abutwins
        </span>
      </div>
    );
  }

  return (
    <div className={`inline-flex items-center ${className}`}>
      <svg
        viewBox="0 0 520 280"
        className={`${heightMap[size]} w-auto drop-shadow-sm`}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <clipPath id="logoBadgeClip">
            <rect width="520" height="280" rx="24" />
          </clipPath>
        </defs>

        <g clipPath="url(#logoBadgeClip)">
          {/* Primary Blue Background */}
          <rect width="520" height="280" fill={variant === 'light' ? '#2B44A8' : '#2B44A8'} />

          {/* Left Emblem / Monogram Symbol (Abstract Double Arc / Twin Ring) */}
          <g transform="translate(10, 0)">
            <circle cx="30" cy="140" r="85" fill="none" stroke="#FFFFFF" strokeWidth="26" opacity="0.95" />
            <circle cx="30" cy="140" r="50" fill="none" stroke="#FFFFFF" strokeWidth="14" opacity="0.4" />
          </g>

          {/* Wordmark Group */}
          {/* "abutwins" */}
          <text
            x="130"
            y="110"
            fontFamily="var(--font-poppins), system-ui, -apple-system, sans-serif"
            fontSize="62"
            fontWeight="800"
            letterSpacing="-0.03em"
            fill="#FFFFFF"
          >
            abutwins
          </text>

          {/* "Softskills" */}
          <text
            x="130"
            y="180"
            fontFamily="var(--font-poppins), system-ui, -apple-system, sans-serif"
            fontSize="64"
            fontWeight="700"
            letterSpacing="-0.02em"
            fill="#FFFFFF"
          >
            Softskills
          </text>

          {/* Accent Olive Green Banner for "INVESTMENT" */}
          <rect x="130" y="202" width="350" height="42" rx="6" fill="#78A329" />
          <text
            x="305"
            y="231"
            fontFamily="var(--font-poppins), system-ui, -apple-system, sans-serif"
            fontSize="20"
            fontWeight="800"
            letterSpacing="0.36em"
            textAnchor="middle"
            fill="#FFFFFF"
          >
            INVESTMENT
          </text>
        </g>
      </svg>
    </div>
  );
};
