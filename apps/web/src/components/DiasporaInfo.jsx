
import React from 'react';
import { Globe, Clock, Smartphone, FileText } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext.jsx';

const DiasporaInfo = () => {
  const { currentUser } = useAuth();

  if (!currentUser?.est_diaspora) return null;

  return (
    <div className="bg-primary text-primary-foreground rounded-2xl p-6 shadow-lg mb-8 relative overflow-hidden">
      <div className="absolute -right-4 -top-4 opacity-10">
        <Globe size={120} />
      </div>
      
      <div className="relative z-10">
        <h3 className="font-display font-bold text-2xl mb-2 flex items-center gap-2">
          <Globe size={24} /> Espace Diaspora
        </h3>
        <p className="text-primary-foreground/80 mb-6 font-medium">Vous êtes à l'étranger ? Pas de problème ! Tous nos services sont accessibles en ligne.</p>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-card/10 backdrop-blur-sm border border-card/20 rounded-xl p-4">
            <Clock className="mb-2 text-secondary" size={20} />
            <h4 className="font-bold text-sm mb-1">Fuseau Horaire</h4>
            <p className="text-xs text-primary-foreground/70">Nous nous adaptons à votre horaire : {currentUser.fuseau_horaire || 'UTC'}.</p>
          </div>
          
          <div className="bg-card/10 backdrop-blur-sm border border-card/20 rounded-xl p-4">
            <Smartphone className="mb-2 text-secondary" size={20} />
            <h4 className="font-bold text-sm mb-1">Contact WhatsApp</h4>
            <p className="text-xs text-primary-foreground/70">Assistance 24/7 dédiée et appels vidéos disponibles.</p>
          </div>
          
          <div className="bg-card/10 backdrop-blur-sm border border-card/20 rounded-xl p-4">
            <FileText className="mb-2 text-secondary" size={20} />
            <h4 className="font-bold text-sm mb-1">Documents Acceptés</h4>
            <p className="text-xs text-primary-foreground/70">Passeport et justificatifs de résidence étrangers valides.</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DiasporaInfo;
