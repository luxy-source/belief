import { useEffect, useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';

interface ResilientImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}

export function ResilientImage({
  src,
  alt,
  className = '',
  fallbackTitle,
}: ResilientImageProps) {
  const [failed, setFailed] = useState(false);

  // Bug fix: reset failed state whenever src changes (e.g. admin uploads new photo)
  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div
        className={`w-full h-full flex flex-col items-center justify-center gap-2 p-6 text-center ${className}`}
        style={{
          background:
            'linear-gradient(135deg, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0.03) 100%)',
          color: 'var(--ink-secondary)',
        }}
        role="img"
        aria-label={alt}
      >
        <ImageIcon className="w-7 h-7 opacity-60" aria-hidden="true" />
        <span className="text-xs font-medium opacity-80">{fallbackTitle || alt}</span>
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
