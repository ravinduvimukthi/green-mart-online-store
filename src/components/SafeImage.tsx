import React, { useState } from 'react';
import { Leaf } from 'lucide-react';
import { safeExternalUrl } from '../utils/commerce';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt,
  className = '',
  fallbackLabel,
}) => {
  const [errored, setErrored] = useState(false);
  const safeSrc = safeExternalUrl(src);

  if (!safeSrc || errored) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#ECFDF3] via-[#E1F5E8] to-[#D1EDE0] text-[#14532D] select-none ${className}`}
        role="img"
        aria-label={alt}
      >
        <Leaf className="w-7 h-7 opacity-60 mb-1.5" strokeWidth={1.6} />
        <span className="text-xs font-medium opacity-75 px-3 text-center line-clamp-1">
          {fallbackLabel || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={safeSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setErrored(true)}
      className={className}
    />
  );
};
