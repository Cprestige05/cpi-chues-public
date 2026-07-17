import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, MapPin } from 'lucide-react';

const ProgramHeroSection = ({ program }) => {
  const title = program?.title || 'Cité Résidentielle de Ngolfagnick';
  const location = program?.location || 'Ngolfagnick-Tassette, Région de Thiès';
  const status = program?.status || 'En commercialisation';
  
  return (
    <section className="relative h-[60vh] md:h-[100dvh] min-h-[500px] flex flex-col justify-end pb-24 overflow-hidden">
      {/* Background Image */}
      <div className="absolute inset-0 z-0">
        {program?.image_url && (
          <img
            src={program.image_url}
            alt={title}
            className="w-full h-full object-cover"
          />
        )}
        <div className="absolute inset-0 bg-primary/60 mix-blend-multiply"></div>
      </div>
      
      <div className="container-custom relative z-10 text-white">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-sm text-white/80 mb-8 font-medium">
          <Link to="/" className="hover:text-white transition-colors">Accueil</Link>
          <ChevronRight size={14} />
          <Link to="/programmes" className="hover:text-white transition-colors">Programmes</Link>
          <ChevronRight size={14} />
          <span className="text-white truncate max-w-[200px]">{title}</span>
        </nav>

        {/* Badge */}
        <div className="mb-6">
          <span className="inline-flex items-center px-4 py-1.5 rounded-full text-sm font-bold bg-green-500 text-white shadow-lg">
            {status}
          </span>
        </div>
        
        {/* Title & Subtitle */}
        <h1 className="text-4xl md:text-5xl lg:text-6xl text-white mb-4 max-w-4xl">
          {title}
        </h1>
        
        <div className="flex items-center gap-2 text-lg md:text-xl text-white/90 mb-12">
          <MapPin size={20} className="text-accent" />
          <span>{location}</span>
        </div>

        {/* Stats Bar */}
        <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-6 max-w-3xl flex flex-col sm:flex-row items-center justify-between gap-6 shadow-2xl">
          <div className="text-center sm:text-left">
            <div className="text-2xl font-bold text-white">40+</div>
            <div className="text-sm text-white/80 uppercase tracking-wider">Hectares</div>
          </div>
          <div className="hidden sm:block w-px h-12 bg-white/20"></div>
          <div className="text-center sm:text-left">
            <div className="text-2xl font-bold text-white">1 300+</div>
            <div className="text-sm text-white/80 uppercase tracking-wider">Parcelles</div>
          </div>
          <div className="hidden sm:block w-px h-12 bg-white/20"></div>
          <div className="text-center sm:text-left">
            <div className="text-2xl font-bold text-accent">Garanti</div>
            <div className="text-sm text-white/80 uppercase tracking-wider">Titre Foncier</div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ProgramHeroSection;