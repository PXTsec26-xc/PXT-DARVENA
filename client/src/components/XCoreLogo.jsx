import React, { useState } from 'react';

export default function XCoreLogo({ size = 36, onClick }) {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <div
      className="xelavo-x-logo-container"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={onClick}
      style={{
        cursor: onClick ? 'pointer' : 'default',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative'
      }}
      title="PXTDARVENA 3D Shield Security Mark"
    >
      <picture style={{ display: 'inline-flex', width: size, height: size }}>
        <source srcSet="/pxtdarvena-logo-256.webp" type="image/webp" />
        <img
          src="/pxtdarvena-logo-192.png"
          alt="PXTDARVENA Logo"
          width={size}
          height={size}
          loading="eager"
          decoding="async"
          style={{
            width: size,
            height: size,
            objectFit: 'cover',
            borderRadius: '50%',
            display: 'block',
            border: '1px solid rgba(249, 115, 22, 0.35)',
            transition: 'transform 0.25s ease, filter 0.25s ease',
            transform: isHovered ? 'scale(1.08)' : 'scale(1)',
            filter: isHovered
              ? 'drop-shadow(0 0 14px rgba(249, 115, 22, 0.72)) drop-shadow(0 0 8px rgba(6, 182, 212, 0.45))'
              : 'drop-shadow(0 0 6px rgba(249, 115, 22, 0.42))'
          }}
        />
      </picture>
    </div>
  );
}
