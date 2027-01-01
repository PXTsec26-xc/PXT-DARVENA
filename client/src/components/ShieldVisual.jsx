import React from 'react';

/**
 * Cinematic Cyber-Intelligence Centerpiece Visual
 * Renders the supplied PXTDARVENA 3D shield emblem inside a luminous telemetry frame.
 */
export default function ShieldVisual() {
  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        maxWidth: '500px',
        height: 'clamp(300px, 52vw, 470px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        margin: '0 auto',
        overflow: 'hidden',
        isolation: 'isolate'
      }}
    >
      {/* Ambient Radial Crimson Glow Field */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          width: '88%',
          height: '88%',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(239, 68, 68, 0.34) 0%, rgba(185, 28, 28, 0.16) 44%, transparent 72%)',
          filter: 'blur(26px)',
          pointerEvents: 'none',
          zIndex: 0
        }}
      />

      {/* Luminous Telemetry Orbital Filaments & Cyber Lattice SVG */}
      <svg
        width="100%"
        height="100%"
        viewBox="0 0 500 500"
        fill="none"
        aria-hidden="true"
        style={{ position: 'absolute', inset: 0, margin: 'auto', pointerEvents: 'none', zIndex: 1 }}
      >
        <defs>
          <radialGradient id="crimsonCoreWash" cx="50%" cy="42%" r="48%">
            <stop offset="0%" stopColor="#FF5A52" stopOpacity="0.65" />
            <stop offset="45%" stopColor="#DC2626" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#050507" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="crimsonFilament" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FCA5A5" stopOpacity="0.92" />
            <stop offset="50%" stopColor="#EF4444" stopOpacity="0.58" />
            <stop offset="100%" stopColor="#7F1D1D" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="crimsonStream" x1="50%" y1="0%" x2="50%" y2="100%">
            <stop offset="0%" stopColor="#FF5A52" stopOpacity="0.88" />
            <stop offset="65%" stopColor="#DC2626" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#450A0A" stopOpacity="0" />
          </linearGradient>
          <filter id="crimsonBloom" x="-25%" y="-25%" width="150%" height="150%">
            <feGaussianBlur stdDeviation="8" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>

        <circle cx="250" cy="220" r="195" fill="url(#crimsonCoreWash)" />

        {/* Cascading Organic Telemetry Filaments (referencing luminous red tendrils aesthetic) */}
        <g opacity="0.85" filter="url(#crimsonBloom)">
          <path d="M 185 250 C 175 320, 145 385, 162 470" stroke="url(#crimsonStream)" strokeWidth="2.2" />
          <path d="M 212 260 C 204 335, 190 400, 202 480" stroke="url(#crimsonStream)" strokeWidth="2.8" />
          <path d="M 250 265 C 248 345, 256 410, 246 485" stroke="url(#crimsonStream)" strokeWidth="3.2" />
          <path d="M 288 260 C 300 335, 314 398, 298 480" stroke="url(#crimsonStream)" strokeWidth="2.6" />
          <path d="M 316 250 C 334 318, 358 380, 340 468" stroke="url(#crimsonStream)" strokeWidth="2" />
        </g>

        {/* Orbital Telemetry Rings */}
        <circle
          cx="250"
          cy="215"
          r="192"
          stroke="url(#crimsonFilament)"
          strokeWidth="2"
          strokeDasharray="240 90 120 70"
          className="animate-hud-cw"
        />
        <circle
          cx="250"
          cy="215"
          r="164"
          stroke="rgba(252, 165, 165, 0.45)"
          strokeWidth="1.5"
          strokeDasharray="150 220"
          className="animate-hud-ccw"
        />
        <circle cx="250" cy="215" r="138" stroke="rgba(239, 68, 68, 0.22)" strokeWidth="1" strokeDasharray="3 8" />

        {/* Pulsing Telemetry Nodes */}
        <circle cx="116" cy="142" r="4" fill="#FCA5A5" filter="url(#crimsonBloom)" />
        <circle cx="384" cy="128" r="5" fill="#EF4444" filter="url(#crimsonBloom)" />
        <circle cx="406" cy="285" r="4" fill="#FF5A52" filter="url(#crimsonBloom)" />
        <circle cx="94" cy="278" r="4" fill="#DC2626" filter="url(#crimsonBloom)" />
      </svg>

      {/* Center Luminous PXTDARVENA Official Emblem */}
      <div
        className="animate-hud-pulse"
        style={{
          position: 'relative',
          zIndex: 10,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          width: 'clamp(225px, 46vw, 330px)',
          transform: 'translateY(-10px)'
        }}
      >
        <picture style={{ width: '100%', display: 'block' }}>
          <source srcSet="/pxtdarvena-logo.webp" type="image/webp" />
          <img
            src="/pxtdarvena-logo.png"
            alt="PXTDARVENA Official Emblem — PXT SEC26 · XTRACY"
            width={512}
            height={512}
            loading="eager"
            decoding="async"
            style={{
              width: '100%',
              height: 'auto',
              display: 'block',
              objectFit: 'contain',
              borderRadius: '50%',
              filter: 'drop-shadow(0 0 28px rgba(239, 68, 68, 0.45)) drop-shadow(0 0 16px rgba(6, 182, 212, 0.28))'
            }}
          />
        </picture>
      </div>
    </div>
  );
}
