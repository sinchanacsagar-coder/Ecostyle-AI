import { useState } from 'react';
import { resolveImageUrl } from '../services/api';

interface FallbackImageProps {
  src: string | null | undefined;
  alt: string;
  className?: string;
}

const FALLBACK_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500" fill="none">
      <rect width="400" height="500" fill="#F3EFE7"/>
      <circle cx="200" cy="215" r="56" fill="#E4EDE7"/>
      <path d="M174 228c14-36 38-36 52 0-16 14-36 14-52 0Z" fill="#7C9885"/>
      <path d="M200 198v32" stroke="#234236" stroke-width="3" stroke-linecap="round"/>
      <text x="200" y="305" font-family="Georgia,serif" font-size="18" fill="#234236" text-anchor="middle">EcoStyle AI</text>
      <text x="200" y="330" font-family="sans-serif" font-size="12" fill="#5D7B67" text-anchor="middle">Image preview unavailable</text>
    </svg>`
  );

export function FallbackImage({ src, alt, className = '' }: FallbackImageProps) {
  const [failed, setFailed] = useState(false);
  const resolved = !failed && src ? resolveImageUrl(src) : FALLBACK_SVG;

  return (
    <img
      src={resolved}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
