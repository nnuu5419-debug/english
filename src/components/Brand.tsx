import { useEffect, useState } from 'react';
import { BookOpen } from 'lucide-react';

export function FluentUpLogo({ compact = false, light = false }: { compact?: boolean; light?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
      <svg
        width="28"
        height="28"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0 drop-shadow-[0_4px_10px_rgba(15,106,110,0.28)]"
      >
        <defs>
          <linearGradient id="fluentupLogoGrad" x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0F6A6E" />
            <stop offset="55%" stopColor="#1E7580" />
            <stop offset="100%" stopColor="#2A9D8F" />
          </linearGradient>
        </defs>
        <rect width="32" height="32" rx="9" fill="url(#fluentupLogoGrad)" />
        <path
          d="M8.5 21.5L15 10.5L19.2 17L23.2 11.2"
          stroke="#FFFFFF"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="23.2" cy="11.2" r="2.3" fill="#E49752" />
      </svg>
      <span
        className={`font-display font-extrabold tracking-tight ${
          compact ? 'text-base sm:text-lg' : 'text-xl'
        } ${light ? 'text-white' : 'text-[#152428]'}`}
      >
        Easy{' '}
        <span className={light ? 'text-[#64CBBF]' : 'text-gradient-brand'}>English</span>
      </span>
    </span>
  );
}

export function ResilientImage({
  src,
  alt,
  className = '',
  fallbackTitle,
}: {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (failed || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#EBF4F2] via-[#D9ECE8] to-[#F3EDE3] text-[#0F6A6E] p-6 ${className}`}
        role="img"
        aria-label={alt}
      >
        <BookOpen className="w-8 h-8 mb-2 opacity-75" />
        {fallbackTitle && (
          <span className="text-sm font-semibold text-center text-[#152428]">{fallbackTitle}</span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
