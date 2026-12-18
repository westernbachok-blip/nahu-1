import { useState } from "react";

export function StorybookImage({
  src,
  alt,
  className = "",
  fallbackTitle,
  priority = false,
}: {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
  priority?: boolean;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#E9F4EF] via-[#FBFBF8] to-[#FDF5E6] text-center p-6 ${className}`}
      >
        <svg
          viewBox="0 0 80 80"
          className="w-14 h-14 text-[#0D6E52] mb-2"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M40 10L48 26L66 28L53 40L56 58L40 49L24 58L27 40L14 28L32 26L40 10Z"
            stroke="currentColor"
            strokeWidth="2.5"
            fill="#C4841D"
            fillOpacity="0.18"
          />
          <circle cx="40" cy="40" r="10" stroke="currentColor" strokeWidth="2" />
        </svg>
        <span className="text-sm font-semibold text-[#1B2420]">
          {fallbackTitle || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
