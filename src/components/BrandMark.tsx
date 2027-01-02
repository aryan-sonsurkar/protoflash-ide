import React from 'react';

interface BrandMarkProps {
  compact?: boolean;
}

export const BrandMark: React.FC<BrandMarkProps> = ({ compact = false }) => {
  return (
    <div className="brand-mark">
      <img
        src="/protoflash-logo.png"
        alt="ProtoFlash"
        className={compact ? 'brand-logo-img' : 'brand-logo-full'}
        style={compact ? undefined : { height: '32px', width: 'auto', objectFit: 'contain' }}
      />
    </div>
  );
};
