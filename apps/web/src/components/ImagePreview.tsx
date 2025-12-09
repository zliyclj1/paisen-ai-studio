'use client';

import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Image } from '@paisen/types';
import { buildImageUrl } from '@/lib/config';

interface ImagePreviewProps {
  image: Image;
  onClose: () => void;
}

export function ImagePreview({ image, onClose }: ImagePreviewProps) {
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('keydown', handleEscape);
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = 'unset';
    };
  }, [onClose]);

  if (typeof window === 'undefined') {
    return null;
  }

  return createPortal(
    <div
      className="fixed inset-0 bg-black/95 z-[9999] flex items-center justify-center p-4 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <button
        onClick={onClose}
        className="absolute top-4 right-4 text-white hover:text-gray-300 transition-colors z-10"
      >
        <svg
          className="w-8 h-8"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M6 18L18 6M6 6l12 12"
          />
        </svg>
      </button>

      <div className="max-w-7xl max-h-full flex flex-col items-center animate-in zoom-in-95 duration-200">
        <img
          src={buildImageUrl(image.originalPath)}
          alt="预览大图"
          className="max-w-full max-h-[90vh] object-contain shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        />

        <div className="mt-4 text-white text-center">
          <p className="text-lg font-medium mb-2">
            {image.width} × {image.height}
          </p>
          <p className="text-sm text-gray-400">
            {(image.size / 1024).toFixed(1)} KB
          </p>
          {image.tags && image.tags.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2 justify-center">
              {image.tags.map((tag, index) => (
                <span
                  key={index}
                  className="px-3 py-1 bg-white/10 rounded-full text-sm"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
