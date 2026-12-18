import React from 'react';
import './BrandMark.css';

export default function BrandMark({ variant = 'dark', compact = false }) {
  const logoSrc =
    variant === 'light' ? '/images/ak-logo-light.png' : '/images/ak-logo.png';

  return (
    <span className={`brand-mark brand-mark--${variant} ${compact ? 'brand-mark--compact' : ''}`}>
      <img
        src={logoSrc}
        alt="AK — The Gamechanger"
        className="brand-mark__logo"
        loading="eager"
        decoding="async"
      />
    </span>
  );
}
