import React from 'react';
import logoUrl from '../assets/logo.svg';

interface BrandMarkProps {
  compact?: boolean;
}

export const BrandMark: React.FC<BrandMarkProps> = ({ compact = false }) => {
  return (
    <div className="brand-mark">
      <img
        src={logoUrl}
        alt=""
        width="28"
        height="28"
        className="brand-logo-img"
        aria-hidden="true"
      />
      {!compact && (
        <span className="brand-wordmark">
          <span className="brand-proto">Proto</span>
          <span className="brand-flash">Flash</span>
        </span>
      )}
    </div>
  );
};
