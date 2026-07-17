
import React from 'react';
import { MapPin } from 'lucide-react';

const PropertyMap = ({ latitude, longitude, title = "Emplacement du bien" }) => {
  if (!latitude || !longitude) {
    return (
      <div className="map-container flex flex-col items-center justify-center bg-muted/30 text-muted-foreground p-6 text-center">
        <MapPin size={48} className="mb-4 opacity-20" />
        <p className="font-medium">Coordonnées GPS non disponibles pour ce bien.</p>
      </div>
    );
  }

  const lat = parseFloat(latitude);
  const lng = parseFloat(longitude);

  return (
    <div className="map-container w-full h-full">
      <iframe
        title={title}
        src={`https://www.openstreetmap.org/export/embed.html?bbox=${lng - 0.01},${lat - 0.01},${lng + 0.01},${lat + 0.01}&layer=mapnik&marker=${lat},${lng}`}
        style={{ border: 0, width: '100%', height: '100%' }}
        allowFullScreen
        loading="lazy"
      />
    </div>
  );
};

export default PropertyMap;
