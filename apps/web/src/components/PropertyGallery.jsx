
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, X, Image as ImageIcon } from 'lucide-react';
import { Dialog, DialogContent } from "@/components/ui/dialog";

const PropertyGallery = ({ photos = [], title = "Propriété" }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const handleNext = (e) => {
    e?.stopPropagation();
    setCurrentIndex((prev) => (prev + 1) % photos.length);
  };

  const handlePrev = (e) => {
    e?.stopPropagation();
    setCurrentIndex((prev) => (prev - 1 + photos.length) % photos.length);
  };

  useEffect(() => {
    if (!lightboxOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'ArrowLeft') handlePrev();
      else if (e.key === 'ArrowRight') handleNext();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lightboxOpen, photos]);

  if (!photos || photos.length === 0) {
    return (
      <div className="w-full h-[400px] bg-muted rounded-2xl flex flex-col items-center justify-center text-muted-foreground border border-border">
        <ImageIcon size={48} className="mb-4 opacity-50" />
        <p className="font-medium">Aucune photo disponible</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Main Image */}
      <div
        role="button"
        tabIndex={0}
        aria-label="Agrandir la photo"
        className="relative w-full h-[300px] md:h-[450px] rounded-2xl overflow-hidden bg-black cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        onClick={() => setLightboxOpen(true)}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setLightboxOpen(true); } }}
      >
        <AnimatePresence mode="wait">
          <motion.img
            key={currentIndex}
            src={photos[currentIndex]}
            alt={`${title} - Vue ${currentIndex + 1}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="w-full h-full object-cover"
          />
        </AnimatePresence>

        {photos.length > 1 && (
          <>
            <button
              onClick={handlePrev}
              aria-label="Photo précédente"
              className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/50 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-black/70"
            >
              <ChevronLeft size={24} />
            </button>
            <button
              onClick={handleNext}
              aria-label="Photo suivante"
              className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/50 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-black/70"
            >
              <ChevronRight size={24} />
            </button>
          </>
        )}
        
        <div className="absolute bottom-4 right-4 bg-black/60 text-white text-xs font-medium px-3 py-1.5 rounded-full backdrop-blur-sm">
          {currentIndex + 1} / {photos.length}
        </div>
      </div>

      {/* Thumbnails */}
      {photos.length > 1 && (
        <div className="flex gap-3 overflow-x-auto pb-2 snap-x">
          {photos.map((photo, idx) => (
            <button
              type="button"
              key={idx}
              onClick={() => setCurrentIndex(idx)}
              aria-label={`Voir la photo ${idx + 1}`}
              aria-current={idx === currentIndex}
              className={`gallery-thumbnail shrink-0 w-24 h-20 snap-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${idx === currentIndex ? 'active' : ''}`}
            >
              <img src={photo} alt={`Miniature ${idx + 1}`} className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      )}

      {/* Lightbox */}
      <Dialog open={lightboxOpen} onOpenChange={setLightboxOpen}>
        <DialogContent className="max-w-5xl w-full h-[90vh] p-0 bg-black border-none flex flex-col justify-center">
          <button
            onClick={() => setLightboxOpen(false)}
            aria-label="Fermer la galerie photo"
            className="absolute top-4 right-4 z-50 w-10 h-10 rounded-full bg-white/10 text-white flex items-center justify-center hover:bg-white/20 transition-colors"
          >
            <X size={24} />
          </button>

          <div className="relative w-full h-full flex items-center justify-center p-4">
            <img
              src={photos[currentIndex]}
              alt={`${title} - Vue agrandie`}
              className="max-w-full max-h-full object-contain"
            />

            {photos.length > 1 && (
              <>
                <button onClick={handlePrev} aria-label="Photo précédente" className="absolute left-4 w-12 h-12 rounded-full bg-black/50 text-white flex items-center justify-center hover:bg-black/80">
                  <ChevronLeft size={32} />
                </button>
                <button onClick={handleNext} aria-label="Photo suivante" className="absolute right-4 w-12 h-12 rounded-full bg-black/50 text-white flex items-center justify-center hover:bg-black/80">
                  <ChevronRight size={32} />
                </button>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default PropertyGallery;
