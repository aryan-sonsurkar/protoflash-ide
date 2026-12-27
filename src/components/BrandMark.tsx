import React from 'react';

interface BrandMarkProps {
  compact?: boolean;
}

export const BrandMark: React.FC<BrandMarkProps> = ({ compact = false }) => {
  return (
    <div className="brand-mark">
      <img
        src="/protoflash-logo.jpg"
        alt="ProtoFlash"
        className="brand-logo-img"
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
