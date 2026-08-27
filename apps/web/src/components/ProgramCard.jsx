
import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Home, ArrowRight, Layers } from 'lucide-react';
import pb from '@/lib/pocketbaseClient';
import { programUrl } from '@/lib/utils.js';

const ProgramCard = ({ program, index }) => {
  const imageUrl = program.image_couverture
    ? pb.files.getUrl(program, program.image_couverture)
    : program.image ? pb.files.getUrl(program, program.image)
    : '';

  const getStatusColor = (status) => {
    switch (status) {
      case 'En commercialisation': return 'bg-green-600 text-white';
      case 'Bientôt disponible': return 'bg-orange-500 text-white';
      case 'Complet': return 'bg-gray-500 text-white';
      default: return 'bg-primary text-white';
    }
  };

  let features = {};
  try {
    features = program.features ? JSON.parse(program.features) : {};
  } catch (e) {
    console.warn("Could not parse features JSON for program", program.id);
  }

  return (
    <div className="bg-white rounded-2xl overflow-hidden card-shadow group flex flex-col h-full border border-border/50 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl hover:border-primary/40 hover:ring-1 hover:ring-primary/25">
      {/* Image Container */}
      <div className="relative aspect-video overflow-hidden bg-muted">
        <img 
          src={imageUrl}
          alt={program.titre}
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
          loading="lazy"
        />
        
        {/* Status Badge */}
        <div className="absolute top-4 left-4 z-10">
          <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold shadow-sm ${getStatusColor(program.status)}`}>
            {program.status || 'Nouveau'}
          </span>
        </div>

        {/* Hover Overlay */}
        <div className="absolute inset-0 bg-primary/60 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center backdrop-blur-[2px]">
          <Link to={programUrl(program)} className="btn-outline-white border-white text-white hover:bg-white hover:text-primary">
            Voir le programme
          </Link>
        </div>
      </div>

      {/* Card Body */}
      <div className="p-6 flex flex-col flex-grow">
        <div className="flex items-center gap-2 text-muted-foreground text-sm mb-3 font-medium">
          <MapPin size={16} className="text-primary" />
          <span>{program.localisation || program.region}</span>
        </div>
        
        <h3 className="text-lg font-bold text-foreground mb-2 line-clamp-1" title={program.titre}>
          {program.titre}
        </h3>

        <p className="text-muted-foreground text-sm mb-4 line-clamp-2 flex-grow">
          {program.description_courte || program.description}
        </p>
        
        <hr className="border-border mb-4" />
        
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2 text-sm text-foreground/80 font-medium">
            <Home size={16} className="text-accent" />
            <span>{program.type === 'Parcelles' ? 'Parcelles viabilisées' : 'Villas clés en main'}</span>
          </div>
          {features.totalLots && (
            <div className="flex items-center gap-1.5 text-sm text-muted-foreground font-medium">
              <Layers size={16} />
              <span>{features.totalLots} lots</span>
            </div>
          )}
        </div>
        
        <div className="mt-auto">
          <div className="mb-4">
            <span className="text-xs text-muted-foreground uppercase tracking-wider font-bold">MENSUALITÉ À PARTIR DE</span>
            <div className="text-xl font-bold text-primary mt-1">
              {program.prix_mensuel ? `${new Intl.NumberFormat('fr-FR').format(program.prix_mensuel)} XOF / mois` : 'Prix sur demande'}
            </div>
          </div>
          
          <Link to={programUrl(program)} className="btn-outline w-full group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
            Découvrir ce programme <ArrowRight size={18} className="ml-2" />
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ProgramCard;
