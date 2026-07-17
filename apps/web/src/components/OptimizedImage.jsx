
import React, { useState, useEffect } from 'react';
import { cn, cloudinaryOptimize } from '@/lib/utils';
import { FileImage as ImageIcon } from 'lucide-react';

const OptimizedImage = ({ 
  src, 
  alt, 
  srcSet,
  sizes,
  width, 
  height, 
  className, 
  priority = false,
  placeholder = 'blur',
  ...props 
}) => {
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setIsLoaded(false);
    setHasError(false);
  }, [src]);

  if (hasError || !src) {
    return (
      <div className={cn("flex flex-col items-center justify-center bg-muted text-muted-foreground", className)} style={{ width, height }}>
        <ImageIcon className="w-8 h-8 mb-2 opacity-50" />
        <span className="text-xs font-medium px-2 text-center">Image non disponible</span>
      </div>
    );
  }

  return (
    <div className={cn("relative overflow-hidden", className)} style={{ width, height }}>
      {/* Placeholder */}
      {!isLoaded && placeholder === 'blur' && (
        <div className="absolute inset-0 bg-muted animate-pulse" style={{ willChange: 'opacity' }} />
      )}
      
      <img
        src={cloudinaryOptimize(src)}
        srcSet={srcSet}
        sizes={sizes}
        alt={alt}
        width={width}
        height={height}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        onLoad={() => setIsLoaded(true)}
        onError={() => setHasError(true)}
        className={cn(
          "w-full h-full object-cover transition-opacity duration-300",
          !isLoaded ? "opacity-0" : "opacity-100"
        )}
        {...props}
      />
    </div>
  );
};

export default OptimizedImage;
