import React from 'react';
import { Link } from 'react-router-dom';
import { MessageSquare } from 'lucide-react';

const CTASection = () => {
  return (
    <section className="bg-primary text-primary-foreground py-20 relative overflow-hidden">
      <div className="absolute inset-0 opacity-5 bg-[url('https://www.transparenttextures.com/patterns/stardust.png')] pointer-events-none"></div>
      
      <div className="container-custom relative z-10 text-center">
        <h2 className="text-white mb-6">Vous ne trouvez pas ce que vous cherchez ?</h2>
        <p className="text-primary-foreground/90 text-lg mb-10 max-w-2xl mx-auto">
          Notre équipe peut vous orienter vers la meilleure option selon votre situation et vos capacités de financement.
        </p>
        <Link to="/contact" className="btn-accent inline-flex items-center gap-2 text-lg px-8 py-4">
          <MessageSquare size={20} />
          Parler à un conseiller
        </Link>
      </div>
    </section>
  );
};

export default CTASection;