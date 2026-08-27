import React, { useState, useEffect } from 'react';
import { X, ChevronLeft, ChevronRight, Image as ImageIcon } from 'lucide-react';

// Images chargées dynamiquement via les props — plus d'URLs en dur
const IMAGES = [];

const GallerySection = ({ images = IMAGES }) => {
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    if (lightboxOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [lightboxOpen]);

  // Accessibilité lightbox : Échap ferme, flèches naviguent
  useEffect(() => {
    if (!lightboxOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setLightboxOpen(false);
      else if (e.key === 'ArrowRight') setCurrentIndex((p) => (p + 1) % images.length);
      else if (e.key === 'ArrowLeft') setCurrentIndex((p) => (p - 1 + images.length) % images.length);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxOpen, images.length]);

  const openLightbox = (index) => {
    setCurrentIndex(index);
    setLightboxOpen(true);
  };

  const closeLightbox = () => {
    setLightboxOpen(false);
  };

  const nextImage = (e) => {
    e.stopPropagation();
    setCurrentIndex((prev) => (prev + 1) % images.length);
  };

  const prevImage = (e) => {
    e.stopPropagation();
    setCurrentIndex((prev) => (prev - 1 + images.length) % images.length);
  };

  return (
    <section className="section-padding bg-white">
      <div className="container-custom">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-4">
          <h2 className="text-foreground m-0">Découvrez le site</h2>
          <button 
            onClick={() => openLightbox(0)}
            className="btn-outline inline-flex items-center gap-2"
          >
            <ImageIcon size={20} />
            Voir toutes les photos ({images.length})
          </button>
        </div>

        {/* Masonry Grid */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 h-[600px]">
          {/* Large Image */}
          <button
            type="button"
            aria-label="Agrandir la vue principale du site"
            className="md:col-span-2 md:row-span-2 rounded-2xl overflow-hidden cursor-pointer group relative focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            onClick={() => openLightbox(0)}
          >
            <img
              src={images[0]}
              alt="Vue principale du site"
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
              loading="lazy"
            />
            <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
          </button>

          {/* Small Images */}
          {images.slice(1, 5).map((img, idx) => (
            <button
              type="button"
              key={idx}
              aria-label={`Agrandir la vue du site ${idx + 2}`}
              className="hidden md:block rounded-2xl overflow-hidden cursor-pointer group relative focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              onClick={() => openLightbox(idx + 1)}
            >
              <img 
                src={img} 
                alt={`Vue du site ${idx + 2}`} 
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
            </button>
          ))}
        </div>
      </div>

      {/* Lightbox */}
      {lightboxOpen && (
        <div role="dialog" aria-modal="true" aria-label="Galerie photo" className="fixed inset-0 z-[100] bg-black/95 flex items-center justify-center backdrop-blur-sm" onClick={closeLightbox}>
          <button
            type="button" aria-label="Fermer"
            className="absolute top-6 right-6 text-white/70 hover:text-white p-2 bg-black/50 rounded-full transition-colors"
            onClick={closeLightbox}
          >
            <X size={32} />
          </button>

          <button
            type="button" aria-label="Image précédente"
            className="absolute left-6 top-1/2 -translate-y-1/2 text-white/70 hover:text-white p-4 bg-black/50 rounded-full transition-colors"
            onClick={prevImage}
          >
            <ChevronLeft size={32} />
          </button>

          <img 
            src={images[currentIndex]} 
            alt={`Gallery image ${currentIndex + 1}`} 
            className="max-h-[90vh] max-w-[90vw] object-contain rounded-lg shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />

          <button
            type="button" aria-label="Image suivante"
            className="absolute right-6 top-1/2 -translate-y-1/2 text-white/70 hover:text-white p-4 bg-black/50 rounded-full transition-colors"
            onClick={nextImage}
          >
            <ChevronRight size={32} />
          </button>
          
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 text-white/80 font-medium bg-black/50 px-4 py-2 rounded-full">
            {currentIndex + 1} / {images.length}
          </div>
        </div>
      )}
    </section>
  );
};

export default GallerySection;