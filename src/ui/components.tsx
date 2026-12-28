import React from 'react';
import { Star } from 'lucide-react';

export function formatTime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function TeamHirusaEmblem({ size = 40 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <polygon
        points="32,4 58,18 58,46 32,60 6,46 6,18"
        stroke="#8dc46a"
        strokeWidth="2.2"
        fill="rgba(16, 20, 17, 0.85)"
      />
      <polygon
        points="32,12 50,22 50,42 32,52 14,42 14,22"
        stroke="rgba(141, 196, 106, 0.35)"
        strokeWidth="1.2"
      />
      <path d="M19 21H25.5L32 36.5L38.5 21H45L34.5 44H29.5L19 21Z" fill="#e7ebe6" />
      <rect x="29" y="13" width="6" height="3.5" fill="#8dc46a" />
      <rect x="29" y="47.5" width="6" height="3.5" fill="#8dc46a" />
    </svg>
  );
}

export function StarRating({ stars, size = 14 }: { stars: number; size?: number }) {
  return (
    <div className="flex items-center gap-0.5" aria-label={`${stars} out of 3 stars`}>
      {[1, 2, 3].map((i) => (
        <Star
          key={i}
          size={size}
          className={i <= stars ? 'text-[#e2a442] fill-[#e2a442]' : 'text-[#4c544e]'}
        />
      ))}
    </div>
  );
}

export function TacticalButton({
  children,
  onClick,
  variant = 'primary',
  disabled = false,
  className = '',
  type = 'button',
}: {
  children: React.ReactNode;
  onClick?: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  disabled?: boolean;
  className?: string;
  type?: 'button' | 'submit';
}) {
  const styles = {
    primary:
      'bg-[#8dc46a] text-[#0a0c0b] hover:bg-[#9fd47d] border border-[#8dc46a] font-semibold',
    secondary:
      'bg-[rgba(22,27,25,0.92)] text-[#e7ebe6] hover:bg-[rgba(34,42,38,0.96)] border border-[rgba(154,168,152,0.3)] hover:border-[#8dc46a]',
    danger:
      'bg-[rgba(180,58,48,0.22)] text-[#f2a29b] hover:bg-[rgba(204,68,58,0.34)] border border-[rgba(222,86,75,0.45)]',
    ghost:
      'bg-transparent text-[#c4cbc3] hover:text-[#ffffff] hover:bg-[rgba(255,255,255,0.06)] border border-transparent',
  }[variant];

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`px-5 py-2.5 text-sm tracking-[0.06em] uppercase whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-[#8dc46a] focus-visible:outline-offset-2 rounded-sm ${styles} ${className}`}
    >
      {children}
    </button>
  );
}
